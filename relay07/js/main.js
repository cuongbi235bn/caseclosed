// Menus, input, saving and the run from first stage to last.
const HERO_KEYS = Object.keys(HEROES), LAST = STAGES.length - 1;
const RUN_KEY = 'relay07_run', BOOK_KEY = 'relay07_book', HI_KEY = 'cc_contra_hi';
const $ = id => document.getElementById(id);
const hiScore = () => Number(readStore(HI_KEY)) || 0;
const book = () => ({ stage: 0, wins: 0, ...readStore(BOOK_KEY) });
function unlockStage(n) { const b = book(); if (n > b.stage && G.level !== 'rush') writeStore(BOOK_KEY, { ...b, stage: Math.min(LAST, n) }); }

/* ---------- Title and character select ---------- */
function showTitle() {
    const save = readRun(), b = book();
    $('hi-score').textContent = 'HI-SCORE ' + hiScore() + (b.wins ? ' · ' + tx('PHÁ ĐẢO') + ' ' + b.wins : '');
    $('resume').hidden = !save;
    if (save) $('resume').textContent = tx('Tiếp tục · Màn') + ' ' + (save.stageIdx + 1);
    drawBackdrop($('poster').getContext('2d'), 'fort', 120, 0);
    switchScreen('title-screen');
    (save ? $('resume') : $('start')).focus({ preventScroll: true });
}
function showSelect() {
    G.choosing = 0;
    const open = book().stage, list = $('stage-pick'), was = list.value;
    list.replaceChildren(...STAGES.slice(0, open + 1).map((s, i) => new Option(`${tx('MÀN')} ${i + 1} · ${s.name}`, i)));
    list.value = was && was <= open ? was : 0;
    syncSelect();
    switchScreen('select-screen');
    document.querySelector('.hero').focus({ preventScroll: true });
}
function syncSelect() {
    $('coop').textContent = G.coop ? tx('2 NGƯỜI') : tx('1 NGƯỜI');
    $('coop').setAttribute('aria-pressed', G.coop);
    $('stage-pick').hidden = $('level').value === 'rush';
    $('pick-status').textContent = !G.coop ? tx('CHỌN ĐẶC VỤ') : G.choosing ? tx('ĐÃ CHỌN P1. CHỌN ĐẶC VỤ P2') : tx('CHỌN ĐẶC VỤ P1');
    for (const b of document.querySelectorAll('.hero')) b.classList.toggle('is-p1', !!G.choosing && b.dataset.hero === G.pick[0]);
}
function toggleCoop() { G.coop = !G.coop; G.choosing = 0; syncSelect(); }
function pickHero(hero) {
    G.pick[G.choosing] = hero;
    if (G.coop && !G.choosing) { G.choosing = 1; syncSelect(); return; }
    const go = () => { requestFull(); startRun($('level').value, $('level').value === 'rush' ? 0 : Number($('stage-pick').value)); };
    readRun() ? ask(tx('Chơi mới sẽ thay thế lượt đang lưu. Bắt đầu lại?'), go) : go();
}
// Full screen helps on phones, where the address bar covers the pads.
function requestFull() { if (matchMedia('(pointer: coarse)').matches) document.documentElement.requestFullscreen?.().catch(() => {}); }

