// A bot plays Relay 07 with the same controls a player has. Every stage must be beatable with every agent,
// and the three agents must take a similar amount of damage and time.
// Run: node scripts/play-relay.cjs [stages 1-10, e.g. 1,4] [heroes, e.g. Dan] [runs]
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), os = require('node:os');

function loadGame() {
    const noop = () => {}, quiet = new Proxy({}, { get: () => noop });
    const world = vm.createContext({ console, structuredClone, tx: s => s, sfx: quiet, buzz: noop, banner: noop, updateHud: noop, saveRun: noop,
        unlockStage: noop, endRun: noop, updateGameMusic: noop, finishStage: () => { world.done = true; } });
    for (const file of ['stages', 'engine', 'enemies', 'bosses', 'corridor']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../relay07/js', file + '.js'), 'utf8'), world);
    vm.runInContext('burst = () => {}; blastFx = () => {};' + bot, world);
    return world;
}
// Runs inside the game world. Every few ticks the bot tries each move on a copy of the world and keeps the best one.
const bot = `
const KEEP = ['seed','nextId','score','players','plats','hazards','queue','foes','boss','base','lift','decoy','shots','foeShots','warns','beams','pods','drops','hearts',
    'chain','chainTime','idle','cam','tick','stop','shake','clearT','state','stats'];
const MOVES = [];
for (const dir of [-1, 0, 1]) for (const mod of ['', 'jump', 'jump2', 'up', 'down', 'jumpup', 'drop']) if (dir || mod !== 'drop') MOVES.push({ dir, mod });
MOVES.push({ dir: 0, mod: 'drop' }, { dir: 1, mod: 'skill' }, { dir: -1, mod: 'skill' }, { dir: 0, mod: 'skill' }, { dir: 1, mod: 'lockup' }, { dir: -1, mod: 'lockup' });
function hold(p, m, t) {
    p.keys = { fire: true, left: m.dir < 0, right: m.dir > 0, up: ['up','jumpup','lockup'].includes(m.mod), down: m.mod === 'down' || (m.mod === 'drop' && t < 3), lock: m.mod === 'lockup',
        jump: ['jump','jump2','jumpup'].includes(m.mod) };
    if (t === 0 && ['jump','jump2','jumpup','drop'].includes(m.mod)) p.taps = 1;
    if (t === 14 && m.mod === 'jump2') p.taps = 1;
    if (t === 0 && m.mod === 'skill') useSkill(p);
}
function goal() {
    const p = G.players[0], k = G.stage.kind;
    let v = 0;
    if (k === 'side' && !G.boss) v += G.cam.x * 1.2 + p.x * .5;
    if (k === 'climb' && !G.boss) v -= G.cam.y * 1.6 + (p.dead ? G.cam.y + 200 : p.y) * .9 + (p.on ? 0 : 6);
    if (k === 'lift') v += G.lift.wave * 60;
    if (k === 'base') { v += G.base.room * 400 + (G.base.walk ? 100 : 0); if (!G.boss && !G.base.walk) { v -= G.base.cells.reduce((n, c) => n + Math.max(0, c.hp), 0) * 7; const c = G.base.cells.filter(c => c.hp > 0).map(c => Math.abs(baseX(c.lane, 1) - p.x)); if (c.length) v -= Math.min(...c) * .12; } }
    for (const f of G.foes) { v -= f.hp * 5; if (k !== 'base' && Math.abs(f.y - p.y) < 26) v += 1; }
    if (G.boss) {
        const b = G.boss;
        v += 9000 - b.hp * 9 - b.parts.reduce((n, q) => n + q.hp, 0) * (b.type === 'duo' ? 0 : 5);
        if (k === 'base') v -= Math.abs(baseX(b.lane, 1) - p.x) * .1; else v -= Math.max(0, Math.abs(b.x - p.x) - 170) * .1 + Math.max(0, 70 - Math.abs(b.x - p.x)) * .25;
    } else if (k !== 'base') for (const d of G.drops) if (d.type !== p.weapon) v += 20;
    v += G.hearts.length ? 0 : 5;
    if (p.weapon !== 'N') v += 25;
    if (G.state === 'clear') v += 4000;
    v -= G.stats.hits * 420 + G.stats.deaths * 900;
    return v;
}
const snap = () => structuredClone(Object.fromEntries(KEEP.map(k => [k, G[k]])));
function setup(hero, stage, seed, level) {
    Object.assign(G, { running: true, paused: false, level, lv: LEVELS[level], stageIdx: stage, score: 0, seed, coop: false, stats: { kills: 0, deaths: 0, shots: 0, frames: 0, bestChain: 0, skills: 0, hits: 0 } });
    G.players = [makePlayer(0, hero)];
    if (stage > 1) G.players[0].weapon = 'M';
    buildStage();
    G.players[0].lives = 99;
}
// It decides about four times a second. slip is how often it misses the moment and keeps its old move.
function play(limit, slip) {
    let best = MOVES[0], t = 0, bossAt = 0, roll = G.seed;
    const chance = () => (roll = Math.imul(roll ^ roll >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, (roll >>> 0) / 4294967296);
    for (let n = 0; n < limit && !done; n++) {
        const p = G.players[0];
        if (G.boss && !bossAt) bossAt = G.tick;
        if (n % 16 === 0 && G.state === 'play' && chance() > slip) {
            const now = snap();
            let top = -Infinity, pick = best;
            for (const m of [best, ...MOVES]) {
                if (m.mod === 'skill' && (now.players[0].skill || now.players[0].dead)) continue;
                const v0 = structuredClone(now);
                for (const k of KEEP) G[k] = v0[k];
                for (let i = 0; i < 44 && G.state === 'play'; i++) { hold(G.players[0], m, i); step(); }
                const v = goal() + (m === best ? .5 : 0) - (m.mod === 'skill' ? 90 : 0) - (m.mod ? .4 : 0);
                if (v > top) { top = v; pick = m; }
            }
            for (const k of KEEP) G[k] = now[k];
            best = pick; t = 0;
        }
        hold(G.players[0], best, t++);
        step();
    }
    return { done: !!done, hits: G.stats.hits, deaths: G.stats.deaths, sec: Math.round(G.tick / 60), boss: bossAt ? Math.round((G.tick - bossAt) / 60) : 0, kills: G.stats.kills,
        at: G.stage.kind + ' ' + Math.round(G.cam.x) + ',' + Math.round(G.cam.y) + (G.boss ? ' ' + G.boss.type + ' ' + Math.round(G.boss.hp) : '') };
}`;

if (!isMainThread) {
    const { jobs, limit, slip, level } = workerData;
    parentPort.on('message', i => {
        const [stage, hero, seed] = jobs[i], world = loadGame();
        world.done = false;
        vm.runInContext(`setup('${hero}', ${stage}, ${seed}, '${level}')`, world);
        const out = vm.runInContext(`play(${limit}, ${slip})`, world);
        parentPort.postMessage({ stage, hero, seed, ...out });
    });
} else {
    const [stages = '1,2,3,4,5,6,7,8,9,10', heroes = 'Dan,GianDiep,SieuTrom', runs = '1', slip = '.35', level = 'classic'] = process.argv.slice(2);
    const jobs = [];
    for (const s of stages.split(',')) for (const h of heroes.split(',')) for (let r = 0; r < +runs; r++) jobs.push([s - 1, h, 101 + r * 977 + s * 31]);
    const results = [];
    let next = 0;
    const size = Math.min(jobs.length, Math.max(1, os.cpus().length - 2));
    for (let i = 0; i < size; i++) {
        const w = new Worker(__filename, { workerData: { jobs, limit: 60 * 240, slip: +slip, level } });
        const feed = () => next < jobs.length ? w.postMessage(next++) : w.terminate();
        w.on('error', e => { console.error(e); process.exitCode = 1; });
        w.on('message', r => { results.push(r); feed(); if (results.length === jobs.length) report(results); });
        feed();
    }
    function report(all) {
        const names = heroes.split(','), mean = (list, k) => list.reduce((n, r) => n + r[k], 0) / list.length;
        for (const s of stages.split(',')) console.log(String(s).padStart(2), names.map(h => {
            const l = all.filter(r => r.stage === s - 1 && r.hero === h), fail = l.find(r => !r.done);
            return `${h} ${fail ? 'STUCK ' + fail.at : 'ok'} hits ${mean(l, 'hits').toFixed(1)} deaths ${mean(l, 'deaths').toFixed(1)} ${Math.round(mean(l, 'sec'))}s boss ${Math.round(mean(l, 'boss'))}s`;
        }).join(' | '));
        for (const h of names) { const l = all.filter(r => r.hero === h); console.log(h.padEnd(9), 'hits', mean(l, 'hits').toFixed(2), 'deaths', mean(l, 'deaths').toFixed(2), 'time', Math.round(mean(l, 'sec')) + 's'); }
        const bad = all.filter(r => !r.done);
        if (bad.length) { console.error('FAIL', bad.length, 'of', all.length, 'runs did not finish'); process.exitCode = 1; } else console.log('PASS', all.length, 'runs finished');
    }
}
