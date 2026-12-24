// Enemy behaviour. Each type is a small state machine: st is the state, t its timer, cd the wait until the next attack.
// Shared rules: nobody shoots from off screen or through solid ground, aim is locked when the warning starts,
// and only a few soldiers may line up a shot at the same time.
const FOES = {
    run: { hp: 1, score: 100, sp: 1.55 },
    rifle: { hp: 2, score: 150, sp: .8 },
    sniper: { hp: 2, score: 200 },
    nade: { hp: 2, score: 200, sp: .9 },
    shield: { hp: 4, score: 300, sp: .55 },
    leap: { hp: 2, score: 200, sp: 1 },
    elite: { hp: 5, score: 400, sp: 1.2 },
    mine: { hp: 2, score: 150, sp: 1.1, hw: 7, h: 12 },
    turret: { hp: 6, score: 300, hw: 9, h: 18 },
    drone: { hp: 2, score: 200, hw: 9, h: 12 },
    diver: { hp: 2, score: 200, hw: 7, h: 16 }
};

function spawnFoe(type, x, y, extra = {}) {
    const d = FOES[type], tough = ['run', 'mine'].includes(type) ? 0 : Math.floor(G.stageIdx / 4);
    const t = targetFor(x, y);
    const f = { id: G.nextId++, type, x, y, vx: 0, vy: 0, hw: d.hw || 6, h: d.h || 26, hp: d.hp + tough, max: d.hp + tough,
        face: t && t.x > x ? 1 : -1, st: 'go', t: 0, cd: 30 + Math.floor(rnd() * 40), n: 0, aim: 0, flash: 0, on: false, plat: -1, skip: -1,
        score: d.score, ...extra };
    if (type === 'sniper') { f.st = 'hide'; f.t = 40; }
    if (type === 'diver') { f.st = 'under'; f.t = 50 + Math.floor(rnd() * 50); }
    if (type === 'turret') f.aim = Math.PI;
    G.foes.push(f);
    return f;
}

function releaseFoes() {
    const climb = G.stage.kind === 'climb';
    G.queue = G.queue.filter(q => {
        if (climb ? q.y < G.cam.y - 14 : q.x > G.cam.x + W + 22) return true;
        spawnFoe(q.type, q.x, q.y);
        return false;
    });
    // Standing still draws a scout, worth nothing, so waiting is never the safe answer.
    if (G.stage.kind === 'side' && !G.boss && G.idle > 540 && G.foes.length < 2) {
        G.idle = 240;
        const right = G.tick % 2 === 0, x = right ? G.cam.x + W + 12 : G.cam.x - 12, y = groundAt(x);
        if (y !== null && x > 0) spawnFoe('run', x, y, { score: 0 });
    }
}

// The thief's afterimage counts as a target, and soldiers prefer it.
function targetFor(x, y) {
    if (G.decoy && Math.abs(G.decoy.x - x) < 300) return G.decoy;
    let best = null, near = 1e9;
    for (const p of alive()) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (!p.dive && d < near) { near = d; best = p; }
    }
    return best;
}

function foeBox(f) {
    if (f.type === 'diver') return f.st === 'under' ? null : { x: f.x - 7, y: f.y - 14, w: 14, h: 16 };
    const h = f.type === 'sniper' && f.st === 'hide' ? 9 : f.st === 'duck' ? 15 : f.h;
    const hw = f.hw + (f.hw === 6 ? 1 : 0);
    return { x: f.x - hw, y: f.y - h, w: hw * 2, h };
}
// Returns false when the shot was blocked.
function hurtFoe(f, dmg, s, splash) {
    const front = s.vx * f.face < 0 && Math.abs(s.vx) > Math.abs(s.vy) * .6;
    if (f.type === 'shield' && f.st !== 'fire' && front && !splash && !WEAPONS[s.k]?.pierce) {
        sfx.ping(); burst(s.x, s.y, 2, 2, '#dfefff');
        f.flash = 0; f.push = 4;
        return false;
    }
    f.hp -= dmg; f.flash = 3;
    if (f.hp > 0) { sfx.hit(); return true; }
    f.hp = 0;
    scoreKill(f.score, s.own, f.x, f.y - 30);
    if (f.type === 'mine') explode(f.x, f.y - 6, 26, 2, s.own);
    else if (['turret', 'drone'].includes(f.type)) blastFx(f.x, f.y - 8, 20);
    else { burst(f.x, f.y - 14, 10, 4, '#ffb45c'); sfx.down(); }
    return true;
}

