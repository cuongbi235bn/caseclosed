// Pixel art, drawn in code and cached. Figures share one jointed body so every soldier can run, crouch and aim in five directions.
const stillMotion = matchMedia('(prefers-reduced-motion: reduce)');
const INK = '#090c17';
const cache = new Map(), whites = new WeakMap();
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function outline(c, pen, ink) {
    const { width: w, height: h } = c, src = pen.getImageData(0, 0, w, h).data;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 0;
    pen.fillStyle = ink;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
        if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) pen.fillRect(x, y, 1, 1);
}
function sprite(key, w, h, paint, ink = INK) {
    let c = cache.get(key);
    if (c) return c;
    c = canvas(w, h);
    const pen = c.getContext('2d', { willReadFrequently: true });
    paint((x, y, bw, bh, color) => { pen.fillStyle = color; pen.fillRect(Math.round(x), Math.round(y), bw, bh); }, pen);
    if (ink) outline(c, pen, ink);
    cache.set(key, c);
    return c;
}
function whiteOf(spr) {
    let c = whites.get(spr);
    if (!c) {
        c = canvas(spr.width, spr.height);
        const pen = c.getContext('2d');
        pen.drawImage(spr, 0, 0);
        pen.globalCompositeOperation = 'source-atop';
        pen.fillStyle = '#fff'; pen.fillRect(0, 0, c.width, c.height);
        whites.set(spr, c);
    }
    return c;
}

/* ---------- Figures ---------- */
const LOOKS = {
    Dan: { coat: '#3a8fd8', dark: '#24639e', trim: '#ffffff', leg: '#5a6688', boot: '#e5533f', skin: '#ffd2aa', head: 'dan' },
    GianDiep: { coat: '#4a5070', dark: '#30354e', trim: '#ff7d5e', leg: '#2c3048', boot: '#191c2c', skin: '#ffd2aa', head: 'spy', tail: 1 },
    SieuTrom: { coat: '#f4f8fc', dark: '#b7c8dc', trim: '#2f86d8', leg: '#dfe9f3', boot: '#8398b2', skin: '#ffd2aa', head: 'kid', cape: '#f4f8fc' },
    run: { coat: '#c2504a', dark: '#8a3138', trim: '#e9c46a', leg: '#5b4a52', boot: '#2c232b', skin: '#e8b48c', head: 'band' },
    rifle: { coat: '#6f9468', dark: '#4a684c', trim: '#c9d8a0', leg: '#48594f', boot: '#27302c', skin: '#e8b48c', head: 'helmet' },
    sniper: { coat: '#a08f63', dark: '#6e6244', trim: '#d9c98f', leg: '#5c5440', boot: '#2f2a20', skin: '#e8b48c', head: 'hood', long: 1 },
    nade: { coat: '#d98a3c', dark: '#965a24', trim: '#ffe08a', leg: '#5f4a3a', boot: '#2f241d', skin: '#e8b48c', head: 'gas' },
    shield: { coat: '#6a7fa6', dark: '#465574', trim: '#ff5d5d', leg: '#3e4a64', boot: '#232a3a', skin: '#e8b48c', head: 'visor' },
    leap: { coat: '#5b4c86', dark: '#3c325c', trim: '#ff4d6a', leg: '#3c325c', boot: '#221c36', skin: '#e8b48c', head: 'ninja', blade: 1 },
    elite: { coat: '#3b415c', dark: '#262a3d', trim: '#ff3f55', leg: '#262a3d', boot: '#12141e', skin: '#e8b48c', head: 'fedora', tail: 1 },
    duoA: { coat: '#e9dfc8', dark: '#b3a685', trim: '#d63a4a', leg: '#8e8368', boot: '#4a4334', skin: '#e8b48c', head: 'fedora', tail: 1 },
    duoB: { coat: '#a5304a', dark: '#6e1d34', trim: '#ffd35c', leg: '#4c1628', boot: '#230b14', skin: '#e8b48c', head: 'fedora', tail: 1, blade: 1 }
};
const STRIDE = [[8, 0], [4, 0], [-2, 0], [-7, -2], [-3, -5], [4, -4]];
const AIMS = [[1, 0], [.71, -.71], [0, -1], [.71, .71], [0, 1]];
const OX = 28, OY = 46;

