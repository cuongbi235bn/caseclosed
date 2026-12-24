// World state, movement, weapons and the fixed 60 Hz step.
// Every body is stored by its feet: x is the centre, y is the sole. All state is plain data so a run can be saved as JSON.
const W = 480, H = 270, G0 = 226, WATER = 250, GRAV = .42, TICK = 1000 / 60;
const JUMP = -7.2, AIR_JUMP = -6.6, FLIP_TICKS = 20;

const HEROES = {
    Dan: { name: tx('THÁM TỬ'), color: '#6cbcf5', hp: 5, speed: 2.15, rate: 1, skill: tx('KHIÊN'), effect: 150, wait: 720, guard: 45 },
    GianDiep: { name: tx('ÁO ĐEN PHẢN BỘI'), color: '#ff9478', hp: 4, speed: 2.3, rate: .84, skill: tx('BÙNG NỔ'), effect: 180, wait: 660, guard: 0 },
    SieuTrom: { name: tx('SIÊU TRỘM'), color: '#7be8d4', hp: 4, speed: 2.55, rate: 1, skill: tx('BIẾN ẢNH'), effect: 34, wait: 480, guard: 0, keep: true }
};
// cd: ticks between shots, spd: px per tick, n/gap: pellets and the angle between them.
const WEAPONS = {
    N: { cd: 10, spd: 7.5, dmg: 1 },
    M: { cd: 6, spd: 8.5, dmg: 1 },
    S: { cd: 20, spd: 7, dmg: 1, n: 5, gap: .15, life: 50 },
    L: { cd: 24, spd: 13, dmg: 3, pierce: true },
    R: { cd: 32, spd: 5.6, dmg: 3, blast: 34 }
};
const LEVELS = {
    classic: { inv: 80, lives: 2, slow: 1, wait: 1, boss: 1, crowd: 2 },
    story: { inv: 125, lives: 4, slow: .8, wait: 1.35, boss: .75, crowd: 1 },
    rush: { inv: 80, lives: 2, slow: 1, wait: 1, boss: 1, crowd: 2 }
};