/* ---------- Shared senses ---------- */
const shotSpeed = () => (2.05 + G.stageIdx * .09) * G.lv.slow;
const waitFor = n => Math.round((n - G.stageIdx * 3) * G.lv.wait);
const crowdLimit = () => G.lv.crowd + (G.stageIdx > 4 ? 1 : 0);
function mayShoot(f, t, range = 330) {
    if (!t || !seen(f.x, f.y - 10, -10) || Math.hypot(t.x - f.x, t.y - f.y) > range) return false;
    if (G.foes.filter(o => o !== f && (o.st === 'aim' || o.st === 'fire')).length >= crowdLimit()) return false;
    return lineClear(f.x, f.y - 18, t.x, t.y - 16);
}
// Soldiers aim at chest height in steps of 15 degrees, so lying down or a small step still beats them.
function aimAt(f, t, up = 18) {
    const a = Math.atan2(t.y - 16 - (f.y - up), t.x - f.x), k = Math.PI / 12;
    return Math.round(a / k) * k;
}
function foeShoot(x, y, a, speed = shotSpeed(), extra = {}) {
    G.foeShots.push({ k: 'b', x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 400, ...extra });
    sfx.foe();
}
// Can the soldier take a step without walking into a wall or off a ledge?
function stepOk(f, dir) {
    return !solidAt(f.x + dir * 13, f.y - 6) && floorAt(f.x + dir * 11, f.y, 6, 'fall') !== null;
}
// Launch speed for a jump covering dx, dy at a fixed run speed, or null when it is out of reach.
function jumpFor(dx, dy, speed) {
    const t = Math.abs(dx) / speed, v = (dy - .5 * GRAV * t * t) / t;
    return v < -8.8 || v > -1.5 ? null : v;
}
function landing(f, dir) {
    for (let d = 24; d <= 130; d += 8) {
        const y = floorAt(f.x + dir * d, f.y - 62, 170, 'fall');
        if (y !== null && !solidAt(f.x + dir * d, y - 8)) return [dir * (d + 10), y - f.y];
    }
    return null;
}
function runOn(f, speed) {
    if (!f.on) return;
    const dir = f.face, wall = solidAt(f.x + dir * 14, f.y - 8);
    f.vx = dir * speed;
    if (wall) {
        const rise = f.y - wall.y;
        if (rise < 76) f.vy = -Math.sqrt(2 * GRAV * (rise + 16)); else f.face = -dir;
    } else if (floorAt(f.x + dir * 11, f.y, 6, 'fall') === null) {
        // A short drop is fine. Over a gap, jump only when the far side is within reach.
        if (floorAt(f.x + dir * 20, f.y, 90, 'fall') !== null) return;
        const to = landing(f, dir), v = to && jumpFor(to[0], to[1], 2.3);
        if (v) { f.vx = dir * 2.3; f.vy = v; } else { f.face = -dir; f.vx = 0; }
    }
}