function paintBody(r, k, pose, frame, aim) {
    const limb = (x0, y0, x1, y1, t, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) r(OX + x0 + (x1 - x0) * i / n - t / 2, OY + y0 + (y1 - y0) * i / n - t / 2, t, t, c); };
    const at = (x, y, w, h, c) => r(OX + x, OY + y, w, h, c);
    if (pose === 'prone') {
        at(-17, -5, 12, 4, k.leg); at(-19, -5, 4, 4, k.boot);
        at(-7, -8, 13, 7, k.coat); at(-7, -3, 13, 2, k.dark);
        if (k.cape) at(-12, -9, 12, 3, k.dark);
        head(at, k, 7, 15);
        at(9, -7, 13, 3, '#27304a'); at(10, -7, 11, 1, '#93a8c4'); at(8, -5, 4, 3, k.skin);
        return;
    }
    if (pose === 'tuck') {
        at(-7, -19, 13, 13, k.coat); at(-7, -10, 13, 4, k.dark); at(-5, -8, 9, 4, k.leg); at(-6, -5, 4, 3, k.boot); at(2, -5, 4, 3, k.boot);
        if (k.cape) at(-10, -18, 4, 11, k.dark);
        head(at, k, 0, 3);
        return;
    }
    if (pose === 'back' || pose === 'front') {
        // Seen along the corridor: legs lift in turn, the gun points away from or at the camera.
        const l = [0, 2, 4, 0, 0, 0][frame], q = [0, 0, 0, 2, 4, 0][frame], far = pose === 'back';
        if (k.cape) { at(-9, -22, 18, 17, k.cape); at(-9, -8, 18, 3, k.dark); }
        at(-5, -11, 4, 9 - l, k.leg); at(1, -11, 4, 9 - q, k.leg); at(-6, -3 - l, 5, 3, k.boot); at(1, -3 - q, 5, 3, k.boot);
        if (k.tail) at(-6, -13, 12, 6, k.dark);
        at(-6, -22, 12, 11, k.coat); at(-6, -13, 12, 2, k.dark); at(-8, -21, 3, 8, k.dark); at(5, -21, 3, 8, k.dark);
        if (far) at(-1, -21, 2, 8, k.dark); else { at(-1, -21, 2, 8, k.trim); at(-3, -16, 6, 5, '#27304a'); at(-1, -15, 2, 2, '#a9bdd8'); }
        if (far) { at(6, -29, 3, 12, '#27304a'); at(7, -29, 1, 10, '#a9bdd8'); }
        at(-4, -31, 8, 9, k.skin);
        if (k.head === 'dan') { at(-5, -33, 10, 10, '#5b3a22'); at(-1, -36, 2, 3, '#5b3a22'); at(1, -37, 2, 2, '#5b3a22'); at(-3, -22, 6, 1, '#ff4b4b'); }
        else if (k.head === 'spy') { at(-5, -29, 10, 7, '#e8d59a'); at(-7, -31, 14, 2, '#23273a'); at(-5, -36, 10, 5, '#23273a'); at(-5, -33, 10, 2, k.trim); }
        else if (k.head === 'kid') { at(-4, -29, 8, 5, '#39302a'); at(-7, -31, 14, 2, '#f4f8fc'); at(-5, -40, 10, 9, '#f4f8fc'); at(-5, -34, 10, 3, '#2f86d8'); }
        else if (k.head === 'helmet') { at(-6, -34, 12, 5, '#4f7050'); at(-6, -34, 12, 1, '#8fb487'); at(-7, -30, 14, 2, '#395240'); at(-3, -27, 2, 2, '#1a1418'); at(1, -27, 2, 2, '#1a1418'); }
        else { at(-5, -33, 10, 4, '#33262a'); at(-5, -30, 10, 2, '#ff5a4e'); at(-3, -27, 2, 2, '#1a1418'); at(1, -27, 2, 2, '#1a1418'); }
        return;
    }
    const low = pose === 'duck' ? 9 : 0, up = low - (pose === 'run' && frame % 3 === 1 ? 1 : 0);
    let [ax, ay] = AIMS[aim];
    if (k.cape) {
        const w = pose === 'run' ? (frame % 2 ? 2 : 0) : 0, lift = pose === 'jump' ? 5 : 0;
        at(-9, -22 + up, 5, 9, k.cape); at(-11 - w, -15 + up - lift, 6, 9, k.cape); at(-12 - w * 2, -9 + up - lift, 6, 5, k.dark);
    }
    const legs = pose === 'run' ? [STRIDE[(frame + 3) % 6], STRIDE[frame]] : pose === 'jump' ? [[-6, -3], [5, -6]] : pose === 'duck' ? [[-6, 0], [5, 0]] : [[-4, 0], [3, 0]];
    const leg = ([fx, fy], c) => {
        const kx = fx * .5 + (pose === 'duck' ? Math.sign(fx) * 4 : 1.5), ky = -6 + fy * .5;
        limb(0, -11 + low, kx, ky + low * .3, 4, c); limb(kx, ky + low * .3, fx, fy - 3, 4, c);
        at(fx - 2, fy - 3, 6, 3, k.boot);
    };
    leg(legs[0], k.dark === '#b7c8dc' ? k.dark : k.leg);
    if (k.tail) { at(-6, -13 + up, 11, 5 - low / 3, k.dark); at(-8, -11 + up, 4, 5 - low / 3, k.coat); }
    leg(legs[1], k.leg);
    at(-5, -22 + up, 10, 11, k.coat); at(-5, -22 + up, 3, 11, k.dark); at(-5, -13 + up, 10, 2, k.dark);
    at(2, -20 + up, 1, 7, k.trim);
    head(at, k, 0, up);
    const sy = -18 + up, reach = k.long ? 21 : 15;
    if (k.blade) {
        limb(0, sy, ax * 7, sy + ay * 7 + 2, 3, k.dark);
        limb(ax * 8, sy + ay * 8 + 1, ax * 19, sy + ay * 19 - 5, 2, '#e8f4ff'); at(ax * 6, sy + ay * 6 + 1, 3, 3, k.skin);
    } else {
        limb(ax * 3, sy + ay * 3, ax * reach, sy + ay * reach, 4, '#27304a');
        limb(ax * 5, sy + ay * 5 - 1, ax * (reach - 1), sy + ay * (reach - 1) - 1, 1, '#a9bdd8');
        limb(-1, sy + 1, ax * 6, sy + ay * 6 + 2, 3, k.dark); at(ax * 7 - 1, sy + ay * 7, 3, 3, k.skin);
    }
}
function head(at0, k, dx, dy) {
    const at = (x, y, w, h, c) => at0(x + dx, y + dy, w, h, c), t = k.head;
    at(-4, -31, 8, 9, k.skin);
    if (t === 'dan') {
        at(-5, -33, 10, 4, '#5b3a22'); at(-5, -30, 3, 6, '#5b3a22'); at(3, -32, 3, 2, '#5b3a22'); at(-1, -36, 2, 3, '#5b3a22'); at(1, -37, 2, 2, '#5b3a22');
        at(0, -29, 5, 4, '#1d2940'); at(1, -28, 3, 2, '#dff4ff'); at(0, -23, 5, 3, '#ff4b4b'); at(2, -23, 1, 3, '#b32020');
    } else if (t === 'spy' || t === 'fedora') {
        const hat = t === 'spy' ? '#23273a' : k.dark;
        at(-6, -29, 3, 8, t === 'spy' ? '#e8d59a' : '#3a2b28');
        at(-7, -31, 15, 2, hat); at(-4, -36, 9, 5, hat); at(-4, -33, 9, 2, k.trim); at(1, -28, 3, 2, '#141826'); at(-5, -23, 10, 3, k.dark);
    } else if (t === 'kid') {
        at(-7, -31, 15, 2, '#f4f8fc'); at(-4, -40, 9, 9, '#f4f8fc'); at(-4, -40, 2, 9, '#c3d3e4'); at(-4, -34, 9, 3, '#2f86d8'); at(1, -34, 2, 3, '#ffd35c');
        at(1, -29, 4, 4, '#ffd35c'); at(2, -28, 2, 2, '#ffffff'); at(-5, -27, 2, 5, '#39302a');
    } else if (t === 'band') {
        at(-5, -33, 10, 4, '#33262a'); at(-5, -30, 10, 2, '#ff5a4e'); at(-9, -30, 4, 2, '#ff5a4e'); at(-10, -28, 3, 2, '#c93f38'); at(2, -27, 2, 2, '#1a1418');
    } else if (t === 'helmet') {
        at(-5, -34, 11, 5, '#4f7050'); at(-5, -34, 11, 1, '#8fb487'); at(-6, -30, 13, 2, '#395240'); at(2, -27, 2, 2, '#1a1418');
    } else if (t === 'hood') {
        at(-6, -34, 11, 13, '#7c6d49'); at(-5, -35, 8, 2, '#a08f63'); at(0, -30, 5, 6, k.skin); at(1, -29, 5, 3, '#1d2940'); at(3, -29, 2, 2, '#ff6a5a');
    } else if (t === 'gas') {
        at(-5, -34, 10, 6, '#7a5a34'); at(-1, -30, 6, 7, '#40362e'); at(1, -29, 4, 3, '#9bf0c0'); at(3, -25, 4, 4, '#6b5c4e');
    } else if (t === 'visor') {
        at(-6, -35, 12, 13, '#55688c'); at(-6, -35, 12, 2, '#93a8cc'); at(0, -30, 6, 3, '#ff5d5d'); at(-6, -25, 12, 3, '#3b4863');
    } else if (t === 'ninja') {
        at(-5, -34, 10, 12, '#3c325c'); at(-5, -31, 10, 2, k.trim); at(-10, -31, 5, 2, k.trim); at(-12, -29, 4, 2, k.trim); at(0, -28, 5, 2, k.skin); at(2, -28, 2, 2, '#ffffff');
    }
}
function body(look, pose, frame = 0, aim = 0) {
    return sprite(['body', look, pose, frame, aim].join(), 56, 56, r => paintBody(r, LOOKS[look], pose, frame, aim));
}
function put(ctx, spr, x, y, face, flash, ox = OX, oy = OY) {
    const img = flash ? whiteOf(spr) : spr;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, -ox, -oy);
    ctx.restore();
}
const aimIndex = (a, face) => { const v = Math.atan2(Math.sin(a), Math.abs(Math.cos(a)) * (Math.cos(a) * face < -.3 ? -1 : 1)); return v < -1.2 ? 2 : v < -.35 ? 1 : v > 1.2 ? 4 : v > .35 ? 3 : 0; };
function portrait(id, look) {
    const c = document.getElementById(id), spr = body(look, 'stand');
    c.width = 34; c.height = 46;
    c.getContext('2d').drawImage(spr, -11, -2);
}

