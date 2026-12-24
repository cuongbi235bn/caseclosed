// Draws the current state. Nothing in this file changes how the game plays.
let view, pen;
const PLAYER_AIM = ([x, y]) => y < 0 ? (x ? 1 : 2) : y > 0 ? (x ? 3 : 4) : 0;

function draw() {
    view ||= document.getElementById('view');
    pen ||= view.getContext('2d');
    pen.imageSmoothingEnabled = false;
    if (G.stage.kind === 'base') return drawCorridor(pen);
    const ctx = pen, still = stillMotion.matches, sh = still ? 0 : G.shake * 5;
    G.shake = G.shake < .05 ? 0 : G.shake * .88;
    const cx = Math.round(G.cam.x + (Math.random() - .5) * sh), cy = Math.round(G.cam.y + (Math.random() - .5) * sh);
    const name = G.stage.theme, kind = G.stage.kind;
    const drift = name === 'rail' ? G.tick * 5 : 0;
    drawBackdrop(ctx, name, G.cam.x + drift, G.tick);
    if (kind === 'climb') drawFalls(ctx, cy);
    if (kind === 'lift') drawShaft(ctx);
    if (kind === 'side') drawProps(ctx, name, cx);
    if (kind === 'side') drawDeep(ctx, name, 1);
    for (const h of G.hazards) if (h.k === 'press') drawHazard(ctx, h, cx);
    for (const s of G.solids) drawSolid(ctx, s, name, cx, cy);
    for (const p of G.plats) if (kind !== 'climb' || p.w < 400) drawLedge(ctx, p, name, cx, cy); else drawSolid(ctx, { x: 0, y: p.y, w: W, h: 44 }, name, cx, cy);
    for (const h of G.hazards) if (h.k !== 'press') drawHazard(ctx, h, cx);
    drawPickups(ctx, cx, cy);
    if (G.boss) DRAW_BOSS[G.boss.type]?.(ctx, G.boss, cx, cy);
    for (const f of G.foes) drawFoe(ctx, f, cx, cy);
    if (G.decoy) { ctx.globalAlpha = .3 + .25 * (G.tick % 8 < 4); put(ctx, body('SieuTrom', 'stand'), G.decoy.x - cx, G.decoy.y - cy, G.decoy.face); ctx.globalAlpha = 1; }
    for (const p of G.players) drawPlayer(ctx, p, cx, cy);
    if (G.stage.below === 'water') drawDeep(ctx, name, .55);
    drawWarns(ctx, cx, cy);
    for (const s of G.shots) drawShot(ctx, s, s.x - cx, s.y - cy);
    for (const s of G.foeShots) drawFoeShot(ctx, s, cx, cy);
    drawParts(ctx, cx, cy);
    if (kind === 'side' && !G.boss && G.state === 'play' && G.idle > 150 && G.tick % 40 < 24) { ctx.font = '22px VT323, monospace'; ctx.fillStyle = INK; ctx.fillText('►►', 445, 131); ctx.fillStyle = '#ffdc65'; ctx.fillText('►►', 444, 130); }
}