const G = {
    running: false, paused: false, state: 'idle', level: 'classic', stageIdx: 0, stage: null, lv: LEVELS.classic,
    pick: ['Dan', 'GianDiep'], coop: false, cam: { x: 0, y: 0 }, ax: 0, tick: 0, seed: 1, nextId: 1, score: 0,
    players: [], solids: [], plats: [], hazards: [], queue: [], foes: [], boss: null, base: null, lift: null, decoy: null,
    shots: [], foeShots: [], warns: [], beams: [], pods: [], drops: [], hearts: [], parts: [], pops: [],
    chain: 0, chainTime: 0, idle: 0, stop: 0, shake: 0, clearT: 0,
    stats: { kills: 0, deaths: 0, shots: 0, frames: 0, bestChain: 0, skills: 0, hits: 0 }
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// The generator state is saved with the run, so a resumed stage behaves the same.
function rnd() {
    let t = G.seed = (G.seed + 0x6D2B79F5) | 0;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const alive = () => G.players.filter(p => !p.out && !p.dead);

/* ---------- Terrain ---------- */
function solidAt(x, y) { return G.solids.find(s => x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h); }
function groundAt(x) {
    let top = null;
    for (const s of G.solids) if (x >= s.x && x < s.x + s.w && s.y > -50 && (top === null || s.y < top)) top = s.y;
    return top;
}
// Highest surface between y and y + reach. `any` adds collapsing ledges ('fall') or every ledge (true).
function floorAt(x, y, reach, any) {
    let best = null;
    const see = top => { if (top >= y - 2 && top <= y + reach && (best === null || top < best)) best = top; };
    for (const s of G.solids) if (x >= s.x && x < s.x + s.w) see(s.y);
    for (const p of G.plats) if (x >= p.x && x < p.x + p.w && !p.off && (any === true || !p.mv && (any || !p.fall))) see(p.y);
    return best;
}
function lineClear(x1, y1, x2, y2) {
    const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 10);
    for (let i = 1; i < n; i++) if (solidAt(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n)) return false;
    return true;
}

function moveBody(b, dx, dy) {
    b.wall = 0;
    if (dx) {
        let nx = b.x + dx;
        for (const s of G.solids) {
            if (b.y <= s.y + 1 || b.y - b.h >= s.y + s.h || nx + b.hw <= s.x || nx - b.hw >= s.x + s.w) continue;
            if (b.y - s.y <= 6) { b.y = s.y; continue; }
            nx = dx > 0 ? s.x - b.hw : s.x + s.w + b.hw;
            b.wall = Math.sign(dx);
        }
        b.x = nx;
    }
    const from = b.y, over = r => b.x + b.hw > r.x && b.x - b.hw < r.x + r.w;
    let to = from + dy;
    b.on = false; b.plat = -1;
    if (dy >= 0) {
        for (const s of G.solids) if (over(s) && from <= s.y + 1 && to >= s.y) { to = s.y; b.on = true; }
        G.plats.forEach((p, i) => {
            // The 3 px margin catches a ledge that rose to meet the feet this tick.
            if (!p.off && b.skip !== i && over(p) && from <= p.y + 3 && to >= p.y) { to = p.y; b.on = true; b.plat = i; }
        });
        if (b.skip >= 0 && (b.on || to > G.plats[b.skip].y + 12)) b.skip = -1;
    } else {
        for (const s of G.solids) {
            const under = s.y + s.h;
            if (over(s) && from - b.h >= under && to - b.h < under) { to = under + b.h; b.vy = 0; }
        }
    }
    b.y = to;
    if (b.on) b.vy = 0;
}

function updatePlats() {
    G.plats.forEach((p, i) => {
        if (p.mv) {
            const s = (1 - Math.cos(G.tick / p.mv[2] * Math.PI * 2)) / 2;
            const nx = p.x0 + p.mv[0] * s, ny = p.y0 + p.mv[1] * s;
            for (const b of [...G.players, ...G.foes]) if (b.on && b.plat === i) { b.x += nx - p.x; b.y = ny; }
            p.x = nx; p.y = ny;
        }
        if (!p.fall) return;
        if (p.off) { if (!--p.off) p.t = 0; }
        else if (p.t || G.players.some(q => q.on && q.plat === i)) {
            if (!p.t) sfx.crack();
            if (++p.t > 30) { p.off = 200; burst(p.x + p.w / 2, p.y + 4, 8, 3, '#b98d5e'); }
        }
    });
}

/* ---------- Stage setup ---------- */
function buildStage(saved) {
    const st = G.stage = STAGES[G.stageIdx], floor = st.floor || G0, rush = G.level === 'rush';
    Object.assign(G, { solids: [], plats: [], hazards: [], queue: [], foes: [], boss: null, base: null, lift: null, decoy: null,
        shots: [], foeShots: [], warns: [], beams: [], pods: [], drops: [], hearts: [], parts: [], pops: [],
        chain: 0, chainTime: 0, idle: 0, stop: 0, shake: 0, clearT: 0, ax: 0, tick: 0, cam: { x: 0, y: 0 }, state: 'play' });
    const solid = (x, y, w, h = 400) => {
        // Ground that runs on across two screens is one piece, with no seam to trip on.
        const near = G.solids.find(s => s.y === y && s.h === h && s.x + s.w === x);
        if (near) near.w += w; else G.solids.push({ x, y, w, h });
    };
    const ledge = (x, y, w, o = {}) => G.plats.push({ x, y, w, x0: x, y0: y, ...o, t: 0, off: 0 });
    if (st.kind === 'side') {
        const all = [...st.s, st.arena];
        G.ax = st.s.length * W;
        all.forEach((s, i) => {
            const x0 = i * W;
            for (const [x, w, top = floor] of s.g || [[0, W]]) solid(x0 + x, top, w, st.floor && top < floor ? floor - top : 400);
            for (const [x, y, w, o] of s.p || []) ledge(x0 + x, y, w, o);
        });
        if (st.arena.wall) solid(G.ax + st.arena.wall, -300, 300, 900);
        st.s.forEach((s, i) => {
            const x0 = i * W;
            for (const [x, type, y] of s.f || []) G.queue.push({ x: x0 + x, y: y ?? (type === 'diver' ? WATER : groundAt(x0 + x)), type });
            for (const h of s.hz || []) G.hazards.push({ ...h, x: x0 + h.x, y: groundAt(x0 + h.x) });
            if (s.pod) G.pods.push({ at: x0 + s.pod[0], type: s.pod[1], on: false, x: 0, y: 0, t: 0 });
            if (s.heart) G.hearts.push({ x: x0 + s.heart[0], y: s.heart[1] });
        });
    } else if (st.kind === 'climb') {
        const deep = H * (st.s.length + 1);
        solid(-20, deep - 44, W + 40);
        for (const [x, y, w, o] of st.arena.p) ledge(x, y, w, o);
        st.s.forEach((s, i) => {
            const y0 = deep - H * (i + 1);
            for (const [x, y, w, o] of s.p) ledge(x, y0 + y, w, o);
            for (const [x, type, y] of s.f || []) G.queue.push({ x, y: y0 + y, type });
            for (const h of s.hz || []) G.hazards.push({ ...h, y0: y0 + H, y1: y0 });
            if (s.pod) G.pods.push({ at: y0 + s.pod[0], type: s.pod[1], on: false, x: 0, y: 0, t: 0 });
            if (s.heart) G.hearts.push({ x: s.heart[0], y: y0 + s.heart[1] });
        });
        G.cam.y = rush ? 0 : deep - H;
    } else if (st.kind === 'lift') {
        solid(-90, G0, W + 180);
        for (const [x, y, w, o] of st.arena.p) ledge(x, y, w, o);
        G.lift = { wave: rush ? st.waves.length : 0, t: 0 };
    } else {
        solid(-20, 236, W + 40);
        G.base = { room: 0, t: 0, walk: 0, spawn: 90, bar: 0, cells: [] };
        if (rush) G.base.room = st.rooms.length; else baseRoom();
    }
    if (rush) { G.queue = []; G.pods = []; G.hearts = []; G.hazards = []; if (st.kind === 'side') G.cam.x = G.ax; }
    G.players.forEach((p, i) => {
        if (p.out) p.lives = 0;
        if (G.level === 'story') { p.lives = Math.max(3, p.lives); p.hp = p.max; }
        if (p.hp <= 0) p.hp = p.max;
        if (rush && p.weapon === 'N') p.weapon = 'M';
        const x = G.cam.x + (st.kind === 'base' ? 200 : 44) + i * 34;
        Object.assign(p, { x, y: st.kind === 'climb' ? G.cam.y + H - 44 : floorAt(x, 60, 200) ?? floor, vx: 0, vy: 0, face: 1, on: true, plat: -1, skip: -1,
            jumps: 0, coyote: 0, buf: 0, taps: 0, flip: 0, cd: 0, inv: 100, effect: 0, skill: 0, recoil: 0,
            prone: false, water: false, dive: false, dead: 0, out: false });
        if (st.kind === 'climb' && rush) p.y = G0;
    });
    if (saved) restoreRun(saved);
    G.hud = '';
    updateHud();
    banner(tx('MÀN ') + (G.stageIdx + 1) + ' · ' + st.name, st.sub);
    saveRun();
}

/* ---------- Players ---------- */
function makePlayer(id, hero) {
    const h = HEROES[hero];
    return { id, hero, hw: 6, h: 27, hp: h.hp, max: h.hp, lives: G.lv.lives, weapon: 'N', side: 1, rapid: 0, recharge: 0, keys: {} };
}
function playerBox(p) {
    if (p.out || p.dead || p.dive) return null;
    if (p.prone) return { x: p.x - 13, y: p.y - 10, w: 26, h: 10 };
    if (p.flip) return { x: p.x - 7, y: p.y - 23, w: 14, h: 16 };
    if (p.water) return { x: p.x - 5, y: p.y - 26, w: 10, h: 14 };
    return { x: p.x - 5, y: p.y - 25, w: 10, h: 25 };
}
// Left and right held together: the last one pressed wins.
function steer(p) { const k = p.keys; return k.left && k.right ? p.side : k.left ? -1 : k.right ? 1 : 0; }
// Eight-way aim. Holding the lock key keeps the feet planted and frees every direction.
function aimOf(p) {
    const k = p.keys, dir = steer(p), locked = k.lock && p.on;
    if (p.prone) return [p.face, 0];
    if (k.up) return [dir, -1];
    if (k.down && (!p.on || locked || dir)) return [dir, 1];
    return [p.face, 0];
}
function gunAt(p, ax, ay) {
    if (p.prone) return [p.x + p.face * 17, p.y - 6];
    const l = Math.hypot(ax, ay);
    return [p.x + ax / l * 15, p.y - 18 + ay / l * 15];
}

function updatePlayer(p) {
    if (p.out) return;
    if (p.dead) {
        p.vy = Math.min(p.vy + GRAV, 7);
        p.x += p.vx; p.y += p.vy;
        if (!--p.dead) revive(p);
        return;
    }
    for (const key of ['inv', 'effect', 'skill', 'buf', 'coyote', 'flip', 'recoil']) if (p[key] > 0) p[key]--;
    if (p.cd > 0) p.cd--;
    const k = p.keys, hero = HEROES[p.hero], dir = steer(p), locked = k.lock && p.on, base = G.stage.kind === 'base';
    p.dive = p.water && !!k.down && !dir;
    p.prone = !!k.down && !dir && p.on && !locked && !p.water;
    if (dir) p.face = dir;
    const want = locked || p.prone ? 0 : dir * hero.speed * (p.water ? .62 : 1);
    p.vx = G.stage.ice && p.on ? p.vx + (want - p.vx) * .16 : want;

    if (p.on || p.water) { p.coyote = 7; p.jumps = 0; }
    if (p.taps) { p.taps--; p.buf = 7; }
    if (p.buf) {
        const spring = (v, n) => { p.vy = v; p.buf = p.coyote = 0; p.jumps = n; p.on = false; p.rise = n < 2 ? 1 : 0; };
        if (k.down && p.on && p.plat >= 0 && !locked) { p.skip = p.plat; p.buf = p.coyote = 0; p.on = false; p.jumps = 1; p.y += 1; }
        else if (p.water) { p.water = false; spring(-8.2, 1); sfx.jump(); splash(p.x); }
        else if (p.coyote) { spring(JUMP, 1); sfx.jump(); }
        else if (p.jumps < 2) { spring(AIR_JUMP, 2); p.flip = FLIP_TICKS; sfx.flip(); burst(p.x, p.y, 5, 2, '#cfe6ff'); }
    }
    // Releasing the button early cuts the first jump short, after a minimum hop. The second one is always full.
    if (p.rise && ++p.rise > 6 && (p.vy >= 0 || !k.jump)) { if (p.vy < -3) p.vy *= .5; p.rise = 0; }

    if (p.water) moveBody(p, p.vx, 0);
    else {
        const air = !p.on;
        p.vy = Math.min(p.vy + GRAV, 7.5);
        moveBody(p, p.vx, p.vy);
        if (p.on) { if (air && p.flip) p.flip = 0; }
    }
    if (G.stage.below === 'water' && !p.on && !p.water && p.vy >= 0 && p.y > WATER + 10) {
        p.water = true; p.y = WATER + 14; p.vy = 0; p.flip = 0;
        sfx.splash(); splash(p.x);
    }
    const lo = base ? 40 : G.cam.x + 9, hi = base ? W - 40 : G.cam.x + W - 9;
    p.x = clamp(p.x, lo, hi);
    const stuck = solidAt(p.x, p.y - 3);
    if (stuck && stuck.y > 0) p.y = stuck.y; // pushed into a step by the edge of the screen
    if (p.y > G.cam.y + H + 26) {
        hurt(p, 1, true);
        if (!p.dead) place(p);
    }
    if ((k.fire || p.shootOnce) && p.cd <= 0 && !p.dive) fire(p);
    p.shootOnce = false;
    if (p.hero === 'Dan' && p.effect) reflect(p);
}

function fire(p) {
    const w = WEAPONS[p.weapon], hero = HEROES[p.hero], surge = p.hero === 'GianDiep' && p.effect;
    p.cd += w.cd * hero.rate * (1 - .08 * p.rapid) * (surge ? .5 : 1); // keeps the fraction, so small bonuses count
    p.recoil = 5;
    G.stats.shots++;
    sfx.shoot(p.weapon);
    const n = w.n || 1, common = { k: p.weapon, dmg: w.dmg, own: p.id };
    if (G.stage.kind === 'base') {
        for (let i = 0; i < n; i++) {
            const off = i - (n - 1) / 2;
            G.shots.push({ ...common, hit: [], lane: baseLane(p.x) + off * .05, z: .96, vl: off * .009, vz: -w.spd / 170, h: p.prone ? 6 : 18, life: 120 });
        }
        return;
    }
    const [ax, ay] = aimOf(p), a = Math.atan2(ay, ax), [x, y] = gunAt(p, ax, ay);
    for (let i = 0; i < n; i++) {
        const b = a + (i - (n - 1) / 2) * (w.gap || 0);
        G.shots.push({ ...common, hit: [], x, y, vx: Math.cos(b) * w.spd, vy: Math.sin(b) * w.spd, life: w.life || 120 });
    }
}

function useSkill(p) {
    if (!p || p.out || p.dead || p.skill || G.paused || G.state !== 'play') return;
    const hero = HEROES[p.hero];
    G.stats.skills++;
    p.skill = Math.round(hero.wait * (1 - .12 * p.recharge));
    p.effect = hero.effect;
    if (p.hero === 'SieuTrom') {
        G.decoy = { x: p.x, y: p.y, face: p.face, t: 130, h: 27 };
        const dir = steer(p) || p.face;
        p.vy = Math.min(p.vy, 0); p.water = false;
        p.inv = Math.max(p.inv, 40);
        const from = p.x;
        for (let i = 0; i < 16 && !p.wall; i++) moveBody(p, dir * 6, 0);
        p.x = clamp(p.x, G.cam.x + 9, G.cam.x + W - 9);
        p.vy = -3.2; p.on = false; p.jumps = 1; p.rise = 0;
        if (G.stage.kind !== 'base') {
            G.foeShots = G.foeShots.filter(s => s.y < p.y - 70 || s.y > p.y + 30 || s.x < Math.min(from, p.x) - 40 || s.x > Math.max(from, p.x) + 40);
            for (let x = Math.min(from, p.x); x <= Math.max(from, p.x); x += 12) burst(x, p.y - 14, 1, 1, '#b7fff0');
        } else G.foeShots = [];
    }
    G.pops.push({ x: p.x, y: p.y - 38, txt: hero.skill, t: 46 });
    sfx.skill();
}
// The detective's shield sends bullets back.
function reflect(p) {
    if (G.stage.kind === 'base') return;
    G.foeShots = G.foeShots.filter(s => {
        if (s.k !== 'b' || Math.hypot(s.x - p.x, s.y - p.y + 14) > 24) return true;
        G.shots.push({ k: 'N', dmg: 1, own: p.id, hit: [], x: s.x, y: s.y, vx: -s.vx * 2.2, vy: -s.vy * 2.2, life: 90 });
        sfx.ping();
        return false;
    });
}

function hurt(p, n = 1, pit = false) {
    if (p.out || p.dead || G.state !== 'play' || (!pit && p.inv)) return false;
    if (!pit && p.hero === 'Dan' && p.effect) { p.inv = 12; sfx.ping(); return true; }
    p.hp -= n; p.inv = G.lv.inv;
    G.stats.hits++;
    G.chain = G.chainTime = 0;
    G.stop = 4; G.shake = Math.max(G.shake, .7);
    sfx.hurt(); buzz([60, 30, 60]);
    burst(p.x, p.y - 14, 8, 4, '#ff7d6b');
    if (p.hp <= 0) {
        p.hp = 0; p.lives--;
        G.stats.deaths++;
        Object.assign(p, { dead: 54, vy: -5, vx: -p.face * 1.3, flip: 0, effect: 0, prone: false, water: false });
        if (!HEROES[p.hero].keep) p.weapon = 'N';
    }
    return true;
}
function safeSpot(x) {
    for (let d = 0; d < W; d += 12) for (const nx of [x - d, x + d]) {
        if (nx < G.cam.x + 24 || nx > G.cam.x + W - 24) continue;
        const y = floorAt(nx, G.cam.y + 50, 190);
        if (y !== null && !solidAt(nx, y - 10) && !G.hazards.some(h => h.w !== undefined && Math.abs(h.x - nx) < 40)) return [nx, y];
    }
    return [clamp(x, G.cam.x + 24, G.cam.x + W - 24), G.cam.y + 120];
}
function place(p) {
    const [x, y] = safeSpot(p.x);
    Object.assign(p, { x, y: y - 26, vx: 0, vy: 0, jumps: 0, flip: 0, on: false, skip: -1, water: false, inv: Math.max(p.inv, 90) });
}
function revive(p) {
    if (p.lives < 0) {
        p.out = true;
        if (G.players.every(q => q.out)) { G.state = 'lose'; endRun(); }
        return;
    }
    p.hp = p.max;
    p.inv = 150 + HEROES[p.hero].guard;
    place(p);
}

/* ---------- Camera ---------- */
function updateCamera() {
    const list = alive();
    if (!list.length) return;
    if (G.stage.kind === 'side') {
        const lead = Math.max(...list.map(p => p.x)), x = clamp(lead - 200, G.cam.x, G.ax);
        G.idle = x > G.cam.x ? 0 : G.idle + 1;
        G.cam.x = x;
        if (x >= G.ax && !G.boss && G.state === 'play') startBoss();
    } else if (G.stage.kind === 'climb') {
        const top = Math.min(...list.map(p => p.y));
        G.cam.y = Math.min(G.cam.y, Math.max(0, top - 140));
        if (G.cam.y <= 0 && !G.boss && G.state === 'play' && list.some(p => p.on && p.y <= G0)) startBoss();
    }
}

/* ---------- Player shots ---------- */
const inBox = (x, y, b, pad = 0) => x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad;
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const seen = (x, y, pad = 0) => x > G.cam.x - pad && x < G.cam.x + W + pad && y > G.cam.y - pad && y < G.cam.y + H + pad;

function updateShots() {
    const live = [];
    for (const s of G.shots) {
        const n = Math.ceil(Math.hypot(s.vx, s.vy) / 6);
        let done = --s.life <= 0;
        for (let i = 0; i < n && !done; i++) { s.x += s.vx / n; s.y += s.vy / n; done = strike(s); }
        if (!done && seen(s.x, s.y, 12)) live.push(s);
        if (G.state !== 'play') break;
    }
    G.shots = G.state === 'play' ? live : [];
}
function strike(s) {
    const w = WEAPONS[s.k];
    for (const f of G.foes) {
        const box = f.hp > 0 && foeBox(f);
        if (!box || s.hit.includes(f.id) || !inBox(s.x, s.y, box, 2)) continue;
        if (w.blast) { explode(s.x, s.y, w.blast, 2, s.own); if (f.hp > 0) hurtFoe(f, s.dmg, s, true); return true; }
        s.hit.push(f.id);
        if (hurtFoe(f, s.dmg, s) && w.pierce) continue;
        return true;
    }
    if (G.boss) for (const box of bossBoxes(G.boss)) {
        const key = 'b' + (box.part ?? 'x');
        if (s.hit.includes(key) || (box.shield && w.pierce) || !inBox(s.x, s.y, box, 1)) continue;
        s.hit.push(key);
        if (w.blast) blastFx(s.x, s.y, w.blast);
        hurtBoss(box, w.blast ? s.dmg + 2 : s.dmg, s);
        return true;
    }
    for (const pod of G.pods) if (pod.on && inBox(s.x, s.y, { x: pod.x - 10, y: pod.y - 6, w: 20, h: 12 }, 3)) {
        pod.on = false; pod.gone = true;
        G.score += 100;
        G.drops.push({ x: pod.x, y: pod.y, vy: -2, type: pod.type, t: 0 });
        sfx.boom(false); burst(pod.x, pod.y, 8, 4, '#ffd98a');
        return true;
    }
    for (const m of G.foeShots) if (m.hp && Math.hypot(m.x - s.x, m.y - s.y) < 8) {
        if (--m.hp <= 0) { m.life = 0; blastFx(m.x, m.y, 14); }
        return !w.pierce;
    }
    if (solidAt(s.x, s.y)) {
        if (w.blast) explode(s.x, s.y, w.blast, 2, s.own); else burst(s.x, s.y, 2, 2, '#ffe9a8');
        return true;
    }
    return false;
}
// Splash from rockets and mines. Shields do not stop it.
function explode(x, y, r, dmg, own) {
    blastFx(x, y, r);
    for (const f of [...G.foes]) {
        const b = f.hp > 0 && foeBox(f);
        if (b && Math.hypot(clamp(x, b.x, b.x + b.w) - x, clamp(y, b.y, b.y + b.h) - y) < r) hurtFoe(f, dmg, { own, vx: 0, vy: 0 }, true);
    }
}
function blastFx(x, y, r) {
    G.parts.push({ k: 'boom', x, y, r, t: 0, life: 18 });
    burst(x, y, Math.round(r / 4), 4, '#ffb45c');
    G.shake = Math.max(G.shake, r / 60);
    sfx.boom(r > 30);
}

/* ---------- Enemy shots, hazards and warnings ---------- */
// b bullet, n grenade, h shell, k rock, m homing missile, w shock wave
function updateFoeShots() {
    G.foeShots = G.foeShots.filter(s => {
        if (s.life-- <= 0) return false;
        if (s.k === 'n' || s.k === 'h' || s.k === 'k') s.vy += s.g || .2;
        if (s.k === 'm') {
            const t = targetFor(s.x, s.y);
            if (t && s.life > 60) {
                const want = Math.atan2(t.y - 14 - s.y, t.x - s.x);
                let a = Math.atan2(s.vy, s.vx), d = Math.atan2(Math.sin(want - a), Math.cos(want - a));
                a += clamp(d, -.045, .045);
                s.vx = Math.cos(a) * 2.3; s.vy = Math.sin(a) * 2.3;
            }
            if (G.tick % 4 === 0) G.parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 14, c: '#8d8aa0' });
        }
        s.x += s.vx; s.y += s.vy;
        if (s.k === 'w') {
            const y = floorAt(s.x, s.y - 4, 12, true);
            if (y === null || solidAt(s.x, s.y - 8)) return false;
        } else if (s.k !== 'b' || G.stage.kind !== 'climb') {
            const land = s.vy > 0 && (s.k === 'n' || s.k === 'h') && G.plats.some(p => !p.off && s.x > p.x && s.x < p.x + p.w && s.y >= p.y && s.y - s.vy < p.y);
            if (land || solidAt(s.x, s.y) || (G.stage.below === 'water' && s.y > WATER + 4 && s.k !== 'b')) {
                if (s.k === 'n' || s.k === 'h' || s.k === 'm') blast(s.x, s.y, s.k === 'h' ? 30 : 24);
                else burst(s.x, s.y, s.k === 'k' ? 6 : 2, 3, s.k === 'k' ? '#8a8f9c' : '#ff9d6b');
                return false;
            }
        }
        if (!seen(s.x, s.y, s.vy < 0 || s.k === 'k' ? 90 : 24)) return false;
        const r = s.k === 'w' ? { x: s.x - 7, y: s.y - 14, w: 14, h: 14 } : s.k === 'k' ? { x: s.x - 6, y: s.y - 6, w: 12, h: 12 } : { x: s.x - 2, y: s.y - 2, w: 4, h: 4 };
        for (const p of G.players) {
            const box = playerBox(p);
            if (!box || !overlap(r, box)) continue;
            if (s.k === 'n' || s.k === 'h' || s.k === 'm') { if (p.inv) continue; blast(s.x, s.y, 24); return false; }
            if (hurt(p) && s.k !== 'w') return false;
        }
        return true;
    });
}
// An enemy explosion.
function blast(x, y, r) {
    blastFx(x, y, r);
    for (const p of G.players) {
        const b = playerBox(p);
        if (b && Math.hypot(clamp(x, b.x, b.x + b.w) - x, clamp(y, b.y, b.y + b.h) - y) < r - 4) hurt(p);
    }
}
function hazardPhase(h) {
    const c = (G.tick + (h.ph || 0)) % (h.on + h.off);
    return c >= h.off ? 2 : c >= h.off - 34 ? 1 : 0;
}
function hazardBox(h) {
    return h.k === 'jet' ? { x: h.x - 9, y: h.y - h.h, w: 18, h: h.h } : { x: h.x - h.w / 2, y: -40, w: h.w, h: h.y + 40 };
}
function updateHazards() {
    for (const h of G.hazards) {
        if (h.k === 'rocks') {
            if (G.boss || G.cam.y > h.y0 || G.cam.y + H < h.y1) continue;
            const c = G.tick % h.per;
            if (c === 0) G.warns.push({ k: 'col', xs: [h.x], w: 14, t: 44, shots: [{ k: 'k', x: h.x, y: G.cam.y - 14, vx: 0, vy: 1, g: .12, life: 300 }] });
            continue;
        }
        if (!seen(h.x, h.y - 10, 60)) continue;
        const phase = hazardPhase(h);
        if (phase !== 2) { h.lit = false; continue; }
        if (!h.lit) { h.lit = true; if (h.k === 'press') { G.shake = Math.max(G.shake, .5); sfx.slam(); } else sfx.flame(); }
        touch(hazardBox(h));
    }
    G.beams = G.beams.filter(b => { touch(b); return --b.t > 0; });
}
function touch(box) { for (const p of G.players) { const b = playerBox(p); if (b && overlap(box, b)) hurt(p); } }
// Every heavy attack is announced first. When the timer ends the stored shots or beam are released.
function updateWarns() {
    G.warns = G.warns.filter(w => {
        if (--w.t > 0) return true;
        if (w.shots) { G.foeShots.push(...w.shots); sfx.foe(); }
        if (w.beam) { G.beams.push({ x: w.x, y: w.y, w: w.w, h: w.h, t: w.beam, k: w.look }); sfx.flame(); }
        return false;
    });
}

