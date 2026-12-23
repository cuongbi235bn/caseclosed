const CONTRA = {
    W: 480, H: 270, GROUND: 232, WATER_TOP: 252,
    chars: {
        Dan: { name: tx('THÁM TỬ'), color: '#3498db', hp: 5, speed: 2.25, fireCd: 13, jumpV: -7.2, jumps: 2, perk: tx('5 Máu • Hồi sinh an toàn lâu hơn'), weaponKeep: false, invBonus: 35 },
        GianDiep: { name: tx('ÁO ĐEN PHẢN BỘI'), color: '#e76e55', hp: 3, speed: 2.85, fireCd: 8, jumpV: -7.35, jumps: 2, perk: tx('3 Máu • Chạy nhanh • Bắn liên thanh'), weaponKeep: false, invBonus: 0 },
        SieuTrom: { name: tx('SIÊU TRỘM'), color: '#209cee', hp: 4, speed: 2.5, fireCd: 11, jumpV: -7.5, jumps: 2, perk: tx('4 Máu • Biến ảnh • Giữ súng'), weaponKeep: true, invBonus: 10 }
    },
    stages: [
        { name: tx('MÀN 1: RỪNG SƯƠNG ĐỎ'), sub: tx('Theo đường mòn đến tháp tín hiệu'), type: 'side', len: 5600,
          pal: { bld: '#151a30', win: 'rgba(247,213,29,.25)', ground: '#1b1726', gTop: '#3f7a3a', plat: '#2c3344', platTop: '#46506a', water: '#163f7a', waterTop: '#4aa3e8', wall: '#2a1a20' },
          ground: [[0,950,232],[1350,550,232],[2500,300,206],[2800,300,232],[3100,800,232],[4300,1300,232]],
          platforms: [[950,206,400],[1450,182,110],[1640,182,110],[1900,206,300],[2260,206,240],[1960,152,140],[2270,152,140],[3160,190,80],[3320,152,80],[3480,114,80],[3640,152,80],[3800,114,80],[3640,64,140],[3900,206,400],[4500,182,110],[4700,138,110]],
          caps: [[800,'M'],[2000,'S'],[3350,'L'],[4350,'R']], hearts: [3680],
          spawnStart: 420, spawnGap: 185, shooterRatio: 0.45, eSpeed: 0.9, eFire: 95, eBulletSpd: 2.3, jumperRatio: 0.2, eHpBonus: 0,
          gate: { coreHp: 40, turretHp: 6, turretCd: 95, wallX: 5250 } },
        { name: tx('MÀN 2: CẦU GÃY'), sub: tx('Vượt sông qua 3 cây cầu bị hỏa lực kiềm chế'), type: 'side', len: 5800,
          pal: { bld: '#1c1530', win: 'rgba(255,107,74,.22)', ground: '#241a2e', gTop: '#6a4f7a', plat: '#3a2c4a', platTop: '#8a6a9a', water: '#163f7a', waterTop: '#4aa3e8', wall: '#241428' },
          ground: [[0,800,232],[950,500,206],[1550,600,232],[2250,500,206],[2850,600,232],[3550,500,206],[4150,1650,232]],
          platforms: [[800,206,650],[900,150,180],[1300,150,180],[2250,206,600],[2350,150,180],[2700,150,180],[3550,206,600],[3650,150,180],[3950,150,180],[300,138,100],[500,96,90],[1600,182,90],[1800,138,90],[3000,138,100],[3200,96,90],[4400,182,110],[4700,138,110]],
          caps: [[600,'S'],[1700,'L'],[3100,'M'],[4500,'R']], hearts: [1300],
          spawnStart: 440, spawnGap: 175, shooterRatio: 0.5, eSpeed: 1.0, eFire: 85, eBulletSpd: 2.5, jumperRatio: 0.24, eHpBonus: 0,
          gate: { coreHp: 55, turretHp: 7, turretCd: 80, wallX: 5450 } },
        { name: tx('MÀN 3: CĂN CỨ BÍ MẬT'), sub: tx('Đổi làn, hạ 6 lính rồi giữ làn giữa'), type: 'base', targets: 6, coreHp: 24,
          pal: { bld: '#0e1f1c', win: 'rgba(87,217,255,.2)', ground: '#12241f', gTop: '#2a4a40', plat: '#1a332c', platTop: '#2f5a4c', water: '#163f7a', waterTop: '#4aa3e8' } },
        { name: tx('MÀN 4: PHÁO ĐÀI TỐI MẬT'), sub: tx('Đánh sập căn cứ của mạng lưới gián điệp'), type: 'side', len: 6000, officers: true,
          pal: { bld: '#2a1214', win: 'rgba(255,80,80,.25)', ground: '#26161a', gTop: '#7a3c30', plat: '#3d2228', platTop: '#8a5a54', water: '#0e2a4a', waterTop: '#3a7ec8', wall: '#33141c' },
          ground: [[0,900,232],[1000,500,206],[1600,700,232],[2400,500,206],[3000,700,232],[3800,500,206],[4400,1600,232]],
          platforms: [[900,206,100],[1500,206,100],[2300,206,100],[2900,206,100],[3700,206,100],[4300,206,100],[300,138,90],[500,96,80],[700,182,80],[1100,150,90],[1300,96,80],[1750,182,90],[1950,138,90],[2550,150,90],[2750,96,80],[3150,182,90],[3350,138,90],[3550,96,80],[3950,150,90],[4150,96,80],[4600,182,110],[4850,138,110],[5100,182,110]],
          caps: [[500,'S'],[1250,'L'],[2050,'M'],[2850,'R'],[3650,'S'],[4550,'L']], hearts: [1140],
          spawnStart: 420, spawnGap: 150, shooterRatio: 0.6, eSpeed: 1.2, eFire: 70, eBulletSpd: 2.75, jumperRatio: 0.3, eHpBonus: 1,
          gate: { coreHp: 90, turretHp: 8, turretCd: 62, wallX: 5650 } }
    ],
    pick: 'Dan', pick2: 'GianDiep', coOp: false, pickSlot: 0,
    running: false, raf: null, runId: 0, transitionTimer: null, lastTs: 0, accumulator: 0,
    players: [], enemies: [], bullets: [], ebullets: [], parts: [], pops: [], spawns: [], platforms: [], terrain: [], caps: [], hearts: [], pods: [], drops: [],
    gate: null, cam: 0, score: 0, frame: 0, state: 'play',
    stageIdx: 0, stage: null, base: null, shake: 0, hitstop: 0, paused: false, reinforceCd: 520,
    stats: { kills: 0, deaths: 0, shots: 0, frames: 0 },
    pool: { bullets: [], ebullets: [], parts: [] }
};

function contraSprite(matrix, scale) {
    const c = document.createElement('canvas');
    drawPixelArt(c, matrix, scale);
    return c;
}
const _contraSprCache = {};
function contraSpriteCached(key) {
    if (!_contraSprCache[key]) {
        const m = key === 'Dan' ? spriteDetective : key === 'GianDiep' ? spriteSpy : spriteKid;
        _contraSprCache[key] = contraSprite(m, 2);
    }
    return _contraSprCache[key];
}
function contraTintSprite() {
    if (!_contraSprCache.officer) {
        const base = contraSprite(spriteSpy, 2);
        const c = document.createElement('canvas');
        c.width = base.width; c.height = base.height;
        const x = c.getContext('2d');
        x.drawImage(base, 0, 0);
        x.globalCompositeOperation = 'source-atop';
        x.globalAlpha = 0.6;
        x.fillStyle = '#ff2d1a';
        x.fillRect(0, 0, c.width, c.height);
        _contraSprCache.officer = c;
    }
    return _contraSprCache.officer;
}

function enterContra() {
    SFX.click();
    switchScreen('contra-title-screen');
    renderArcadeTitle();
    drawPixelArt('ct-dan', spriteDetective, 5);
    drawPixelArt('ct-spy', spriteSpy, 5);
    drawPixelArt('ct-kid', spriteKid, 5);
    document.getElementById('contra-hi').innerText = 'HI-SCORE ' + (Number(readProgress('localStorage', 'cc_contra_hi')) || 0);
}

function contraGoSelect() {
    SFX.click();
    contraStopRun();
    CONTRA.pickSlot = 0;
    switchScreen('contra-select-screen');
    drawPixelArt('cs-dan', spriteDetective, 5);
    drawPixelArt('cs-spy', spriteSpy, 5);
    drawPixelArt('cs-kid', spriteKid, 5);
    contraRenderCharacterStats();
    document.querySelectorAll('.contra-char').forEach((el) => el.classList.remove('p1-picked', 'p2-picked'));
    contraSyncCoopBtn();
}

function contraToggleCoop() {
    if (window.matchMedia('(hover: none) and (pointer: coarse)').matches) return;
    CONTRA.coOp = !CONTRA.coOp;
    CONTRA.pickSlot = 0;
    SFX.click();
    document.querySelectorAll('.contra-char').forEach((el) => el.classList.remove('p1-picked', 'p2-picked'));
    contraSyncCoopBtn();
}

function contraSyncCoopBtn() {
    const btn = document.getElementById('contra-coop');
    const status = document.getElementById('contra-pick-status');
    if (!btn) return;
    const touchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (touchOnly) {
        CONTRA.coOp = false; CONTRA.pickSlot = 0;
        btn.disabled = true;
        btn.innerText = tx('1 NGƯỜI');
        btn.style.borderColor = '#777';
        if (status) status.innerText = tx('CHỌN ĐẶC VỤ P1');
        return;
    }
    btn.disabled = false;
    btn.innerText = CONTRA.coOp ? tx('2 NGƯỜI') : tx('1 NGƯỜI');
    btn.style.borderColor = CONTRA.coOp ? '#f7d51d' : '#fff';
    if (status) status.innerText = CONTRA.coOp && CONTRA.pickSlot === 1 ? tx('ĐÃ CHỌN P1. CHỌN ĐẶC VỤ P2') : tx('CHỌN ĐẶC VỤ P1');
}

function contraRenderCharacterStats() {
    document.querySelectorAll('.cc-hp').forEach((el) => {
        const count = Math.max(0, parseInt(el.dataset.hp, 10) || 0);
        el.innerHTML = Array.from({ length: count }, () => '<b></b>').join('');
    });
    document.querySelectorAll('.cc-bar').forEach((el) => {
        const level = Math.max(0, Math.min(5, parseInt(el.dataset.lv, 10) || 0));
        el.innerHTML = Array.from({ length: 5 }, (_, i) => '<b class="' + (i < level ? 'on' : '') + '"></b>').join('');
    });
}

function contraPick(key) {
    SFX.click();
    if (CONTRA.coOp && CONTRA.pickSlot === 0) {
        CONTRA.pick = key;
        CONTRA.pickSlot = 1;
        const card = document.querySelector('.contra-char[data-char="' + key + '"]');
        if (card) card.classList.add('p1-picked');
        contraSyncCoopBtn();
        return;
    }
    if (CONTRA.coOp) {
        CONTRA.pick2 = key; CONTRA.pickSlot = 2;
        const card = document.querySelector('.contra-char[data-char="' + key + '"]');
        if (card) card.classList.add('p2-picked');
    }
    else CONTRA.pick = key;
    if (readArcadeSave()) {
        showModal(tx('Chơi mới sẽ thay thế lượt arcade đã lưu. Bắt đầu lại?'), 'confirm', () => startContraGame());
        CONTRA.pickSlot = 0;
        document.querySelectorAll('.contra-char').forEach(el => el.classList.remove('p1-picked','p2-picked'));
        contraSyncCoopBtn();
    } else startContraGame();
}