/* ---------- Run ---------- */
function startRun(level, stageIdx) {
    Object.assign(G, { level, lv: LEVELS[level], stageIdx, score: 0, seed: Date.now() | 0,
        stats: { kills: 0, deaths: 0, shots: 0, frames: 0, bestChain: 0, skills: 0, hits: 0 } });
    G.players = G.pick.slice(0, G.coop ? 2 : 1).map((hero, i) => makePlayer(i, hero));
    // Starting deep into the game comes with a weapon that fits.
    if (stageIdx > 1) for (const p of G.players) p.weapon = 'M';
    enterStage();
}
function enterStage(saved) {
    cancelAnimationFrame(G.raf);
    Object.assign(G, { running: true, paused: false, acc: 0 });
    for (const id of ['pause-menu', 'supply', 'result']) $(id).hidden = true;
    switchScreen('game-screen');
    releaseKeys();
    buildStage(saved);
    holdScreen(true);
    platformPlay();
    updateGameMusic();
    if (G.state === 'supply') return showSupply();
    G.last = performance.now();
    draw();
    G.raf = requestAnimationFrame(loop);
}
function platformPlay() { window.relayPlatform?.playing(G.running && !G.paused && ['play', 'clear'].includes(G.state)); }
function finishStage() {
    if (G.stageIdx === LAST) {
        G.state = 'win';
        if (G.level !== 'rush') writeStore(BOOK_KEY, { ...book(), stage: LAST, wins: book().wins + 1 });
        else G.score += 5000;
        return endRun();
    }
    G.state = 'supply';
    showSupply();
    saveRun();
}
function showSupply() {
    $('next-stage').textContent = `${tx('MÀN')} ${G.stageIdx + 2} · ${STAGES[G.stageIdx + 1].name}`;
    $('banner').classList.remove('show');
    const full = (key, cap) => G.players.every(p => p[key] >= cap);
    $('supply').querySelector('[data-supply=power]').disabled = full('rapid', 3);
    $('supply').querySelector('[data-supply=energy]').disabled = full('recharge', 3);
    $('supply').hidden = false;
    $('supply').querySelector('button').focus();
    draw();
    platformPlay();
    updateGameMusic();
}
async function takeSupply(kind) {
    if (G.state !== 'supply') return;
    for (const p of G.players) {
        if (kind === 'heal') { if (p.hp >= p.max && !p.out) p.lives = Math.min(5, p.lives + 1); p.hp = Math.min(p.max, p.hp + 3); }
        if (kind === 'power') p.rapid = Math.min(3, p.rapid + 1);
        if (kind === 'energy') p.recharge = Math.min(3, p.recharge + 1);
    }
    G.state = 'moving';
    sfx.pickup();
    G.stageIdx++;
    // On portals with ads, one break after every second stage is enough.
    if (G.stageIdx % 2 === 0) await window.relayPlatform?.midgame();
    enterStage();
}
function endRun() {
    const won = G.state === 'win', best = hiScore(), s = G.stats, sec = Math.floor(s.frames / 60);
    stopGameMusic();
    writeStore(RUN_KEY, null);
    if (G.score > best) writeStore(HI_KEY, G.score);
    $('result').classList.toggle('is-win', won);
    $('result-title').textContent = won ? tx('SỨ MỆNH HOÀN THÀNH!') : 'GAME OVER';
    $('result-score').textContent = `${tx('ĐIỂM')} ${G.score}` + (G.score > best ? ' · ' + tx('KỶ LỤC MỚI') : ` · ${tx('KỶ LỤC')} ${best}`);
    const stats = [['HẠ GỤC', s.kills], ['THỜI GIAN', Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')], ['HI SINH', s.deaths], ['CHUỖI', '×' + s.bestChain], ['TRÚNG ĐÒN', s.hits], ['MÀN', G.stageIdx + 1]];
    $('result-stats').innerHTML = stats.map(([k, v]) => `<span>${tx(k)}<b>${v}</b></span>`).join('');
    $('retry').textContent = won ? tx('CHƠI LẠI') : `${tx('CHƠI TIẾP TỪ MÀN')} ${G.stageIdx + 1}`;
    setTimeout(() => {
        if (G.state !== 'win' && G.state !== 'lose') return;
        $('result').hidden = false;
        $('retry').focus();
        won ? sfx.win() : sfx.lose();
    }, won ? 200 : 700);
    holdScreen(false);
    platformPlay();
}
// Continuing keeps the stage but starts the score again.
function retryRun() { startRun(G.level, G.state === 'win' ? 0 : G.stageIdx); }
function leaveRun() {
    const quit = () => {
        G.running = false;
        cancelAnimationFrame(G.raf);
        G.state = 'idle';
        holdScreen(false);
        platformPlay();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        showTitle();
    };
    ['play', 'clear', 'supply'].includes(G.state) && !saveRun() ? ask(tx('Máy đang chặn lưu dữ liệu hoặc đã hết chỗ. Thoát và bỏ tiến độ vừa chơi?'), quit) : quit();
}
function togglePause(force) {
    if (!G.running || !['play', 'clear'].includes(G.state)) return;
    const on = force ?? !G.paused;
    if (on === G.paused) return;
    G.paused = on;
    $('pause-menu').hidden = !on;
    releaseKeys();
    if (on) { saveRun(); $('pause-menu').querySelector('button').focus(); } else { document.activeElement?.blur(); G.last = performance.now(); }
    platformPlay();
    updateGameMusic();
}

/* ---------- Saving ---------- */
const RUN_FIELDS = ['seed','nextId','score','players','plats','hazards','queue','foes','boss','base','lift','decoy','shots','foeShots','warns','beams',
    'pods','drops','hearts','chain','chainTime','idle','cam','tick','stats','clearT','state'];
function saveRun() {
    if (!G.running || !['play', 'clear', 'supply'].includes(G.state)) return true;
    const world = Object.fromEntries(RUN_FIELDS.map(k => [k, G[k]]));
    return writeStore(RUN_KEY, { v: 1, level: G.level, stageIdx: G.stageIdx, world });
}
function readRun() {
    const s = readStore(RUN_KEY), w = s?.world;
    const ok = s?.v === 1 && Object.hasOwn(LEVELS, s.level) && STAGES[s.stageIdx] && w && [1, 2].includes(w.players?.length) && w.stats && w.cam &&
        w.players.every(p => Object.hasOwn(HEROES, p.hero) && Object.hasOwn(WEAPONS, p.weapon) && Number.isFinite(p.x + p.y)) &&
        ['plats','hazards','queue','foes','shots','foeShots','warns','beams','pods','drops','hearts'].every(k => Array.isArray(w[k]));
    return ok ? s : null;
}
function restoreRun(s) {
    for (const k of RUN_FIELDS) G[k] = s.world[k];
    for (const p of G.players) p.keys = {};
}
function resumeRun() {
    const s = readRun();
    if (!s) return showTitle();
    Object.assign(G, { level: s.level, lv: LEVELS[s.level], stageIdx: s.stageIdx, players: s.world.players, coop: s.world.players.length > 1 });
    G.players.forEach((p, i) => { p.keys = {}; G.pick[i] = p.hero; });
    enterStage(s);
    if (G.state === 'play') togglePause(true);
}
addEventListener('pagehide', saveRun);

/* ---------- HUD ---------- */
function banner(title, sub = '') {
    const el = $('banner');
    el.replaceChildren(title, Object.assign(document.createElement('small'), { textContent: sub }));
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
function stageProgress() {
    const k = G.stage.kind;
    if (G.boss) return 1;
    if (k === 'side') return G.cam.x / G.ax;
    if (k === 'climb') return 1 - G.cam.y / (H * G.stage.s.length);
    return k === 'lift' ? G.lift.wave / G.stage.waves.length : G.base.room / G.stage.rooms.length;
}
function updateHud() {
    // The page is only touched when something on it changed.
    const parts = G.players.map(p => {
        const wait = p.skill ? Math.ceil(p.skill / HEROES[p.hero].wait * 10) : 0;
        return [p.hero, p.hp, p.lives, p.weapon, wait, p.out ? 1 : 0].join();
    });
    const now = [...parts, G.score, G.chain, Math.round(stageProgress() * 100), G.boss ? Math.ceil(G.boss.hp / G.boss.max * 100) : ''].join('|');
    if (now === G.hud) return;
    G.hud = now;
    for (const i of [0, 1]) {
        const p = G.players[i], el = $('hud-p' + (i + 1));
        if (!p) { el.innerHTML = ''; continue; }
        const h = HEROES[p.hero], ready = Math.round((1 - Math.min(1, p.skill / h.wait)) * 10);
        el.innerHTML = p.out ? `<b style="color:${h.color}">P${i + 1}</b> ${tx('HI SINH')}` :
            `<b style="color:${h.color}">P${i + 1}</b><span class="hearts" aria-label="${p.hp}/${p.max}">${'<i></i>'.repeat(p.hp)}${'<i class="off"></i>'.repeat(p.max - p.hp)}</span>` +
            `<span>×${Math.max(0, p.lives)}</span><em style="background:${SHOT_INK[p.weapon][0]}">${p.weapon}</em>` +
            `<span class="skill${ready >= 10 ? ' ready' : ''}"><i style="width:${ready * 10}%"></i>${h.skill}</span>`;
    }
    $('hud-score').textContent = G.score + (G.chain > 1 ? '  ×' + G.chain : '');
    $('hud-stage').textContent = `${tx('MÀN')} ${G.stageIdx + 1}/${STAGES.length}`;
    $('progress').style.width = stageProgress() * 100 + '%';
    $('boss-bar').hidden = !G.boss;
    if (G.boss) { $('boss-name').textContent = BOSSES[G.boss.type].name; $('boss-fill').style.width = G.boss.hp / G.boss.max * 100 + '%'; }
}

/* ---------- Input ---------- */
const BINDS = [
    { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Space: 'jump', KeyG: 'jump', KeyF: 'fire', KeyJ: 'fire', KeyE: 'skill', KeyQ: 'lock' },
    { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyL: 'jump', KeyK: 'fire', KeyI: 'skill', KeyO: 'lock' }
];
const down = new Map(); // key or pointer -> [player, action]
function press(source, id, action) {
    const p = G.players[id];
    if (!p || down.has(source)) return;
    down.set(source, [id, action]);
    if (action === 'skill') return useSkill(p);
    if (action === 'jump') p.taps = Math.min(2, p.taps + 1);
    if (action === 'fire') p.shootOnce = true;
    if (action === 'left') p.side = -1;
    if (action === 'right') p.side = 1;
    p.keys[action] = true;
}
// Two keys can share an action, so it ends only when the last one is let go.
function release(source) {
    const was = down.get(source);
    if (!was) return;
    down.delete(source);
    const [id, action] = was;
    if (G.players[id]) G.players[id].keys[action] = [...down.values()].some(([i, a]) => i === id && a === action);
}
function releaseKeys() {
    down.clear();
    for (const p of G.players) Object.assign(p, { keys: {}, taps: 0, shootOnce: false });
    document.querySelectorAll('.pad.is-held').forEach(b => b.classList.remove('is-held'));
    $('stick').style.removeProperty('--x'); $('stick').style.removeProperty('--y');
}
const inPlay = () => $('game-screen').classList.contains('active') && !document.querySelector('dialog[open]');
addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!inPlay()) return menuKeys(e, document.querySelector('.screen.active'));
    if (['Escape', 'KeyP'].includes(e.code) && ['play', 'clear'].includes(G.state)) { e.preventDefault(); if (!e.repeat) togglePause(); return; }
    const box = document.querySelector('.panel:not([hidden])');
    if (box) {
        const n = box.id === 'supply' && !e.repeat && ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
        if (n >= 0 && n !== false) { box.querySelectorAll('button')[n].click(); return; }
        return menuKeys(e, box);
    }
    const id = BINDS.findIndex(b => b[e.code]);
    if (id < 0) return;
    e.preventDefault();
    if (!e.repeat) press(e.code, G.coop ? id : 0, BINDS[id][e.code]);
});
addEventListener('keyup', e => release(e.code));
// Arrow keys move through any menu.
function menuKeys(e, box) {
    if (document.querySelector('dialog[open]') || !box) return;
    if (e.key === 'Escape' && box.id === 'select-screen') return showTitle();
    if (e.target.tagName === 'SELECT' && ['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const dir = ['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const items = [...box.querySelectorAll('button,select')].filter(b => !b.disabled && b.offsetParent), at = items.indexOf(document.activeElement);
    items[at < 0 ? 0 : (at + dir + items.length) % items.length]?.focus();
}
const autoPause = () => togglePause(true);
addEventListener('blur', autoPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });

// Touch: one stick for eight directions. It starts where the thumb lands and follows it when it slides too far.
{
    const stick = $('stick');
    let at = null;
    const steerTo = e => {
        let dx = e.clientX - at.x, dy = e.clientY - at.y;
        const r = Math.hypot(dx, dy), max = 46;
        if (r > max) { at.x += dx * (1 - max / r); at.y += dy * (1 - max / r); dx *= max / r; dy *= max / r; }
        stick.style.setProperty('--x', dx + 'px'); stick.style.setProperty('--y', dy + 'px');
        const oct = r < 13 ? -1 : Math.round(Math.atan2(dy, dx) / (Math.PI / 4) + 8) % 8;
        const want = { right: [7, 0, 1].includes(oct), down: [1, 2, 3].includes(oct), left: [3, 4, 5].includes(oct), up: [5, 6, 7].includes(oct) };
        for (const k in want) want[k] ? press('stick-' + k, 0, k) : release('stick-' + k);
    };
    stick.addEventListener('pointerdown', e => {
        e.preventDefault();
        stick.setPointerCapture(e.pointerId);
        const box = stick.getBoundingClientRect();
        at = { id: e.pointerId, x: box.x + box.width / 2, y: box.y + box.height / 2 };
        // A touch near the middle becomes the new centre, so small thumbs do not have to be exact.
        if (Math.hypot(e.clientX - at.x, e.clientY - at.y) < 26) { at.x = e.clientX; at.y = e.clientY; }
        steerTo(e);
    });
    stick.addEventListener('pointermove', e => { if (at?.id === e.pointerId) steerTo(e); });
    const end = e => {
        if (at?.id !== e.pointerId) return;
        at = null;
        for (const k of ['left', 'right', 'up', 'down']) release('stick-' + k);
        stick.style.setProperty('--x', '0px'); stick.style.setProperty('--y', '0px');
    };
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);
    for (const b of document.querySelectorAll('.pad[data-act]')) {
        b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('is-held'); press('pad-' + b.dataset.act, 0, b.dataset.act); });
        for (const type of ['pointerup', 'pointercancel']) b.addEventListener(type, () => { b.classList.remove('is-held'); release('pad-' + b.dataset.act); });
    }
    $('touch').addEventListener('contextmenu', e => e.preventDefault());
}

