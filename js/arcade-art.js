// The scenery scrolls in integer pixels. Build each repeating strip only once.
const landscapeCache = new Map();
function arcadeLandscape(ctx, index, cam, frame) {
    if (!landscapeCache.has(index)) landscapeCache.set(index, buildLandscape(index));
    const layers = landscapeCache.get(index);
    ctx.drawImage(layers[0], 0, 0);
    [0.08, .21, .48].forEach((speed, i) => {
        const x = -(Math.floor(cam * speed) % 480);
        ctx.drawImage(layers[i + 1], x, 0);
        ctx.drawImage(layers[i + 1], x + 480, 0);
    });
    if (arcadeReduceMotion.matches) return;
    for (let i = 1; i < 33; i++) {
        const x = (i * 47 + 4800 - (cam * .3 + frame * .32) % 480) % 480;
        const y = (i * 19 + 104 - Math.sin(frame / 48 + i) * 7) % 240;
        ctx.fillStyle = index === 1 ? '#b8c9fd' : '#ffd985';
        ctx.fillRect(Math.floor(x), Math.floor(y), i % 2 + 1, 1);
    }
}

function buildLandscape(index) {
    const palette = {
        0: ['#06202b','#24515a','#bb5540','#ef813f','#ffbd62','#fff2b5','#853b30','#373e3a','#173337','#061b21','#245054'],
        1: ['#13132e','#252457','#3b4282','#5674bd','#84c9de','#effcfc','#3f6096','#29386f','#202547','#0f162f','#374883'],
        3: ['#190f2c','#382041','#802643','#c93e42','#ee713a','#ffbc4a','#792744','#421c38','#321831','#160f22','#55223a']
    }[index];
    let seed = 622 + index;
    const rand = n => { seed = (1664525 * seed + 1013904223) >>> 0; return Math.floor(seed * n / 4294967296); };
    const layers = [];
    let pen;
    function layer() {
        const canvas = document.createElement('canvas');
        canvas.width = 480; canvas.height = 270;
        layers.push(canvas); pen = canvas.getContext('2d');
    }
    function r(x, y, w, h, color) {
        pen.fillStyle = color;
        pen.fillRect(Math.floor(x), Math.floor(y), w, h);
    }
    layer();
    for (let j = 0; j < 5; j++) {
        const y = [0, 34, 60, 84, 112][j];
        r(0, y, 480, 270 - y, palette[j]);
        if (j) for (let k = 0; k < 480; k += 2) {
            r(k, y - 2 - rand(5), 2, 1, palette[j]);
            r(k, y + rand(4), 2, 1, palette[j - 1]);
        }
    }
    for (let i = 0; i < 58; i++) r(rand(480), rand(60), 1, 1, '#ffe0be');
    for (let j = -37; j <= 37; j++) {
        const w = Math.round(Math.sqrt(37 * 37 - j * j));
        if (j < 9 || j % 6 > 0) r(358 - w, 84 + j, w * 2, 1, palette[5]);
    }
    for (let i = 0; i < 16; i++) {
        const x = rand(470), y = 45 + rand(68), w = rand(54);
        r(x, y, w + 24, 2, palette[2]);
        r(x + 10, y - 3, w, 3, palette[2]);
        r(x + 15, y - 5, w >> 1, 2, palette[2]);
        r(x + 7, y + 2, w + 6, 1, palette[4]);
    }
    for (let i = 0; i < 3; i++) {
        layer();
        const color = palette[6 + i], shade = palette[7 + i];
        for (let x = 0; x < 480; x += 2) {
            const y = 122 + i * 34 + 17 * Math.sin(x * Math.PI / 60 + i) +
                9 * Math.cos(x * Math.PI / 24) + 9 * Math.cos(x * Math.PI / 40 + i) + rand(4);
            r(x, y, 2, 270, color);
        }
        if (i === 0) {
            for (let k = 0; k < 9; k++) {
                const x = 26 + rand(420), y = 110 + rand(34);
                r(x, y, 13, 36, shade); r(x + 5, y - 9, 2, 10, shade);
                r(x + 5, y - 11, 2, 2, palette[5]);
            }
        } else if (index === 0) {
            for (let k = 0; k < 40; k++) {
                const x = rand(480), y = 128 + i * 22 - rand(48);
                r(x - 2, y, 4, 104, shade);
                for (let t = 0; t < 23; t++) {
                    const w = Math.floor(t * .53 + t % 6);
                    r(x - w, y + t * 3, w * 2 + 1, 3, shade);
                    if (t % 4 === 1) r(x + w - 3, y + t * 3, 4, 2, color);
                }
            }
        } else {
            for (let x = 10; x < 480; x += 54) {
                const y = index === 3 ? 95 + rand(78) : 139 + i * 19;
                r(x, y, 28, 124, shade);
                for (let k = 0; k < 8; k++) r(x + rand(20), y + rand(60), 3, 2, palette[4]);
                if (index === 3) {
                    r(x + 4, y - 16, 18, 16, shade);
                    r(x + 8, y - 39, 4, 24, shade);
                    r(x + 8, y - 40, 4, 2, '#ff6852');
                }
            }
        }
        if (i === 1) {
            // Relay tower and cables
            const x = 92;
            r(x, 46, 2, 117, shade);
            for (let j = 0; j < 110; j++) {
                const w = Math.floor(j * .15);
                r(x - w, j + 54, 3, 1, shade); r(x + w, j + 54, 3, 1, shade);
                if (j % 14 === 0) r(x - w - 5, j + 54, w * 2 + 12, 3, shade);
                r(x + j, 69 + Math.sin(j / 140) * 64, 1, 2, shade);
                r(x - j, 69 + Math.sin(j / 125) * 60, 1, 2, shade);
            }
            r(x - 1, 42, 4, 4, '#ff6457');
        }
    }
    return layers;
}