function contraRetry() { startContraGame(); }

function contraClearInputs() {
    CONTRA.players.forEach((p) => {
        Object.keys(p.keys).forEach((key) => { p.keys[key] = false; });
        p.jumpQueued = 0; p.fireQueued = false; p.jumpBuf = 0;
    });
    document.querySelectorAll('.ct-btn.is-held').forEach((btn) => btn.classList.remove('is-held'));
}

function contraStopRun() {
    window.relayPlatform?.playing(false);
    CONTRA.running = false;
    if (CONTRA.raf) cancelAnimationFrame(CONTRA.raf);
    CONTRA.raf = null;
    CONTRA.runId++;
    clearTimeout(CONTRA.transitionTimer);
    CONTRA.transitionTimer = null;
    contraClearInputs();
    document.body.classList.remove('contra-full');
}

function exitContra() {
    if (CONTRA.running && !saveArcadeState()) {
        pauseArcade();
        showModal(tx('Máy đang chặn lưu dữ liệu hoặc đã hết chỗ. Thoát và bỏ tiến độ vừa chơi?'), 'confirm', leaveArcade);
        return;
    }
    leaveArcade();
}

function leaveArcade() {
    contraStopRun();
    if (relayOnly) enterContra();
    else switchScreen('mode-screen');
}

function contraMakePlayer(idx, charKey) {
    const ch = CONTRA.chars[charKey];
    return {
        idx, charKey, ch,
        x: 40 + idx * 40, y: CONTRA.GROUND - 22, w: 20, h: 22, vx: 0, vy: 0,
        hp: ch.hp, maxHp: ch.hp, lives: 2, weapon: 'N',
        face: 1, cd: 0, inv: 90, prone: false, onGround: false, jumps: 0, coyote: 0, jumpBuf: 0,
        out: false, flipTicks: 0, flipDir: 1, jumpQueued: 0, mf: 0, mx: 0, my: 0, seg: null, inWater: false, waterLock: 0,
        keys: { left: false, right: false, up: false, down: false, fire: false }
    };
}

function contraResize(force) {
    if (!force && !document.getElementById('contra-game-screen').classList.contains('active')) return;
    const cv = document.getElementById('contra-canvas');
    if (!cv) return;
    CONTRA.W = 480; CONTRA.H = 270; CONTRA.GROUND = 232; CONTRA.WATER_TOP = 252;
    cv.width = CONTRA.W; cv.height = CONTRA.H;
    const touch = matchMedia('(pointer: coarse)').matches;
    const margin = touch && innerWidth > innerHeight ? Math.min(innerWidth * .27, 280) : 0;
    const scale = Math.max(.1, Math.min((innerWidth - margin) / CONTRA.W, (innerHeight - 54) / CONTRA.H));
    cv.style.width = Math.round(CONTRA.W * scale) + 'px';
    cv.style.height = Math.round(CONTRA.H * scale) + 'px';
    const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 700;
    const hint = document.getElementById('cg-rotate');
    if (hint) hint.style.display = portrait ? 'block' : 'none';
    if (CONTRA.running) contraDraw();
}
window.addEventListener('resize', () => contraResize(false));

function startContraGame(saved = null) {
    const roster = CONTRA.coOp ? [CONTRA.pick, CONTRA.pick2] : [CONTRA.pick];
    contraStopRun();
    stopGameMusic();
    switchScreen('contra-game-screen');
    document.body.classList.add('contra-full');
    contraResize(true);
    CONTRA.players = roster.map((k, i) => contraMakePlayer(i, k));
    CONTRA.enemies = []; CONTRA.bullets = []; CONTRA.ebullets = []; CONTRA.parts = []; CONTRA.pops = []; CONTRA.drops = [];
    CONTRA.score = 0; CONTRA.frame = 0; CONTRA.state = 'play';
    CONTRA.shake = 0; CONTRA.hitstop = 0; CONTRA.stageIdx = 0; CONTRA.paused = false; CONTRA.pops = [];
    CONTRA.lastTs = performance.now(); CONTRA.accumulator = 0;
    CONTRA.reinforceCd = 520;
    CONTRA.stats = { kills: 0, deaths: 0, shots: 0, frames: 0, bestChain: 0, skills: 0 };
    CONTRA.runKey = 'arc-' + Date.now();
    document.getElementById('cg-supply').hidden = true;
    CONTRA.level = document.getElementById('arc-level').value;
    if (saved) {
        CONTRA.stageIdx = saved.stageIdx;
        CONTRA.score = saved.score;
        CONTRA.stats = saved.stats;
        CONTRA.frame = saved.frame;
        CONTRA.level = saved.level;
        CONTRA.runKey = saved.runKey;
    }
    document.getElementById('cg-overlay').style.display = 'none'; // FIX: cho phep choi lai sau khi thua
    document.getElementById('cg-overlay').classList.remove('is-win');
    document.getElementById('cg-bosswrap').style.display = 'none';
    const pauseBtn = document.getElementById('cg-pause');
    pauseBtn.innerText = '⏸'; pauseBtn.setAttribute('aria-label', tx('Tạm dừng'));
    contraBuildStage(saved);
    document.getElementById('cg-exit').hidden = false;
    document.getElementById('cg-pause').hidden = false;
    document.getElementById('cg-pause-menu').hidden = true;
    CONTRA.running = true;
    if (!saved) window.relayPlatform?.playing(true);
    updateGameMusic();
    if (CONTRA.raf) cancelAnimationFrame(CONTRA.raf);
    CONTRA.raf = requestAnimationFrame(contraLoop);
}

function contraSegAt(x) {
    let best = null;
    CONTRA.terrain.forEach((s) => { if (x >= s.x && x <= s.x + s.w) best = s; });
    return best;
}
function contraFloorAt(x, y) {
    // tim mat dat dung nhat tai x, cao hon hoac bang y (platform hoac dat)
    let floor = null;
    CONTRA.platforms.forEach((pl) => {
        if (x >= pl.x && x <= pl.x + pl.w && pl.y >= y - 4) { if (floor === null || pl.y < floor) floor = pl.y; }
    });
    const seg = contraSegAt(x);
    if (seg && seg.top >= y - 4) { if (floor === null || seg.top < floor) floor = seg.top; }
    return floor;
}

function contraBuildStage(saved = null) {
    CONTRA.chain = 0; CONTRA.chainTime = 0;
    CONTRA.parts = []; CONTRA.pops = []; CONTRA.reinforceCd = 480;
    CONTRA.hitstop = 0; CONTRA.shake = 0;
    CONTRA.players.forEach(p => {
        p.skillCd = 0; p.effect = 0; p.cd = 0; p.vx = 0; p.jumps = 0; p.onGround = false;
        p.waterLock = 0; p.coyote = 7; p.jumpBuf = 0; p.mf = 0; p.flipTicks = 0;
        if (p.out) p.lives = 0;
        if (CONTRA.level === 'story' && !saved) {
            p.lives = Math.max(3, p.lives);
            p.hp = p.maxHp;
        }
    });
    const st = CONTRA.stages[CONTRA.stageIdx];
    CONTRA.stage = st;
    CONTRA.enemies = []; CONTRA.bullets = []; CONTRA.ebullets = [];
    CONTRA.pods = []; CONTRA.drops = [];
    CONTRA.cam = 0; CONTRA.state = 'play';
    CONTRA.gate = null; CONTRA.base = null;
    if (st.type === 'side') {
        CONTRA.platforms = st.platforms.map(([x, y, w]) => ({ x, y, w }));
        CONTRA.terrain = st.ground.map(([x, w, top]) => ({ x, w, top }));
        CONTRA.spawns = [];
        let sx = st.spawnStart, si = 0;
        while (sx < st.len - 700) {
            const roll = Math.random();
            const seg = contraSegAt(sx + 10);
            const cands = CONTRA.platforms.filter((pl) => sx >= pl.x + 4 && sx <= pl.x + pl.w - 24 && pl.y < 200);
            if (st.officers && roll < 0.18 && seg) {
                CONTRA.spawns.push({ x: sx, type: 'officer', seg, done: false });
            } else if (roll < 0.52 && cands.length) {
                const pl = cands[Math.floor(Math.random() * cands.length)];
                CONTRA.spawns.push({ x: sx, type: 'pshooter', py: pl.y, done: false });
            } else if (seg) {
                if (Math.random() < st.shooterRatio) CONTRA.spawns.push({ x: sx, type: 'shooter', seg, done: false });
                else if (Math.random() < st.jumperRatio * 0.6) CONTRA.spawns.push({ x: sx, type: 'jumper', seg, done: false });
                else CONTRA.spawns.push({ x: sx, type: 'walker', seg, done: false });
            }
            if (si % 2 === 1 && contraSegAt(sx + 80)) CONTRA.spawns.push({ x: sx + 80, type: 'walker', seg: contraSegAt(sx + 80), done: false });
            sx += st.spawnGap + (si % 3) * 40; si++;
        }
        CONTRA.caps = [];
        CONTRA.pods = st.caps.map(([triggerX, type]) => ({ triggerX, type, spawned: false, active: false, dead: false, x: 0, y: 90, t: 0 }));
        CONTRA.hearts = (st.hearts || []).map((x) => ({ x, taken: false, t: Math.random() * 6, y0: 96 }));
        CONTRA.gate = {
            x: st.gate.wallX, entered: false,
            coreX: st.gate.wallX + 30, coreY: 88, coreHp: st.gate.coreHp, coreMax: st.gate.coreHp,
            turrets: [
                { x: st.gate.wallX + 12, y: 148, hp: st.gate.turretHp, cd: 70, alive: true, flash: 0 },
                { x: st.gate.wallX + 12, y: 194, hp: st.gate.turretHp, cd: 130, alive: true, flash: 0 }
            ]
        };
        // 3 bac tron len ngam ban core (tang tren cung ngang tam core)
        CONTRA.platforms.push(
            { x: st.gate.wallX - 310, y: 192, w: 110 },
            { x: st.gate.wallX - 200, y: 150, w: 110 },
            { x: st.gate.wallX - 96, y: 108, w: 110 }
        );
        CONTRA.players.forEach((p, i) => {
            p.x = 40 + i * 40; p.y = CONTRA.GROUND - 22; p.vy = 0; p.h = 22; p.prone = false; p.inWater = false;
            p.inv = 90 + p.ch.invBonus; p.out = false;
            if (p.hp <= 0) p.hp = p.maxHp;
        });
    } else {
        CONTRA.platforms = []; CONTRA.terrain = []; CONTRA.spawns = []; CONTRA.caps = []; CONTRA.hearts = []; CONTRA.pods = []; CONTRA.drops = [];
        CONTRA.base = { kills: 0, targets: st.targets, spawnCd: 70, core: { hp: st.coreHp, max: st.coreHp, open: false, announced: false, t: 0, dead: false } };
        CONTRA.players.forEach((p, i) => {
            p.x = CONTRA.W / 2 + (i === 0 ? -60 : 60); p.y = CONTRA.GROUND - 22; p.vy = 0; p.h = 22; p.prone = false; p.inWater = false;
            p.inv = 90 + p.ch.invBonus; p.out = false;
            if (p.hp <= 0) p.hp = p.maxHp;
        });
    }
    if (CONTRA.level === 'rush' && CONTRA.gate) {
        CONTRA.spawns = []; CONTRA.pods = []; CONTRA.hearts = [];
        CONTRA.cam = CONTRA.gate.x - 440;
        CONTRA.players.forEach((p,i) => { p.x = CONTRA.cam + 40 + i * 33; p.weapon = 'M'; });
        CONTRA.gate.coreHp = CONTRA.gate.coreMax = Math.round(CONTRA.gate.coreMax * 1.15);
    }
    if (saved) restoreArcadeState(saved);
    CONTRA.hudStamp = '';
    contraUpdateHUD();
    contraBanner(st.name, st.sub);
    saveArcadeState();
}

