// Local PeerJS integration. Chromium negotiates real data channels with a test-only signal relay.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

(async () => {
    const browser = await chromium.launch();
    try {
        const context = await browser.newContext({ reducedMotion: 'reduce', viewport:{width:390,height:844} });
        const sockets = new Map(), errors = [];
        let seq = 0;
        await context.route('**/peerjs/id**', route => route.fulfill({
            body: 'local-' + ++seq, headers:{ 'Access-Control-Allow-Origin':'*' }
        }));
        await context.routeWebSocket('**/peerjs?**', socket => {
            const id = new URL(socket.url()).searchParams.get('id');
            sockets.set(id, socket);
            socket.onMessage(msg => {
                const data = JSON.parse(msg);
                if (data.type === 'HEARTBEAT') return;
                const dest = sockets.get(data.dst);
                if (dest) dest.send(JSON.stringify({...data, src:id}));
                else socket.send(JSON.stringify({type:'EXPIRE', src:data.dst}));
            });
            socket.onClose(() => { if (sockets.get(id) === socket) sockets.delete(id); });
            socket.send(JSON.stringify({type:'OPEN'}));
        });
        await context.addInitScript(() => {
            localStorage.setItem('caseclosed_music_enabled', 'false');
            window.locks = [];
            Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => {
                const lock = { released:false, release: async () => { lock.released = true; } };
                locks.push(lock);
                return lock;
            } } });
            const RTC = window.RTCPeerConnection;
            window.RTCPeerConnection = class extends RTC {
                constructor(options) { super({...options,iceServers:[]}); window.askedServers = JSON.stringify(options); }
            };
            // The last guest gets no relay and must still be able to join directly.
            const load = window.fetch;
            window.fetch = async (url, options) => url !== './api/turn' ? load(url, options) :
                Response.json({ iceServers:[{ urls:'turn:relay.test', username:'u', credential:'c' }] }, { status: window.noRelay ? 503 : 200 });
        });
        const url = pathToFileURL(path.join(__dirname,'../index.html')).href;
        const tabs = [];
        let code;
        for (const name of ['An','Bình','Châu','Duy']) {
            const p = await context.newPage();
            p.on('pageerror', e=>{ errors.push(e.message); console.error(e.message); });
            p.setDefaultTimeout(25000); // hidden tabs skip animations and sit out the 6.5 s intro fallback
            if (name === 'Duy') await p.addInitScript(() => { window.noRelay = true; });
            // One guest's clock runs 40 seconds fast.
            if (name === 'Bình') await p.addInitScript(() => { const now = Date.now.bind(Date); Date.now = () => now() + 40000; });
            await p.goto(code ? url + '?p=' + code : url);
            if (!code) { await p.click('#intro-skip'); await p.click('.online'); }
            await p.fill('#online-name',name);
            await p.click(code ? '#online-menu-screen form button' : '#online-menu-screen .secondary');
            await p.waitForSelector('#online-lobby-screen.active');
            code = await p.innerText('#lobby-code');
            tabs.push(p);
        }
        const [host, guest] = tabs;
        const waitForSeats = () => host.waitForFunction(() => ONLINE.players.length === 4 && !ONLINE.players.some(p=>p.gone));
        await waitForSeats();
        assert.deepEqual(await Promise.all(tabs.map(tab => tab.evaluate(() => askedServers.includes('turn:relay.test')))), [true, true, true, false]);
        console.log('PASS: relay used when available, direct connection without it');
        for (const tab of tabs) assert.deepEqual(await tab.evaluate(() => locks.map(l => l.released)), [false]);
        await guest.evaluate(() => { locks[0].released = true; document.dispatchEvent(new Event('visibilitychange')); });
        assert.equal(await guest.evaluate(() => locks.length), 2);
        const shared = await host.evaluate(async () => {
            const sent = [], media = window.matchMedia;
            Object.defineProperty(navigator, 'share', { configurable:true, value: async data => { sent.push(data); } });
            window.matchMedia = () => ({ matches:true });
            await copyOnlineInvite();
            window.matchMedia = media;
            return sent;
        });
        assert(shared.length === 1 && shared[0].url.includes('?p=' + code) && shared[0].text.includes(code));
        console.log('PASS: screen stays awake for every player, phone share sheet');
        await host.check('#lobby-c4');
        await host.click('#lobby-start');
        await Promise.all(tabs.map(async tab => {
            await tab.click('#oreveal-pillboard canvas');
            await tab.waitForSelector('#oreveal-ready-btn', { state:'visible' });
            const [role, hint] = await tab.evaluate(() => [ONLINE.myRole, document.getElementById('oreveal-hint').innerText]);
            assert(role === 'SieuTrom' ? hint.includes('SIÊU TRỘM') : role === 'unknown' && hint.includes('Thám tử hay Áo đen'), role + hint);
            await tab.click('#oreveal-ready-btn');
            await tab.waitForSelector('#online-game-screen.active');
        }));
        const identity = () => guest.evaluate(()=>[ONLINE.myId, ONLINE.myWord, ONLINE.myRole, ONLINE.c4.deadline]);
        const before = await identity();
        assert(before[1]);
        // The clue must survive a reload even after chat pushed it out of the room log.
        await host.evaluate(() => {
            hostAcceptDescribe(ONLINE.players[ONLINE.turnIdx], 'uống buổi sáng');
            for (let i = 0; i < 90; i++) hostEmit({ t:'chat', from:'An', text:'tin ' + i });
        });
        const clues = tab => tab.locator('.suspect-card__clue').allTextContents().then(all => all.filter(Boolean));
        await guest.waitForFunction(() => document.querySelector('.suspect-card__clue:not(:empty)'));
        assert.deepEqual(await clues(guest), ['uống buổi sáng']);
        await guest.reload();
        await guest.waitForSelector('#online-game-screen.active');
        assert.deepEqual(await clues(guest), ['uống buổi sáng']);
        assert.deepEqual(await identity(), before);
        await waitForSeats();
        console.log('PASS: 4 tabs, guest reload, same role, seat and deadline');
        await host.evaluate(()=>hostBeginDiscuss());
        await host.evaluate(()=>hostVoteNow());
        await guest.waitForFunction(()=>ONLINE.phase === 'vote');
        const bar = await guest.evaluate(() => parseFloat(document.getElementById('og-timer-fill').style.width));
        assert(bar > 80, 'vote timer on a fast clock: ' + bar);
        console.log('PASS: hidden faction, clue on card, timer on a fast clock');
        await guest.evaluate(()=>sendOnlineVote('skip'));
        await host.waitForFunction(()=>ONLINE.votes.size===1);
        await host.reload();
        await host.waitForSelector('#online-game-screen.active');
        await waitForSeats();
        assert.equal(await host.evaluate(()=>ONLINE.votes.size),1);
        await guest.waitForFunction(()=>ONLINE.voted && ONLINE.hostConn?.open);
        assert.deepEqual(await identity(),before);
        await guest.evaluate(()=>ONLINE.hostConn.close());
        await guest.waitForFunction(()=>ONLINE.hostConn?.open && notice.hidden && ONLINE.voted);
        await waitForSeats();
        assert.deepEqual(await identity(),before);
        // Reproduce a non-host thief getting the last guess, over the data channel.
        const target = before[0];
        const word = await host.evaluate(id=>{
            onlineGetPlayer(id).role = 'SieuTrom';
            for (const p of ONLINE.players) if (p.id !== id) ONLINE.votes.set(p.id,id);
            hostMaybeCloseVote();
            return ONLINE.civilianWord;
        },target);
        await guest.waitForFunction(()=>ONLINE.inputMode === 'guess');
        await guest.waitForSelector('#ovr-mascot',{state:'hidden'});
        assert(word);
        await guest.fill('#og-input',word);
        assert.equal(await guest.inputValue('#og-input'),word);
        await guest.click('#og-send');
        await Promise.all(tabs.map(tab=>tab.waitForSelector('#online-victory-screen.active')));
        assert.equal(await host.evaluate(()=>ONLINE.lastEvent.winner),'SieuTromLatKeo');
        const first = await host.evaluate(() => ONLINE.players.map(p => ONLINE.lastEvent.points[p.id] || 0));
        assert.equal(first[1], 10);
        await host.click('#ov-again');
        await waitForSeats();
        await Promise.all(tabs.map(tab=>tab.waitForSelector('#online-lobby-screen.active')));
        const totals = tab => tab.locator('#ov-points b').allTextContents();
        await host.evaluate(() => { document.getElementById('lobby-c4').checked = false; hostStartGame(); ONLINE.players.forEach((p,i) => { p.role = i === 1 ? 'SieuTrom' : 'Dan'; }); hostVictory('SieuTromSurvive'); });
        await Promise.all(tabs.map(tab=>tab.waitForSelector('#online-victory-screen.active')));
        const rest = [first[0], first[2], first[3]].sort((a,b) => b - a).map(n => n + 'đ');
        for (const tab of tabs) assert.deepEqual(await totals(tab), ['+6 = 16đ', ...rest]);
        await guest.evaluate(() => onlineExit());
        assert(await guest.evaluate(() => locks.every(l => l.released)));
        assert.deepEqual(errors,[]);
        console.log('PASS: points add up across games, screen lock released on exit');
        console.log('PASS: host reload, reconnect, vote retained, guest thief guess, victory and rematch');
    } finally { await browser.close(); }
})().catch(err=>{console.error(err); process.exitCode=1;});