// Water, lava or fog at the bottom of the screen.
function drawDeep(ctx, name, alpha) {
    const [c, rim] = THEMES[name].water, y0 = G.stage.below === 'water' ? WATER : 258;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = c; ctx.fillRect(0, y0, W, H - y0);
    ctx.fillStyle = rim;
    for (let x = 0; x < W; x += 6) { const wx = x + Math.floor(G.cam.x) - Math.floor(G.cam.x) % 6 + 0; ctx.fillRect(x, y0 + Math.round(Math.sin(wx / 19 + G.tick / 14)), 6, 1); }
    for (let i = 0; i < 26; i++) ctx.fillRect(((i * 53 - G.cam.x * .9 + G.tick * .3) % W + W) % W | 0, y0 + 5 + i % 4 * 4, 7, 1);
    ctx.globalAlpha = 1;
}
function drawFalls(ctx, cy) {
    ctx.fillStyle = '#7fd0e033'; ctx.fillRect(196, 0, 92, H);
    ctx.fillStyle = '#c9f4ff44'; ctx.fillRect(204, 0, 10, H); ctx.fillRect(262, 0, 14, H);
    ctx.fillStyle = '#eaffff88';
    for (let i = 0; i < 34; i++) ctx.fillRect(198 + (i * 29) % 88, ((i * 47 + G.tick * (4 + i % 3) - cy) % 300 + 300) % 300 - 20, 1 + i % 2, 12 + i % 4 * 5);
    // Rock walls on both sides scroll with the climb.
    const tile = groundTile('cliff');
    for (let y = -(((cy % 82) + 82) % 82); y < H; y += 82) for (const x of [-44, 460]) ctx.drawImage(tile, 0, 8, 64, 82, x, y, 64, 82);
    ctx.fillStyle = INK; ctx.fillRect(20, 0, 2, H); ctx.fillRect(458, 0, 2, H);
}
function drawShaft(ctx) {
    const y0 = stillMotion.matches || G.boss ? 0 : G.tick * 3;
    for (let k = -1; k < 5; k++) {
        const y = k * 68 + y0 % 68;
        ctx.fillStyle = '#0e2c37'; ctx.fillRect(24, y, 432, 14); ctx.fillStyle = '#1d4a56'; ctx.fillRect(24, y, 432, 2);
        ctx.fillStyle = '#12343f'; for (let x = 60; x < 440; x += 72) ctx.fillRect(x, y + 14, 6, 54);
        ctx.fillStyle = (Math.floor(y0 / 68) - k) % 3 ? '#2a6a74' : '#ffd98a'; ctx.fillRect(106, y + 24, 30, 5); ctx.fillRect(346, y + 24, 30, 5);
    }
    for (const x of [14, 456]) { ctx.fillStyle = INK; ctx.fillRect(x - 2, 0, 14, H); ctx.fillStyle = '#4f7a86'; ctx.fillRect(x, 0, 10, H); ctx.fillStyle = '#8fe0d4'; for (let k = -1; k < 14; k++) ctx.fillRect(x + 2, k * 22 + y0 % 22, 6, 3); }
}
function drawPickups(ctx, cx, cy) {
    const tag = (x, y, t) => { const c = SHOT_INK[t][0]; ctx.fillStyle = INK; ctx.fillRect(x - 8, y - 14, 16, 14); ctx.fillStyle = c; ctx.fillRect(x - 7, y - 13, 14, 12); ctx.fillStyle = INK; ctx.font = '16px VT323, monospace'; ctx.fillText(t, x - 3, y - 3); };
    for (const p of G.pods) if (p.on) {
        const x = Math.round(p.x - cx), y = Math.round(p.y - cy);
        ctx.fillStyle = INK; ctx.fillRect(x - 11, y - 7, 22, 14); ctx.fillStyle = '#e8edf4'; ctx.fillRect(x - 10, y - 6, 20, 12);
        ctx.fillStyle = '#d63a4a'; ctx.fillRect(x - 10, y - 1, 20, 3); ctx.fillStyle = SHOT_INK[p.type][0]; ctx.fillRect(x - 4, y - 5, 8, 10);
        ctx.fillStyle = INK; ctx.font = '14px VT323, monospace'; ctx.fillText(p.type, x - 2, y + 4);
        ctx.fillStyle = '#9fb4cc'; const f = G.tick % 6 < 3 ? 7 : 4; ctx.fillRect(x - 14 - f / 2, y - 9, f + 4, 2); ctx.fillRect(x + 10 - f / 2, y - 9, f + 4, 2);
        if (G.tick % 4 < 2) { ctx.fillStyle = '#ffb347'; ctx.fillRect(x + 11, y - 1, 5, 2); }
    }
    for (const d of G.drops) if (d.t < 720 || d.t % 10 < 5) tag(Math.round(d.x - cx), Math.round(d.y - cy - (d.down ? Math.abs(Math.sin(d.t / 16)) * 3 : 0)), d.type);
    const heart = sprite('heart', 18, 16, r => { r(3, 2, 5, 3, '#ff5d7d'); r(10, 2, 5, 3, '#ff5d7d'); r(2, 4, 14, 4, '#ff5d7d'); r(4, 8, 10, 3, '#e23f62'); r(6, 11, 6, 2, '#e23f62'); r(8, 13, 2, 1, '#e23f62'); r(4, 4, 3, 2, '#ffd0da'); });
    for (const h of G.hearts) ctx.drawImage(heart, Math.round(h.x - cx) - 9, Math.round(h.y - cy - 14 + Math.sin(G.tick / 16) * 2));
}

function drawPlayer(ctx, p, cx, cy) {
    if (p.out) return;
    const x = p.x - cx, y = p.y - cy;
    if (p.dead) { ctx.save(); ctx.translate(Math.round(x), Math.round(y - 12)); ctx.rotate((54 - p.dead) * .12 * -p.face); ctx.drawImage(body(p.hero, 'tuck'), -OX, -OY + 12); ctx.restore(); return; }
    const glow = p.effect && p.hero === 'GianDiep';
    if (p.inv && !p.effect && p.inv % 6 < 2) return;
    if (p.flip) {
        const turn = (1 - p.flip / FLIP_TICKS) * Math.PI * 2 * p.face;
        ctx.save(); ctx.translate(Math.round(x), Math.round(y - 14)); ctx.rotate(turn); if (p.face < 0) ctx.scale(-1, 1);
        ctx.drawImage(body(p.hero, 'tuck'), -OX, -OY + 12); ctx.restore();
    } else {
        const back = G.stage.kind === 'base', moving = Math.abs(p.vx) > .3, aim = back ? 2 : PLAYER_AIM(aimOf(p));
        const pose = p.prone ? 'prone' : back ? 'back' : p.water ? 'stand' : !p.on ? 'jump' : moving ? 'run' : 'stand';
        const frame = pose === 'run' || (back && moving && p.on) ? Math.floor(G.tick / 4) % 6 : 0, kick = p.recoil > 3 ? 1 : 0;
        if (p.dive) { ctx.fillStyle = '#cfefff'; for (let i = 0; i < 3; i++) ctx.fillRect(Math.round(x) - 6 + i * 5, WATER - 2 - (G.tick / 3 + i * 5) % 8 | 0, 2, 2); return; }
        if (p.water) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, WATER + 1 - cy); ctx.clip(); }
        if (glow) { ctx.globalAlpha = .35; put(ctx, body(p.hero, pose, frame, aim), x - p.face * 5, y, p.face, true); ctx.globalAlpha = 1; }
        put(ctx, body(p.hero, pose, frame, aim), x - p.face * kick, y, p.face);
        if (p.water) ctx.restore();
        if (p.recoil > 2 && !back) {
            const [ax, ay] = aimOf(p), [gx, gy] = gunAt(p, ax, ay), l = Math.hypot(ax, ay);
            disc(ctx, gx + ax / l * 5 - cx, gy + ay / l * 5 - cy, p.recoil, '#ffe08a'); disc(ctx, gx + ax / l * 5 - cx, gy + ay / l * 5 - cy, p.recoil - 2, '#fff');
        }
    }
    if (p.effect && p.hero === 'Dan') ring(ctx, x, y - 14, 22 + Math.sin(G.tick / 5), p.effect < 40 && G.tick % 8 < 4 ? '#ffffff' : '#7fd4ff');
    if (G.coop) { ctx.fillStyle = p.id ? '#ff9478' : '#6cbcf5'; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 48, 7, 2); ctx.fillRect(Math.round(x) - 1, Math.round(y) - 46, 3, 2); }
}
function ring(ctx, x, y, r, c) {
    ctx.fillStyle = c;
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283 + G.tick / 30, s = i % 4 ? 2 : 4; ctx.fillRect(Math.round(x + Math.cos(a) * r - s / 2), Math.round(y + Math.sin(a) * r - s / 2), s, s); }
    ctx.globalAlpha = .13; disc(ctx, x, y, r, c); ctx.globalAlpha = 1;
}
function alertMark(ctx, x, y) { ctx.fillStyle = INK; ctx.fillRect(x - 3, y - 11, 6, 12); ctx.fillStyle = G.tick % 6 < 3 ? '#ffdc65' : '#ff5d5d'; ctx.fillRect(x - 1, y - 10, 2, 6); ctx.fillRect(x - 1, y - 3, 2, 2); }
function aimLine(ctx, x, y, a, c, len = 460) { ctx.fillStyle = c; for (let j = 18; j < len; j += 7) ctx.fillRect(Math.round(x + Math.cos(a) * j), Math.round(y + Math.sin(a) * j), 3, 1); }