function contraBanner(text, sub) {
    const el = document.getElementById('cg-banner');
    el.innerHTML = text + (sub ? '<span class="cg-bannersub">' + sub + '</span>' : '');
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
}

function contraLoop(ts) {
    if (!CONTRA.running) return;
    const step = 1000 / 60;
    const delta = Math.min(50, Math.max(0, ts - CONTRA.lastTs));
    CONTRA.lastTs = ts;
    if (CONTRA.state === 'play' && !CONTRA.paused) {
        CONTRA.accumulator += delta;
        let updates = 0;
        while (CONTRA.accumulator >= step && updates < 3 && CONTRA.state === 'play') {
            contraUpdate();
            CONTRA.accumulator -= step;
            updates++;
        }
    } else if (CONTRA.state === 'stageclear') {
        CONTRA.accumulator += delta;
        while (CONTRA.accumulator >= step) {
            CONTRA.accumulator -= step;
            CONTRA.clearTicks++;
            if (CONTRA.clearTicks <= 42 && CONTRA.clearTicks % 7 === 0 && !arcadeReduceMotion.matches) {
                const g = CONTRA.gate;
                contraBurst((g?.coreX ?? 240) + Math.random()*42-20, 55 + Math.random()*75, 18, 5);
                CONTRA.shake = .55;
                playTone(330 + CONTRA.clearTicks * 16, 'triangle', .15, .09);
            }
            advanceArcadeParticles();
        }
    } else CONTRA.accumulator = 0;
    if (!CONTRA.paused) contraDraw();
    if (CONTRA.state === 'play' || CONTRA.state === 'stageclear') CONTRA.raf = requestAnimationFrame(contraLoop);
}

function contraTogglePause() {
    if (!CONTRA.running || CONTRA.state !== 'play') return;
    CONTRA.paused = !CONTRA.paused;
    window.relayPlatform?.playing(!CONTRA.paused);
    updateGameMusic();
    contraClearInputs();
    const btn = document.getElementById('cg-pause');
    btn.innerText = CONTRA.paused ? '▶' : '⏸';
    btn.setAttribute('aria-label', CONTRA.paused ? tx('Tiếp tục') : tx('Tạm dừng'));
    document.getElementById('cg-pause-menu').hidden = !CONTRA.paused;
    document.getElementById('cg-banner').classList.remove('show');
    if (CONTRA.paused) { syncArcadeMusic(); saveArcadeState(); contraDraw(); document.querySelector('#cg-pause-menu button').focus(); }
    CONTRA.lastTs = performance.now();
    SFX.click();
}

function contraAlive() { return CONTRA.players.filter((p) => !p.out); }
function contraNearest(x) {
    let best = null, bd = 1e9;
    contraAlive().forEach((p) => { const d = Math.abs(p.x - x); if (d < bd) { bd = d; best = p; } });
    return best;
}

function contraLoseLife(p) {
    p.lives--;
    CONTRA.stats.deaths++;
    if (!p.ch.weaponKeep) p.weapon = 'N';
    contraBurst(p.x + 10, p.y + 11, 10, 4);
    if (p.lives < 0) {
        p.out = true;
        if (CONTRA.players.every((pl) => pl.out)) {
            CONTRA.state = 'lose';
            finishArcadeRun();
            sfxBoom(true);
            const runId = CONTRA.runId;
            clearTimeout(CONTRA.transitionTimer);
            CONTRA.transitionTimer = setTimeout(() => {
                if (CONTRA.runId === runId && CONTRA.state === 'lose') contraShowOverlay('GAME OVER');
            }, 600);
        }
        return;
    }
    p.jumps = 0; p.coyote = 0; p.jumpBuf = 0; p.jumpQueued = 0; p.flipTicks = 0;
    p.hp = p.maxHp; p.inv = 150 + p.ch.invBonus; p.vy = 0; p.inWater = false;
    if (CONTRA.stage.type === 'side') {
        const seg = contraSegAt(CONTRA.cam + 60);
        p.x = Math.min(CONTRA.cam + 40 + p.idx * 40, CONTRA.cam + CONTRA.W - 40);
        p.y = (seg ? seg.top : CONTRA.GROUND) - 60;
    } else { p.x = CONTRA.W / 2 + (p.idx === 0 ? -60 : 60); p.y = CONTRA.GROUND - 60; }
}

function contraHurtP(p, n) {
    if (p.inv > 0 || p.out || CONTRA.state !== 'play') return;
    CONTRA.chain = 0; CONTRA.chainTime = 0;
    p.hp -= n; p.inv = CONTRA.level === 'story' ? 110 : 66;
    p.x -= p.face * 8; p.vy = -2; p.onGround = false;
    CONTRA.shake = Math.min(1, CONTRA.shake + 0.55);
    SFX.eliminate(); buzz([90, 40, 90]);
    if (p.hp <= 0) {
        p.hp = 0;
        sfxBoom(false);
        contraLoseLife(p);
    }
}

function contraKillEnemy(e, byP) {
    if (e.scored) return;
    e.scored = true;
    const base = arcadeChain(e.score || 100, byP);
    CONTRA.score += base;
    CONTRA.stats.kills++;
    playNoise(.09,.07);
    CONTRA.hitstop = 3;
    CONTRA.shake = Math.min(1, CONTRA.shake + 0.3);
    contraBurst(e.x + 10, e.y + 11, 8, 4);
    CONTRA.pops.push({ x: e.x + 2, y: e.y - 6, txt: '+' + base, life: 45 });
}

function contraBurst(x, y, n, spd) {
    for (let i = 0; i < n; i++) {
        const pt = CONTRA.pool.parts.pop() || {};
        pt.x = x; pt.y = y; pt.vx = (Math.random() - .5) * spd; pt.vy = -Math.random() * spd * 0.7; pt.life = 18 + Math.random() * 12;
        CONTRA.parts.push(pt);
    }
}

function contraSpawnBullet(x, y, vx, vy, opts) {
    const b2 = CONTRA.pool.bullets.pop() || {};
    b2.x = x; b2.y = y; b2.vx = vx; b2.vy = vy;
    b2.spread = !!(opts && opts.spread);
    b2.laser = !!(opts && opts.laser);
    b2.dmg = (opts && opts.dmg) || 1;
    b2.z = (opts && opts.z) || 0; b2.lane = (opts && opts.lane) || 0; b2.zs = (opts && opts.zs) || 0.028;
    b2.owner = (opts && opts.owner) || 0;
    CONTRA.bullets.push(b2);
}

function contraSpawnEBullet(x, y, vx, vy) {
    const b2 = CONTRA.pool.ebullets.pop() || {};
    b2.x = x; b2.y = y; b2.vx = vx; b2.vy = vy;
    CONTRA.ebullets.push(b2);
}

function contraFireWeapon(p) {
    const K = p.keys;
    CONTRA.stats.shots++;
    let ax = p.face, ay = 0;
    const moving = K.left || K.right;
    if (K.up) { ay = -1; if (!moving) ax = 0; }
    else if (K.down) {
        if (p.prone) { ay = 0; ax = p.face; } // nam sap: ban ngang sat dat
        else {
            ay = 1; // cheo xuong khi di chuyen, thang xuong khi tren khong
            if (!moving && p.onGround) { ay = 0; ax = p.face; }
            if (!moving && !p.onGround) ax = 0;
        }
    }
    const inBase = CONTRA.stage.type === 'base';
    if (inBase) { ay = 0; ax = 0; }
    const mzX = p.x + p.w / 2 + ax * 12, mzY = p.y + (p.prone ? 10 : (ay < 0 ? 0 : 9));
    p.mf = 3; p.mx = mzX; p.my = mzY;
    const spd = p.weapon === 'R' ? 9.5 : 6.5;
    if (p.weapon === 'S') {
        const live = CONTRA.bullets.reduce((n, b2) => n + (b2.spread && b2.owner === p.idx ? 1 : 0), 0);
        const allow = Math.min(5, 10 - live);
        if (allow > 0) {
            const base = Math.atan2(ay, ax || 0.001);
            for (let i = 0; i < allow; i++) {
                const a = base + (i - (allow - 1) / 2) * 0.17;
                if (inBase) contraSpawnBullet(0, 0, 0, 0, { z: 0.06, lane: (mzX - CONTRA.W / 2) / 150 + (i - (allow - 1) / 2) * 0.09, spread: true, owner: p.idx });
                else contraSpawnBullet(mzX, mzY, Math.cos(a) * 6.5, Math.sin(a) * 6.5, { spread: true, owner: p.idx });
            }
            p.cd = 15; playTone(660, 'square', 0.05, 0.09);
        } else p.cd = 3;
    } else if (p.weapon === 'L') {
        for (let i = CONTRA.bullets.length - 1; i >= 0; i--) {
            if (CONTRA.bullets[i].laser && CONTRA.bullets[i].owner === p.idx) {
                CONTRA.pool.bullets.push(CONTRA.bullets[i]);
                CONTRA.bullets.splice(i, 1);
            }
        }
        if (inBase) contraSpawnBullet(0, 0, 0, 0, { z: 0.06, lane: (mzX - CONTRA.W / 2) / 150, laser: true, dmg: 3, zs: 0.05, owner: p.idx });
        else {
            const len = Math.hypot(ax, ay) || 1;
            contraSpawnBullet(mzX, mzY, ax / len * 12, ay / len * 12, { laser: true, dmg: 3, owner: p.idx });
        }
        p.cd = 20; playTone(1200, 'sawtooth', 0.08, 0.1);
    } else {
        if (inBase) {
            contraSpawnBullet(0, 0, 0, 0, { z: 0.06, lane: (mzX - CONTRA.W / 2) / 150, zs: p.weapon === 'R' ? 0.036 : 0.028, owner: p.idx });
        } else {
            const len = Math.hypot(ax, ay) || 1;
            contraSpawnBullet(mzX, mzY, ax / len * spd, ay / len * spd, { owner: p.idx });
        }
        p.cd = p.weapon === 'M' ? 7 : p.ch.fireCd;
        playTone(880, 'square', 0.04, 0.07);
    }
}

// A pair of rapid taps can arrive between two animation frames.
function queueArcadeJump(p) {
    if (p && !p.out) p.jumpQueued = Math.min(2, p.jumpQueued + 1);
}