function drawAgentAura(ctx, p, cam) {
    const x = Math.round(p.x + 10 - cam), y = Math.round(p.y - 4);
    if (p.inv || p.effect) {
        ctx.fillStyle = p.effect ? '#ffdb55' : '#89f9ff';
        for (let j = 0; j < 14; j++) {
            const a = j * Math.PI / 7 + CONTRA.frame / 20;
            ctx.fillRect(x + Math.round(Math.cos(a)*16), y + 14 + Math.round(Math.sin(a)*16), 2, 2);
        }
    }
    ctx.fillStyle = p.idx ? '#ffa15d' : '#7bf7ff';
    ctx.fillRect(x - 4, y - 4, 8, 2);
    ctx.fillRect(x - 2, y - 2, 4, 2);
    if (CONTRA.coOp) {
        ctx.font = '12px VT323, monospace';
        ctx.fillText('P' + (p.idx + 1), x - 6, y - 6);
    }
}

function drawBossSignal(ctx, g, cam) {
    const x = g.coreX - cam;
    ctx.fillStyle = '#b6b6c7';
    for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < g.phase ? '#ffbe52' : '#553746';
        ctx.fillRect(x - 11 + i * 8, g.coreY - 17, 6, 3);
    }
    if (!(g.cycle > 0 && g.cycle < 56)) return;
    ctx.fillStyle = g.cycle < 38 ? '#ffae6f' : '#fff1ab';
    for (let n = -g.phase; n <= g.phase; n++) {
        for (let j = 16; j < 280; j += 9) {
            const angle = g.baseAngle + n * .27;
            if (g.pattern === 'rain') ctx.fillRect(g.mark + n*46 - cam, j, 2, 4);
            else ctx.fillRect(Math.round(x + Math.cos(angle)*j), Math.round(g.coreY + Math.sin(angle)*j), 2, 2);
        }
    }
}

function baseY(z) { return Math.round(110 + 122 * z); }
function baseX(lane, z) { return Math.round(240 + lane * 150 * (.22 + .78*z)); }
function contraDrawBase(ctx, st) {
    const { core, kills, targets } = CONTRA.base;
    ctx.fillStyle = '#0b1325'; ctx.fillRect(0, 0, 480, 270);
    for (let x = 0; x < 480; x += 40) {
        ctx.fillStyle = '#182c42'; ctx.fillRect(x + 2, 4, 36, 110);
        ctx.fillStyle = '#315265'; ctx.fillRect(x + 4, 58, 32, 2);
        ctx.fillStyle = '#74ede8'; ctx.fillRect(x + 6, 74, 8, 3);
    }
    ctx.fillStyle = '#316274'; ctx.fillRect(0, 109, 480, 2);
    for (let j = 0; j <= 10; j++) {
        const y = baseY((j / 10)**2);
        ctx.fillStyle = '#1f3850'; ctx.fillRect(0, y, 480, 1);
    }
    for (let lane = -2; lane <= 2; lane++) {
        const selected = contraAlive().some(p => Math.abs(p.x + 10 - baseX(lane * .38, 1)) < 24);
        ctx.fillStyle = selected ? '#2b7379' : '#23405a';
        for (let j = 0; j < 122; j++) ctx.fillRect(baseX(lane * .38, j / 122) - 1, j + 110, 3, 1);
    }
    ctx.fillStyle = '#111523'; ctx.fillRect(191, 40, 98, 69);
    ctx.fillStyle = core.open ? '#ff7052' : '#407184'; ctx.fillRect(201, 52, 78, 50);
    ctx.fillStyle = '#0c1826'; ctx.fillRect(208, 58, 64, 38);
    ctx.fillStyle = core.open ? '#ffe284' : '#9dedef';
    ctx.font = '18px VT323, monospace'; ctx.textAlign = 'center';
    ctx.fillText(core.open ? tx('MỞ') : kills < targets ? kills + '/' + targets : tx('CHỜ'), 240, 82);
    ctx.textAlign = 'left';
    for (const e of CONTRA.enemies) {
        const size = Math.round(9 + e.z * 16);
        ctx.drawImage(e.spr, baseX(e.lane,e.z) - Math.floor(size/2), baseY(e.z) - size, size, size);
    }
    for (const p of contraAlive()) {
        drawAgentAura(ctx, p, 0);
        drawArcadeAgent(ctx, p, 0, 0);
    }
    ctx.fillStyle = '#ffde68';
    for (const b of CONTRA.bullets) ctx.fillRect(baseX(b.lane,1-b.z)-2,baseY(1-b.z)-10,4,5);
    for (const pt of CONTRA.parts) ctx.fillRect(Math.round(pt.x),Math.round(pt.y),2,2);
    ctx.fillStyle = '#ff7356';
    for (const b of CONTRA.ebullets) ctx.fillRect(Math.round(b.x)-3,Math.round(b.y)-3,6,6);
}