/* ---------- Types ---------- */
const THINK = {
    // Charges in one direction, clears walls and gaps, never doubles back unless the way is shut.
    run(f, t) {
        runOn(f, FOES.run.sp + G.stageIdx * .05);
        if (f.on && t && !f.n && Math.abs(t.x - f.x) < 80 && t.y < f.y - 30 && (t.x - f.x) * f.face > 0 && floorAt(f.x + f.face * 34, f.y - 60, 40, 'fall') !== null) { f.vy = -7.4; f.n = 1; }
    },
    // Holds a firing distance, warns, then fires a burst along the locked line.
    rifle(f, t) {
        if (f.st === 'aim') { f.vx = 0; if (--f.t <= 0) { f.st = 'fire'; f.t = 0; f.n = G.stageIdx < 2 ? 1 : G.stageIdx < 6 ? 2 : 3; } return; }
        if (f.st === 'fire') {
            f.vx = 0;
            if (--f.t > 0) return;
            foeShoot(f.x + Math.cos(f.aim) * 15, f.y - 18 + Math.sin(f.aim) * 15, f.aim);
            f.t = 9;
            if (!--f.n) { f.st = 'go'; f.cd = waitFor(f.type === 'elite' ? 72 : 104) + Math.floor(rnd() * 24); }
            return;
        }
        f.vx = 0;
        if (!t) return;
        f.face = t.x > f.x ? 1 : -1;
        const gap = Math.abs(t.x - f.x), dir = gap > 215 ? f.face : gap < 85 ? -f.face : 0;
        if (dir && f.on && stepOk(f, dir) && seen(f.x + dir * 12, f.y - 10, dir === f.face ? 40 : -12)) f.vx = dir * FOES[f.type].sp;
        if (--f.cd <= 0 && f.on && mayShoot(f, t)) { f.st = 'aim'; f.t = 28; f.aim = aimAt(f, t); f.vx = 0; }
    },
    // A rifleman who watches for incoming fire: ducks under high shots, hops over low ones.
    elite(f, t) {
        if (f.st === 'duck') { f.vx = 0; if (--f.t <= 0) f.st = 'go'; return; }
        if (f.dodge > 0) f.dodge--;
        else if (f.on && f.st !== 'fire') {
            const s = G.shots.find(q => (f.x - q.x) * q.vx > 0 && Math.abs(q.x - f.x) < 80 && Math.abs(q.y - f.y + 13) < 14 && Math.abs(q.vx) > Math.abs(q.vy));
            if (s) {
                f.dodge = 95;
                if (rnd() < .6) { if (s.y < f.y - 13) { f.st = 'duck'; f.t = 26; } else { f.vy = -6.4; f.st = 'go'; } return; }
            }
        }
        THINK.rifle(f, t);
    },
    // Hides behind sandbags, stands to aim a laser, fires one fast round, hides again.
    sniper(f, t) {
        if (t) f.face = f.st === 'aim' ? f.face : t.x > f.x ? 1 : -1;
        if (--f.t > 0) return;
        if (f.st === 'hide') {
            if (mayShoot(f, t, 420)) { f.st = 'aim'; f.t = 46; f.aim = Math.atan2(t.y - 16 - f.y + 18, t.x - f.x); } else f.t = 12;
        } else if (f.st === 'aim') {
            foeShoot(f.x + Math.cos(f.aim) * 16, f.y - 18 + Math.sin(f.aim) * 16, f.aim, shotSpeed() * 1.8);
            f.st = 'rest'; f.t = 20;
        } else { f.st = 'hide'; f.t = waitFor(100); }
    },
    // Lobs a grenade that lands where the target stood. Backs off when crowded.
    nade(f, t) {
        f.vx = 0;
        if (f.st === 'aim') {
            if (--f.t > 0) return;
            const T = 44 + Math.abs(f.tx - f.x) / 8, g = .2;
            G.foeShots.push({ k: 'n', x: f.x, y: f.y - 26, vx: (f.tx - f.x) / T, vy: (f.ty - f.y + 24 - .5 * g * T * T) / T, g, life: 300 });
            sfx.lob();
            f.st = 'go'; f.cd = waitFor(128);
            return;
        }
        if (!t) return;
        f.face = t.x > f.x ? 1 : -1;
        const gap = Math.abs(t.x - f.x);
        if (gap < 110 && f.on && stepOk(f, -f.face) && seen(f.x - f.face * 14, f.y - 10, -12)) f.vx = -f.face * FOES.nade.sp;
        if (--f.cd <= 0 && gap > 50 && gap < 300 && seen(f.x, f.y - 10, -10)) { f.st = 'aim'; f.t = 26; f.tx = t.x; f.ty = t.y; f.vx = 0; }
    },
    // The shield covers the front only. He turns slowly and must lower it to shoot.
    shield(f, t) {
        f.vx = 0;
        if (f.push > 0) { f.push--; if (stepOk(f, -f.face)) f.vx = -f.face * .7; return; }
        if (f.st === 'fire') {
            if (f.t % 14 === 0 && f.t > 6 && f.t < 40) foeShoot(f.x + f.face * 14, f.y - 16, f.face > 0 ? 0 : Math.PI);
            if (--f.t <= 0) { f.st = 'go'; f.cd = waitFor(130); }
            return;
        }
        if (!t) return;
        const side = t.x > f.x ? 1 : -1;
        if (side !== f.face) { if (++f.n > 34) { f.face = side; f.n = 0; } return; }
        f.n = 0;
        if (Math.abs(t.x - f.x) > 46 && stepOk(f, f.face)) f.vx = f.face * FOES.shield.sp;
        if (--f.cd <= 0 && mayShoot(f, t, 260)) { f.st = 'fire'; f.t = 52; }
    },
    // Crouches, then leaps at the spot the target held when he crouched.
    leap(f, t) {
        if (!f.on) return;
        f.vx = 0;
        if (f.st === 'aim') {
            if (--f.t > 0) return;
            const dx = clamp(f.tx - f.x, -190, 190), v = jumpFor(dx || 1, clamp(f.ty - f.y, -90, 90), 3);
            f.vy = v ?? -6; f.vx = Math.sign(dx) * 3;
            f.st = 'go'; f.cd = waitFor(80);
            sfx.jump();
            return;
        }
        if (!t) return;
        f.face = t.x > f.x ? 1 : -1;
        const gap = Math.abs(t.x - f.x);
        if (gap > 170 && stepOk(f, f.face)) f.vx = f.face * FOES.leap.sp;
        // He will not jump into a hole.
        if (--f.cd <= 0 && gap < 190 && seen(f.x, f.y - 10, -4) && floorAt(clamp(t.x, f.x - 190, f.x + 190), t.y - 6, 60, 'fall') !== null) { f.st = 'aim'; f.t = 20; f.tx = t.x; f.ty = t.y; }
    },
    // Rolls to the target, stops, beeps and bursts. Shot early, it takes its friends along.
    mine(f, t) {
        if (f.st === 'aim') {
            f.vx = 0;
            if (f.t % 8 === 0) sfx.tick();
            if (--f.t <= 0) { f.hp = 0; blast(f.x, f.y - 6, 34); }
            return;
        }
        if (t && f.on) f.face = t.x > f.x ? 1 : -1;
        f.vx = t && f.on && stepOk(f, f.face) ? f.face * FOES.mine.sp : f.on ? 0 : f.vx;
        if (t && Math.abs(t.x - f.x) < 28 && Math.abs(t.y - f.y) < 40) { f.st = 'aim'; f.t = 32; }
    },
    // Swings its barrel one notch at a time and fires only when lined up.
    turret(f, t) {
        if (f.st === 'fire') {
            if (--f.t > 0) return;
            foeShoot(f.x + Math.cos(f.aim) * 14, f.y - 10 + Math.sin(f.aim) * 14, f.aim);
            f.t = 11;
            if (!--f.n) { f.st = 'go'; f.cd = waitFor(112); }
            return;
        }
        if (f.cd > 0) f.cd--;
        if (!t || !seen(f.x, f.y, -4)) return;
        const d = Math.atan2(Math.sin(aimAt(f, t, 10) - f.aim), Math.cos(aimAt(f, t, 10) - f.aim));
        if (Math.abs(d) > .1) { if (++f.t % 6 === 0) f.aim += Math.sign(d) * Math.PI / 12; }
        else if (!f.cd && mayShoot(f, t)) { f.st = 'fire'; f.t = 16; f.n = 3; }
    },
    // Keeps to one side, then crosses overhead and drops a bomb. Drones push each other apart.
    drone(f, t) {
        const top = G.cam.y + 84 + Math.sin((G.tick + f.id * 40) / 26) * 9;
        let gx = f.x, gy = top;
        if (f.st === 'aim') { f.vx *= .8; f.vy *= .8; if (--f.t <= 0) { G.foeShots.push({ k: 'n', x: f.x, y: f.y + 2, vx: 0, vy: .5, g: .13, life: 200 }); sfx.lob(); f.st = 'go'; f.cd = waitFor(120); f.n = f.n ? 0 : 1; } }
        else if (t) {
            f.cd--;
            const attack = f.cd <= 0;
            gx = t.x + (attack ? 0 : f.n ? 92 : -92);
            if (attack && Math.abs(t.x - f.x) < 9 && t.y > f.y + 40) { f.st = 'aim'; f.t = 22; }
        }
        for (const o of G.foes) if (o !== f && o.type === 'drone' && Math.abs(o.x - f.x) < 30) gx += f.id > o.id ? 40 : -40;
        gx = clamp(gx, G.cam.x + 16, G.cam.x + W - 16);
        if (f.st !== 'aim') { f.vx += clamp((gx - f.x) * .02 - f.vx * .1, -.12, .12); f.vy += clamp((gy - f.y) * .03 - f.vy * .15, -.14, .14); }
        f.vx = clamp(f.vx, -2, 2);
        f.x += f.vx; f.y += f.vy;
        f.face = f.vx < 0 ? -1 : 1;
    },
    // Bubbles mark the spot before he surfaces and fires upwards.
    diver(f, t) {
        if (--f.t > 0) return;
        if (f.st === 'under') { if (t && seen(f.x, f.y, -8)) { f.st = 'aim'; f.t = 36; } else f.t = 20; }
        else if (f.st === 'aim') {
            const a = t ? aimAt(f, t, 12) : -Math.PI / 2;
            for (const d of G.stageIdx < 5 ? [0] : [-.26, 0, .26]) foeShoot(f.x, f.y - 14, a + d);
            f.st = 'rest'; f.t = 34;
        } else { f.st = 'under'; f.t = waitFor(100); }
    }
};