function contraUpdatePlayer(p) {
    const ch = p.ch, K = p.keys, st = CONTRA.stage;
    if (p.out) return;
    if (p.skillCd > 0) p.skillCd--;
    if (p.effect > 0) p.effect--;
    if (p.cd > 0) p.cd--;
    if (p.inv > 0) p.inv--;
    if (p.mf > 0) p.mf--;
    p.vx = 0;
    const spdMul = p.inWater ? 0.55 : 1;
    if (K.left) { p.vx = -ch.speed * spdMul; p.face = -1; }
    if (K.right) { p.vx = ch.speed * spdMul; p.face = 1; }
    const wantProne = !!(K.down && p.onGround && !p.inWater && !K.left && !K.right);
    if (wantProne !== p.prone) {
        const feet = p.y + p.h;
        p.prone = wantProne;
        p.h = wantProne ? 14 : 22;
        p.y = feet - p.h;
    }
    if (p.flipTicks > 0) p.flipTicks--;
    if (p.coyote > 0) p.coyote--;
    if (p.jumpBuf > 0) p.jumpBuf--;
    if (p.onGround || p.inWater) p.coyote = 7;
    if (p.jumpQueued) { p.jumpQueued--; p.jumpBuf = 7; }
    if (p.jumpBuf > 0) {
        if (K.down && p.onGround && CONTRA.platforms.some(pl =>
            Math.abs(p.y + p.h - pl.y) < 1 && p.x + p.w > pl.x && p.x < pl.x + pl.w)) {
            p.y += 3; p.onGround = false; p.jumpBuf = 0; p.coyote = 0;
        } else if (p.inWater) {
            // nhay khoi nuoc — waterLock chong re-entry ngay lap tuc
            p.jumpBuf = 0; p.coyote = 0; p.inWater = false;
            p.vy = -8.2; p.onGround = false; p.jumps = 1; p.waterLock = 10;
            playTone(400, 'square', 0.06, 0.1);
            contraBurst(p.x + 10, CONTRA.WATER_TOP, 6, 3);
        } else if (p.jumps < ch.jumps) {
            const airJump = !p.onGround && p.coyote <= 0;
            p.jumpBuf = 0; p.coyote = 0;
            p.jumps = airJump ? 2 : 1;
            p.vy = ch.jumpV; p.onGround = false;
            if (airJump) {
                p.flipTicks = FLIP_FRAMES;
                p.flipDir = p.face;
                contraBurst(p.x + 10, p.y + p.h, 6, 2);
            }
            playTone(airJump ? 640 : 320, 'square', 0.07, 0.1);
        }
    }
    const fire = K.fire || p.fireQueued;
    p.fireQueued = false;
    if (fire && p.cd <= 0) {
        contraFireWeapon(p);
        if (p.rapid) p.cd = Math.max(3, Math.round(p.cd * (1 - p.rapid * .14)));
        if (p.charKey === 'GianDiep' && p.effect > 0) p.cd = Math.ceil(p.cd * .48);
    }
    const prevFeet = p.y + p.h;
    if (!p.inWater) { p.vy += 0.45; p.x += p.vx; p.y += p.vy; }
    else { p.x += p.vx; p.vy = 0; }
    if (p.y < 6) { p.y = 6; p.vy = Math.max(0, p.vy); }
    p.onGround = false;
    if (st.type === 'side') {
        const cx = p.x + p.w / 2;
        const seg = contraSegAt(cx);
        p.seg = seg;
        if (seg && p.y + p.h >= seg.top) {
            if (p.inWater) { p.inWater = false; }
            p.y = seg.top - p.h; p.vy = 0; p.onGround = true; p.jumps = 0;
        }
        CONTRA.platforms.forEach((pl) => {
            if (p.inWater) return;
            if (p.vy >= 0 && prevFeet <= pl.y + 1 && p.y + p.h >= pl.y && p.x + p.w > pl.x && p.x < pl.x + pl.w) {
                p.y = pl.y - p.h; p.vy = 0; p.onGround = true; p.jumps = 0;
            }
        });
        // roi xuong nuoc → BOI (khong chet — dung nuoc la tuyen duong nhu Contra)
        if (p.waterLock > 0) p.waterLock--;
        if (!p.inWater && !seg && p.waterLock <= 0 && p.y + p.h >= CONTRA.WATER_TOP + 6) {
            p.inWater = true; p.y = CONTRA.WATER_TOP - 8; p.vy = 0; p.jumps = 0;
            playTone(220, 'sine', 0.12, 0.14);
            contraBurst(cx, CONTRA.WATER_TOP, 10, 3);
        }
        const lead = Math.max(...CONTRA.players.filter((q) => !q.out).map((q) => q.x), p.x);
        CONTRA.cam = Math.max(0, Math.min(Math.max(CONTRA.cam, lead - 170), CONTRA.gate.x - 362));
        if (p.x < CONTRA.cam + 2) p.x = CONTRA.cam + 2;
        if (p.x > CONTRA.cam + CONTRA.W - p.w - 2) p.x = CONTRA.cam + CONTRA.W - p.w - 2;
        if (CONTRA.gate && p.x + p.w > CONTRA.gate.x - 6) p.x = CONTRA.gate.x - 6 - p.w;
    } else {
        if (p.y + p.h >= CONTRA.GROUND) { p.y = CONTRA.GROUND - p.h; p.vy = 0; p.onGround = true; p.jumps = 0; }
        if (p.x < 30) p.x = 30;
        if (p.x > CONTRA.W - p.w - 30) p.x = CONTRA.W - p.w - 30;
    }
    if (p.onGround || p.inWater) p.flipTicks = 0;
}

function contraSpawnGroundEnemy(s, st) {
    const seg = s.seg || contraSegAt(s.x + 10);
    if (!seg) return;
    const common = { x: s.x, y: seg.top - 22, w: 20, h: 22, segTop: seg.top, minX: seg.x + 2, maxX: seg.x + seg.w - 22, face: -1, flash: 0, tele: 0, onGround: true, vy: 0, vx: 0 };
    if (s.type === 'officer') CONTRA.enemies.push({ ...common, type: 'officer', hp: 4, cd: 70, burst: 0, spr: contraTintSprite(), score: 300 });
    else if (s.type === 'jumper') CONTRA.enemies.push({ ...common, type: 'jumper', hp: 2 + st.eHpBonus, cd: 40 + Math.random() * 40, spr: contraSprite(spriteKid, 2), score: 150 });
    else if (s.type === 'shooter') CONTRA.enemies.push({ ...common, type: 'shooter', hp: 2 + st.eHpBonus, cd: 40 + Math.random() * 40, spr: contraSprite(spriteSpy, 2), score: 150 });
    else CONTRA.enemies.push({ ...common, type: 'walker', hp: 2 + st.eHpBonus, cd: 0, spr: contraSprite(spriteSpy, 2), score: 100 });
}

function contraUpdateSide() {
    const st = CONTRA.stage;
    CONTRA.spawns.forEach((s) => {
        if (!s.done && s.x < CONTRA.cam + CONTRA.W + 60) {
            s.done = true;
            if (s.type === 'pshooter') {
                CONTRA.enemies.push({ x: s.x, y: s.py - 22, w: 20, h: 22, type: 'shooter', hp: 2 + st.eHpBonus, cd: 40 + Math.random() * 40, face: -1, flash: 0, tele: 0, spr: contraSprite(spriteSpy, 2), score: 150 });
            } else contraSpawnGroundEnemy(s, st);
        }
    });
    // pod bay (fly-by weapon carrier)
    const lead = contraAlive().length ? Math.max(...contraAlive().map((p) => p.x)) : 0;
    CONTRA.pods.forEach((pod) => {
        if (pod.dead) return;
        if (!pod.spawned) {
            if (lead > pod.triggerX) {
                pod.spawned = true; pod.active = true;
                pod.x = CONTRA.cam + CONTRA.W + 30; pod.y = 80; pod.t = 0;
                playTone(500, 'square', 0.08, 0.1);
            }
            return;
        }
        if (!pod.active) return;
        pod.t++; pod.x -= 2.2;
        pod.y = 80 + Math.sin(pod.t * 0.045) * 46;
        if (pod.x < CONTRA.cam - 40) pod.dead = true;
    });
    // drop vu khi roi
    CONTRA.drops.forEach((d) => {
        if (d.taken) return;
        if (!d.landed) {
            const prevY = d.y;
            d.vy += 0.3; d.y += d.vy;
            const floor = contraFloorAt(d.x + 7, prevY + 10);
            if (floor !== null && d.y + 12 >= floor) { d.y = floor - 12; d.landed = true; d.vy = 0; }
            if (d.y > CONTRA.H + 30) d.taken = true;
        }
        for (const p of contraAlive()) {
            if (p.x < d.x + 14 && p.x + p.w > d.x && p.y < d.y + 12 && p.y + p.h > d.y) {
                d.taken = true; p.weapon = d.type; CONTRA.score += 50;
                playTone(1046, 'square', 0.09, 0.12);
                setTimeout(() => playTone(1568, 'square', 0.12, 0.12), 80);
                break;
            }
        }
    });
    CONTRA.enemies.forEach((e) => {
        if (e.flash > 0) e.flash--;
        if (e.hp <= 0) return;
        const tp = contraNearest(e.x);
        if (e.type === 'walker') {
            if (tp) e.face = tp.x > e.x ? 1 : -1;
            const charge = (tp && tp.seg && tp.seg.top === e.segTop) ? 1.6 : 1;
            const sp = (e.type === 'officer' ? st.eSpeed * 0.85 : st.eSpeed) * charge;
            e.x += e.face * sp;
            if (e.x < e.minX) { e.x = e.minX; e.face = 1; }
            if (e.x > e.maxX) { e.x = e.maxX; e.face = -1; }
            e.y = e.segTop - 22;
        } else if (e.type === 'jumper') {
            e.cd--;
            if (e.onGround) {
                e.y = e.segTop - 22; e.vy = 0;
                if (e.cd <= 0 && tp) {
                    e.vy = -5.4; e.vx = (tp.x > e.x ? 1 : -1) * 1.5; e.onGround = false; e.cd = 55 + Math.random() * 25;
                    playTone(180, 'square', 0.05, 0.08);
                }
            } else {
                e.x += e.vx; e.vy += 0.32; e.y += e.vy;
                const seg2 = contraSegAt(e.x + 10);
                if (seg2 && e.vy > 0 && e.y + 22 >= seg2.top) { e.y = seg2.top - 22; e.segTop = seg2.top; e.minX = seg2.x + 2; e.maxX = seg2.x + seg2.w - 22; e.onGround = true; }
                if (!seg2 && e.y > CONTRA.WATER_TOP) { e.hp = 0; contraBurst(e.x + 10, CONTRA.WATER_TOP, 6, 3); }
            }
        } else {
            if (tp) e.face = tp.x > e.x ? 1 : -1;
            if (e.segTop !== undefined) {
                const dd = tp ? Math.abs(tp.x - e.x) : 999;
                if (tp && dd < 80 && e.x > e.minX + 6) e.x -= e.face * 0.5;
                else if (tp && dd > 230 && e.x < e.maxX - 6) e.x += e.face * 0.4;
                e.y = e.segTop - 22;
            }
            e.cd--;
            e.tele = e.cd > 0 && e.cd < 14 && tp && Math.abs(tp.x - e.x) < 420;
            if (tp && e.cd <= 0 && Math.abs(tp.x - e.x) < 420) {
                const dx = (tp.x + 10) - (e.x + 10), dy = (tp.y + 11) - (e.y + 11), len = Math.hypot(dx, dy) || 1;
                if (e.type === 'officer') {
                    if (!e.burst) { contraSpawnEBullet(e.x + 10, e.y + 9, dx / len * st.eBulletSpd, dy / len * st.eBulletSpd); e.burst = 1; e.cd = 10; }
                    else if (e.burst === 1) { contraSpawnEBullet(e.x + 10, e.y + 9, dx / len * st.eBulletSpd * 1.08, dy / len * st.eBulletSpd * 1.08); e.burst = 2; e.cd = 10; }
                    else { contraSpawnEBullet(e.x + 10, e.y + 9, dx / len * st.eBulletSpd * 1.16, dy / len * st.eBulletSpd * 1.16); e.burst = 0; e.cd = st.eFire; }
                } else {
                    contraSpawnEBullet(e.x + 10, e.y + 9, dx / len * st.eBulletSpd, dy / len * st.eBulletSpd);
                    e.cd = st.eFire + Math.random() * 22;
                }
                sfxTach();
            }
        }
        contraAlive().forEach((p) => {
            if (p.inv <= 0 && p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y) contraHurtP(p, 1);
        });
    });
    CONTRA.enemies = CONTRA.enemies.filter((e) => e.hp > 0 && e.x > CONTRA.cam - 80);
    // tang vien 2 dau man hinh (kieu Contra: linh chay tu ca hai phia)
    if (CONTRA.reinforceCd === undefined) CONTRA.reinforceCd = 420;
    CONTRA.reinforceCd--;
    if (CONTRA.reinforceCd <= 0) {
        CONTRA.reinforceCd = Math.max(200, 380 - CONTRA.stageIdx * 50);
        if (CONTRA.enemies.length < 6 && !CONTRA.gate.entered) {
            const fromRight = Math.random() < 0.6;
            const rx = fromRight ? CONTRA.cam + CONTRA.W + 30 : CONTRA.cam - 30;
            const rseg = contraSegAt(rx + 10);
            if (rseg) contraSpawnGroundEnemy({ x: rx, type: 'walker', seg: rseg }, st);
        }
    }
    // CONG: than thanh + core + tru phao
    const g = CONTRA.gate;
    if (g && !g.entered && CONTRA.cam + CONTRA.W > g.x - 40) {
        g.entered = true;
        contraBanner(BOSS_NAMES[CONTRA.stageIdx], tx('Leo lên bục cao nhất để phá lõi đỏ'));
        g.cycle = 0; g.phase = 1;
        document.getElementById('cg-bosswrap').style.display = 'block';
        playTone(70, 'sawtooth', 0.5, 0.2);
    }
    if (g && g.entered) {
        if (g.coreFlash > 0) g.coreFlash--;
        updateArcadeBoss(g);
        g.turrets.forEach((t, ti) => {
            if (!t.alive) return;
            if (t.flash > 0) t.flash--;
            t.cd--;
            t.tele = t.cd > 0 && t.cd < 20;
            if (t.cd <= 0) {
                t.tele = false;
                t.cd = st.gate.turretCd + ti * 16;
                const tp = contraNearest(t.x);
                if (tp) {
                    const dx = (tp.x + 10) - t.x, dy = (tp.y + 11) - (t.y + 6), len = Math.hypot(dx, dy) || 1;
                    contraSpawnEBullet(t.x - 4, t.y + 6, dx / len * st.eBulletSpd * 1.05, dy / len * st.eBulletSpd * 1.05);
                    t.flash = 5;
                    sfxTach();
                }
            }
        });
    }
}