function drawFoe(ctx, f, cx, cy) {
    const x = Math.round(f.x - cx), y = Math.round(f.y - cy), aiming = f.st === 'aim';
    if (x < -60 || x > W + 60) return;
    if (f.type === 'mine') {
        const hot = aiming && f.t % 8 < 4;
        ctx.save(); ctx.translate(x, y - 7); ctx.rotate(f.x / 7);
        const spr = sprite('mine' + (hot ? 1 : 0), 20, 20, r => { r(4, 4, 12, 12, '#5a5f74'); r(6, 2, 8, 16, '#5a5f74'); r(2, 6, 16, 8, '#5a5f74'); r(8, 0, 4, 3, '#9aa2b8'); r(8, 17, 4, 3, '#9aa2b8'); r(0, 8, 3, 4, '#9aa2b8'); r(17, 8, 3, 4, '#9aa2b8'); r(7, 7, 6, 6, hot ? '#ffffff' : '#ff4f5e'); });
        ctx.drawImage(f.flash ? whiteOf(spr) : spr, -10, -10); ctx.restore();
        return;
    }
    if (f.type === 'turret') {
        ctx.save(); ctx.translate(x, y - 10); ctx.rotate(f.aim); ctx.fillStyle = INK; ctx.fillRect(2, -4, 18, 8); ctx.fillStyle = f.st === 'fire' ? '#ffd98a' : '#a9b4c8'; ctx.fillRect(3, -2, 16, 4); ctx.restore();
        const spr = sprite('turret', 26, 22, r => { r(3, 14, 20, 7, '#465068'); r(5, 5, 16, 11, '#6c7894'); r(7, 3, 12, 4, '#8f9cba'); r(10, 7, 6, 6, '#ff4f5e'); r(12, 8, 2, 2, '#ffd0d0'); });
        ctx.drawImage(f.flash ? whiteOf(spr) : spr, x - 13, y - 21);
        return;
    }
    if (f.type === 'drone') {
        const spr = sprite('drone', 30, 20, r => { r(5, 7, 20, 7, '#59647e'); r(9, 4, 12, 12, '#7a87a6'); r(12, 8, 6, 5, '#ff4f5e'); r(14, 9, 2, 2, '#ffe0e0'); r(3, 6, 4, 9, '#465068'); r(23, 6, 4, 9, '#465068'); r(13, 15, 4, 3, '#2b3146'); });
        ctx.drawImage(f.flash ? whiteOf(spr) : spr, x - 15, y - 16);
        ctx.fillStyle = '#c4d2e8'; const w = G.tick % 4 < 2 ? 12 : 6; ctx.fillRect(x - 10 - w / 2, y - 12, w, 1); ctx.fillRect(x + 10 - w / 2, y - 12, w, 1);
        if (aiming) { ctx.fillStyle = '#ff5d5d'; for (let j = 6; j < 150; j += 9) ctx.fillRect(x, y + j, 1, 4); }
        return;
    }
    if (f.type === 'diver') {
        ctx.fillStyle = '#d6f6ff';
        if (f.st === 'under') { for (let i = 0; i < 4; i++) ctx.fillRect(x - 6 + i * 4, y - 1 - (G.tick / 4 + i * 6) % 8 | 0, 2, 2); return; }
        const spr = sprite('diver', 30, 26, r => { r(9, 6, 12, 12, '#2f7f8c'); r(9, 6, 12, 3, '#54b0b8'); r(6, 10, 10, 6, '#0f2f3c'); r(7, 11, 7, 3, '#a9ecff'); r(7, 17, 16, 8, '#22606c'); r(4, 2, 4, 12, '#39465c'); r(4, 0, 4, 3, '#a9bdd8'); });
        put(ctx, spr, x, y, -f.face, f.flash, 15, 20);
        if (aiming) alertMark(ctx, x, y - 24);
        return;
    }
    const moving = Math.abs(f.vx) > .2, low = f.st === 'duck' || (f.type === 'sniper' && f.st === 'hide') || (f.type === 'leap' && aiming);
    const pose = low ? 'duck' : !f.on && !FLOATS.has(f.type) ? 'jump' : moving ? 'run' : 'stand';
    const tracks = (aiming || f.st === 'fire') && ['rifle', 'elite', 'sniper'].includes(f.type);
    if (f.type === 'sniper' && aiming) aimLine(ctx, x, y - 18, f.aim, f.t < 14 ? '#ffffff' : '#ff4f5e');
    else if (tracks && aiming) aimLine(ctx, x, y - 18, f.aim, '#ffb45c99', 120);
    put(ctx, body(f.type, pose, pose === 'run' ? Math.floor((G.tick + f.id * 3) / (f.type === 'shield' ? 7 : 4)) % 6 : 0, tracks ? aimIndex(f.aim, f.face) : 0), x, y, f.face, f.flash);
    if (f.type === 'nade' && aiming) { ctx.fillStyle = '#ff7a5c'; const tx0 = Math.round(f.tx - cx), ty = Math.round(f.ty - cy); ctx.fillRect(tx0 - 10, ty - 1, 6, 2); ctx.fillRect(tx0 + 4, ty - 1, 6, 2); ctx.fillStyle = '#7fa35a'; ctx.fillRect(x - f.face * 6 - 2, y - 36, 5, 6); }
    if (f.type === 'shield') {
        const open = f.st === 'fire', sx = x + f.face * (open ? 4 : 11);
        ctx.fillStyle = INK; ctx.fillRect(sx - 4, y - (open ? 14 : 29), 8, open ? 14 : 29);
        ctx.fillStyle = f.push > 0 ? '#ffffff' : '#93a8cc'; ctx.fillRect(sx - 3, y - (open ? 13 : 28), 6, open ? 12 : 27); ctx.fillStyle = '#ff5d5d'; ctx.fillRect(sx - 2, y - (open ? 9 : 19), 4, 4);
    }
    if (f.type === 'sniper') {
        const bag = sprite('bags', 34, 14, r => { r(2, 7, 10, 6, '#8f7a50'); r(12, 7, 10, 6, '#a48d60'); r(22, 7, 10, 6, '#8f7a50'); r(7, 1, 10, 6, '#b39b6c'); r(17, 1, 10, 6, '#9a8458'); });
        ctx.drawImage(bag, x + f.face * 6 - 17, y - 13);
    }
    if (aiming || (f.type === 'shield' && f.st === 'fire' && f.t > 40)) alertMark(ctx, x, y - 42);
}