/* ---------- Scenery ---------- */
const THEMES = {
    forest: { sky: ['#06202b','#24515a','#bb5540','#ef813f','#ffbd62'], orb: '#fff2b5', hills: ['#853b30','#373e3a','#173337','#061b21'], lit: '#ffbd62', shape: 'trees', ground: ['#2d2a35','#1d1a26','#4d9444','#bafb85'], ledge: ['#6b4a34','#a87a4c'], water: ['#163f7a','#5cb6f0'], air: 'motes', mote: '#ffd985' },
    river: { sky: ['#13132e','#252457','#3b4282','#5674bd','#84c9de'], orb: '#effcfc', hills: ['#3f6096','#29386f','#202547','#0f162f'], lit: '#84c9de', shape: 'bridge', ground: ['#3a3150','#282138','#7b5f95','#c9a6e8'], ledge: ['#5a4a72','#a58ac4'], water: ['#15386e','#6cc6f4'], air: 'rain', mote: '#b8c9fd' },
    cliff: { sky: ['#0c1f33','#1d4a5e','#3b8a86','#8ccfa4','#e6f2b0'], orb: '#fdffe0', hills: ['#4b8f86','#2f6468','#1d4450','#0d2632'], lit: '#e6f2b0', shape: 'peaks', ground: ['#40525c','#2a3840','#6f8d7e','#c6e8b4'], ledge: ['#53656c','#a9c9ae'], water: ['#1b5a7a','#a9ecff'], air: 'motes', mote: '#e8fff2' },
    rail: { sky: ['#0b0a22','#1c1645','#3f2468','#7a3680','#d9628a'], orb: '#ffe3ec', hills: ['#4a2a6a','#2c1d4e','#1a1336','#0b0a1c'], lit: '#ffcf6a', shape: 'city', ground: ['#59405c','#3c2b43','#8a6a8e','#ffc7dc'], ledge: ['#3f5a7a','#8fbbe0'], water: ['#0b0a1c','#000'], air: 'streaks', mote: '#ffd6e6' },
    snow: { sky: ['#14264a','#2c4f80','#5c8cbc','#a4c8e4','#e8f4fc'], orb: '#ffffff', hills: ['#8fb2d4','#5f86b0','#3c5c86','#1f3557'], lit: '#ffe9a8', shape: 'pines', ground: ['#5d7ca4','#41597c','#e9f5ff','#ffffff'], ledge: ['#7da3c8','#f2faff'], water: ['#16304f','#8fc6ee'], air: 'snow', mote: '#ffffff' },
    factory: { sky: ['#1a0f14','#3a1c1e','#6e2f22','#b4522a','#f0934a'], orb: '#ffdca0', hills: ['#6a3226','#43241f','#2a181a','#140c10'], lit: '#ffb347', shape: 'stacks', ground: ['#4a4650','#322f3a','#8b8592','#ffb347'], ledge: ['#5b5866','#c9c2b4'], water: ['#7a1f10','#ff8a2a'], air: 'motes', mote: '#ff9d4a' },
    shaft: { sky: ['#07141c','#0c222c','#123440','#1a4752','#235a62'], orb: null, hills: ['#143a44','#0f2c36','#0b2029','#06121a'], lit: '#7be8d4', shape: 'none', ground: ['#3d5560','#283a43','#7ea6ac','#b9fff0'], ledge: ['#3f6470','#8fe0d4'], water: ['#06121a','#000'], air: 'none' },
    fort: { sky: ['#190f2c','#382041','#802643','#c93e42','#ee713a'], orb: '#ffbc4a', hills: ['#792744','#421c38','#321831','#160f22'], lit: '#ffb750', shape: 'fort', ground: ['#4b2c3a','#321d2a','#94506a','#ffc366'], ledge: ['#5e3648','#d98a6a'], water: ['#4a0f1c','#ff5a3a'], air: 'motes', mote: '#ff9a6a' }
};