function contraUpdateBase() {
    const st = CONTRA.stage, bs = CONTRA.base;
    if (!bs) return;
    const core = bs.core;
    if (!core.dead) {
        core.t++;
        const unlocked = bs.kills >= bs.targets;
        core.open = unlocked && (core.t % 204) < 138;
        if (unlocked && !core.announced) {
            core.announced = true;
            core.t = 0;
            contraBanner(tx('LÕI CĂN CỨ ĐÃ MỞ!'), tx('Bắn vào lõi sáng trước khi cửa giáp khép lại'));
            playTone(920, 'square', 0.12, 0.12);
        }
    }
    bs.spawnCd--;
    if (bs.spawnCd <= 0) {
        bs.spawnCd = core.announced ? 105 : 84;
        CONTRA.enemies.push({ lane: (Math.floor(Math.random() * 5) - 2) * .38, z: 0, speed: .0065 + Math.random() * .0015, hp: 1 + (st.eHpBonus || 0), type: 'runner', w: 20, h: 22, spr: contraSprite(spriteSpy, 2) });
    }
    CONTRA.enemies.forEach((e) => {
        e.z += e.speed;
        if (e.z >= 1) {
            e.hp = 0;
            const laneX = CONTRA.W / 2 + e.lane * 150;
            for (const p of contraAlive()) {
                if (Math.abs(p.x + 10 - laneX) < 24 && p.y + p.h > 214) contraHurtP(p, 1);
            }
        }
    });
    CONTRA.enemies = CONTRA.enemies.filter((e) => e.hp > 0);
    if (core.open && !core.dead && core.t % 30 === 0) {
        const tp = contraNearest(CONTRA.W / 2) || CONTRA.players[0];
        const dx = (tp.x + 10) - CONTRA.W / 2, dy = (tp.y + 11) - (CONTRA.H * 0.44), len = Math.hypot(dx, dy) || 1;
        contraSpawnEBullet(CONTRA.W / 2, CONTRA.H * 0.44, dx / len * 2.3, dy / len * 2.3);
        sfxTach();
    }
}

function contraStageClear() {
    if (CONTRA.state !== 'play') return;
    CONTRA.state = 'stageclear';
    window.relayPlatform?.playing(false);
    stopGameMusic();
    CONTRA.clearTicks = 0;
    CONTRA.bullets = []; CONTRA.ebullets = [];
    CONTRA.score += 1000;
    sfxBoom(false);
    const next = CONTRA.stages[CONTRA.stageIdx + 1];
    contraClearInputs();
    contraUpdateHUD();
    saveArcadeState();
    const from = CONTRA.stageIdx;
    const runId = CONTRA.runId;
    contraBanner(tx('MÀN ') + (CONTRA.stageIdx + 1) + tx(' HOÀN THÀNH!'), next ? tx('TIẾN LÊN: ') + next.name : tx('HÀNH TRÌNH KHÉP LẠI'));
    clearTimeout(CONTRA.transitionTimer);
    CONTRA.transitionTimer = setTimeout(() => {
        if (CONTRA.runId !== runId || CONTRA.stageIdx !== from || CONTRA.state !== 'stageclear') return;
        cancelAnimationFrame(CONTRA.raf);
        if (!next) {
            CONTRA.state = 'win';
            finishArcadeRun();
            contraShowOverlay(tx('SỨ MỆNH HOÀN THÀNH!'));
        } else {
            CONTRA.state = 'supply';
            const menu = document.getElementById('cg-supply');
            document.getElementById('cg-banner').classList.remove('show');
            document.getElementById('cg-next-stage').textContent = next.name;
            menu.hidden = false;
            menu.querySelector('button').focus();
        }
    }, next ? 1450 : 2100);
}

async function takeSupply(choice) {
    if (!CONTRA.running || CONTRA.state !== 'supply' || window.relayPlatform?.pending) return;
    if (window.relayPlatform && CONTRA.stageIdx === 1) {
        const id = CONTRA.runId;
        await window.relayPlatform.midgame();
        if (id !== CONTRA.runId || CONTRA.state !== 'supply') return;
    }
    document.getElementById('cg-supply').hidden = true;
    for (const p of CONTRA.players) {
        if (choice === 'heal') {
            if (p.hp === p.maxHp || CONTRA.level === 'story') p.lives = Math.min(5, p.lives + 1);
            p.hp = Math.min(p.maxHp, p.hp + 3);
        } else if (choice === 'power') p.rapid = (p.rapid || 0) + 1;
        else p.recharge = (p.recharge || 0) + 1;
    }
    CONTRA.stageIdx++;
    contraBuildStage();
    window.relayPlatform?.playing(true);
    updateGameMusic();
    CONTRA.lastTs = performance.now();
    CONTRA.accumulator = 0;
    CONTRA.raf = requestAnimationFrame(contraLoop);
    if (document.hidden) pauseArcade();
}

