// The two base stages look down a corridor. lane is the sideways position (-1..1), z the depth (0 far wall, 1 the players).
// Bullets keep a height h, so lying down beats high shots and jumping beats low ones.
const BASE_Y = 236;
const baseLane = x => (x - 240) / 170;
const baseX = (lane, z) => 240 + lane * 170 * (.42 + .58 * z);
const baseY = z => 128 + (BASE_Y - 128) * z;
const baseSpeed = () => (.0088 + G.stageIdx * .00035) * G.lv.slow;

function baseRoom() {
    const b = G.base, room = G.stage.rooms[b.room];
    const hp = { cell: 8, gun: 7, hatch: 9 }, more = 1 + G.stageIdx * .06;
    b.cells = room.cells.map(([lane, kind], i) => ({ lane, kind, hp: Math.round(hp[kind] * more), cd: 70 + i * 34, flash: 0 }));
    b.spawn = 70; b.bar = room.bar || 0;
}
function baseShot(lane, z, to, h = 18, speed = baseSpeed()) {
    G.foeShots.push({ k: 'b', lane, z, vl: (to - lane) * speed / (1 - z), vz: speed, h });
    sfx.foe();
}
function baseBar(low) { G.foeShots.push({ k: 'bar', lane: 0, z: .02, vl: 0, vz: baseSpeed() * 1.1, h: low ? 5 : 22 }); sfx.alarm(); }
function baseFoe(type, lane) {
    const hp = { side: 1, charge: 2, roll: 4 }[type];
    if (type === 'side') { const s = rnd() < .5 ? -1 : 1; G.foes.push({ id: G.nextId++, type, lane: s * 1.25, z: .1, face: -s, hp, st: 'go', t: 0, flash: 0, score: 150 }); }
    else G.foes.push({ id: G.nextId++, type, lane: clamp(lane, -.95, .95), z: .03, hp, st: 'go', t: 0, flash: 0, score: type === 'roll' ? 150 : 100 });
}

function updateBase() {
    const b = G.base, list = alive(), room = G.stage.rooms[b.room];
    const near = lane => list.reduce((m, p) => !m || Math.abs(baseLane(p.x) - lane) < Math.abs(baseLane(m.x) - lane) ? p : m, null);
    const aim = lane => baseLane((G.decoy || near(lane) || { x: 240 }).x);
    b.t++;
    if (b.walk) {
        if (--b.walk) return;
        if (b.room < G.stage.rooms.length) baseRoom(); else startBoss();
        return;
    }
    if (!G.boss) {
        if (!room) { startBoss(); return; }
        for (const c of b.cells) {
            if (c.flash) c.flash--;
            if (c.hp <= 0 || c.kind === 'cell' || --c.cd > 0) continue;
            if (c.kind === 'gun') {
                c.n = (c.n || 0) + 1;
                baseShot(c.lane, .04, aim(c.lane), c.n % 3 ? 18 : 7);
                c.cd = waitFor(96);
            } else { baseFoe('charge', c.lane); c.cd = waitFor(150); }
        }
        if (--b.spawn <= 0 && G.foes.length < 3 + (G.stageIdx > 5 ? 1 : 0)) {
            b.spawn = Math.round(room.rate * G.lv.wait);
            baseFoe(room.foes[Math.floor(rnd() * room.foes.length)], aim(0) + (rnd() - .5) * .5);
        }
        if (b.bar && b.t % b.bar === 0) baseBar(rnd() < .5);
        if (b.cells.every(c => c.hp <= 0)) {
            G.drops.push({ x: 240, y: 150, vy: -2, type: ['S', 'L', 'M'][b.room % 3], t: 0 });
            if (b.room === 1) G.hearts.push({ x: 200, y: 214 });
            Object.assign(G, { foes: [], foeShots: [], shots: [], warns: [], beams: [] });
            b.room++; b.walk = 90; G.score += 500;
            blastFx(240, 92, 40);
            return;
        }
    } else {
        const o = G.boss;
        if (o.flash) o.flash--;
        const ph = o.hp < o.max * .33 ? 3 : o.hp < o.max * .67 ? 2 : 1;
        if (ph !== o.ph) { o.ph = ph; o.wait = 30; G.foeShots = []; G.warns = []; G.beams = []; G.shake = 1; sfx.boom(true); }
        if (o.wait > 0) o.wait--; else { o.t++; CORRIDOR_BOSS[o.type](o, aim); }
        o.x = baseX(o.lane, 0);
    }
    for (const f of G.foes) {
        if (f.flash) f.flash--;
        if (f.type === 'side') {
            if (f.st === 'go') {
                f.lane += f.face * .011;
                if (!f.n && Math.abs(f.lane - aim(f.lane)) < .22) { f.st = 'aim'; f.t = 30; f.to = aim(f.lane); f.n = 1; }
                if (Math.abs(f.lane) > 1.3) f.hp = 0;
            } else if (--f.t <= 0) { baseShot(f.lane, f.z, f.to); f.st = 'go'; }
        } else {
            f.z += (f.type === 'roll' ? .0085 : .0066) * G.lv.slow;
            if (f.z > 1.08) f.hp = 0;
            if (f.z > .94) for (const p of list) if (Math.abs(baseLane(p.x) - f.lane) < .095 && p.y > BASE_Y - (f.type === 'roll' ? 13 : 24)) { if (hurt(p)) f.hp = 0; }
        }
    }
    G.foes = G.foes.filter(f => f.hp > 0);
    G.warns = G.warns.filter(w => { if (--w.t > 0) return true; G.beams.push({ lane: w.lane, w: w.w, t: 26 }); sfx.flame(); return false; });
    G.beams = G.beams.filter(w => { for (const p of list) if (Math.abs(baseLane(p.x) - w.lane) < w.w + .02) hurt(p); return --w.t > 0; });
    G.shots = G.shots.filter(baseStrike);
    if (G.state !== 'play') return;
    G.foeShots = G.foeShots.filter(s => {
        s.z += s.vz; s.lane += s.vl;
        if (s.z > 1.06) return false;
        if (s.z < .975) return true;
        for (const p of list) {
            const up = BASE_Y - p.y, tall = p.prone ? 11 : 26;
            if ((s.k === 'bar' || Math.abs(baseLane(p.x) - s.lane) < .05) && s.h > up && s.h < up + tall && hurt(p)) return s.k === 'bar';
        }
        return true;
    });
}

