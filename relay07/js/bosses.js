// One boss per stage. Attacks are always queued as warnings first (see updateWarns), then released.
// boxes() lists the hit areas in order: core takes damage, armor bounces shots, part has its own health.
const BOSSES = {
    wall: { name: tx('MẮT RỪNG'), hint: tx('Phá hai ụ súng, rồi bắn vào lõi đỏ'), hp: 85 },
    sub: { name: tx('SÓNG NGẦM'), hint: tx('Bắn vào đài chỉ huy khi tàu nổi lên'), hp: 95 },
    storm: { name: tx('TÂM BÃO'), hint: tx('Bắn khi cửa giáp mở ra'), hp: 100 },
    spider: { name: tx('NHỆN THÉP'), hint: tx('Tránh cú giáng, bắn khi nó kẹt chân'), hp: 98 },
    heli: { name: tx('ƯNG ĐEN'), hint: tx('Ngắm chéo lên và bắn rơi tên lửa'), hp: 130 },
    tank: { name: tx('GẤU BẮC'), hint: tx('Nhảy lên bắn tháp pháo, thân xe không thủng'), hp: 95 },
    robot: { name: tx('MÁY NGHIỀN'), hint: tx('Lõi ngực mở ra sau mỗi đòn đánh'), hp: 105 },
    duo: { name: tx('SONG SÁT'), hint: tx('Một kẻ giữ xa, một kẻ áp sát. Hạ từng tên'), hp: 120 },
    mind: { name: tx('TRÍ NÃO'), hint: tx('Tránh làn sáng, né tia theo độ cao'), hp: 130 },
    orb: { name: tx('NHẬT THỰC'), hint: tx('Lách đạn qua khe giữa ba tấm khiên'), hp: 150 }
};

function startBoss() {
    const type = G.stage.boss, d = BOSSES[type];
    const hp = Math.round(d.hp * G.lv.boss * (G.players.filter(p => !p.out).length > 1 ? 1.5 : 1));
    G.boss = { type, hp, max: hp, ph: 1, t: 0, n: 0, wait: 80, st: 'in', flash: 0, parts: [], x: 0, y: 0, cd: 0, face: -1 };
    G.queue = [];
    BOSS_INIT[type]?.(G.boss, G.ax, hp);
    banner(d.name, d.hint);
    sfx.alarm();
    updateGameMusic();
}
function hurtBoss(box, dmg, s) {
    const b = G.boss;
    if (!b || G.state !== 'play') return;
    if (box.armor || b.wait > 0) { sfx.ping(); burst(s.x, s.y, 2, 2, '#dfefff'); return; }
    const q = box.part !== undefined ? b.parts[box.part] : null;
    sfx.hit();
    if (q) {
        q.hp = Math.max(0, q.hp - dmg); q.flash = 3;
        if (!q.hp) { blastFx(q.x, q.y - 8, 30); G.score += 500; G.pops.push({ x: q.x, y: q.y - 20, txt: '+500', t: 45 }); }
        if (!box.core) return;
        b.hp = b.parts.reduce((n, o) => n + o.hp, 0);
    } else b.hp -= dmg * (box.mul || 1);
    b.flash = 3;
    if (b.hp <= 0) { b.hp = 0; stageClear(); }
}
function updateBoss() {
    const b = G.boss, t = targetFor(b.x, b.y);
    if (b.flash) b.flash--;
    for (const q of b.parts) if (q.flash) q.flash--;
    const ph = b.hp < b.max * .33 ? 3 : b.hp < b.max * .67 ? 2 : 1;
    if (ph !== b.ph) {
        b.ph = ph; b.wait = 36;
        Object.assign(G, { foeShots: [], warns: [], beams: [] });
        burst(b.x, b.y, 20, 6, '#ffb45c');
        G.shake = 1; sfx.boom(true);
    }
    if (b.wait > 0) { b.wait--; BOSS_MOVE[b.type]?.(b); return; }
    b.t++;
    BOSS_STEP[b.type](b, t || { x: G.ax + W / 2, y: G0 }, G.ax);
    for (const box of bossBoxes(b)) if (box.touch) touch(box);
}
const bossBoxes = b => BOSS_BOX[b.type]?.(b) || [];