function contraUpdate() {
    if (CONTRA.hitstop > 0) { CONTRA.hitstop--; return; }
    const st = CONTRA.stage;
    CONTRA.frame++;
    CONTRA.stats.frames++;
    if (CONTRA.chainTime > 0 && --CONTRA.chainTime === 0) CONTRA.chain = 0;
    if (CONTRA.frame % 180 === 0) saveArcadeState();
    CONTRA.players.forEach((p) => contraUpdatePlayer(p));
    if (st.type === 'side') contraUpdateSide(); else contraUpdateBase();
    const g = CONTRA.gate;
    if (CONTRA.state !== 'play') return;
    const liveB = [];
    for (const bl of CONTRA.bullets) {
        if (CONTRA.state !== 'play') break;
        let dead = false;
        if (st.type === 'side') {
            bl.x += bl.vx; bl.y += bl.vy || 0;
            dead = bl.x < CONTRA.cam - 20 || bl.x > CONTRA.cam + CONTRA.W + 20 || bl.y < -20 || bl.y > CONTRA.H + 20;
            if (!dead) for (const e of CONTRA.enemies) {
                if (e.hp <= 0) continue;
                if (bl.x > e.x && bl.x < e.x + e.w && bl.y > e.y && bl.y < e.y + e.h) {
                    e.hp -= bl.dmg; e.flash = 4;
                    if (e.hp <= 0) contraKillEnemy(e, CONTRA.players[bl.owner]); else playTone(200, 'square', 0.05, 0.08);
                    dead = true; break;
                }
            }
            // dan trung pod bay → roi vu khi
            if (!dead) for (const pod of CONTRA.pods) {
                if (pod.active && !pod.dead && bl.x > pod.x - 4 && bl.x < pod.x + 20 && bl.y > pod.y - 4 && bl.y < pod.y + 14) {
                    pod.dead = true;
                    CONTRA.score += 100;
                    CONTRA.drops.push({ x: pod.x + 2, y: pod.y, vy: -1.5, type: pod.type, taken: false, landed: false });
                    SFX.eliminate(); contraBurst(pod.x + 8, pod.y + 5, 8, 4);
                    dead = true; break;
                }
            }
            // dan trung CONG: tru phao + core
            if (!dead && g && g.entered) {
                for (const t of g.turrets) {
                    if (t.alive && bl.x > t.x - 2 && bl.x < t.x + 16 && bl.y > t.y - 2 && bl.y < t.y + 14) {
                        t.hp -= bl.dmg; t.flash = 4; playTone(240, 'square', 0.05, 0.09);
                        if (t.hp <= 0) {
                            t.alive = false; CONTRA.score += 500;
                            sfxBoom(false); contraBurst(t.x + 7, t.y + 6, 14, 5);
                            CONTRA.pops.push({ x: t.x - 4, y: t.y - 8, txt: '+500', life: 45 });
                        }
                        dead = true; break;
                    }
                }
                if (!dead && bl.x > g.coreX - 10 && bl.x < g.coreX + 10 && bl.y > g.coreY - 12 && bl.y <= g.coreY + 12) {
                    g.coreHp -= bl.dmg; g.coreFlash = 4;
                    playTone(300, 'square', 0.06, 0.1);
                    CONTRA.shake = Math.min(1, CONTRA.shake + 0.15);
                    if (g.coreHp <= 0) {
                        CONTRA.score += 2500; sfxBoom(true); CONTRA.shake = 1;
                        contraBurst(g.coreX, g.coreY, 30, 8);
                        contraStageClear();
                    }
                    dead = true;
                }
            }
        } else {
            bl.z += bl.zs || 0.028;
            const by = baseY(1 - bl.z);
            if (bl.z >= 1) dead = true;
            const bs = CONTRA.base;
            if (!bs) { CONTRA.pool.bullets.push(bl); continue; }
            if (!dead) for (const e of CONTRA.enemies) {
                if (e.hp <= 0) continue;
                if (Math.abs(bl.lane - e.lane) < .16 && Math.abs(1 - bl.z - e.z) < .10) {
                    e.hp -= bl.dmg;
                    if (e.hp <= 0) {
                        bs.kills++;
                        CONTRA.stats.kills++;
                        CONTRA.score += arcadeChain(100, CONTRA.players[bl.owner]);
                        playNoise(.08, .08); CONTRA.hitstop = 2;
                        contraBurst(CONTRA.W / 2 + e.lane * 150 * e.z, by - 10, 6, 3);
                    } else playTone(200, 'square', 0.05, 0.08);
                    dead = true; break;
                }
            }
            if (!dead && bs.core && !bs.core.dead && bs.core.open && Math.abs(bl.lane) < 0.15 && bl.z > 0.8) {
                bs.core.hp -= bl.dmg;
                playTone(300, 'square', 0.06, 0.1);
                CONTRA.shake = Math.min(1, CONTRA.shake + 0.15);
                if (bs.core.hp <= 0) {
                    bs.core.dead = true;
                    CONTRA.score += 2000; sfxBoom(true); CONTRA.shake = 1;
                    contraBurst(CONTRA.W / 2, CONTRA.H * 0.4, 30, 8);
                    contraStageClear();
                }
                dead = true;
            }
        }
        if (dead) CONTRA.pool.bullets.push(bl); else liveB.push(bl);
    }
    CONTRA.bullets = CONTRA.state === 'play' ? liveB : [];
    if (CONTRA.state !== 'play') return;
    const liveE = [];
    for (const bl of CONTRA.ebullets) {
        bl.x += bl.vx; bl.y += bl.vy;
        if (bl.x < CONTRA.cam - 40 || bl.x > CONTRA.cam + CONTRA.W + 60 || bl.y > CONTRA.H + 20 || bl.y < -20) { CONTRA.pool.ebullets.push(bl); continue; }
        let hit = false;
        contraAlive().forEach((p) => {
            if (!hit && p.inv <= 0 && bl.x > p.x + 3 && bl.x < p.x + p.w - 3 && bl.y > p.y + 3 && bl.y < p.y + p.h - 3) { contraHurtP(p, 1); hit = true; }
        });
        if (hit) CONTRA.pool.ebullets.push(bl); else liveE.push(bl);
    }
    CONTRA.ebullets = liveE;
    if (st.type === 'side') {
        CONTRA.hearts.forEach((h) => {
            if (h.taken) return;
            h.t += 0.07;
            if (h.y0 === undefined) h.y0 = 96;
            const heartY = h.y0 + Math.sin(h.t * 3) * 5;
            for (const p of contraAlive()) {
                if (p.x < h.x + 18 && p.x + p.w > h.x && p.y < heartY + 16 && p.y + p.h > heartY) {
                    h.taken = true;
                    if (p.lives < 5) p.lives++;
                    CONTRA.score += 200;
                    playTone(784, 'square', 0.08, 0.12);
                    setTimeout(() => playTone(1046, 'square', 0.1, 0.12), 90);
                    contraBurst(h.x + 9, h.y0, 6, 3);
                    break;
                }
            }
        });
    }
    advanceArcadeParticles();
    contraUpdateHUD();
}

function advanceArcadeParticles() {
    const liveP = [];
    for (const pt of CONTRA.parts) { pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.2; pt.life--; if (pt.life > 0) liveP.push(pt); else CONTRA.pool.parts.push(pt); }
    CONTRA.parts = liveP;
    CONTRA.pops = CONTRA.pops.filter((pp) => { pp.y -= 0.5; return --pp.life > 0; });
}

function contraUpdateHUD() {
    const st = CONTRA.stage;
    const p1 = CONTRA.players[0], p2 = CONTRA.players[1];
    const WCOL = { N: '#b9c4c3', M: '#c9a20a', S: '#c96a2a', L: '#1d8fc4', R: '#3fae5c' };
    const stamp = [CONTRA.stageIdx, CONTRA.score, CONTRA.chain, ...CONTRA.players.flatMap(p =>
        [p.hp,p.lives,p.weapon,Math.ceil(p.skillCd/60),p.out])].join('/');
    if (stamp !== CONTRA.hudStamp) {
        CONTRA.hudStamp = stamp;
        const block = (p, tag) => {
            if (!p) return '';
            if (p.out) return tag + ' ×0';
            let hearts = '';
            for (let i = 0; i < p.hp; i++) hearts += '<i></i>';
            return '<i class="cg-face" style="background:' + p.ch.color + '"></i><b style="color:' + p.ch.color + '">' + tag + '</b> <span class="cg-hearts">' + hearts + '</span><span class="cg-lv">×' + Math.max(0, p.lives + 1) + '</span> <i class="cg-wpn" style="background:' + (WCOL[p.weapon] || WCOL.N) + '">' + p.weapon + '</i><span class="skill-meter">' + (p.skillCd ? Math.ceil(p.skillCd / 60) + 's' : '★') + '</span>';
        };
        document.getElementById('cg-p1').innerHTML = block(p1, 'P1');
        document.getElementById('cg-p2').innerHTML = CONTRA.coOp ? block(p2, 'P2') : '';
        document.getElementById('cg-stage').innerText = tx('MÀN ') + (CONTRA.stageIdx + 1) + '/' + CONTRA.stages.length + ' • ' + st.name.split(': ').pop();
        document.getElementById('cg-score').textContent = String(CONTRA.score).padStart(6, '0') + (CONTRA.chain > 1 ? ' ×' + CONTRA.chain : '');
        document.querySelector('.ct-skill').textContent = p1.skillCd ? Math.ceil(p1.skillCd / 60) + 's' : '★';
    }
    if (st.type === 'side') {
        document.getElementById('cg-fill').style.width = Math.min(100, Math.max(...CONTRA.players.map((p) => p.x)) / (st.len - 200) * 100) + '%';
        const g = CONTRA.gate;
        const showBoss = g && g.entered;
        document.getElementById('cg-bosswrap').style.display = showBoss ? 'block' : 'none';
        if (showBoss) document.getElementById('cg-bossfill').style.width = Math.max(0, g.coreHp / g.coreMax * 100) + '%';
    } else {
        const bs = CONTRA.base;
        const targetProgress = bs ? Math.min(1, bs.kills / st.targets) : 0;
        const coreProgress = bs && bs.core && bs.kills >= st.targets ? Math.max(0, 1 - bs.core.hp / st.coreHp) : 0;
        document.getElementById('cg-fill').style.width = Math.min(100, targetProgress * 60 + coreProgress * 40) + '%';
        document.getElementById('cg-bosswrap').style.display = bs && bs.core && !bs.core.dead && bs.kills >= st.targets ? 'block' : 'none';
        if (bs && bs.core) document.getElementById('cg-bossfill').style.width = Math.max(0, bs.core.hp / bs.core.max * 100) + '%';
    }
}

function contraShowOverlay(title) {
    const hi = Number(readProgress('localStorage', 'cc_contra_hi')) || 0;
    const isRecord = CONTRA.score > hi;
    if (isRecord) saveProgress('localStorage', 'cc_contra_hi', CONTRA.score);
    const overlay = document.getElementById('cg-overlay');
    document.getElementById('cg-banner').classList.remove('show');
    document.getElementById('cg-exit').hidden = true;
    document.getElementById('cg-pause').hidden = true;
    document.getElementById('cg-over-title').innerText = title;
    document.getElementById('cg-over-score').innerText = tx('ĐIỂM ') + CONTRA.score + tx(' • MÀN ') + Math.min(CONTRA.stageIdx + 1, CONTRA.stages.length) + '/' + CONTRA.stages.length + (isRecord ? tx(' • KỶ LỤC MỚI') : tx(' • KỶ LỤC ') + hi);
    const seconds = Math.floor(CONTRA.stats.frames / 60);
    const time = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    document.getElementById('cg-over-stats').innerHTML =
        tx('<span>HẠ GỤC<b>') + CONTRA.stats.kills + '</b></span>' +
        tx('<span>HI SINH<b>') + CONTRA.stats.deaths + '</b></span>' +
        tx('<span>THỜI GIAN<b>') + time + '</b></span>';
    overlay.classList.toggle('is-win', CONTRA.state === 'win');
    overlay.style.display = 'flex';
}

function contraDraw() {
    const cv = document.getElementById('contra-canvas'), ctx = cv.getContext('2d');
    const st = CONTRA.stage, cam = Math.round(CONTRA.cam);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (!arcadeReduceMotion.matches && !CONTRA.paused && CONTRA.shake > 0.02) {
        const amt = CONTRA.shake * CONTRA.shake;
        ctx.translate(Math.round((Math.random() - 0.5) * 12 * amt), Math.round((Math.random() - 0.5) * 9 * amt));
        CONTRA.shake *= 0.88;
    } else CONTRA.shake = 0;
    if (st.type === 'side') contraDrawSide(ctx, st, cam);
    else contraDrawBase(ctx, st);
    ctx.restore();
}