let posterTimer;
function animatePoster() {
    clearInterval(posterTimer);
    const canvas = document.getElementById('arc-poster');
    if (document.hidden || !canvas.closest('.active')) return;
    const ctx = canvas.getContext('2d');
    let frame = 0;
    function paintPoster() {
        arcadeLandscape(ctx, 0, 0, frame);
        ctx.fillStyle = '#041015';
        for (let i = 0; i < 480; i += 4) ctx.fillRect(i, 208 - Math.round(Math.sin(i / 42)*6), 4, 80);
        ctx.fillStyle = (frame % 70 < 32) ? '#ff4130' : '#602f23';
        ctx.fillRect(91, 42, 4, 4);
        for (let i=0; i<5; i++) {
            const x = Math.floor((frame * .47 + i*15) % 600) - 90;
            const y = Math.round(63 + Math.abs(2-i)*6 + Math.sin(frame/14+i)*2);
            ctx.fillStyle = '#061b21';
            ctx.fillRect(x,y,3,1);
            const wing = (Math.floor(frame/10)+i)%2 === 0 ? -1 : 1;
            ctx.fillRect(x-2,y+wing,2,1); ctx.fillRect(x+3,y+wing,2,1);
        }
        frame += 4;
    }
    paintPoster();
    if (!arcadeReduceMotion.matches) posterTimer = setInterval(paintPoster, 90);
}
new MutationObserver(animatePoster).observe(document.getElementById('contra-title-screen'), {attributes:true,attributeFilter:['class']});
arcadeReduceMotion.addEventListener('change',animatePoster);
document.addEventListener('visibilitychange',animatePoster);

function renderArcadeTitle() {
    const save = readArcadeSave(), resume = document.getElementById('arc-resume');
    resume.hidden = !save;
    if (save) resume.textContent = tx('Tiếp tục · Màn ') + (save.stageIdx + 1);
}


function drawTerrainEdge(ctx, x, y, w) {
    const forest = CONTRA.stageIdx === 0;
    const rim = ['#bafb85', '#9ee9ff', '', '#ffc366'][CONTRA.stageIdx];
    ctx.fillStyle = rim;
    ctx.fillRect(x, y, w, 1);
    for (let dx = Math.max(0, Math.floor(-x / 24) * 24); dx + 22 <= w && x + dx < CONTRA.W; dx += 24) {
        const left = x + dx;
        if (forest) {
            ctx.fillStyle = CONTRA.stage.pal.gTop;
            const tuft = left + (dx / 24 * 7) % 15;
            ctx.fillRect(tuft, y - 2, 6, 2);
            ctx.fillRect(tuft + 2, y - 4, 2, 2);
            ctx.fillRect(left + 10, y + 4, 5, 3);
        }
        ctx.fillStyle = '#0b102e';
        ctx.fillRect(left, y + 5, 22, 2);
        ctx.fillRect(left + 17, y + 7, 2, 12);
        ctx.fillRect(left + 6, y + 19, 13, 2);
        ctx.fillStyle = forest ? '#43615a' : '#626280';
        ctx.fillRect(left + 3, y + 7, 12, 2);
        ctx.fillRect(left + 3, y + 9, 2, 5);
        if (!forest) {
            ctx.fillStyle = rim;
            ctx.fillRect(left + 19, y + 2, 2, 2);
        }
    }
}