/* ---------- Attack helpers ---------- */
const bossWait = n => Math.round(n * G.lv.wait);
const chest = (x, y, t) => Math.atan2(t.y - 16 - y, t.x - x);
function fan(x, y, a, n, gap, wait, speed = shotSpeed()) {
    const as = Array.from({ length: n }, (_, i) => a + (i - (n - 1) / 2) * gap);
    G.warns.push({ k: 'line', x, y, as, t: wait, shots: as.map(b => ({ k: 'b', x, y, vx: Math.cos(b) * speed, vy: Math.sin(b) * speed, life: 400 })) });
}
function rain(xs, wait, k = 'n') {
    G.warns.push({ k: 'col', xs, w: 16, t: wait, shots: xs.map(x => k === 'b'
        ? { k, x, y: G.cam.y - 6, vx: 0, vy: 5.5, life: 200 }
        : { k, x, y: G.cam.y - 10, vx: 0, vy: 1.6, g: .1, life: 300 }) });
}
function zone(x, y, w, h, wait, beam, look) { G.warns.push({ k: 'box', x, y, w, h, t: wait, beam, look }); }
function lob(b, x, y, tx, ty, T, k = 'h', wait = 26) {
    const g = .2;
    G.warns.push({ k: 'spot', x: tx, y: ty, t: wait, shots: [{ k, x, y, vx: (tx - x) / T, vy: (ty - y - .5 * g * T * T) / T, g, life: 300 }] });
    G.warns.push({ k: 'spot', x: tx, y: ty, t: wait + T });
}
function missile(x, y, a) { G.foeShots.push({ k: 'm', x, y, vx: Math.cos(a) * 2, vy: Math.sin(a) * 2, life: 330, hp: 2 }); sfx.lob(); }
const spread = (t, ax, list) => list.map(d => clamp(t.x + d, ax + 14, ax + W - 14));

const BOSS_INIT = {
    wall(b, ax) { b.x = ax + 392; b.y = 152; b.parts = [118, 200].map((y, i) => ({ x: b.x - 4, y, hp: 14, cd: 50 + i * 50, aim: Math.PI, flash: 0 })); },
    sub(b, ax) { Object.assign(b, { x: ax + 420, y: WATER, tx: ax + 395, up: 0, st: 'under', cd: 30 }); },
    spider(b) { Object.assign(b, { x: 240, y: 66, st: 'stalk', cd: 110 }); },
    heli(b, ax) { Object.assign(b, { x: ax + W + 40, y: 80, st: 'hover', cd: 130 }); },
    tank(b, ax) { Object.assign(b, { x: ax + 420, y: G0, st: 'idle', cd: 50 }); },
    robot(b, ax) { Object.assign(b, { x: ax + 414, y: G0, st: 'act', cd: 40, open: false, parts: [0, 1].map(i => ({ x: ax + 384, y: 118 + i * 88, hp: 16, flash: 0 })) }); },
    duo(b, ax, hp) {
        b.x = 240; b.y = 160;
        b.parts = [150, 330].map((x, i) => ({ x, y: -20 - i * 30, vx: 0, vy: 0, hw: 6, h: 27, hp: Math.ceil(hp / 2), max: Math.ceil(hp / 2), face: i ? -1 : 1, st: 'go', t: 0, cd: 40 + i * 40, dodge: 60, role: i, on: false, plat: -1, skip: -1, n: 0, flash: 0 }));
        b.hp = b.max = b.parts[0].hp * 2;
    },
    orb(b, ax) { Object.assign(b, { x: ax + 380, y: 100, st: 'act', cd: 40, a: 0 }); },
    storm(b) { Object.assign(b, { lane: 0, to: 0, open: false, x: 240, y: 90 }); },
    mind(b) { Object.assign(b, { lane: 0, open: true, x: 240, y: 90 }); }
};
// Small idle motion while a boss is stunned or arriving.
const BOSS_MOVE = {
    heli(b) { b.x += (G.ax + 380 - b.x) * .04; },
    duo(b) { for (const m of b.parts) if (m.hp) { m.vy = Math.min(m.vy + GRAV, 7); m.vx = 0; moveBody(m, 0, m.vy); } }
};