function baseStrike(s) {
    const n = Math.ceil(Math.abs(s.vz) / .035), w = WEAPONS[s.k], o = G.boss, b = G.base;
    if (--s.life <= 0) return false;
    const hitFoe = (f, dmg) => {
        f.hp -= dmg; f.flash = 5;
        if (f.hp <= 0) { scoreKill(f.score, s.own, baseX(f.lane, f.z), baseY(f.z) - 26); blastFx(baseX(f.lane, f.z), baseY(f.z) - 10, 12 + 10 * f.z); } else sfx.hit();
    };
    const boom = () => { if (w.blast) { blastFx(baseX(s.lane, s.z), baseY(s.z) - 10, 22); for (const f of G.foes) if (f.hp > 0 && Math.abs(f.lane - s.lane) < .3 && Math.abs(f.z - s.z) < .2) hitFoe(f, 2); } };
    for (let i = 0; i < n; i++) {
        s.z += s.vz / n; s.lane += s.vl / n;
        for (const f of G.foes) {
            if (f.hp <= 0 || s.hit.includes(f.id) || Math.abs(f.lane - s.lane) > .1 || Math.abs(f.z - s.z) > .035) continue;
            s.hit.push(f.id); hitFoe(f, s.dmg); boom();
            if (!w.pierce) return false;
        }
        if (s.z > .01) continue;
        boom();
        if (o) {
            if (Math.abs(o.lane - s.lane) < .17) hurtBoss(o.open ? { core: true } : { armor: true }, w.blast ? s.dmg + 2 : s.dmg, { x: o.x, y: 96 });
            return false;
        }
        const c = b.cells.find(q => q.hp > 0 && Math.abs(q.lane - s.lane) < .13);
        if (c) {
            c.hp -= w.blast ? s.dmg + 2 : s.dmg; c.flash = 5;
            if (c.hp <= 0) { blastFx(baseX(c.lane, 0), 100, 22); G.score += 300; } else sfx.hit();
        } else burst(baseX(s.lane, 0), 110, 2, 2, '#ffe9a8');
        return false;
    }
    return true;
}

const CORRIDOR_BOSS = {
    // Shutters open to attack, close to move. Barrels always leave two lanes free.
    storm(o, aim) {
        const c = o.t % 240;
        o.open = c < 150;
        if (o.open) {
            if (c % bossWait(52 - o.ph * 5) === 24) for (const d of o.ph === 1 ? [0] : [-.24, 0, .24]) baseShot(o.lane, .04, aim(o.lane) + d);
        } else {
            if (c === 152) o.to = [-.6, 0, .6].filter(l => Math.abs(l - o.lane) > .1)[Math.floor(rnd() * 2)];
            o.lane += clamp(o.to - o.lane, -.014, .014);
            if (c === 176) { const gap = Math.floor(rnd() * 4); [-.8, -.4, 0, .4, .8].forEach((l, i) => { if (i !== gap && i !== gap + 1) baseFoe('roll', l); }); }
        }
        if (o.ph > 1 && c === 100) baseBar(true);
        if (o.ph > 2 && c === 40) baseFoe('side');
    },
    // Lights a lane before burning it, then mixes low and high bars.
    mind(o, aim) {
        const c = o.t % 270;
        o.open = c < 215;
        o.lane += clamp(aim(o.lane) - o.lane, -.0035, .0035);
        const burn = lane => G.warns.push({ k: 'lane', lane: clamp(lane, -1.05, 1.05), w: .15, t: Math.round(50 * G.lv.wait) });
        if (c === 16 || (o.ph > 1 && c === 130)) { burn(aim(0)); if (o.ph > 1) { burn(aim(0) + .42); burn(aim(0) - .42); } }
        if (c === 84) baseBar(rnd() < .5);
        if (o.ph > 1 && c === 200) baseBar(rnd() < .5);
        if (c % bossWait(64 - o.ph * 6) === 50 && o.open) for (const d of o.ph === 3 ? [-.3, -.1, .1, .3] : [-.2, 0, .2]) baseShot(o.lane, .04, aim(o.lane) + d);
        if (o.ph > 2 && c === 60) baseFoe('side');
    }
};