/* ---------- Pickups ---------- */
function updatePickups() {
    const list = alive(), climb = G.stage.kind === 'climb';
    for (const pod of G.pods) {
        if (pod.gone) continue;
        if (!pod.on) {
            if (!list.some(p => climb ? p.y < pod.at : p.x > pod.at)) continue;
            Object.assign(pod, { on: true, x: G.cam.x + W + 16, t: 0 });
            sfx.pod();
        }
        pod.t++; pod.x -= 1.8;
        pod.y = G.cam.y + 92 + Math.sin(pod.t * .05) * 34;
        if (pod.x < G.cam.x - 20) { pod.on = false; pod.gone = true; }
    }
    G.drops = G.drops.filter(d => {
        if (!d.down) {
            const y = d.y;
            d.vy = Math.min(d.vy + .25, 5); d.y += d.vy;
            const f = floorAt(d.x, y, Math.max(0, d.vy) + 2, true) ?? (G.stage.below === 'water' && d.y > WATER ? WATER : null);
            if (d.vy > 0 && f !== null) { d.y = f; d.down = true; }
        }
        if (++d.t > 900 || d.y > G.cam.y + H + 20) return false;
        const p = list.find(q => Math.abs(q.x - d.x) < 14 && d.y > q.y - 32 && d.y - 12 < q.y);
        if (!p) return true;
        if (p.weapon === d.type) p.skill = 0; else p.weapon = d.type;
        G.score += 50;
        G.pops.push({ x: p.x, y: p.y - 34, txt: d.type, t: 40 });
        sfx.pickup();
        return false;
    });
    G.hearts = G.hearts.filter(h => {
        const p = list.find(q => Math.abs(q.x - h.x) < 15 && h.y > q.y - 36 && h.y - 14 < q.y);
        if (!p) return true;
        if (p.hp < p.max) p.hp = Math.min(p.max, p.hp + 2); else p.lives = Math.min(5, p.lives + 1);
        G.score += 200;
        burst(h.x, h.y - 6, 8, 3, '#ff7d9b');
        sfx.pickup();
        return false;
    });
}