const BOSS_STEP = {
    wall(b, t, ax) {
        const guns = b.parts.filter(q => q.hp > 0);
        guns.forEach(q => {
            q.aim = chest(q.x, q.y - 6, t);
            if (--q.cd > 0) return;
            foeShoot(q.x - 10, q.y - 6, q.aim);
            q.n = (q.n || 0) + 1;
            q.cd = q.n % 3 ? 14 : bossWait(105);
        });
        b.open = !guns.length || b.t % 260 > 150;
        if (b.t % bossWait(176 - b.ph * 22) === 30) fan(b.x - 8, b.y, chest(b.x, b.y, t), b.ph * 2 + 1, .24, 42);
        if (b.t % bossWait(280) === 140 && G.foes.length < 2) { spawnFoe('run', b.x - 10, G0, { face: -1 }); sfx.pod(); }
    },
    sub(b, t, ax) {
        const spots = [ax + 185, ax + 295, ax + 405];
        if (b.st === 'under') {
            b.up = Math.max(0, b.up - .05);
            if (b.up) return;
            b.x += clamp(b.tx - b.x, -2.6, 2.6);
            if (--b.cd <= 0 && Math.abs(b.x - b.tx) < 3) { b.st = 'rise'; sfx.splash(); splash(b.x); splash(b.x + 20); splash(b.x - 20); }
        } else if (b.st === 'rise') {
            b.up = Math.min(1, b.up + .03);
            if (b.up === 1) { b.st = 'up'; b.cd = 300; b.n++; }
        } else {
            b.cd--;
            const c = 300 - b.cd;
            if (c % 90 === 20) fan(b.x + (t.x < b.x ? -14 : 14), WATER - 34, chest(b.x, WATER - 34, t), b.ph === 1 ? 2 : 3, .2, 34);
            if (c % 130 === 75) rain(spread(t, ax, b.ph === 3 ? [-90, -45, 0, 45, 90] : [-60, 0, 60]), 48);
            if (b.ph > 1 && c % 150 === 120) for (const d of [-1, 1]) missile(b.x + d * 26, WATER - 8, -Math.PI / 2 + d * .4);
            if (b.cd <= 0) {
                b.st = 'under'; b.cd = bossWait(50);
                const others = spots.filter(x => Math.abs(x - b.x) > 20);
                b.tx = others[Math.floor(rnd() * others.length)];
            }
        }
    },
    spider(b, t) {
        const floor = G0 - 15;
        if (b.st === 'stalk') {
            b.y += (66 + Math.sin(b.t / 18) * 5 - b.y) * .1;
            b.x += clamp(t.x - b.x, -1.2 - b.ph * .35, 1.2 + b.ph * .35);
            b.x = clamp(b.x, 40, 440);
            if (b.cd % 62 === 30) fan(b.x, b.y + 12, Math.PI / 2, 1 + b.ph * 2, .34, 30);
            if (--b.cd <= 0) { b.st = 'aim'; b.cd = 38 - b.ph * 3; G.warns.push({ k: 'col', xs: [b.x], w: 44, t: b.cd }); }
        } else if (b.st === 'aim') { if (--b.cd <= 0) { b.st = 'slam'; b.vy = 2; } }
        else if (b.st === 'slam') {
            b.vy = Math.min(b.vy + 1.1, 12); b.y += b.vy;
            if (b.y < floor) return;
            b.y = floor; b.st = 'stuck'; b.cd = 84 - b.ph * 8;
            for (const d of [-1, 1]) G.foeShots.push({ k: 'w', x: b.x + d * 24, y: G0, vx: d * (2.3 + b.ph * .3), vy: 0, life: 220 });
            G.shake = 1; sfx.slam();
            if (b.ph > 1 && G.foes.length < 2) spawnFoe('mine', b.x > 240 ? 60 : 420, 170);
        } else if (b.st === 'stuck') { if (--b.cd <= 0) b.st = 'rise'; }
        else { b.y -= 2.6; if (b.y <= 68) { b.st = 'stalk'; b.cd = bossWait(150 - b.ph * 18); b.n++; } }
    },
    heli(b, t, ax) {
        const bob = Math.sin(b.t / 22) * 8;
        if (b.st === 'hover') {
            const side = b.n % 2 ? 90 : 390;
            b.x += clamp(ax + side - b.x, -2.2, 2.2); b.y += (82 + bob - b.y) * .08;
            b.face = t.x < b.x ? -1 : 1;
            if ([78, 66, 54].includes(b.cd)) foeShoot(b.x + b.face * 26, b.y + 8, aimAt({ x: b.x, y: b.y + 18 }, t, 10));
            if (--b.cd > 0) return;
            b.st = ['bomb', 'sweep', 'missile'][b.n % 3]; b.n++;
            b.dir = b.x > ax + W / 2 ? -1 : 1;
            b.cd = 0;
        } else if (b.st === 'bomb') {
            b.face = b.dir;
            b.x += b.dir * (2.4 + b.ph * .3); b.y += (70 - b.y) * .08;
            if (++b.cd % (28 - b.ph * 4) === 0 && b.x > ax + 20 && b.x < ax + W - 20) { G.foeShots.push({ k: 'n', x: b.x, y: b.y + 14, vx: b.dir * .6, vy: .5, g: .12, life: 220 }); sfx.lob(); }
            if (b.x < ax + 30 || b.x > ax + W - 30) { b.st = 'hover'; b.cd = bossWait(120); }
        } else if (b.st === 'sweep') {
            // Gunfire walks along the roof. Jump through it or stand on a container.
            if (!b.cd) for (let i = 0; i < 9; i++) rain([ax + (b.dir < 0 ? W - 24 - i * 54 : 24 + i * 54)], 40 + i * (10 - b.ph), 'b');
            b.y += (76 + bob - b.y) * .08;
            if (++b.cd > 130) { b.st = 'hover'; b.cd = bossWait(110); }
        } else {
            b.y += (78 + bob - b.y) * .08;
            if (b.cd % 26 === 10 && b.cd < 26 * (1 + b.ph)) missile(b.x, b.y + 10, b.face > 0 ? .5 : Math.PI - .5);
            if (++b.cd > 150) { b.st = 'hover'; b.cd = bossWait(110); }
        }
    },
    tank(b, t, ax) {
        const floor = groundAt(b.x);
        if (b.st === 'idle') {
            b.face = t.x < b.x ? -1 : 1;
            if (--b.cd > 0) return;
            const next = ['cannon', 'mg', 'cannon', 'charge'][b.n++ % 4];
            b.st = next; b.cd = 0;
            if (next === 'cannon') for (const d of b.ph === 1 ? [0] : b.ph === 2 ? [0, 70] : [-70, 0, 70]) lob(b, b.x + b.face * 30, b.y - 48, clamp(t.x + d, ax + 16, ax + W - 16), floor, 62);
            if (next === 'mg') G.warns.push({ k: 'line', x: b.x + b.face * 44, y: b.y - 12, as: [b.face > 0 ? 0 : Math.PI], t: 38 });
            if (next === 'charge') zone(b.face < 0 ? ax : b.x, floor - 30, b.face < 0 ? b.x - ax : ax + W - b.x, 30, 46, 0);
        } else if (b.st === 'cannon') { if (++b.cd > 96) { b.st = 'idle'; b.cd = bossWait(40); } }
        else if (b.st === 'mg') {
            b.cd++;
            if (b.cd > 38 && b.cd % 6 === 0 && b.cd < 80 + b.ph * 18) foeShoot(b.x + b.face * 46, b.y - 12, b.face > 0 ? 0 : Math.PI, shotSpeed() * 1.35);
            if (b.cd > 110 + b.ph * 18) { b.st = 'idle'; b.cd = bossWait(44); }
        } else if (b.st === 'charge') {
            if (++b.cd < 46) return;
            b.x += b.face * (3.4 + b.ph * .5);
            if (b.x < ax + 56 || b.x > ax + W - 56) { b.x = clamp(b.x, ax + 56, ax + W - 56); b.st = 'rest'; b.cd = 90 - b.ph * 10; G.shake = .8; sfx.slam(); }
        } else if (--b.cd <= 0) {
            b.st = 'idle'; b.cd = 30;
            if (b.ph > 1 && G.foes.length < 2) spawnFoe('nade', b.x, b.y - 54);
        }
    },
    robot(b, t, ax) {
        const guns = b.parts.filter(q => q.hp > 0).length;
        // The belt drags everyone on the floor towards the machine.
        if (b.st !== 'open') for (const p of alive()) if (p.on && p.plat < 0 && p.x < ax + 372) moveBody(p, .55, 0.01);
        if (b.st === 'open') { b.open = true; if (--b.cd <= 0) { b.open = false; b.st = 'act'; b.cd = bossWait(26); } return; }
        if (b.st === 'busy') { if (--b.cd <= 0) { b.st = 'open'; b.cd = 120 - b.ph * 8; sfx.pod(); } return; }
        if (--b.cd > 0) return;
        const act = ['press', 'fire', 'fan', 'press', 'mines'][b.n++ % (b.ph > 1 ? 5 : 3)];
        b.st = 'busy'; b.cd = 84;
        const w = 40;
        if (act === 'press') [0, 84, -84, 168].slice(0, 1 + guns + (b.ph > 2 ? 1 : 0)).forEach((d, i) => zone(clamp(t.x + d, ax + 24, ax + 340) - w / 2, 0, w, G0, 44 + i * 9, 16, 'press'));
        if (act === 'fire') { zone(ax, G0 - 18, 384, 18, 50, 34, 'jet'); b.cd = 96; }
        if (act === 'fan') fan(b.x - 34, 168, chest(b.x - 34, 168, t), 3 + b.ph, .2, 40);
        if (act === 'mines') { for (let i = 0; i < 2 && G.foes.length < 3; i++) spawnFoe('mine', b.x - 40 - i * 26, 60); }
    },
    duo(b, t) {
        const team = b.parts.filter(m => m.hp > 0);
        if (team.length === 2 && b.t % 400 === 0) for (const m of team) if (m.st === 'go') m.role ^= 1;
        for (const m of team) duelist(m, b, team.length === 1);
        b.x = team[0]?.x ?? b.x; b.y = team[0]?.y ?? b.y;
    },
    orb(b, t, ax) {
        b.a += .022 + b.ph * .006;
        const cx = ax + (b.ph === 1 ? 330 : 240) + Math.sin(b.t / 70) * (b.ph === 1 ? 40 : 150), cy = 92 + Math.sin(b.t / 43) * 26;
        if (b.st === 'dash') {
            if (b.cd-- > 26) return;
            b.x += b.dx; b.y += b.dy;
            if (b.cd <= 0) b.st = 'act', b.cd = bossWait(50);
            return;
        }
        b.x += clamp((cx - b.x) * .05, -2.6, 2.6); b.y += clamp((cy - b.y) * .05, -2.4, 2.4);
        if (--b.cd > 0) return;
        const act = [[], ['fan', 'rain', 'low'], ['fan', 'beams', 'rain', 'low', 'drones'], ['ring', 'beams', 'dash', 'low', 'rain']][b.ph];
        const go = act[b.n++ % act.length], a = chest(b.x, b.y, t);
        b.cd = bossWait(108 - b.ph * 6);
        if (go === 'fan') fan(b.x, b.y, a, 3 + b.ph * 2, .2, 40);
        if (go === 'rain') rain(spread(t, ax, [-130, -65, 0, 65, 130].slice(b.ph === 1 ? 1 : 0, b.ph === 1 ? 4 : 5)), 50);
        if (go === 'low') zone(ax, G0 - 16, W, 16, 52, 26, 'jet');
        if (go === 'beams') { const off = rnd() < .5 ? 0 : 60; for (let i = 0; i < 4; i++) zone(ax + off + i * 120, 0, 60, G0, 62, 24, 'beam'); b.cd += 20; }
        if (go === 'drones') for (let i = 0; i < 2 && G.foes.length < 3; i++) spawnFoe('drone', ax + 60 + i * 360, -6);
        if (go === 'ring') { const gap = Math.floor(rnd() * 18); for (let i = 0; i < 18; i++) if ((i + gap) % 18 > 2) fan(b.x, b.y, i / 18 * Math.PI * 2, 1, 0, 36, shotSpeed() * .85); }
        if (go === 'dash') {
            const aim = Math.atan2(t.y - 14 - b.y, t.x - b.x);
            b.st = 'dash'; b.cd = 66; b.dx = Math.cos(aim) * 7; b.dy = Math.sin(aim) * 7;
            G.warns.push({ k: 'line', x: b.x, y: b.y, as: [aim], t: 40 });
        }
    }
};