function contraDrawSide(ctx, st, cam) {
    arcadeLandscape(ctx, CONTRA.stageIdx, cam, CONTRA.frame);
    // NUOC (vung khong co dat) — co the boi
    const sorted = [...CONTRA.terrain].sort((a, b2) => a.x - b2.x);
    const waterSpans = [];
    let cursor = 0;
    sorted.forEach((s) => { if (s.x > cursor) waterSpans.push([cursor, s.x - cursor]); cursor = Math.max(cursor, s.x + s.w); });
    if (cursor < CONTRA.stage.len + 200) waterSpans.push([cursor, CONTRA.stage.len + 200 - cursor]);
    waterSpans.forEach(([wx, ww]) => {
        if (wx + ww < cam || wx > cam + CONTRA.W) return;
        ctx.fillStyle = st.pal.water; ctx.fillRect(wx - cam, CONTRA.WATER_TOP, ww, CONTRA.H - CONTRA.WATER_TOP);
        ctx.fillStyle = st.pal.waterTop;
        for (let wx2 = 0; wx2 < ww; wx2 += 12) {
            const wy = CONTRA.WATER_TOP + Math.sin(CONTRA.frame * 0.1 + wx2 * 0.3) * 1.5;
            ctx.fillRect(wx - cam + wx2, wy, 10, 2);
        }
    });
    // dat bac thang
    CONTRA.terrain.forEach((s) => {
        if (s.x + s.w < cam || s.x > cam + CONTRA.W) return;
        const sx2 = s.x - cam;
        ctx.fillStyle = st.pal.ground; ctx.fillRect(sx2, s.top, s.w, CONTRA.H - s.top);
        ctx.fillStyle = st.pal.gTop; ctx.fillRect(sx2, s.top, s.w, 5);
        ctx.fillStyle = 'rgba(0,0,0,.3)';
        for (let dx2 = sx2 + 6; dx2 < sx2 + s.w - 8; dx2 += 18) ctx.fillRect(dx2, s.top + 12, 6, 4);
        drawTerrainEdge(ctx, sx2, s.top, s.w);
    });
    // nen tang one-way (cau + tang cao)
    CONTRA.platforms.forEach((pl) => {
        if (pl.x + pl.w < cam || pl.x > cam + CONTRA.W) return;
        const px = pl.x - cam;
        ctx.fillStyle = st.pal.plat; ctx.fillRect(px, pl.y, pl.w, 14);
        ctx.fillStyle = st.pal.platTop; ctx.fillRect(px, pl.y, pl.w, 3);
        ctx.fillStyle = 'rgba(0,0,0,.35)';
        for (let gx2 = px + 6; gx2 < px + pl.w - 5; gx2 += 14) ctx.fillRect(gx2, pl.y + 5, 3, 8);
    });
    const drawSpr = (spr, x, y, face) => {
        ctx.save();
        if (face < 0) { ctx.translate(Math.round(x - cam) + spr.width, Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(spr, 0, 0); }
        else ctx.drawImage(spr, Math.round(x - cam), Math.round(y));
        ctx.restore();
    };
    CONTRA.enemies.forEach((e) => {
        if (e.tele && CONTRA.frame % 4 < 2) {
            ctx.fillStyle = '#ff3b5c';
            ctx.fillRect(Math.round(e.x - cam) + 8, Math.round(e.y) - 8, 3, 3);
            ctx.fillRect(Math.round(e.x - cam) + 8, Math.round(e.y) - 3, 3, 2);
        }
        drawSpr(e.spr, e.x, e.y, e.face);
        if (e.flash > 0) {
            ctx.globalAlpha = 0.75; ctx.fillStyle = '#fff';
            ctx.fillRect(Math.round(e.x - cam), Math.round(e.y), e.w, e.h);
            ctx.globalAlpha = 1;
        }
    });
    // CONG chua
    const g = CONTRA.gate;
    if (g && g.x - cam < CONTRA.W + 60) {
        const gx = g.x - cam;
        drawSentinel(ctx, g, gx);
        if (g.coreHp > 0) drawBossSignal(ctx, g, cam);
        // thu phao
        g.turrets.forEach((t) => {
            if (!t.alive) {
                ctx.fillStyle = 'rgba(0,0,0,.5)';
                ctx.fillRect(t.x - cam, t.y + 4, 14, 8);
                return;
            }
            ctx.fillStyle = '#3d3d4d'; ctx.fillRect(t.x - cam, t.y, 14, 12);
            ctx.fillStyle = '#101018'; ctx.fillRect(t.x - cam - 6, t.y + 4, 8, 4);
            if (t.flash > 0) { ctx.fillStyle = '#ffe27a'; ctx.fillRect(t.x - cam - 7, t.y + 3, 5, 5); }
        });
    }
    CONTRA.players.forEach((p) => {
        if (p.out) return;
        drawAgentAura(ctx, p, cam);
        const bob = (p.onGround && Math.abs(p.vx) > 0.5) ? (CONTRA.frame >> 3) & 1 : 0;
        drawArcadeAgent(ctx, p, cam, bob);
        if (!CONTRA.paused && bob && CONTRA.frame % 10 === 0 && !p.inWater) CONTRA.parts.push({ x: p.x + 3, y: p.y + 20, vx: -p.face * 0.8, vy: -0.6, life: 12 });
        if (p.mf > 0) {
            ctx.fillStyle = '#ffe27a';
            ctx.fillRect(Math.round(p.mx - cam) - 2, Math.round(p.my) - 2, 4, 4);
            ctx.fillStyle = '#fff';
            ctx.fillRect(Math.round(p.mx - cam), Math.round(p.my), 2, 2);
        }
    });
    // mat nuoc ve DE LEN nua duoi nhan vat dang boi
    waterSpans.forEach(([wx, ww]) => {
        if (wx + ww < cam || wx > cam + CONTRA.W) return;
        ctx.fillStyle = st.pal.waterTop;
        for (let wx2 = 0; wx2 < ww; wx2 += 12) {
            const wy = CONTRA.WATER_TOP + Math.sin(CONTRA.frame * 0.1 + wx2 * 0.3) * 1.5;
            ctx.fillRect(wx - cam + wx2, wy, 10, 2);
        }
        ctx.fillStyle = 'rgba(22,63,122,.45)';
        ctx.fillRect(wx - cam, CONTRA.WATER_TOP + 3, ww, 8);
    });
    // pod bay
    CONTRA.pods.forEach((pod) => {
        if (!pod.spawned || pod.dead) return;
        const px = Math.round(pod.x - cam);
        ctx.fillStyle = '#c23b2e'; ctx.fillRect(px, Math.round(pod.y), 18, 8);
        ctx.fillStyle = '#f5f2e8'; ctx.fillRect(px + 2, Math.round(pod.y) + 2, 14, 4);
        ctx.fillStyle = CONTRA.frame % 14 < 7 ? '#f7d51d' : '#e76e55';
        ctx.fillRect(px + 7, Math.round(pod.y) + 8, 4, 3);
    });
    // drop vu khi
    CONTRA.drops.forEach((d) => {
        if (d.taken) return;
        const dy = Math.round(d.y + (d.landed ? Math.sin(CONTRA.frame * 0.1) * 1.5 : 0));
        const dx = Math.round(d.x - cam);
        ctx.fillStyle = '#17130e'; ctx.fillRect(dx - 1, dy - 1, 16, 14);
        ctx.fillStyle = '#f5f2e8'; ctx.fillRect(dx, dy, 14, 12);
        ctx.fillStyle = d.type === 'S' ? '#ff8c42' : d.type === 'M' ? '#c9a20a' : d.type === 'L' ? '#57d9ff' : '#7dff9a';
        ctx.font = '11px VT323, monospace';
        ctx.fillText(d.type, dx + 4, dy + 10);
    });
    CONTRA.hearts.forEach((h) => {
        if (h.taken) return;
        const hy = h.y0 + Math.sin(h.t * 3) * 5;
        const hx = Math.round(h.x - cam);
        ctx.fillStyle = '#ff3b5c';
        ctx.fillRect(hx + 2, hy, 5, 4); ctx.fillRect(hx + 11, hy, 5, 4);
        ctx.fillRect(hx, hy + 3, 18, 5);
        ctx.fillRect(hx + 3, hy + 8, 12, 4);
        ctx.fillRect(hx + 6, hy + 12, 6, 4);
    });
    CONTRA.bullets.forEach((bl) => {
        const bw = bl.laser ? 11 : bl.spread ? 6 : 7, bh = bl.laser ? 4 : bl.spread ? 6 : 4;
        ctx.fillStyle = bl.laser ? '#57d9ff' : bl.spread ? '#ff8c42' : '#f7d51d';
        ctx.fillRect(Math.round(bl.x - cam) - 1, Math.round(bl.y) - 1, bw, bh);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(bl.x - cam) + 1, Math.round(bl.y), 2, 2);
    });
    CONTRA.ebullets.forEach((bl) => {
        ctx.fillStyle = '#ff6b4a';
        ctx.fillRect(Math.round(bl.x - cam) - 3, Math.round(bl.y) - 3, 6, 6);
        ctx.fillStyle = '#ffe27a';
        ctx.fillRect(Math.round(bl.x - cam) - 1, Math.round(bl.y) - 1, 3, 3);
    });
    ctx.fillStyle = '#ffe27a';
    CONTRA.parts.forEach((pt) => ctx.fillRect(Math.round(pt.x - cam), Math.round(pt.y), 2, 2));
    ctx.font = '14px VT323, monospace';
    CONTRA.pops.forEach((pp) => {
        ctx.fillStyle = pp.life > 20 ? '#f7d51d' : 'rgba(247,213,29,.5)';
        ctx.fillText(pp.txt, Math.round(pp.x - cam), Math.round(pp.y));
    });
}

const CONTRA_KEYMAP = {
    KeyA: [0, 'left'], KeyD: [0, 'right'], KeyW: [0, 'up'], KeyS: [0, 'down'], KeyF: [0, 'fire'], KeyJ: [0, 'fire'],
    ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'], ArrowUp: [1, 'up'], ArrowDown: [1, 'down'], KeyK: [1, 'fire']
};
document.addEventListener('keydown', (e) => {
    if (!document.getElementById('contra-game-screen').classList.contains('active')) return;
    if (document.querySelector('dialog[open]')) return;
    const menu = document.querySelector('#cg-pause-menu:not([hidden]),#cg-supply:not([hidden]),#cg-overlay[style*="flex"] .arc-options');
    if (menu && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        const items = [...menu.querySelectorAll('button')];
        const at = items.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
        items[(at + items.length) % items.length].focus();
        e.preventDefault(); return;
    }
    if (CONTRA.state === 'supply' && ['1','2','3'].includes(e.key)) {
        takeSupply(['heal','power','energy'][Number(e.key) - 1]);
        return;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
        if (!e.repeat) contraTogglePause();
        e.preventDefault(); return;
    }
    if (CONTRA.paused || CONTRA.state !== 'play') return;
    if (!e.repeat && (e.code === 'KeyE' || e.code === 'KeyI')) useArcadeSkill(CONTRA.players[e.code === 'KeyI' && CONTRA.coOp ? 1 : 0]);
    const m = CONTRA_KEYMAP[e.code];
    if (m) {
        let slot = m[0];
        if (!CONTRA.coOp && slot === 1 && CONTRA.players[0]) slot = 0;
        const p = CONTRA.players[slot];
        if (p) { p.keys[m[1]] = true; if (e.code.startsWith('Arrow')) e.preventDefault(); }
    }
    if (e.code === 'Space' && !e.repeat) { queueArcadeJump(CONTRA.players[0]); e.preventDefault(); }
    if (e.code === 'KeyL' && !e.repeat) { queueArcadeJump(CONTRA.players[CONTRA.coOp ? 1 : 0]); }
});
document.addEventListener('keyup', (e) => {
    const m = CONTRA_KEYMAP[e.code];
    if (m) {
        let slot = m[0];
        if (!CONTRA.coOp && slot === 1 && CONTRA.players[0]) slot = 0;
        const p = CONTRA.players[slot];
        if (p) p.keys[m[1]] = false;
    }
});
document.querySelectorAll('.ct-btn').forEach((btn) => {
    const k = btn.dataset.k;
    const on = (ev) => {
        ev.preventDefault();
        const p = CONTRA.players[0];
        if (!p || CONTRA.paused || CONTRA.state !== 'play') return;
        btn.classList.add('is-held');
        if (btn.setPointerCapture) btn.setPointerCapture(ev.pointerId);
        if (k === 'jump') queueArcadeJump(p);
        else if (k === 'skill') useArcadeSkill(p);
        else { p.keys[k] = true; if (k === 'fire') p.fireQueued = true; }
    };
    const off = (ev) => {
        ev.preventDefault();
        btn.classList.remove('is-held');
        const p = CONTRA.players[0];
        if (p && k in p.keys) p.keys[k] = false;
    };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointercancel', off);
    btn.addEventListener('lostpointercapture', off);
});
function pauseArcade() {
    if (CONTRA.running && !CONTRA.paused && CONTRA.state === 'play') contraTogglePause();
}
window.addEventListener('blur', pauseArcade);
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseArcade(); });