function buildBackdrop(name) {
    const t = THEMES[name], layers = [];
    let seed = 622 + name.length * 77 + name.charCodeAt(0);
    const rand = n => { seed = (1664525 * seed + 1013904223) >>> 0; return Math.floor(seed * n / 4294967296); };
    const layer = paint => layers.push(sprite('back,' + name + layers.length, W, H, paint, null));
    layer(r => {
        t.sky.forEach((c, j) => {
            const y = [0, 40, 74, 104, 134][j];
            r(0, y, W, H - y, c);
            if (j) for (let k = 0; k < W; k += 2) { r(k, y - 2 - rand(6), 2, 1, c); r(k, y + rand(5), 2, 1, t.sky[j - 1]); }
        });
        for (let i = 0; i < 60; i++) r(rand(W), rand(70), 1, 1, '#ffffff88');
        if (t.orb) for (let j = -34; j <= 34; j++) { const w = Math.round(Math.sqrt(34 * 34 - j * j)); if (j < 9 || j % 6 > 0) r(352 - w, 88 + j, w * 2, 1, t.orb); }
        for (let i = 0; i < 15; i++) { const x = rand(470), y = 52 + rand(74), w = rand(54); r(x, y, w + 24, 2, t.sky[2]); r(x + 10, y - 3, w, 3, t.sky[2]); r(x + 7, y + 2, w + 6, 1, t.sky[4]); }
    });
    for (let i = 0; i < 3; i++) layer(r => {
        const color = t.hills[i], shade = t.hills[i + 1], base = 118 + i * 32;
        for (let x = 0; x < W; x += 2) {
            const k = x * Math.PI / 240, peak = t.shape === 'peaks' || t.shape === 'pines';
            const y = base + (peak ? 34 * Math.abs(Math.sin(k * (2 + i) + i)) : 15 * Math.sin(k * 4 + i) + 8 * Math.cos(k * 10)) + 7 * Math.cos(k * 6 + i) + rand(3);
            r(x, y, 2, H, color);
            if (t.shape === 'pines' && i < 2) r(x, y, 2, 5 + rand(5), i ? '#c4dcf0' : '#dfeefa');
        }
        const n = { trees: 38, pines: 24 }[t.shape];
        if (n && i) for (let k = 0; k < n; k++) {
            const x = rand(W), y = base + 6 + (i - 1) * 6 - rand(46);
            r(x - 2, y, 4, 110, shade);
            for (let j = 0; j < 23; j++) { const w = Math.floor(j * .53 + j % 6); r(x - w, y + j * 3, w * 2 + 1, 3, shade); if (t.shape === 'pines' && j % 6 === 0) r(x - w, y + j * 3, w * 2 + 1, 1, '#cfe4f5'); else if (j % 4 === 1) r(x + w - 3, y + j * 3, 4, 2, color); }
        }
        if (t.shape === 'city' || (t.shape === 'fort' && i) || (t.shape === 'stacks' && i)) for (let x = 6; x < W - 30; x += 40 + rand(18)) {
            const tall = t.shape === 'city' ? 40 + rand(70) : 30 + rand(60), y = base + 26 - tall, w = 22 + rand(16);
            r(x, y, w, 200, shade);
            if (t.shape === 'stacks') { r(x + 4, y - 34, 9, 36, shade); r(x + 3, y - 34, 11, 3, color); r(x + 5, y - 40 - rand(8), 8, 6, t.sky[2]); }
            if (t.shape === 'fort') { r(x + 4, y - 16, w - 8, 16, shade); r(x + w / 2 - 1, y - 36, 3, 24, shade); r(x + w / 2 - 1, y - 38, 3, 3, '#ff6852'); }
            for (let k = 0; k < 9; k++) r(x + 3 + rand(w - 7), y + 5 + rand(tall + 10), 2, 3, t.lit);
        }
        if (t.shape === 'bridge' && i === 1) {
            for (let x = 0; x < W; x += 2) r(x, 128 + 26 * Math.abs(Math.sin(x * Math.PI / 160)), 2, 2, shade);
            for (const x of [0, 160, 320]) { r(x + 76, 92, 8, 110, shade); r(x + 72, 88, 16, 5, shade); r(x + 78, 82, 4, 4, '#ff6457'); }
            r(0, 160, W, 5, shade); for (let x = 0; x < W; x += 10) r(x, 134, 1, 28, shade);
        }
        if (['forest', 'fort'].includes(name) && i === 1) {
            for (let j = 0; j < 110; j++) { const w = Math.floor(j * .15); r(92 - w, j + 54, 3, 1, shade); r(92 + w, j + 54, 3, 1, shade); if (j % 14 === 0) r(87 - w, j + 54, w * 2 + 12, 3, shade); }
            r(91, 46, 3, 10, shade); r(91, 42, 4, 4, '#ff6457');
        }
    });
    return layers;
}
function drawBackdrop(ctx, name, x, t) {
    const back = drawBackdrop[name] ||= buildBackdrop(name), th = THEMES[name];
    ctx.drawImage(back[0], 0, 0);
    [.08, .21, .48].forEach((v, i) => {
        const at = -(Math.floor(x * v) % W);
        ctx.drawImage(back[i + 1], at, 0); ctx.drawImage(back[i + 1], at + W, 0);
    });
    if (stillMotion.matches || th.air === 'none') return;
    ctx.fillStyle = th.mote;
    for (let i = 1; i < 40; i++) {
        if (th.air === 'rain') { const rx = (i * 47 + 9600 - x * .5 - t * 2.4) % W, ry = (i * 61 + t * 7) % H; ctx.fillRect(rx | 0, ry | 0, 1, 7); }
        else if (th.air === 'snow') { const sx = (i * 47 + 9600 - x * .4 - t * .7 + Math.sin(t / 40 + i) * 12) % W, sy = (i * 61 + t * (.6 + i % 3 * .3)) % H; ctx.fillRect(sx | 0, sy | 0, 1 + i % 2, 1 + i % 2); }
        else if (th.air === 'streaks') { if (i > 16) break; const sx = (i * 97 + 96000 - t * (9 + i % 4 * 2)) % (W + 80) - 60; ctx.globalAlpha = .35; ctx.fillRect(sx | 0, (i * 37) % 170 + 20, 34, 1); ctx.globalAlpha = 1; }
        else ctx.fillRect((i * 47 + 9600 - x * .3 - t * .32) % W | 0, (i * 19 + 104 - Math.sin(t / 48 + i) * 7) % 240 | 0, i % 2 + 1, 1);
    }
}

