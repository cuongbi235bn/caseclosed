// Playwright + Chromium. Controls, enemy rules, menus, saving and both languages of Relay 07.
// scripts/play-relay.cjs covers whether every stage can be finished.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const url = pathToFileURL(path.join(__dirname, '../relay07/index.html')).href;

(async () => {
    const b = await chromium.launch(), errors = [];
    async function open(options, query = '') {
        const page = await b.newPage(options);
        page.on('pageerror', e => { errors.push(e.message); console.error(e); });
        page.setDefaultTimeout(12000);
        await page.goto(url + query);
        return page;
    }
    // Stops the clock so the test decides when each step runs, and clears the stage of everything but the players.
    const freeze = (p, level = 'classic', stage = 0, empty = true) => p.evaluate(([level, stage, empty]) => {
        startRun(level, stage);
        cancelAnimationFrame(G.raf);
        if (empty) Object.assign(G, { queue: [], foes: [], pods: [], hearts: [], hazards: [] });
        window.run = n => { for (let i = 0; i < n; i++) step(); };
        run(30);
    }, [level, stage, empty]);

    async function controls() {
        const p = await open();
        await p.click('#start');
        await p.click('#coop');
        await p.click('[data-hero=Dan]');
        assert.match(await p.textContent('#pick-status'), /P2/);
        await p.click('[data-hero=GianDiep]');
        await freeze(p);
        const state = () => p.evaluate(() => G.players.map(a => ({ jumps: a.jumps, vy: a.vy, flip: a.flip, on: a.on, x: a.x, y: a.y })));
        const both = async n => { await p.keyboard.press('Space'); await p.keyboard.press('l'); await p.evaluate(n => run(n), n); return state(); };
        assert((await both(12)).every(a => a.jumps === 1 && !a.flip && !a.on));
        assert((await both(1)).every(a => a.jumps === 2 && a.vy < -5 && a.flip > 0));
        assert((await both(2)).every(a => a.jumps === 2 && a.vy > -6));
        await p.evaluate(() => run(80));
        assert((await state()).every(a => a.on && !a.flip && a.y === 226));

        // A tap gives a short hop, a held key the full jump.
        const height = async hold => {
            await p.keyboard.down('Space');
            const top = await p.evaluate(hold => { let top = 999; for (let i = 0; i < hold; i++) { run(1); top = Math.min(top, G.players[0].y); } return top; }, hold);
            await p.keyboard.up('Space');
            const rest = await p.evaluate(() => { let top = 999; for (let i = 0; i < 60; i++) { run(1); top = Math.min(top, G.players[0].y); } return top; });
            return 226 - Math.min(top, rest);
        };
        const low = await height(3), high = await height(40);
        assert(low > 20 && high > low + 15 && high > 50, `hop ${low}, jump ${high}`);

        // The last direction pressed wins, and letting it go returns to the one still held.
        const dir = async () => p.evaluate(() => { run(2); return Math.sign(G.players[0].vx); });
        await p.keyboard.down('d'); assert.equal(await dir(), 1);
        await p.keyboard.down('a'); assert.equal(await dir(), -1);
        await p.keyboard.up('a'); assert.equal(await dir(), 1);
        await p.keyboard.up('d'); assert.equal(await dir(), 0);
        // F and J both fire. Releasing one keeps firing.
        await p.keyboard.down('f'); await p.keyboard.down('j'); await p.keyboard.up('f');
        assert(await p.evaluate(() => G.players[0].keys.fire));
        await p.keyboard.up('j');
        assert(!await p.evaluate(() => G.players[0].keys.fire));
        // Aim lock: feet stay, gun turns.
        await p.keyboard.down('q'); await p.keyboard.down('d'); await p.keyboard.down('w');
        assert.deepEqual(await p.evaluate(() => { run(3); return [G.players[0].vx, ...aimOf(G.players[0])]; }), [0, 1, -1]);
        for (const k of ['q', 'd', 'w']) await p.keyboard.up(k);

        const more = await p.evaluate(() => {
            const a = G.players[0], out = {};
            // Dropping through a ledge, but never through the ground.
            G.plats = [{ x: 60, y: 170, w: 80, x0: 60, y0: 170, t: 0, off: 0 }];
            Object.assign(a, { x: 100, y: 170, vx: 0, vy: 0, on: true, plat: 0 }); run(2);
            out.stood = a.on && a.y === 170;
            a.keys = { down: true }; a.taps = 1; run(3); a.keys = {}; run(40);
            out.dropped = a.y;
            a.keys = { down: true }; a.taps = 1; run(1); a.keys = {}; run(40);
            out.ground = a.y;
            // Coyote time: a jump just after leaving the edge still counts as the first one.
            Object.assign(a, { x: 141, y: 170, vx: 0, vy: 0, on: true, plat: 0, jumps: 0 }); run(1); a.x = 160; run(4);
            a.taps = 1; run(1); out.coyote = a.jumps;
            run(90);
            // A jump pressed just before landing is remembered.
            Object.assign(a, { y: 200, vy: 5, on: false, jumps: 2, coyote: 0 }); a.taps = 1; run(6); out.buffer = a.jumps;
            return out;
        });
        assert.deepEqual(more, { stood: true, dropped: 226, ground: 226, coyote: 1, buffer: 1 });

        // Losing focus releases every key and pauses.
        await p.evaluate(() => { G.players.forEach(a => { a.keys = {}; }); });
        await p.keyboard.down('d');
        await p.evaluate(() => window.dispatchEvent(new Event('blur')));
        assert.deepEqual(await p.evaluate(() => [G.paused, !!G.players[0].keys.right]), [true, false]);
        await p.keyboard.up('d');
        const focused = () => p.evaluate(() => [...document.querySelectorAll('#pause-menu button')].indexOf(document.activeElement));
        assert.equal(await focused(), 0);
        await p.keyboard.press('ArrowUp');
        assert.equal(await focused(), 3);
        await p.keyboard.press('p');
        assert(!await p.evaluate(() => G.paused));
        await p.close();
        console.log('PASS controls: jumps, coyote, buffer, drop, key overlap, aim lock, pause on blur');
    }

    async function enemies() {
        const p = await open();
        await freeze(p);
        const out = await p.evaluate(() => {
            const out = {}, a = G.players[0];
            const reset = (x = 100) => { Object.assign(G, { foes: [], foeShots: [], shots: [], decoy: null, stop: 0 }); Object.assign(a, { x, y: 226, vx: 0, vy: 0, hp: 5, inv: 9999, keys: {} }); };
            const hit = (f, k, dir) => hurtFoe(f, WEAPONS[k].dmg, { k, own: 0, vx: dir * 7, vy: 0, x: f.x, y: f.y - 16 });
            // Off screen or behind a wall: no shot. In the open: a warning, then a shot along the locked line.
            const wait = (f, n) => { let warned = false, moved = 0; for (let i = 0; i < n && !G.foeShots.length; i++) { const aim = f.aim; run(1); if (f.st === 'aim') { if (warned && f.aim !== aim) moved++; warned = true; } } return [G.foeShots.length > 0, warned, moved]; };
            reset(); out.far = wait(spawnFoe('rifle', G.cam.x + W + 20, 226), 1)[0];
            reset(); G.solids.push({ x: 180, y: 150, w: 20, h: 100 }); out.wall = wait(spawnFoe('rifle', 260, 226), 400)[0]; G.solids.pop();
            reset(); out.open = wait(spawnFoe('rifle', 260, 226), 400);
            // Only two soldiers line up at once on this level.
            reset(); for (let i = 0; i < 6; i++) spawnFoe('rifle', 230 + i * 30, 226, { cd: 1 });
            let most = 0; for (let i = 0; i < 300; i++) { run(1); most = Math.max(most, G.foes.filter(f => f.st === 'aim' || f.st === 'fire').length); }
            out.crowd = most;
            // The shield stops the front only. The beam and explosions go through.
            reset(); const s = spawnFoe('shield', 200, 226); s.hp = 50;
            out.front = hit(s, 'N', 1); out.back = hit(s, 'N', -1); out.beam = hit(s, 'L', 1);
            // The runner clears a gap instead of falling in, and turns back when it is too wide.
            const land = G.solids;
            const cross = gap => { reset(20); G.solids = [{ x: 0, y: 226, w: 200, h: 400 }, { x: 200 + gap, y: 226, w: 400, h: 400 }]; const f = spawnFoe('run', 320 + gap, 226, { face: -1 }); let low = 0; for (let i = 0; i < 260 && f.hp > 0 && f.x > 60; i++) { run(1); low = Math.max(low, f.y); } return [low <= 227, f.x < 200]; };
            out.gap = cross(70); out.chasm = cross(220);
            G.solids = land;
            // The thief's afterimage draws the aim.
            reset(); G.decoy = { x: 420, y: 226, face: 1, t: 200, h: 27 }; const d = spawnFoe('rifle', 260, 226); run(4); out.decoy = d.face;
            // A mine hurts the soldiers next to it.
            reset(); const m = spawnFoe('mine', 300, 226), r = spawnFoe('run', 312, 226); hit(m, 'N', 1); hit(m, 'N', 1); out.mine = r.hp;
            // Every pellet of the spread gun counts, also on the same target.
            reset(); const w = spawnFoe('rifle', 130, 226); w.hp = 50; a.weapon = 'S'; a.cd = 0; a.keys = { fire: true }; run(1); a.keys = {}; run(12); out.spread = 50 - w.hp; a.weapon = 'N';
            // Diver under water cannot be hit.
            reset(); out.diver = foeBox(spawnFoe('diver', 200, WATER)) === null;
            // The detective's shield returns the bullet.
            reset(); a.hero = 'Dan'; a.effect = 60; a.inv = 0; G.foeShots = [{ k: 'b', x: 130, y: 212, vx: -3, vy: 0, life: 100 }]; run(10); out.reflect = [a.hp, G.foeShots.length, G.shots.some(q => q.vx > 0)];
            return out;
        });
        assert.deepEqual(out, { far: false, wall: false, open: [true, true, 0], crowd: 2, front: false, back: true, beam: true, gap: [true, true], chasm: [true, false], decoy: 1, mine: 0, spread: 5, diver: true, reflect: [5, 0, true] });
        await p.close();
        console.log('PASS enemies: line of sight, warnings, crowd limit, shield, gaps, decoy, mines, diver');
    }

    async function flow() {
        const p = await open();
        // Every stage and boss draws and runs, alone and in co-op.
        for (let s = 0; s < 10; s++) {
            for (const level of ['classic', 'rush']) {
                await p.evaluate(([s, level]) => {
                    G.coop = s % 2 === 1;
                    startRun(level, s); cancelAnimationFrame(G.raf);
                    G.players.forEach((a, i) => { a.hp = a.max = 9; a.keys = { fire: true, right: !i }; });
                    for (let i = 0; i < 500 && G.state === 'play'; i++) { G.players.forEach(a => { a.inv = 9; if (i % 50 === 0) { a.taps = 1; a.skill = 0; useSkill(a); } }); step(); if (i % 10 === 0) draw(); }
                    if (level === 'rush' && !G.boss) throw new Error('no boss in stage ' + (s + 1));
                    // A save must survive JSON exactly, or a resumed fight would differ.
                    const was = JSON.stringify(RUN_FIELDS.map(k => G[k]));
                    if (!saveRun()) throw new Error('save failed');
                    const back = readRun();
                    if (!back || JSON.stringify(RUN_FIELDS.map(k => back.world[k])) !== was) throw new Error('save differs in stage ' + (s + 1));
                    if (/null,null|NaN/.test(JSON.stringify(back.world.foes))) throw new Error('bad number');
                }, [s, level]);
            }
        }
        // Clear, supplies, next stage, resume after a reload, last stage, continue after a loss.
        await p.evaluate(() => { G.coop = false; localStorage.clear(); startRun('classic', 0); cancelAnimationFrame(G.raf); G.cam.x = G.ax; startBoss(); G.boss.wait = 0; hurtBoss({ core: true }, 999, { x: 0, y: 0 }); while (G.state === 'clear') step(); });
        await p.waitForSelector('#supply:not([hidden])');
        await p.keyboard.press('2');
        await p.waitForFunction(() => G.stageIdx === 1 && G.state === 'play');
        assert.equal(await p.evaluate(() => G.players[0].rapid), 1);
        await p.reload();
        assert.match(await p.textContent('#resume'), /2/);
        await p.click('#resume');
        assert.deepEqual(await p.evaluate(() => [G.stageIdx, G.paused, G.players[0].rapid]), [1, true, 1]);
        await p.click('#pause-menu button:last-child');
        await p.click('#start');
        assert.equal(await p.locator('#stage-pick option').count(), 2);
        await p.click('[data-hero=SieuTrom]');
        await p.click('#ask-yes');
        await p.waitForSelector('#game-screen.active');
        await p.evaluate(() => { cancelAnimationFrame(G.raf); G.stageIdx = 6; buildStage(); G.score = 900; const a = G.players[0]; a.lives = 0; a.hp = 1; a.inv = 0; hurt(a); for (let i = 0; i < 90 && G.state === 'play'; i++) step(); });
        await p.waitForSelector('#result:not([hidden])');
        assert.match(await p.textContent('#retry'), /7/);
        assert.equal(await p.evaluate(() => readRun()), null);
        await p.click('#retry');
        assert.deepEqual(await p.evaluate(() => [G.stageIdx, G.score, G.state]), [6, 0, 'play']);
        await p.evaluate(() => { cancelAnimationFrame(G.raf); G.stageIdx = 9; buildStage(); G.score = 5e4; stageClear(); while (G.state === 'clear') step(); });
        await p.waitForSelector('#result.is-win:not([hidden])');
        assert.deepEqual(await p.evaluate(() => [hiScore() >= 5e4, book().wins, book().stage]), [true, 1, 9]);
        await p.close();
        console.log('PASS flow: 10 stages, 10 bosses, saves, supplies, continue, win');
    }

    async function phone() {
        for (const [width, height] of [[390, 844], [844, 390]]) {
            const p = await open({ viewport: { width, height }, isMobile: true, hasTouch: true }, '?lang=en');
            const fits = async where => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), where + ' overflows at ' + width);
            await fits('title');
            await p.tap('#start');
            await fits('select');
            await p.tap('[data-hero=Dan]');
            await freeze(p);
            await fits('game');
            const box = await p.locator('#stick').boundingBox(), cx = box.x + 75, cy = box.y + 75;
            const touch = (type, x, y) => p.evaluate(([type, x, y]) => { const s = document.getElementById('stick'); s.setPointerCapture = () => {}; s.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true })); return Object.keys(G.players[0].keys).filter(k => G.players[0].keys[k]).sort().join(); }, [type, x, y]);
            assert.equal(await touch('pointerdown', cx, cy), '');
            assert.equal(await touch('pointermove', cx + 40, cy), 'right');
            assert.equal(await touch('pointermove', cx + 30, cy - 30), 'right,up');
            assert.equal(await touch('pointermove', cx - 40, cy), 'left');
            assert.equal(await touch('pointerup', cx, cy), '');
            // No Vietnamese left behind in the English edition.
            const text = await p.evaluate(() => { showHelp(); $('modal').close(); showSupply(); return document.body.innerText + [...document.querySelectorAll('[aria-label]')].map(n => n.getAttribute('aria-label')).join() + STAGES.map(s => s.name + s.sub).join() + Object.values(BOSSES).map(q => q.name + q.hint).join() + $('modal').textContent + document.body.textContent; });
            const left = text.replace('Chuyển sang tiếng Việt', '').match(/[^\n]*[ăâđêôơưĂÂĐÊÔƠƯạ-ỹẠ-Ỹ][^\n]*/);
            assert.equal(left && left[0].slice(0, 80), null);
            await p.close();
        }
        console.log('PASS phone: both orientations, eight-way stick, English text');
    }

    try {
        await Promise.all([controls(), enemies(), flow(), phone()]);
        assert.deepEqual(errors, []);
    } finally { await b.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