const BOSS_NAMES = [tx('MẮT RỪNG'), tx('SÓNG NGẦM'), tx('TÂM BÃO'), tx('NHẬT THỰC')];
const arcadeReduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const ARCADE_SAVE = 'cc_arcade_run_v1';

function useArcadeSkill(p) {
    if (!p || p.out || p.skillCd || CONTRA.paused || CONTRA.state !== 'play') return;
    CONTRA.stats.skills++;
    p.skillCd = 420 - (p.recharge || 0) * 72;
    const name = { Dan: tx('KHIÊN'), GianDiep: tx('BÙNG NỔ'), SieuTrom: tx('BIẾN ẢNH') }[p.charKey];
    p.effect = p.charKey === 'SieuTrom' ? 32 : 150;
    p.inv = Math.max(p.inv, p.charKey === 'Dan' ? p.effect : 45);
    if (p.charKey === 'SieuTrom') {
        const end = CONTRA.gate ? CONTRA.gate.x - p.w - 6 : CONTRA.W - p.w - 30;
        p.x = Math.max(CONTRA.cam + (CONTRA.gate ? 2 : 30), Math.min(end, p.x + p.face * 90));
        p.vy = -4; p.inWater = false; p.onGround = false;
        CONTRA.ebullets.length = 0;
    }
    if (p.charKey === 'Dan') CONTRA.ebullets = CONTRA.ebullets.filter(b => Math.hypot(b.x-p.x, b.y-p.y) > 115);
    CONTRA.pops.push({x:p.x - 6, y:p.y - 6, txt:name, life:42});
    contraBurst(p.x + 10, p.y + 11, 15, 6);
    playTone(520, 'triangle', .22, .15);
    playTone(1040, 'square', .13, .06);
}

function arcadeChain(points, p) {
    const g = CONTRA;
    g.chain = Math.min(5, g.chain + 1);
    g.chainTime = 156;
    g.stats.bestChain = Math.max(g.stats.bestChain, g.chain);
    if (g.chain === 5 && p) {
        p.skillCd = Math.max(0, p.skillCd - 90);
        playTone(1174, 'triangle', .12);
    }
    return points * g.chain;
}

function updateArcadeBoss(g) {
    const ratio = g.coreHp / g.coreMax;
    const phase = ratio < .32 ? 3 : ratio < .68 ? 2 : 1;
    if (phase !== g.phase) {
        g.phase = phase;
        g.cycle = 0;
        CONTRA.ebullets.length = 0;
        contraBurst(g.coreX, g.coreY, 22, 6);
        playTone(110 * phase, 'triangle', .24);
    }
    const period = 192 - 20 * phase + (CONTRA.level === 'story' ? 45 : 0);
    g.cycle = (g.cycle + 1) % period;
    if (g.cycle === 1) {
        const target = contraNearest(g.x);
        g.mark = target ? Math.round(target.x + 10) : g.x - 160;
        g.pattern = CONTRA.stageIdx === 3 ? (g.pattern === 'rain' ? 'fan' : 'rain') :
            CONTRA.stageIdx === 1 ? 'rain' : 'fan';
        g.baseAngle = Math.atan2((target?.y ?? 170) + 11 - g.coreY, g.mark - g.coreX);
    }
    if (g.cycle === 56) {
        for (let n = -phase; n <= phase; n++) {
            if (g.pattern === 'rain') contraSpawnEBullet(g.mark + n * 46, 10, 0, 2.7);
            else {
                const angle = g.baseAngle + n * .27;
                contraSpawnEBullet(g.coreX, g.coreY, Math.cos(angle) * 2.35, Math.sin(angle) * 2.35);
            }
        }
        playNoise(.11, .09);
    }
}

function saveArcadeState() {
    const g = CONTRA;
    if (!g.stage || !['play','stageclear','supply'].includes(g.state)) return true;
    const { stageIdx, score, stats, frame, level, runKey, cam, gate, base, spawns, pods,
        drops, hearts, bullets, ebullets, enemies, players, reinforceCd, chain, chainTime } = g;
    const save = { intermission: g.state !== 'play', stageIdx, score, stats, frame, level, runKey, cam, gate, base, spawns, pods,
        drops, hearts, bullets, ebullets, enemies, players, reinforceCd, chain, chainTime };
    try {
        localStorage.setItem(ARCADE_SAVE, JSON.stringify(save,
            (key, value) => ['spr','ch','keys','jumpQueued','fireQueued'].includes(key) ? undefined : value));
        return true;
    } catch { return false; }
}

function readArcadeSave() {
    try {
        const save = JSON.parse(localStorage.getItem(ARCADE_SAVE));
        if (!save || !Number.isInteger(save.stageIdx) || !CONTRA.stages[save.stageIdx] ||
            !save.stats || !Number.isFinite(save.frame) || !Number.isFinite(save.score) ||
            !['classic','story','rush'].includes(save.level)) return null;
        const arrays = ['players','enemies','spawns','pods','drops','hearts','bullets','ebullets'];
        if (!arrays.every(key => Array.isArray(save[key]))) return null;
        if (![1,2].includes(save.players.length) || !save.players.every(p =>
            Object.hasOwn(CONTRA.chars,p.charKey) && Number.isFinite(p.x) && Number.isFinite(p.y))) return null;
        if (CONTRA.stages[save.stageIdx].type === 'side' ? !Array.isArray(save.gate?.turrets) : !save.base?.core) return null;
        return save;
    } catch {}
    return null;
}

function resumeArcade() {
    const save = readArcadeSave();
    if (!save) return enterContra();
    CONTRA.pick = save.players[0].charKey;
    CONTRA.coOp = save.players.length === 2;
    if (CONTRA.coOp) CONTRA.pick2 = save.players[1].charKey;
    document.getElementById('arc-level').value = save.level;
    startContraGame(save);
    if (save.intermission) {
        cancelAnimationFrame(CONTRA.raf);
        CONTRA.state = 'supply';
        stopGameMusic();
        const next = CONTRA.stages[CONTRA.stageIdx + 1];
        if (!next) {
            CONTRA.state = 'win';
            finishArcadeRun();
            contraShowOverlay(tx('SỨ MỆNH HOÀN THÀNH!'));
            return;
        }
        document.getElementById('cg-next-stage').textContent = next.name;
        document.getElementById('cg-supply').hidden = false;
        document.getElementById('cg-banner').classList.remove('show');
        contraDraw();
        saveArcadeState();
    } else contraTogglePause();
}

function restoreArcadeState(save) {
    const { cam, gate, base, spawns, pods, drops, hearts, bullets, ebullets, enemies,
        reinforceCd, chain, chainTime } = save;
    Object.assign(CONTRA, { cam, gate, base, spawns, pods, drops, hearts, bullets, ebullets,
        enemies, reinforceCd, chain, chainTime });
    CONTRA.players.forEach((p, i) => Object.assign(p, save.players[i], { inv: Math.max(60, save.players[i].inv) }));
    enemies.forEach(e => {
        e.spr = e.type === 'officer' ? contraTintSprite() :
            contraSpriteCached(e.type === 'jumper' ? 'SieuTrom' : 'GianDiep');
    });
}

function finishArcadeRun() {
    window.relayPlatform?.playing(false);
    stopGameMusic();
    saveProgress('localStorage', ARCADE_SAVE, null);
    recordRun('arcade', CONTRA.runKey, { score: CONTRA.score, chain: CONTRA.stats.bestChain,
        won: CONTRA.state === 'win', stage: CONTRA.stageIdx + 1, kills: CONTRA.stats.kills });
}
window.addEventListener('pagehide', () => { if (CONTRA.running) saveArcadeState(); });


function syncArcadeMusic() {
    document.getElementById('arc-music').textContent = musicEnabled ? tx('Tắt nhạc') : tx('Bật nhạc');
}
function showArcadeHelp() {
    const bind = [['WASD', '↑↓←→'], ['SPACE', 'L'], ['F', 'K'], ['E', 'I']];
    const keys = tx("Đi / ngắm · Nhảy · Bắn · Kỹ năng").split(' · ')
        .map((name, i) => `<tr><td>${name}</td><th>${bind[i][0]}</th><th>${bind[i][1]}</th></tr>`).join('');
    showModal(`<div class="arc-help"><h3>${tx("MẬT TUYẾN 07")}</h3>
        <table class="key-table"><tr><td></td><th>P1</th><th>P2</th></tr>${keys}</table>
        <p>${tx("Cả 3 đặc vụ đều nhảy đôi. Bấm nhảy lần nữa trên không để lộn một vòng. Chạm đất để lấy lại hai lượt nhảy.")}</p>
        <p>${tx("Giữ nút bắn để bắn liên tục. Giữ xuống rồi nhảy để xuyên qua bục. Bấm P để tạm dừng.")}</p>
        <p>${tx("★ hồi sau 7 giây. Hạ liên tiếp trong 2,6 giây để nhân điểm tới ×5 và hồi kỹ năng nhanh hơn.")}</p>
        <p>${tx("Bắn tàu tiếp tế để nhận vật phẩm. M bắn nhanh, S tỏa rộng, L tia sáng, R tăng tốc đạn.")}</p>
        <p>${tx("Tránh vạch báo trước đòn của trùm. Ở màn 3, đổi làn để chặn lính rồi đứng giữa khi lõi mở.")}</p>
        <p>${tx("Đấu trùm bỏ qua đường tiếp cận. Giữa các màn, chọn tiếp tế cho cả đội. Nếu đã đầy máu, hồi máu sẽ cho thêm một mạng.")}</p>
        <p>${tx("Tân binh có thêm mạng, hồi máu giữa các màn và được bảo vệ lâu hơn sau khi trúng đòn.")}</p></div>`);
}
document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.repeat) return;
    const title = document.getElementById('contra-title-screen');
    const select = document.getElementById('contra-select-screen');
    if (!title.classList.contains('active') && !select.classList.contains('active')) return;
    const page = select.classList.contains('active') ? select : title;
    if (e.key === 'Escape') {
        if (page !== title) enterContra();
        else if (!relayOnly) switchScreen('mode-screen');
        return;
    }
    if (e.target.tagName === 'SELECT') return;
    const items = [...page.querySelectorAll('button:not([hidden]):not(:disabled)')];
    if (['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)) {
        const dir = ['ArrowDown','ArrowRight'].includes(e.key) ? 1 : -1;
        e.preventDefault();
        const at = items.indexOf(document.activeElement);
        items[at < 0 ? 0 : (at + dir + items.length) % items.length].focus();
    } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        (page === title ? items[0] : page.querySelector('.contra-char')).click();
    }
});
