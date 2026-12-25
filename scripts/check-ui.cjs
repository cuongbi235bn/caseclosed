// Optional browser regression tests. Run with Node, playwright-core and Chromium installed.
// node scripts/check-ui.cjs
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

async function checkMenus(page) {
    await page.click('#intro-start');
    await page.waitForSelector('#cs1.active');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#mode-screen.active');
    await page.click('#music-toggle-btn');
    await page.click('#game-header nav [onclick="showRules()"]');
    await page.click('#rule-next-btn');
    await page.keyboard.press('Escape');
    await page.click('#watch-intro');
    await page.click('.chase-skip');
    await page.click('.offline');
    await page.click('#new-case');

    for (const name of [' An ', 'Bình', ' bÌnh  ', 'Lan', 'Dũng']) {
        await page.fill('#player-name', name);
        await page.press('#player-name', 'Enter');
        if (name === ' bÌnh  ') assert(await page.isVisible('#name-error'));
    }
    await page.click('#name-list li:first-child button:nth-child(3)');
    await page.click('#setup-screen .back-link');
    await page.click('#btn-continue');
    await page.click('#session-list button:last-child');
    await page.keyboard.press('Escape');
    await page.click('#session-list button:first-child');
    assert.deepEqual(await page.locator('#name-list span').allTextContents(), ['Bình', 'An', 'Lan', 'Dũng']);

    for (const value of ['0', '-1', '1.5', '2', '']) {
        await page.fill('#input-spies', value);
        assert(await page.isDisabled('#start-game'));
    }
    await page.fill('#input-spies', '1');
    await page.check('#cb-defuser');
    await page.fill('#input-timer', '61');
    assert(await page.isDisabled('#start-game'));
    await page.fill('#input-timer', '5');
    await page.click('#start-game');
    const total = await page.evaluate(() => c4WordDatabase.length);
    assert((await page.innerText('#game-summary-details')).includes(process.argv.includes('--en') ? total + ' pairs' : 'Kho ' + total + ' cặp từ'));

    await page.click('#game-summary-screen .back-link');
    await page.uncheck('#cb-defuser');
    await page.check('#cb-custom-pair');
    await page.fill('#custom-word-a', 'Cà phê');
    await page.fill('#custom-word-b', 'CÀ PHÊ');
    await page.click('#start-game');
    await page.click('#custom-modal-btn-ok');
    await page.fill('#custom-word-b', 'Trà');
    await page.click('#start-game');
    assert(!(await page.innerText('#game-summary-screen')).includes('Trà'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.click('#game-summary-screen .action');

    for (let i = 0; i < 4; i++) {
        await page.click('#handoff-screen .nes-btn');
        await page.locator('.pill-item:not(.consumed)').first().press('Enter');
        await page.waitForSelector('#next-player-btn', {state:'visible'});
        if (i === 1) {
            const word = await page.innerText('#secret-word');
            await page.reload();
            await page.click('#home-resume');
            assert(!await page.isVisible('#word-reveal-box'));
            await page.click('#handoff-screen .nes-btn');
            assert.equal(await page.innerText('#secret-word'), word);
        }
        await page.click('#next-player-btn');
        assert(!await page.isVisible('#word-reveal-box'));
    }
    await page.keyboard.press('Escape');
    await page.waitForSelector('#vote-screen.active');
    await page.reload();
    await page.click('#home-resume');
    await page.waitForSelector('#vote-screen.active');
    const civilian = await page.evaluate(() => players.findIndex(p => p.role === 'Dan'));
    await page.locator('#player-list button').nth(civilian).click();
    await page.click('#custom-modal-btn-ok');
    await page.click('#btn-to-victory');
    await page.waitForSelector('#victory-screen.active');
}

async function checkRoom(page, url) {
    await page.goto(url + '?p=abc23');
    assert(await page.isVisible('#online-menu-screen'));
    assert.equal(await page.inputValue('#online-code'), 'ABC23');
    await page.click('#online-menu-screen .back-link');
    await page.click('.arcade');
    await page.waitForSelector('#title-screen.active');
    assert.equal(await page.getAttribute('html', 'lang'), process.argv.includes('--en') ? 'en' : 'vi');
    await page.click('#home');
    await page.waitForSelector('#mode-screen.active');

    // Local host with simulated participants. No external signaling server required.
    await page.evaluate(() => {
        Object.assign(ONLINE, { isHost: true, code: 'ABC23', myId: 'host', myName: 'An' });
        ONLINE.players = ['host', 'b', 'c', 'd'].map(id => ({ id, name: id, isAlive: true }));
        switchScreen('online-lobby-screen');
        renderLobby();
    });
    await page.check('#lobby-c4');
    for (let round = 0; round < 2; round++) {
        await page.click('#lobby-start');
        await page.click('#oreveal-pillboard canvas');
        await page.click('#oreveal-ready-btn');
        assert(await page.evaluate(() => c4WordDatabase.some(({ a, b }) =>
            [a, b].includes(ONLINE.civilianWord) && [a, b].includes(ONLINE.spyWord))));
        await page.evaluate(() => hostRematch());
    }
    assert.deepEqual(await page.evaluate(checkOnlineRules), []);
}

// Runs in the page. Returns the names of the rules that broke.
function checkOnlineRules() {
    const broken = [];
    const expect = (name, ok) => { if (!ok) broken.push(name); };
    const later = hostLater;
    const openers = new Set();
    for (let i = 0; i < 20; i++) {
        hostStartGame();
        const opener = ONLINE.players[ONLINE.turnIdx];
        openers.add(opener.id);
        expect('thief never opens the case', opener.role !== 'SieuTrom');
        if (i < 19) hostRematch();
    }
    expect('opener is random', openers.size > 1);

    ONLINE.players.forEach(p => { p.ready = p.id !== 'd'; });
    const conn = { seat: 'd' };
    ONLINE.conns.set('d', conn);
    let graceOver;
    hostLater = (ms, fn) => { graceOver = fn; };
    hostOnLeave(conn);
    hostLater = later;
    expect('a dropped player gets time to return', ONLINE.phase === 'reveal');
    graceOver();
    expect('a dropped player cannot block the start', ONLINE.phase === 'describe');
    onlineGetPlayer('d').gone = false;

    const thief = ONLINE.players.find(p => p.role === 'SieuTrom');
    const controls = () => document.querySelectorAll('#og-host-controls button').length;
    const input = document.getElementById('og-input');
    ONLINE.myId = thief.id;
    hostBeginDiscuss();
    hostVoteNow();
    ONLINE.players.forEach(p => ONLINE.votes.set(p.id, thief.id));
    hostTallyVotes();
    expect('thief may guess', ONLINE.inputMode === 'guess' && !input.disabled);
    expect('host waits for the guess', controls() === 0);
    hostResolveGuess('sai');
    expect('host can continue', controls() === 1);
    const last = ONLINE.openIdx;
    hostContinueAfterResult();
    expect('next round has another opener', ONLINE.openIdx !== last && ONLINE.players[ONLINE.openIdx].isAlive);
    hostBeginDiscuss();
    expect('arrested player only watches', input.disabled && ONLINE.inputMode === 'off');

    ONLINE.myIsDefuser = true;
    closeModal();
    openDefuseModal();
    document.getElementById('defuse-pin-input').value = '12';
    checkDefusePin();
    expect('short PIN costs nothing', ONLINE.c4.attempts === 3 && document.getElementById('defuse-modal-overlay').open);
    return broken;
}

(async () => {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
        page.setDefaultTimeout(15000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const url = pathToFileURL(path.join(__dirname, '../index.html')).href;
        await page.goto(url);
        if (process.argv.includes('--en')) {
            await page.click('#lang-switch');
            await page.waitForSelector('html[lang="en"]');
            assert.equal(await page.innerText('#lang-switch'), 'VI');
        }
        await checkMenus(page);
        await checkRoom(page, url);
        assert.deepEqual(errors, []);
        console.log('PASS: menus, saved teams, custom words, voting, victory, invite link, two simulated C4 rounds and online turn rules');
    } finally {
        await browser.close();
    }
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