function groundTile(name) {
    const [base, dark, top, rim] = THEMES[name].ground;
    return sprite('tile,' + name, 64, 90, r => {
        r(0, 0, 64, 90, base);
        const stone = ['forest', 'cliff', 'snow'].includes(name);
        if (stone) for (let i = 0; i < 34; i++) { const x = i * 37 % 60, y = 10 + i * 23 % 76, w = 4 + i % 4 * 3; r(x, y, w, 3, dark); r(x, y - 1, w - 2, 1, '#ffffff1c'); }
        else for (let y = 8; y < 90; y += 20) for (let x = 0; x < 64; x += 32) {
            r(x + 1, y, 30, 18, dark); r(x + 3, y + 2, 26, 14, base); r(x + 3, y + 2, 26, 1, '#ffffff22');
            r(x + 4, y + 13, 2, 2, dark); r(x + 26, y + 13, 2, 2, dark);
        }
        r(0, 50, 64, 40, '#00000038'); r(0, 70, 64, 20, '#00000038');
        r(0, 0, 64, 6, top); r(0, 0, 64, 1, rim); r(0, 6, 64, 2, dark);
        if (stone) for (let x = 0; x < 64; x += 7) r(x, 6, 3 + x % 3, 1 + x * 5 % 4, top);
        if (name === 'factory') for (let x = 0; x < 64; x += 16) { r(x, 2, 8, 4, '#2a2730'); }
    }, null);
}
function drawSolid(ctx, s, name, cx, cy) {
    const x = Math.round(s.x - cx), y = Math.round(s.y - cy);
    if (x > W || x + s.w < 0 || y > H || y + s.h < 0) return;
    const from = Math.max(0, x), to = Math.min(W, x + s.w), wall = s.y < -50;
    if (name === 'rail' && s.y >= 200) {
        ctx.fillStyle = '#2c2038'; ctx.fillRect(x, y, s.w, 44);
        ctx.fillStyle = '#7a4a62'; ctx.fillRect(x, y, s.w, 5); ctx.fillStyle = '#ffc7dc'; ctx.fillRect(x, y, s.w, 1);
        ctx.fillStyle = '#4c3150'; ctx.fillRect(x, y + 8, s.w, 28); ctx.fillStyle = '#d9628a'; ctx.fillRect(x, y + 32, s.w, 2);
        for (let k = 12; k < s.w - 26; k += 34) { ctx.fillStyle = '#1a1230'; ctx.fillRect(x + k, y + 12, 20, 14); ctx.fillStyle = (k * 7 + s.x) % 5 < 2 ? '#3a2a50' : '#ffd98a'; ctx.fillRect(x + k + 1, y + 13, 18, 12); }
        for (let k = 22; k < s.w; k += 90) for (const d of [0, 24]) { ctx.fillStyle = '#0c0a18'; ctx.fillRect(x + k + d - 7, y + 44, 14, 12); ctx.fillStyle = '#8a7a9a'; ctx.fillRect(x + k + d - 2, y + 48 + (G.tick >> 1) % 3, 4, 3); }
        return;
    }
    const tile = groundTile(name), off = ((s.x % 64) + 64) % 64;
    ctx.save();
    const end = Math.min(H, y + s.h);
    ctx.beginPath(); ctx.rect(from, Math.max(0, y), to - from, end - Math.max(0, y)); ctx.clip();
    for (let k = x - off; k < to; k += 64) for (let j = wall ? 0 : y; j < end; j += 82) ctx.drawImage(tile, 0, j === y ? 0 : 8, 64, 82, k, j, 64, 82);
    ctx.restore();
    ctx.fillStyle = INK; ctx.fillRect(x, y, 2, end - y); ctx.fillRect(x + s.w - 2, y, 2, end - y);
    ctx.fillStyle = THEMES[name].ground[3]; ctx.fillRect(x, y, 1, 5); ctx.fillRect(x + s.w - 1, y, 1, 5);
}
function drawLedge(ctx, p, name, cx, cy) {
    const [c, rim] = THEMES[name].ledge, sunk = p.off ? (200 - p.off) ** 2 * .06 : 0;
    const x = Math.round(p.x - cx) + (p.t && !p.off ? (G.tick >> 1) % 2 : 0), y = Math.round(p.y - cy + sunk);
    if (x > W || x + p.w < 0 || y > H || y < -14 || (p.off && p.off < 40 && G.tick % 6 < 3)) return;
    if (p.off && sunk > 200) { if (p.off < 50) { ctx.globalAlpha = .3; ctx.fillStyle = c; ctx.fillRect(x, Math.round(p.y - cy), p.w, 8); ctx.globalAlpha = 1; } return; }
    ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, p.w + 2, 12);
    ctx.fillStyle = c; ctx.fillRect(x, y, p.w, 10);
    ctx.fillStyle = rim; ctx.fillRect(x, y, p.w, 2);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x, y + 7, p.w, 3);
    for (let k = 9; k < p.w - 3; k += p.fall ? 10 : 16) ctx.fillRect(x + k, y + 2, p.fall ? 2 : 1, 8);
    if (p.mv) { ctx.fillStyle = G.tick % 30 < 15 ? '#ffd35c' : '#ff7d5e'; ctx.fillRect(x + 3, y + 4, 4, 3); ctx.fillRect(x + p.w - 7, y + 4, 4, 3); }
    if (p.w > 400) return;
    ctx.fillStyle = INK; ctx.fillRect(x + 5, y + 11, 3, 4); ctx.fillRect(x + p.w - 8, y + 11, 3, 4);
}
// Small background dressing on the open ground, seeded by position.
function drawProps(ctx, name, cx) {
    const kind = { forest: 'bush', river: 'post', snow: 'pine', factory: 'pipe', fort: 'lamp' }[name];
    if (!kind) return;
    for (let i = Math.floor((cx - 40) / 74); i * 74 < cx + W + 40; i++) {
        const n = (i * 7919 + 13) % 11, wx = i * 74 + n * 4, y = groundAt(wx);
        if (y === null || n < 3 || y !== groundAt(wx + 16) || y !== groundAt(wx - 12)) continue;
        const spr = sprite('prop,' + kind + n % 3, 48, 64, r => {
            const v = n % 3;
            if (kind === 'bush') { r(8, 50, 32, 14, '#24523c'); r(12, 44, 22, 10, '#2f6b48'); r(16, 41, 10, 5, '#478a55'); if (v) { r(22, 10, 5, 52, '#33261f'); r(8, 6, 32, 14, '#1f4a38'); r(14, 0, 20, 10, '#2f6b48'); } }
            if (kind === 'post') { r(21, 40, 6, 24, '#4c4166'); r(19, 38, 10, 4, '#8a74ac'); if (v) { r(22, 14, 3, 26, '#4c4166'); r(16, 10, 15, 5, '#6a5a8a'); r(18, 15, 11, 2, '#ffe9a8'); } }
            if (kind === 'pine') { r(22, 52, 5, 12, '#3a3040'); for (let k = 0; k < 9; k++) { r(24 - k * 1.6 - k % 3, 14 + k * 5 - v * 3, k * 3.2 + 2 + k % 3 * 2, 5, '#31577a'); r(24 - k * 1.6 - k % 3, 14 + k * 5 - v * 3, k * 3.2 + 2, 1, '#e4f2ff'); } }
            if (kind === 'pipe') { r(18, 20 + v * 8, 10, 44, '#5a5460'); r(20, 20 + v * 8, 2, 44, '#8f8896'); r(15, 30 + v * 8, 16, 5, '#77707e'); r(28, 24 + v * 8, 14, 7, '#5a5460'); }
            if (kind === 'lamp') { r(22, 18, 4, 46, '#573045'); r(16, 12, 16, 8, '#7c4560'); r(18, 20, 12, 3, '#ffd27a'); if (v) { r(10, 54, 12, 10, '#6b3a4e'); r(11, 55, 10, 2, '#a86a7c'); } }
        });
        ctx.globalAlpha = .8; ctx.drawImage(spr, Math.round(wx - cx) - 24, y - 64); ctx.globalAlpha = 1;
    }
}