/* ---------- Bosses ---------- */
const flashing = (b, spr) => b.flash > 1 ? whiteOf(spr) : spr;
const DRAW_BOSS = {
    wall(ctx, b, cx, cy) {
        const x = Math.round(b.x - cx);
        const spr = sprite('b-wall', 60, 200, r => { r(10, 0, 40, 200, '#3a4250'); r(10, 0, 4, 200, '#6f7d92'); for (let y = 6; y < 200; y += 24) { r(16, y, 30, 2, '#262c38'); r(18, y + 8, 3, 3, '#7e8ca2'); r(40, y + 8, 3, 3, '#7e8ca2'); } r(4, 80, 30, 48, '#565f72'); r(4, 80, 30, 3, '#8f9cb4'); r(10, 88, 18, 32, '#11141d'); });
        ctx.drawImage(spr, x - 20, 48 - cy);
        const y = Math.round(b.y - cy);
        disc(ctx, x - 2, y, 13, INK);
        if (b.open) { disc(ctx, x - 2, y, 11, b.flash ? '#fff' : '#ff3b4e'); disc(ctx, x - 3, y - 2, 5, '#ffd0a0'); }
        else { ctx.fillStyle = '#77849a'; ctx.fillRect(x - 13, y - 12, 22, 11); ctx.fillRect(x - 13, y + 1, 22, 11); ctx.fillStyle = '#ff5d5d'; ctx.fillRect(x - 13, y - 1, 22, 1); }
        for (const q of b.parts) {
            const qy = Math.round(q.y - 6 - cy), qx = Math.round(q.x - cx);
            if (!q.hp) { disc(ctx, qx, qy, 7, '#1a1c26'); if (G.tick % 9 < 5) G.parts.push({ x: q.x, y: q.y - 10, vx: 0, vy: -.6, life: 16, c: '#6b6472' }); continue; }
            ctx.save(); ctx.translate(qx, qy); ctx.rotate(q.aim); ctx.fillStyle = INK; ctx.fillRect(4, -5, 18, 10); ctx.fillStyle = '#c0cadc'; ctx.fillRect(4, -3, 17, 6); ctx.restore();
            disc(ctx, qx, qy, 10, INK); disc(ctx, qx, qy, 8, q.flash ? '#fff' : '#8b5a52'); disc(ctx, qx, qy, 3, '#ffb347');
        }
    },
    sub(ctx, b, cx, cy) {
        if (b.up <= 0) { ctx.fillStyle = '#d6f6ff'; for (let i = 0; i < 9; i++) ctx.fillRect(Math.round(b.x - cx) - 30 + i * 7, WATER - 1 - (G.tick / 3 + i * 5) % 9 | 0, 3, 2); return; }
        const spr = sprite('b-sub', 126, 72, r => {
            r(12, 44, 102, 20, '#3f5470'); r(6, 48, 114, 12, '#3f5470'); r(12, 44, 102, 3, '#8fb0d0'); r(6, 58, 114, 6, '#2a3a52');
            for (let x = 20; x < 110; x += 14) r(x, 52, 4, 4, '#ffd98a');
            r(47, 8, 32, 38, '#53698a'); r(47, 8, 32, 3, '#a9c6e4'); r(52, 14, 22, 9, '#141c2b'); r(54, 16, 18, 5, '#ff4f5e'); r(58, 17, 4, 2, '#ffe0e0');
            r(56, 0, 3, 9, '#7f93ad'); r(66, 2, 9, 3, '#7f93ad'); r(66, 2, 3, 7, '#7f93ad'); r(50, 28, 26, 2, '#2a3a52'); r(50, 34, 26, 2, '#2a3a52');
        });
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, WATER + 8 - cy); ctx.clip();
        ctx.drawImage(flashing(b, spr), Math.round(b.x - cx) - 63, Math.round(WATER + 44 - 96 * b.up * 1 - cy)); ctx.restore();
    },
    spider(ctx, b, cx, cy) {
        const x = Math.round(b.x - cx), y = Math.round(b.y - cy);
        ctx.fillStyle = '#8fa8b0'; ctx.fillRect(x, 0, 1, Math.max(0, y - 14));
        const stuck = b.st === 'stuck', reach = b.st === 'slam' || b.st === 'aim' ? 10 : 24;
        for (const d of [-1, 1]) for (let i = 0; i < 4; i++) {
            const kx = x + d * (22 + i * 5), ky = y - 14 + i * 7 - (stuck ? 0 : 6) + Math.round(Math.sin(G.tick / 6 + i * 2 + d) * 2), fx = x + d * (30 + i * 7), fy = Math.min(G0 - cy, y + reach - 6 + i * 3);
            for (const [w, c] of [[5, INK], [3, '#6b7a8c']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x + d * 14, y); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke(); }
        }
        const spr = sprite('b-spider', 54, 42, r => { r(9, 7, 36, 28, '#566274'); r(6, 13, 42, 16, '#566274'); r(9, 7, 36, 4, '#93a4ba'); r(14, 28, 26, 8, '#39424f'); r(14, 14, 26, 12, '#1a1f2a'); for (const [ex, ey] of [[16, 16], [24, 18], [32, 16], [20, 21], [29, 21]]) { r(ex, ey, 5, 4, '#ff3b4e'); r(ex + 1, ey, 2, 2, '#ffd0a0'); } r(18, 34, 4, 6, '#c0cadc'); r(32, 34, 4, 6, '#c0cadc'); });
        ctx.drawImage(flashing(b, spr), x - 27, y - 21);
        if (stuck && G.tick % 6 < 3) { ctx.fillStyle = '#ffdc65'; ctx.fillRect(x - 12 + G.tick % 24, y - 26, 3, 3); }
    },
    heli(ctx, b, cx, cy) {
        const x = Math.round(b.x - cx), y = Math.round(b.y - cy);
        const spr = sprite('b-heli', 124, 50, r => {
            r(8, 18, 40, 7, '#2b3146'); r(6, 8, 8, 20, '#3b435e'); r(4, 6, 6, 8, '#d63a4a');
            r(42, 12, 48, 24, '#3b435e'); r(48, 8, 34, 6, '#4d5778'); r(42, 32, 48, 5, '#262b3e'); r(72, 14, 18, 12, '#8fd0f0'); r(74, 15, 8, 4, '#e6fbff'); r(88, 18, 6, 12, '#3b435e');
            r(50, 20, 14, 8, '#d63a4a'); r(52, 22, 4, 4, '#ffd0a0'); r(54, 38, 34, 6, '#59627e'); r(86, 39, 10, 3, '#c0cadc'); r(48, 44, 44, 2, '#8f9cb4'); r(62, 2, 5, 7, '#59627e');
        });
        put(ctx, spr, x, y, b.face, b.flash > 1, 66, 25);
        ctx.fillStyle = '#dfe9f6aa'; const w = [96, 60, 24, 70][Math.floor(G.tick / 2) % 4]; ctx.fillRect(x - w / 2, y - 25, w, 2);
        const t = G.tick % 6 < 3 ? 14 : 5; ctx.fillRect(x - b.face * 57, y - 12 - t / 2, 2, t);
    },
    tank(ctx, b, cx, cy) {
        const x = Math.round(b.x - cx), y = Math.round(b.y - cy), shake = b.st === 'charge' && b.cd < 46 ? (G.tick % 4 < 2 ? 1 : -1) : 0;
        const spr = sprite('b-tank', 130, 72, r => {
            r(20, 40, 88, 18, '#dfe9f2'); r(16, 46, 96, 10, '#c4d2e0'); r(20, 40, 88, 3, '#ffffff'); r(30, 47, 60, 4, '#7f93ad'); r(98, 42, 10, 8, '#ffd98a');
            r(22, 54, 84, 16, '#2c3444'); for (let k = 0; k < 6; k++) { r(26 + k * 13, 57, 10, 10, '#5a6880'); r(29 + k * 13, 60, 4, 4, '#a9b8cc'); }
            r(45, 14, 40, 27, '#c4d2e0'); r(48, 11, 32, 4, '#ffffff'); r(45, 34, 40, 7, '#8fa3b8'); r(80, 20, 40, 8, '#5a6880'); r(80, 20, 40, 2, '#a9b8cc'); r(116, 18, 8, 12, '#3a465a');
            r(54, 18, 20, 12, '#1b2436'); r(57, 20, 14, 7, '#ff4f5e'); r(60, 21, 4, 3, '#ffe0e0');
        });
        put(ctx, spr, x + shake, y + Math.round(Math.sin(G.tick / 5)) * (b.st === 'charge' ? 1 : 0), b.face, b.flash > 1, 65, 71);
        if (b.st === 'rest') { ctx.fillStyle = '#dfe9f2'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 14 + i * 9, y - 62 - (G.tick + i * 6) % 18, 4, 4); }
    },
    robot(ctx, b, cx, cy) {
        const x = Math.round(b.x - cx), busy = b.st === 'busy';
        const spr = sprite('b-robot', 100, 150, r => {
            r(24, 14, 74, 134, '#5b5866'); r(24, 14, 5, 134, '#8b8592'); r(24, 14, 74, 4, '#a8a2b2');
            for (let y = 26; y < 146; y += 20) { r(32, y, 60, 2, '#3f3c48'); r(34, y + 7, 3, 3, '#a8a2b2'); r(86, y + 7, 3, 3, '#a8a2b2'); }
            r(18, 20, 44, 30, '#77707e'); r(18, 20, 44, 3, '#c9c2b4'); r(20, 30, 30, 10, '#1a1820'); r(12, 66, 30, 44, '#77707e'); r(12, 66, 30, 3, '#c9c2b4');
            r(66, 0, 10, 16, '#77707e'); r(82, 4, 8, 12, '#77707e');
        });
        ctx.drawImage(flashing(b, spr), x - 56, Math.round(78 - cy));
        const y = Math.round(-cy);
        ctx.fillStyle = busy && G.tick % 8 < 4 ? '#ffdc65' : '#ff4f5e'; ctx.fillRect(x - 34, y + 110, 9, 5); ctx.fillRect(x - 20, y + 110, 9, 5);
        ctx.fillStyle = INK; ctx.fillRect(x - 41, y + 149, 24, 36);
        if (b.open) { ctx.fillStyle = b.flash ? '#fff' : '#ff7a2a'; ctx.fillRect(x - 38, y + 152, 20, 30); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - 34, y + 158, 12, 18); }
        else { ctx.fillStyle = '#8b8592'; ctx.fillRect(x - 39, y + 151, 20, 15); ctx.fillRect(x - 39, y + 168, 20, 15); }
        for (const q of b.parts) if (q.hp > 0) {
            const qx = Math.round(q.x - cx), qy = Math.round(q.y - cy);
            ctx.fillStyle = INK; ctx.fillRect(qx - 14, qy - 16, 34, 24); ctx.fillStyle = q.flash ? '#fff' : '#b07a3c'; ctx.fillRect(qx - 12, qy - 14, 30, 20); ctx.fillStyle = '#ffd98a'; ctx.fillRect(qx - 12, qy - 14, 30, 3);
            ctx.fillStyle = INK; ctx.fillRect(qx - 24, qy - 8, 12, 9); ctx.fillStyle = '#c0cadc'; ctx.fillRect(qx - 23, qy - 6, 11, 5);
        }
        // Belt arrows show the pull towards the machine.
        if (b.st !== 'open') { ctx.fillStyle = '#ffd35c'; for (let i = 0; i < 12; i++) { const bx = (i * 34 + G.tick * .55) % 384; ctx.fillRect(bx | 0, G0 + 2 - cy, 8, 2); ctx.fillRect((bx | 0) + 6, G0 + 1 - cy, 2, 4); } }
    },
    duo(ctx, b, cx, cy) {
        b.parts.forEach((m, i) => {
            if (m.hp <= 0) return;
            const x = m.x - cx, y = m.y - cy, aiming = m.st === 'aim', gun = !m.role;
            const pose = !m.on ? 'jump' : Math.abs(m.vx) > .3 ? 'run' : m.st === 'aim' && m.role ? 'duck' : 'stand';
            if (aiming) aimLine(ctx, x, y - 18, m.role ? (m.face > 0 ? 0 : Math.PI) : m.aim, '#ff5d5d', m.role ? 160 : 460);
            const look = i ? 'duoB' : 'duoA';
            put(ctx, body(look, pose, pose === 'run' ? Math.floor(G.tick / 4) % 6 : 0, gun && (aiming || m.st === 'fire') ? aimIndex(m.aim, m.face) : 0), x, y, m.face, m.flash);
            if (m.st === 'dash') { ctx.fillStyle = '#ffd0d8aa'; ctx.fillRect(Math.round(x - m.face * 34 - 14), Math.round(y - 16), 30, 2); ctx.fillRect(Math.round(x - m.face * 30 - 12), Math.round(y - 9), 22, 1); }
            if (aiming) alertMark(ctx, Math.round(x), Math.round(y - 44));
            ctx.fillStyle = INK; ctx.fillRect(Math.round(x) - 14, Math.round(y) - 42, 28, 4); ctx.fillStyle = i ? '#ff5d7a' : '#ffe08a'; ctx.fillRect(Math.round(x) - 13, Math.round(y) - 41, Math.ceil(26 * m.hp / m.max), 2);
        });
    },
    orb(ctx, b, cx, cy) {
        const x = Math.round(b.x - cx), y = Math.round(b.y - cy), hot = ['#ffb347', '#ff6a4a', '#ff3b7a'][b.ph - 1];
        ctx.globalAlpha = .18; disc(ctx, x, y, 34 + Math.sin(G.tick / 9) * 3, hot); ctx.globalAlpha = 1;
        disc(ctx, x, y, 19, INK); disc(ctx, x, y, 17, b.flash ? '#fff' : hot); disc(ctx, x, y, 12, '#1a0f1e');
        const t = targetFor(b.x, b.y), a = t ? Math.atan2(t.y - 14 - b.y, t.x - b.x) : 0;
        disc(ctx, x + Math.cos(a) * 5, y + Math.sin(a) * 5, 6, '#fff3d0'); disc(ctx, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 3, '#d61f3c');
        if (b.ph < 3) for (let i = 0; i < 3; i++) { const k = b.a + i * Math.PI * 2 / 3, px = Math.round(x + Math.cos(k) * 34), py = Math.round(y + Math.sin(k) * 34); ctx.fillStyle = INK; ctx.fillRect(px - 10, py - 10, 20, 20); ctx.fillStyle = '#8fa0bc'; ctx.fillRect(px - 8, py - 8, 16, 16); ctx.fillStyle = '#d6e2f4'; ctx.fillRect(px - 8, py - 8, 16, 3); ctx.fillStyle = '#4a5670'; ctx.fillRect(px - 3, py - 2, 6, 6); }
    }
};