function showHelp() {
    const rows = [['Đi và ngắm', 'WASD', '↑↓←→'], ['Nhảy (2 lần)', 'SPACE / G', 'L'], ['Bắn', 'F / J', 'K'], ['Kỹ năng', 'E', 'I'], ['Đứng yên để ngắm', 'Q', 'O']];
    const lines = [
        'Ngắm được 8 hướng. Giữ nút đứng yên để bắn chéo mà không bước đi.',
        'Giữ xuống để nằm né đạn cao. Giữ xuống rồi nhảy để rơi qua bục. Thả nút nhảy sớm để nhảy thấp.',
        'Dưới nước, giữ xuống để lặn. Khi lặn, bạn không trúng đạn nhưng cũng không bắn được.',
        'M bắn nhanh · S tỏa rộng, tầm ngắn · L xuyên mục tiêu và khiên · R nổ lan. Nhặt lại súng đang cầm để hồi kỹ năng ngay.',
        'Khiên của Thám Tử bật ngược đạn. Bùng Nổ bắn nhanh gấp đôi. Biến Ảnh lướt qua đạn và để lại bóng giả đánh lạc hướng địch.',
        'Địch luôn báo trước khi bắn: dấu chấm than, tia ngắm hoặc vùng đỏ. Lính khiên chỉ đỡ đạn phía trước, hãy vòng ra sau hoặc dùng L và R.',
        'Hạ liên tiếp trong 2,6 giây để nhân điểm tới ×5. Bấm P để tạm dừng.'
    ];
    showModal(`<h3>${tx('Cách chơi')}</h3><table class="keys"><tr><td></td><th>P1</th><th>P2</th></tr>` +
        rows.map(([n, a, b]) => `<tr><td>${tx(n)}</td><th>${a}</th><th>${b}</th></tr>`).join('') + '</table>' + lines.map(t => `<p>${tx(t)}</p>`).join(''));
}

/* ---------- Start ---------- */
document.fonts?.load('14px VT323');
for (const hero of HERO_KEYS) { portrait('cast-' + hero, hero); portrait('hero-' + hero, hero); }
for (const box of document.querySelectorAll('.hero')) {
    const h = HEROES[box.dataset.hero];
    const bar = n => '<i class="on"></i>'.repeat(n) + '<i></i>'.repeat(5 - n);
    box.querySelector('.stats').innerHTML = [['MÁU', h.hp], ['TỐC ĐỘ', Math.round((h.speed - 1.75) / .16)], ['HỎA LỰC', h.rate < 1 ? 5 : 4]].map(([k, n]) => `<span>${tx(k)}</span><b>${bar(n)}</b>`).join('');
}
document.addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('.pad')) sfx.click(); });
syncMusicLabels();
showTitle();