// The pair fights with the player's own tools: jumps, ledges, dodges, and never both attacking the same way.
function duelist(m, b, alone) {
    const t = targetFor(m.x, m.y) || { x: 240, y: G0 }, gap = Math.abs(t.x - m.x), rage = alone ? .65 : 1;
    m.vx *= m.on ? 0 : 1;
    if (m.dodge > 0) m.dodge--;
    if (m.st === 'dash') {
        m.vx = m.face * 5;
        if (--m.t <= 0 || m.x < 20 || m.x > 460) { m.st = 'rest'; m.t = 40 * rage; m.vx = 0; if (alone) m.role ^= 1; }
    } else if (m.st === 'rest') { if (--m.t <= 0) m.st = 'go'; }
    else if (m.st === 'aim') {
        if (--m.t <= 0) {
            if (m.role) { m.st = 'dash'; m.t = 30; m.vy = t.y < m.y - 30 ? -7 : 0; sfx.jump(); }
            else { m.st = 'fire'; m.t = 0; m.n = 3 + b.ph; }
        }
    } else if (m.st === 'fire') {
        if (--m.t <= 0) {
            foeShoot(m.x + Math.cos(m.aim) * 15, m.y - 18 + Math.sin(m.aim) * 15, m.aim, shotSpeed() * 1.15);
            m.t = 8;
            if (!--m.n) { m.st = 'rest'; m.t = 34 * rage; m.cd = bossWait(80 * rage); if (alone) m.role ^= 1; }
        }
    } else {
        m.face = t.x > m.x ? 1 : -1;
        const threat = m.on && m.dodge <= 0 && G.shots.find(s => (m.x - s.x) * s.vx > 0 && Math.abs(s.x - m.x) < 70 && Math.abs(s.y - m.y + 14) < 15);
        const near = m.role ? 110 : 170, far = m.role ? 150 : 250;
        if (m.on) {
            const dir = gap > far ? m.face : gap < near ? -m.face : 0, edge = m.x + dir * 20;
            if (dir && edge > 24 && edge < 456) m.vx = dir * (m.role ? 2.1 : 1.6);
            if (threat && rnd() < .75) { m.vy = -7.2; m.vx = m.vx || (m.x > 240 ? -1.6 : 1.6); m.dodge = 100 - b.ph * 12; }
            else if (!m.role && t.y < m.y - 40 && m.cd > 20 && floorAt(m.x, m.y - 60, 50) !== null) m.vy = -7.4;
            else if (m.plat >= 0 && t.y > m.y + 40 && m.cd < 10) m.skip = m.plat;
        }
        if (--m.cd <= 0 && m.on && !G.boss.parts.some(o => o !== m && o.hp > 0 && (o.st === 'aim' || o.st === 'dash'))) {
            m.st = 'aim'; m.t = m.role ? 26 : 30; m.aim = aimAt(m, t); m.vx = 0;
            m.cd = bossWait((m.role ? 90 : 70) * rage);
        }
    }
    m.vy = Math.min(m.vy + GRAV, 7.5);
    moveBody(m, m.vx, m.vy);
    m.x = clamp(m.x, 14, 466);
    if (m.st === 'dash') touch({ x: m.x - 9, y: m.y - 24, w: 18, h: 22 });
}