/* ---------- Corridor stages ---------- */
const HALLS = {
    base: { wall: '#1d2f3c', edge: '#4d7484', panel: '#2a4454', floor: '#17242e', line: '#3b6474', light: '#ffb347', door: '#38546a' },
    lab: { wall: '#231f45', edge: '#7a6ccc', panel: '#332d63', floor: '#191634', line: '#5a4ea8', light: '#7be8d4', door: '#4a4290' }
};
function drawCorridor(ctx) {
    const c = HALLS[G.stage.theme], b = G.base, sh = stillMotion.matches ? 0 : G.shake * 5;
    G.shake = G.shake < .05 ? 0 : G.shake * .88;
    ctx.save();
    ctx.translate(Math.round((Math.random() - .5) * sh), Math.round((Math.random() - .5) * sh));
    const rect = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const quad = (pts, color) => { ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill(); };
    const top = z => 54 - 74 * z, L = z => baseX(-1.32, z), R = z => baseX(1.32, z);
    rect(-8, -8, W + 16, H + 16, c.wall);
    quad([[L(0), baseY(0)], [R(0), baseY(0)], [R(1.35), baseY(1.35)], [L(1.35), baseY(1.35)]], c.floor);
    quad([[L(0), top(0)], [R(0), top(0)], [R(1.35), top(1.35)], [L(1.35), top(1.35)]], c.floor);
    // Ribs slide towards the camera while the team walks to the next room.
    const slide = b.walk ? (90 - b.walk) / 90 * 2 % 1 : 0;
    for (let i = 0; i < 7; i++) {
        const z = ((i + slide) / 6) ** 1.5 * 1.3, w = 2 + z * 4;
        rect(L(z), baseY(z), R(z) - L(z), 1 + z, c.line); rect(L(z) - w, top(z), w, baseY(z) - top(z), c.edge); rect(R(z), top(z), w, baseY(z) - top(z), c.edge); rect(L(z), top(z), R(z) - L(z), 1 + z, c.line);
        if (i % 2) for (const [x, d] of [[L(z), 1], [R(z), -1]]) { rect(x + (d > 0 ? -w - 7 * z : w + 1), (top(z) + baseY(z)) / 2 - 8 * z, 5 * z + 2, 14 * z + 2, c.light); }
    }
    for (let l = -1; l <= 1.01; l += .4) quad([[baseX(l, 0), baseY(0)], [baseX(l, 0) + 1, baseY(0)], [baseX(l, 1.35) + 2, baseY(1.35)], [baseX(l, 1.35) - 1, baseY(1.35)]], c.line);
    rect(L(0) - 2, top(0) - 2, R(0) - L(0) + 4, baseY(0) - top(0) + 4, INK);
    rect(L(0), top(0), R(0) - L(0), baseY(0) - top(0), c.panel);
    for (let x = L(0) + 4; x < R(0) - 8; x += 31) { rect(x, top(0) + 4, 27, 20, c.wall); rect(x, top(0) + 4, 27, 1, c.edge); rect(x + 2, top(0) + 7, 2, 2, c.edge); }
    rect(212, 86, 56, 42, INK); rect(214, 88, 26, 40, c.door); rect(240, 88, 26, 40, c.door); rect(239, 88, 2, 40, INK); rect(214, 88, 52, 2, c.edge);
    if (b.walk) { const k = Math.min(1, (90 - b.walk) / 45); rect(240 - 26 * k, 88, 52 * k, 40, '#05070d'); rect(240 - 20 * k, 90, 40 * k, 38, c.light + '55'); }

    if (!G.boss && !b.walk) for (const q of b.cells) {
        const x = Math.round(baseX(q.lane, 0));
        if (q.hp <= 0) { rect(x - 9, 90, 18, 18, INK); if (G.tick % 7 < 4) G.parts.push({ x, y: 96, vx: 0, vy: -.7, life: 14, c: '#6b6472' }); continue; }
        rect(x - 11, 86, 22, 24, INK); rect(x - 10, 87, 20, 22, q.flash ? '#fff' : { gun: '#8b5a52', cell: '#3a6a8c', hatch: '#5a5f74' }[q.kind]); rect(x - 10, 87, 20, 2, '#ffffff66');
        if (q.kind === 'gun') { disc(ctx, x, 99, 6, INK); disc(ctx, x, 99, 4, q.cd < 20 && G.tick % 6 < 3 ? '#fff' : '#ff4f5e'); }
        else if (q.kind === 'cell') { rect(x - 4, 91, 8, 14, INK); rect(x - 3, 92 + (G.tick >> 3) % 4, 6, 10 - (G.tick >> 3) % 4, '#ffdc65'); }
        else { rect(x - 7, 91, 14, 18, INK); rect(x - 6, 92, 12, q.cd < 26 ? 3 : 16, '#8f9cb4'); }
    }
    if (G.boss) drawCorridorBoss(ctx, G.boss, rect);
    for (const w of [...G.warns.map(w => [w, 0]), ...G.beams.map(w => [w, 1])]) {
        const [q, hot] = w, l = q.lane - q.w, r = q.lane + q.w;
        ctx.globalAlpha = hot ? .85 : .2 + .2 * (G.tick % 8 < 4);
        quad([[baseX(l, 0), baseY(0)], [baseX(r, 0), baseY(0)], [baseX(r, 1.2), baseY(1.2)], [baseX(l, 1.2), baseY(1.2)]], hot ? '#ffd0f0' : '#ff5d7a');
        if (hot) quad([[baseX(l + .04, 0), 96], [baseX(r - .04, 0), 96], [baseX(r - .04, 1.2), baseY(1.2)], [baseX(l + .04, 1.2), baseY(1.2)]], '#ff6ad5');
        ctx.globalAlpha = 1;
    }
    const scaled = (z, fn, x, y) => { const s = .42 + .58 * z; ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(s, s); fn(); ctx.restore(); };
    for (const f of [...G.foes].sort((a, q) => a.z - q.z)) {
        const x = baseX(f.lane, f.z), y = baseY(f.z);
        if (f.type === 'roll') scaled(f.z, () => { disc(ctx, 0, -10, 12, INK); disc(ctx, 0, -10, 10, f.flash ? '#fff' : '#b5663a'); for (let k = 0; k < 3; k++) rect(-9, -19 + (k * 7 + G.tick) % 20, 18, 2, '#5e3220'); }, x, y);
        else scaled(f.z, () => put(ctx, f.type === 'side' && f.st === 'go' ? body('rifle', 'run', Math.floor(G.tick / 4) % 6) : body(f.type === 'side' ? 'rifle' : 'run', 'front', f.st === 'aim' ? 0 : Math.floor(G.tick / 5) % 6), 0, 0, f.face || 1, f.flash), x, y);
        if (f.st === 'aim') alertMark(ctx, Math.round(x), Math.round(y - 24));
    }
    drawPickups(ctx, 0, 0);
    if (G.decoy) { ctx.globalAlpha = .4; put(ctx, body('SieuTrom', 'back'), G.decoy.x, G.decoy.y, 1); ctx.globalAlpha = 1; }
    for (const p of G.players) drawPlayer(ctx, p, 0, 0);
    for (const s of G.shots) { const [col, w, h] = SHOT_INK[s.k], k = .42 + .58 * s.z, x = baseX(s.lane, s.z), y = baseY(s.z) - s.h * k; rect(x - h * k / 2 - 1, y - w * k / 2, h * k + 2, w * k + 2, col); rect(x - 1, y - w * k / 2, 2, w * k, '#fff'); }
    for (const s of G.foeShots) {
        const k = .42 + .58 * s.z, y = baseY(s.z) - s.h * k;
        if (s.k === 'bar') { const col = s.h < 10 ? '#7be8d4' : '#ff6ad5'; rect(baseX(-1.25, s.z), y - 2 * k, baseX(1.25, s.z) - baseX(-1.25, s.z), 4 * k + 1, col); rect(baseX(-1.25, s.z), y, baseX(1.25, s.z) - baseX(-1.25, s.z), 1, '#fff'); rect(baseX(-1.25, s.z), baseY(s.z), baseX(1.25, s.z) - baseX(-1.25, s.z), 1, col + '55'); continue; }
        const x = baseX(s.lane, s.z);
        rect(x - 4 * k, baseY(s.z), 8 * k, 2, '#00000066'); disc(ctx, x, y, 5 * k + 1, INK); disc(ctx, x, y, 4 * k, s.h < 10 ? '#ffb347' : '#ff4f5e'); disc(ctx, x, y - 1, 1.6 * k, '#fff');
    }
    drawParts(ctx, 0, 0);
    ctx.restore();
}
function drawCorridorBoss(ctx, o, rect) {
    const x = Math.round(baseX(o.lane, 0)), f = o.flash ? '#fff' : null;
    if (o.type === 'storm') {
        rect(x - 30, 62, 60, 62, INK); rect(x - 28, 64, 56, 58, f || '#5d6d80'); rect(x - 28, 64, 56, 3, '#a9b8cc');
        disc(ctx, x, 94, 21, INK); disc(ctx, x, 94, 18, '#141a26');
        if (o.open) { disc(ctx, x, 94, 15, f || ['#ffb347', '#ff7a3c', '#ff3b4e'][o.ph - 1]); disc(ctx, x, 94, 8, '#fff0c0'); for (let i = 0; i < 6; i++) { const a = G.tick / 8 + i * 1.05; rect(x + Math.cos(a) * 16 - 1, 94 + Math.sin(a) * 16 - 1, 3, 3, '#ffe9a8'); } }
        else { rect(x - 17, 78, 34, 15, '#8f9cb4'); rect(x - 17, 95, 34, 15, '#8f9cb4'); rect(x - 17, 93, 34, 2, '#ff4f5e'); }
        for (const d of [-26, 20]) rect(x + d, 70, 6, 6, G.tick % 20 < 10 ? '#ffdc65' : '#7a5a34');
        return;
    }
    rect(x - 27, 58, 54, 66, INK); rect(x - 25, 60, 50, 62, '#8fe0d444'); rect(x - 27, 56, 54, 6, '#7a6ccc'); rect(x - 27, 118, 54, 8, '#7a6ccc');
    const pulse = Math.round(Math.sin(G.tick / 9) * 1.5), pink = f || (o.open ? ['#f29ac4', '#ff7aa8', '#ff4f7e'][o.ph - 1] : '#6a5a8c');
    disc(ctx, x - 8, 86 + pulse, 14, pink); disc(ctx, x + 8, 86 + pulse, 14, pink); disc(ctx, x, 80 + pulse, 14, pink);
    ctx.fillStyle = '#a83a6c'; for (let i = 0; i < 5; i++) ctx.fillRect(x - 16 + i * 7, 76 + pulse + i % 2 * 6, 5, 2);
    disc(ctx, x, 96 + pulse, 7, '#fff'); disc(ctx, x, 97 + pulse, 4, o.open ? '#d61f3c' : '#3a3050');
    if (!o.open) for (let i = 0; i < 6; i++) rect(x - 25 + i * 9, 60, 3, 60, '#7a6ccc');
    for (let i = 0; i < 4; i++) rect(x - 20 + i * 12, 116 - (G.tick / 2 + i * 13) % 50, 2, 2, '#eafff8');
}