/* ---------- Effects ---------- */
function disc(ctx, x, y, r, c) {
    ctx.fillStyle = c;
    for (let j = -Math.round(r); j <= r; j += 2) { const w = Math.sqrt(Math.max(0, r * r - j * j)); ctx.fillRect(Math.round(x - w), Math.round(y + j), Math.round(w * 2), 2); }
}
function drawParts(ctx, cx, cy) {
    for (const p of G.parts) {
        const x = Math.round(p.x - cx), y = Math.round(p.y - cy);
        if (p.k !== 'boom') { ctx.fillStyle = p.c; const s = p.life > 9 ? 2 : 1; ctx.fillRect(x, y, s, s); continue; }
        const k = p.t / p.life, r = p.r * (.45 + .55 * Math.sqrt(k));
        if (k < .25) { disc(ctx, x, y, r, '#fff7d6'); continue; }
        if (k < .6) { disc(ctx, x, y, r, '#ff8a3c'); disc(ctx, x, y - 1, r * .68, '#ffd35c'); disc(ctx, x, y - 2, r * .3, '#fff7d6'); continue; }
        ctx.globalAlpha = 1 - (k - .6) * 2.2; disc(ctx, x, y - 3, r, '#5c4a58'); disc(ctx, x + 2, y - 5, r * .55, '#8d6f74'); ctx.globalAlpha = 1;
    }
    ctx.font = '14px VT323, monospace';
    for (const p of G.pops) { ctx.fillStyle = INK; ctx.fillText(p.txt, Math.round(p.x - cx) - 9, Math.round(p.y - cy) + 1); ctx.fillStyle = p.t > 14 ? '#ffdc65' : '#b9964a'; ctx.fillText(p.txt, Math.round(p.x - cx) - 10, Math.round(p.y - cy)); }
}
const SHOT_INK = { N: ['#ffd35c', 5, 3], M: ['#ffe98a', 7, 3], S: ['#ff8c42', 5, 5], L: ['#57d9ff', 15, 3], R: ['#ff6a4a', 8, 5] };
function drawShot(ctx, s, x, y) {
    const [c, w, h] = SHOT_INK[s.k], a = Math.atan2(s.vy || 0, s.vx || 0);
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(a);
    ctx.globalAlpha = .3; ctx.fillStyle = c; ctx.fillRect(-w / 2 - 4, -h / 2 - 1, w + 4, h + 2); ctx.globalAlpha = 1;
    ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#fff'; ctx.fillRect(0, -h / 2 + 1, w / 2 - 1, Math.max(1, h - 2));
    ctx.restore();
    if (s.k === 'R' && G.tick % 2 === 0) G.parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 10, c: '#c9b7a8' });
}
function drawFoeShot(ctx, s, cx, cy) {
    const x = Math.round(s.x - cx), y = Math.round(s.y - cy), b = (px, py, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + px, y + py, w, h); };
    if (s.k === 'b') { b(-4, -3, 8, 6, INK); b(-3, -4, 6, 8, INK); b(-3, -3, 6, 6, '#ff4f5e'); b(-1, -2, 3, 3, '#ffe9d6'); }
    else if (s.k === 'n') { b(-3, -4, 7, 8, INK); b(-2, -3, 5, 6, '#7fa35a'); b(-1, -5, 3, 2, '#d8d2b0'); if (G.tick % 8 < 4) b(0, -2, 2, 2, '#ff4f5e'); }
    else if (s.k === 'h') { disc(ctx, x, y, 6, INK); disc(ctx, x, y, 4, '#ff9a4a'); b(-2, -3, 3, 3, '#fff0c0'); }
    else if (s.k === 'k') { disc(ctx, x, y, 8, INK); disc(ctx, x, y, 6, '#8296a0'); b(-3, -4, 4, 3, '#c4d6d8'); }
    else if (s.k === 'w') { for (let i = 0; i < 3; i++) { const h = 14 - i * 4; b(-Math.sign(s.vx) * i * 5 - 2, -h, 5, h, i ? '#ff9a4a' : '#fff0c0'); } }
    else if (s.k === 'm') { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(s.vy, s.vx)); ctx.fillStyle = INK; ctx.fillRect(-7, -4, 14, 8); ctx.fillStyle = '#e8edf4'; ctx.fillRect(-5, -2, 9, 4); ctx.fillStyle = '#ff4f5e'; ctx.fillRect(3, -2, 3, 4); ctx.fillStyle = '#ffd35c'; ctx.fillRect(-9, -1, 3, 2); ctx.restore(); }
}
function drawWarns(ctx, cx, cy) {
    const on = G.tick % 8 < 5;
    for (const w of G.warns) {
        const hot = w.t < 16;
        ctx.fillStyle = hot ? '#fff1ab' : '#ff7a5c';
        if (w.k === 'line') { for (const a of w.as) for (let j = 12; j < 420; j += 10) if (on || hot) ctx.fillRect(Math.round(w.x - cx + Math.cos(a) * j), Math.round(w.y - cy + Math.sin(a) * j), 2, 2); }
        else if (w.k === 'col') for (const x of w.xs) { ctx.globalAlpha = hot ? .34 : .18; ctx.fillRect(Math.round(x - cx - w.w / 2), 0, w.w, H); ctx.globalAlpha = 1; if (on) { ctx.fillRect(Math.round(x - cx) - 5, 24, 10, 3); ctx.fillRect(Math.round(x - cx) - 3, 27, 6, 3); ctx.fillRect(Math.round(x - cx) - 1, 30, 2, 3); } }
        else if (w.k === 'box') { ctx.globalAlpha = on ? .32 : .16; ctx.fillRect(Math.round(w.x - cx), Math.round(w.y - cy), w.w, w.h); ctx.globalAlpha = 1; for (let i = 0; i < w.w; i += 12) { ctx.fillRect(Math.round(w.x - cx + i), Math.round(w.y - cy), 7, 1); ctx.fillRect(Math.round(w.x - cx + i), Math.round(w.y - cy + w.h) - 1, 7, 1); } }
        else if (w.k === 'spot') { const x = Math.round(w.x - cx), y = Math.round(w.y - cy); ctx.fillRect(x - 14, y - 2, 8, 2); ctx.fillRect(x + 6, y - 2, 8, 2); if (on) { ctx.fillRect(x - 1, y - 9, 3, 5); ctx.fillRect(x - 1, y - 3, 3, 2); } }
    }
    for (const b of G.beams) {
        const x = Math.round(b.x - cx), y = Math.round(b.y - cy);
        if (b.k === 'press') { ctx.fillStyle = INK; ctx.fillRect(x, y, b.w, b.h); ctx.fillStyle = '#8b8592'; ctx.fillRect(x + 6, y, b.w - 12, b.h - 18); ctx.fillStyle = '#d6cfc0'; ctx.fillRect(x + 8, y, 3, b.h - 18); ctx.fillStyle = '#5b5866'; ctx.fillRect(x + 1, y + b.h - 20, b.w - 2, 19); for (let i = 2; i < b.w - 6; i += 10) { ctx.fillStyle = '#ffd35c'; ctx.fillRect(x + i, y + b.h - 7, 6, 5); } }
        else if (b.k === 'jet') for (let i = 0; i < b.w; i += 8) { const h = Math.round(b.h + 1 + 5 * Math.sin(i * 1.9 + G.tick * .7)); ctx.fillStyle = '#ff6a2a'; ctx.fillRect(x + i, y + b.h - h, 8, h); ctx.fillStyle = '#ffe08a'; ctx.fillRect(x + i + 2, y + b.h - h * .6, 4, h * .6); }
        else { ctx.fillStyle = '#ff5d7a88'; ctx.fillRect(x, y, b.w, b.h); ctx.fillStyle = '#ffd0d8'; ctx.fillRect(x + 6 + G.tick % 3, y, b.w - 14, b.h); ctx.fillStyle = '#fff'; ctx.fillRect(x + 16, y, b.w - 32, b.h); }
    }
}
function drawHazard(ctx, h, cx) {
    if (h.k === 'rocks') return;
    const x = Math.round(h.x - cx), phase = hazardPhase(h);
    if (x < -60 || x > W + 60) return;
    const c = (px, y, w, bh, color) => { ctx.fillStyle = color; ctx.fillRect(x + px, Math.round(y), w, bh); };
    if (h.k === 'jet') {
        c(-12, h.y - 4, 24, 5, INK); c(-10, h.y - 3, 20, 3, phase === 1 && G.tick % 8 < 4 ? '#ffd35c' : '#8b8592');
        if (phase === 1) for (let i = 0; i < 3; i++) c(-6 + i * 5, h.y - 8 - (G.tick * 2 + i * 9) % 14, 2, 4, '#ffb347');
        if (phase === 2) for (let i = 0; i < 3; i++) { const k = h.h - (G.tick * 3 + i * 7) % 12; c(-9 + i * 3, h.y - k, 18 - i * 6, k, ['#ff5a2a', '#ffa03c', '#fff0b0'][i]); }
    } else {
        const k = (G.tick + (h.ph || 0)) % (h.on + h.off) - h.off, drop = phase === 2 ? 1 : phase === 1 ? .04 + (G.tick % 6 < 3 ? .02 : 0) : clamp(1 - (k + h.off) / 40, 0, 1);
        const y = 22 + (h.y - 22) * drop;
        c(-h.w / 2 + 14, 0, h.w - 28, y - 16, '#6d6878'); c(-h.w / 2 + 16, 0, 3, y - 16, '#b9b3c2');
        c(-h.w / 2, y - 20, h.w, 20, INK); c(-h.w / 2 + 1, y - 19, h.w - 2, 18, '#5b5866');
        for (let i = 3; i < h.w - 6; i += 12) c(-h.w / 2 + i, y - 7, 7, 5, phase === 1 && G.tick % 8 < 4 ? '#ff5d5d' : '#ffd35c');
        if (phase === 1) { ctx.globalAlpha = .2; c(-h.w / 2, y, h.w, h.y - y, '#ff7a5c'); ctx.globalAlpha = 1; }
    }
}