/* ---------- Score, effects ---------- */
function scoreKill(points, own, x, y) {
    G.chain = Math.min(5, G.chain + 1);
    G.chainTime = 156;
    G.stats.kills++;
    G.stats.bestChain = Math.max(G.stats.bestChain, G.chain);
    const p = G.players[own];
    if (G.chain === 5 && p) p.skill = Math.max(0, p.skill - 60);
    if (!points) return;
    G.score += points * G.chain;
    G.pops.push({ x, y, txt: '+' + points * G.chain, t: 42 });
}
function burst(x, y, n, speed, c = '#ffe27a') {
    for (let i = 0; i < n && G.parts.length < 220; i++) {
        const a = Math.random() * 6.28, v = Math.random() * speed;
        G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 14 + Math.random() * 14, c });
    }
}
const splash = x => burst(x, WATER, 10, 3, '#9fe0ff');
function updateFx() {
    G.parts = G.parts.filter(p => {
        if (p.k === 'boom') return ++p.t < p.life;
        p.x += p.vx; p.y += p.vy; if (p.vy || p.vx) p.vy += .15;
        return --p.life > 0;
    });
    G.pops = G.pops.filter(p => { p.y -= .45; return --p.t > 0; });
}

/* ---------- Step and flow ---------- */
function step() {
    if (G.stop > 0) { G.stop--; return; }
    G.tick++; G.stats.frames++;
    if (G.chainTime && !--G.chainTime) G.chain = 0;
    if (G.decoy && !--G.decoy.t) G.decoy = null;
    updatePlats();
    G.players.forEach(updatePlayer);
    updateCamera();
    if (G.state === 'play') {
        if (G.stage.kind === 'base') updateBase();
        else {
            releaseFoes();
            if (G.lift) updateLift();
            updateHazards();
            updateFoes();
            if (G.boss) updateBoss();
            updateWarns();
            updateShots();
            updateFoeShots();
        }
        updatePickups();
        if (G.tick % 180 === 0) saveRun();
    } else if (G.state === 'clear') updateClear();
    updateFx();
    updateHud();
}
function stageClear() {
    G.state = 'clear';
    G.clearT = 150;
    G.score += 1000 + 2500;
    Object.assign(G, { shots: [], foeShots: [], warns: [], beams: [], foes: [] });
    G.players.forEach(p => { if (!p.out) p.inv = 400; });
    sfx.boom(true);
    const next = STAGES[G.stageIdx + 1];
    banner(tx('MÀN ') + (G.stageIdx + 1) + tx(' HOÀN THÀNH!'), next ? tx('TIẾN LÊN: ') + next.name : tx('HÀNH TRÌNH KHÉP LẠI'));
    unlockStage(G.stageIdx + 1);
    saveRun();
}
function updateClear() {
    if (G.clearT > 40 && G.clearT % 9 === 0 && G.boss) {
        const [x, y] = G.stage.kind === 'base' ? [W / 2, 95] : [G.boss.x, G.boss.y];
        blastFx(x + (Math.random() - .5) * 80, y + (Math.random() - .5) * 60, 16 + Math.random() * 22);
    }
    if (--G.clearT <= 0) finishStage();
}

function loop(ts) {
    if (!G.running) return;
    const delta = clamp(ts - G.last, 0, 60);
    G.last = ts;
    if (!G.paused && ['play', 'clear'].includes(G.state)) {
        G.acc += delta;
        while (G.acc >= TICK && ['play', 'clear'].includes(G.state)) { G.acc -= TICK; step(); }
    } else G.acc = 0;
    if (!G.running) return;
    draw();
    if (['play', 'clear'].includes(G.state)) G.raf = requestAnimationFrame(loop);
}