// Eight discrete poses keep the somersault readable at 480 × 270.
const FLIP_FRAMES = 16;
function drawArcadeAgent(ctx, p, cam, bob) {
    const spr = contraSpriteCached(p.charKey);
    const x = Math.round(p.x - cam), y = Math.round(p.y) - bob;
    if (p.prone) {
        ctx.drawImage(spr, x, y, p.w, p.h);
        return;
    }
    ctx.save();
    ctx.translate(x + p.w / 2, y + p.h / 2);
    if (p.flipTicks > 0 && !arcadeReduceMotion.matches) {
        const pose = 1 + Math.floor((FLIP_FRAMES - p.flipTicks) / 2);
        ctx.rotate(p.flipDir * pose * Math.PI / 4);
        ctx.scale(p.flipDir, 1);
        // Tuck the feet in while rolling. Collision and aim remain in world space.
        ctx.drawImage(spr, -10, -10, 20, 20);
    } else {
        ctx.scale(p.face, 1);
        ctx.drawImage(spr, -10, -11, p.w, p.h);
    }
    ctx.restore();
    drawStride(ctx, p, cam, bob);
}

function drawStride(ctx, p, cam, bob) {
    if (!bob || p.prone || p.inWater || arcadeReduceMotion.matches) return;
    const x = Math.round(p.x - cam), y = Math.round(p.y) + p.h;
    ctx.fillStyle = '#0a0a1b';
    ctx.fillRect(x + 1, y - 4, 6, 3);
    ctx.fillRect(x + 13, y - 3, 6, 3);
    ctx.fillStyle = p.ch.color;
    ctx.fillRect(x + (p.face > 0 ? 15 : 1), y - 3, 4, 1);
}

// Three signal towers. The exposed eye always lines up with the top platform.
function drawSentinel(ctx, g, x) {
    const colors = [
        ['#122231','#21414d','#40757c','#85b499','#ffce68'],
        ['#191937','#272854','#445198','#869fe3','#67f1ff'],
        null,
        ['#210f25','#421b30','#873448','#c55b4d','#ffb750']
    ][CONTRA.stageIdx];
    const [ink,deep,metal,edge,light] = colors;
    function block(dx,y,w,h,c) {
        ctx.fillStyle = c;
        ctx.fillRect(x+dx,y,w,h);
    }
    const pulse = (CONTRA.frame >> 3) % 5;
    const alive = g.coreHp > 0;
    block(0,0,128,270,ink);
    for (let j=0;j<3;j++) {
        const left=4+42*j;
        block(left,0,38,270,deep);
        block(left+2,0,3,270,metal);
        block(left+28,0,6,270,ink);
        for (let y=0;y<270;y+=21) {
            block(left+8,y,18,3,ink);
            block(left+30,y,2,9,alive && (y/21)%5===pulse ? light : metal);
        }
    }
    for (const y of [18,125,167,213]) {
        block(0,y,126,12,ink);
        block(1,y+1,126,2,edge);
        for(let i=0;i<12;i++) block(4+i*11,y+5,7,4,metal);
    }
    for (const y of [144,190]) {
        block(4,y,48,20,ink);
        block(6,y+2,30,16,metal);
        block(7,y+2,22,2,edge);
        for (let i=0;i<3;i++) block(36+i*4,y+4,2,11,deep);
    }
    // Symmetrical stepped armour, with a different silhouette for each stage.
    for (let i=0;i<9;i++) {
        const inset=Math.max(0,4-i)*4;
        block(inset,42+i*8,60-inset*2,8,ink);
        block(inset+3,44+i*8,54-inset*2,6,i<4 ? metal : deep);
    }
    for(let side=0;side<2;side++) {
        const plate=(dx,y,w,h,c)=>block(side ? 60-dx-w : dx,y,w,h,c);
        for(let j=0;j<5;j++) {
            const top=CONTRA.stageIdx===1 ? 56+j*3 : 30+j*5;
            plate(2+j*4,top,6,21-j,ink);
            plate(3+j*4,top+2,3,13,edge);
            plate(3+j*4,top+15,3,3,alive ? light : deep);
            plate(3+j*3,91+j*5,6,15,metal);
            plate(3+j*3,91+j*5,2,9,edge);
        }
        for(let j=0;j<3;j++) {
            plate(6+j*4,64+j*3,6,6,ink);
            plate(7+j*4,65+j*3,3,3,alive ? light : deep);
        }
    }
    block(23,48,14,13,ink);
    block(26,51,8,7,alive ? light : metal);
    block(15,78,30,21,ink);
    block(19,75,22,27,ink);
    if (!alive) return;
    const hot = g.coreFlash > 0;
    block(18,81,24,15,hot ? '#ffefa6' : '#af163f');
    block(21,78,18,21,hot ? '#ffefa6' : '#ec2944');
    block(20,83,20,10,hot ? '#fff' : '#ff7158');
    block(25,81,10,14,hot ? '#fff' : '#ffe676');
    block(28,83,4,10,ink);
    block(25,82,4,3,'#fff');
}