const BOSS_BOX = {
    wall: b => [
        ...b.parts.flatMap((q, i) => q.hp > 0 ? [{ x: q.x - 12, y: q.y - 15, w: 20, h: 18, part: i }] : []),
        { x: b.x - 9, y: b.y - 13, w: 14, h: 26, core: b.open, armor: !b.open }
    ],
    sub: b => b.up < .4 ? [] : [
        { x: b.x - 15, y: WATER - 44 * b.up, w: 30, h: 38 * b.up, core: true },
        { x: b.x - 52, y: WATER - 8 * b.up, w: 104, h: 20, armor: true }
    ],
    spider: b => [{ x: b.x - 19, y: b.y - 14, w: 38, h: 28, core: true, mul: b.st === 'stuck' ? 1.6 : 1, touch: true }],
    heli: b => [
        { x: b.x - 24, y: b.y - 13, w: 48, h: 27, core: true, touch: true },
        { x: b.face < 0 ? b.x + 24 : b.x - 58, y: b.y - 8, w: 34, h: 9, armor: true }
    ],
    tank: b => [
        { x: b.x - 19, y: b.y - 56, w: 38, h: 25, core: true, mul: b.st === 'rest' ? 1.6 : 1 },
        { x: b.x - 43, y: b.y - 31, w: 86, h: 31, armor: true, touch: true }
    ],
    robot: b => [
        ...b.parts.flatMap((q, i) => q.hp > 0 && !i ? [{ x: q.x - 12, y: q.y - 14, w: 26, h: 20, part: i }] : []),
        { x: b.x - 38, y: 152, w: 20, h: 30, core: b.open, armor: !b.open },
        ...b.parts.flatMap((q, i) => q.hp > 0 && i ? [{ x: q.x - 12, y: q.y - 14, w: 26, h: 20, part: i }] : []),
        { x: b.x - 28, y: 92, w: 70, h: 134, armor: true, touch: true }
    ],
    duo: b => b.parts.flatMap((m, i) => m.hp > 0 ? [{ x: m.x - 7, y: m.y - 26, w: 14, h: 26, core: true, part: i }] : []),
    orb: b => [
        ...b.ph === 3 ? [] : [0, 1, 2].map(i => {
            const a = b.a + i * Math.PI * 2 / 3;
            return { x: b.x + Math.cos(a) * 34 - 9, y: b.y + Math.sin(a) * 34 - 9, w: 18, h: 18, armor: true, shield: true, touch: true };
        }),
        { x: b.x - 15, y: b.y - 15, w: 30, h: 30, core: true, touch: true }
    ]
};