const FLOATS = new Set(['drone', 'diver', 'turret', 'sniper']);
function updateFoes() {
    for (const f of [...G.foes]) {
        if (f.hp <= 0) continue;
        if (f.flash) f.flash--;
        const t = targetFor(f.x, f.y);
        THINK[f.type](f, t);
        if (!FLOATS.has(f.type)) {
            f.vy = Math.min(f.vy + GRAV, 8);
            moveBody(f, f.vx, f.vy);
            if (G.stage.below === 'water' && f.y > WATER + 6) { f.hp = 0; splash(f.x); continue; }
        } else if (f.type === 'sniper' && floorAt(f.x, f.y, 4, true) === null) { f.y += 4; }
        if (['turret', 'diver', 'mine'].includes(f.type)) continue;
        const b = foeBox(f);
        touch({ x: b.x + 2, y: b.y + 3, w: b.w - 4, h: b.h - 5 });
    }
    G.foes = G.foes.filter(f => f.hp > 0 && f.x > G.cam.x - 50 && f.x < G.cam.x + W + 160 && f.y < G.cam.y + H + 50);
}

/* ---------- Elevator waves ---------- */
function updateLift() {
    const l = G.lift, waves = G.stage.waves;
    if (G.boss) return;
    l.t++;
    if (l.wave >= waves.length) { if (!G.foes.length || l.t > 200) { G.foes = []; startBoss(); } return; }
    if (l.t < 50) return;
    const wave = waves[l.wave], at = l.t - 50;
    for (const [type, side, delay] of wave) {
        if (delay !== at) continue;
        const x = side === 'L' ? -14 : side === 'R' ? W + 14 : type === 'drone' ? 60 + rnd() * 360 : clamp((targetFor(240, 200)?.x ?? 240) + (rnd() < .5 ? -90 : 90), 60, 420);
        spawnFoe(type, x, side === 'T' ? -10 : G0);
    }
    const last = Math.max(...wave.map(w => w[2]));
    // The next wave starts when this one is beaten, or after 14 seconds so the lift never stalls.
    if (at > last && (!G.foes.length || at > last + 840)) {
        l.wave++; l.t = 0;
        if (l.wave % 2 === 0 && G.stage.pods[l.wave / 2 - 1]) G.pods.push({ at: -1, type: G.stage.pods[l.wave / 2 - 1], on: false, x: 0, y: 0, t: 0 });
        if (l.wave === 4) G.hearts.push({ x: 240, y: 96 });
    }
}
