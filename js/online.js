/* ==================== CHE DO ONLINE (P2P) ==================== */
const ONLINE = {
    peer: null, conns: new Map(), hostConn: null, isHost: false, code: null,
    players: [], phase: 'lobby', round: 1, turnIdx: 0, openIdx: 0, descCount: 0,
    myId: null, myName: '', myRole: null, myWord: null, myIsDefuser: false, myPin: null,
    votes: new Map(), turnMs: 60000, voteMs: 30000, discussMs: 120000,
    civilianWord: '', spyWord: '', wordHistory: [], guesserId: null, voted: false,
    timerInt: null, hostTimeouts: [], inputMode: 'off',
    c4: null, lastElim: null, c4TimerInt: null, elimHistory: [], speakerId: null, pendingReveal: false,
    revealedRoles: {}, c4BoomTimer: null, guessTimer: null,
    clues: {}, clockOffset: 0
};

// Mọi hạn giờ tính theo đồng hồ chủ phòng. Máy khách bù phần lệch của máy mình.
function hostNow() { return Date.now() + ONLINE.clockOffset; }

// Đa số mạng nối thẳng được nhờ STUN. Mạng chặn nối thẳng, như một số mạng 4G, cần đi qua máy chủ chuyển tiếp.
// PeerJS đọc lại đối tượng này mỗi lần mở kết nối.
const rtcConfig = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
let relayLoad = null, relayUntil = 0;
function loadRelay() {
    if (Date.now() < relayUntil) return relayLoad;
    relayUntil = Date.now() + 3600000;
    const load = fetch('./api/turn')
        .then((r) => r.ok ? r.json() : Promise.reject())
        .then((d) => { rtcConfig.iceServers = d.iceServers; })
        .catch(() => { relayUntil = 0; }); // không có chuyển tiếp thì vẫn thử nối thẳng
    return relayLoad = Promise.race([load, new Promise((done) => setTimeout(done, 4000))]);
}

function onlineStatus(msg) { const el = document.getElementById('online-status'); if (el) el.innerText = msg || ''; }
function onlineCodeGen() { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }
function onlineGetPlayer(id) { return ONLINE.players.find((p) => p.id === id) || null; }
function onlinePublic() { return ONLINE.players.map((p) => ({ id: p.id, name: p.name, isAlive: p.isAlive, gone: !!p.gone })); }
function onlineGetName() {
    const n = document.getElementById('online-name').value.trim().slice(0, 16);
    if (!n) { showModal(tx('Nhập tên đặc vụ trước đã!'), 'alert'); return null; }
    return n;
}

function hostCreateRoom(restore = null) {
    const name = onlineGetName(); if (!name) return;
    if (!navigator.onLine) { onlineStatus(tx('Bạn đang ngoại tuyến. Hãy kiểm tra kết nối mạng.')); return; }
    disconnectPeer();
    if (!restore) resetRoomRecovery();
    onlineStatus(tx('Đang mở phòng...'));
    ONLINE.isHost = true; ONLINE.myName = name; ONLINE.phase = 'lobby';
    ONLINE.code = restore ? restore.code : onlineCodeGen();
    ONLINE.wordHistory = [];
    loadRelay();
    const peer = new Peer('caseclosed-' + ONLINE.code, { debug: 0, config: rtcConfig });
    ONLINE.peer = peer;
    peer.on('disconnected', () => {
        if (peer === ONLINE.peer) scheduleRoomRetry();
    });
    peer.on('open', (id) => {
        if (peer !== ONLINE.peer) return;
        roomConnected();
        requestWakeLock();
        if (peer.roomStarted) return;
        peer.roomStarted = true;
        ONLINE.myId = id;
        if (restore) return restoreHost(restore);
        ONLINE.players = [{ id, name, isAlive: true, ready: false }];
        roomLog = [];
        saveHostRoom();
        onlineStatus('');
        switchScreen('online-lobby-screen');
        renderLobby();
    });
    peer.on('connection', (conn) => {
        if (peer !== ONLINE.peer) return;
        conn.on('data', (d) => { if (peer === ONLINE.peer) hostOnData(conn, d); });
        conn.on('close', () => { if (peer === ONLINE.peer) hostOnLeave(conn); });
    });
    peer.on('error', (e) => {
        if (peer !== ONLINE.peer) return;
        if (restore || peer.roomStarted) scheduleRoomRetry();
        else if (e.type === 'unavailable-id') hostCreateRoom();
        else onlineStatus(tx('Lỗi kết nối: ') + e.type);
    });
}

function clientJoinRoom(ticket = null) {
    const name = onlineGetName(); if (!name) return;
    if (!navigator.onLine) { onlineStatus(tx('Bạn đang ngoại tuyến. Hãy kiểm tra kết nối mạng.')); return; }
    const code = document.getElementById('online-code').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{5}$/.test(code)) { showModal(tx('Mã phòng gồm 5 chữ cái hoặc chữ số.'), 'alert'); return; }
    disconnectPeer();
    onlineStatus(tx('Đang kết nối phòng ') + code + '...');
    ONLINE.isHost = false; ONLINE.myName = name; ONLINE.code = code;
    if (!ticket) resetRoomRecovery();
    watchConnection();
    loadRelay();
    const peer = new Peer({ debug: 0, config: rtcConfig });
    ONLINE.peer = peer;
    peer.on('open', async (id) => {
        if (peer !== ONLINE.peer) return;
        // Khi nối lại, chỗ ngồi vẫn mang ID cũ cho tới lúc chủ phòng trả lời.
        if (!ticket) ONLINE.myId = id;
        await loadRelay();
        if (peer !== ONLINE.peer || peer.disconnected) return;
        const conn = peer.connect('caseclosed-' + code, { reliable: true });
        ONLINE.hostConn = conn;
        conn.on('open', () => conn.send(ticket ? {t:'rejoin', token:ticket.token} : {t:'join', name}));
        conn.on('error', () => { if (peer === ONLINE.peer) scheduleRoomRetry(); });
        conn.on('data', d => {
            if (peer !== ONLINE.peer) return;
            if (Number.isFinite(d?.sentAt)) ONLINE.clockOffset = d.sentAt - Date.now();
            clientOnData(d);
        });
        conn.on('close', () => { if (peer === ONLINE.peer) scheduleRoomRetry(); });
    });
    peer.on('error', (e) => {
        if (peer !== ONLINE.peer) return;
        if (ticket) { scheduleRoomRetry(); return; }
        clearTimeout(roomWatch);
        if (e.type === 'peer-unavailable') { onlineStatus(''); showModal(tx('Không tìm thấy phòng "') + code + tx('". Kiểm tra lại mã phòng!'), 'alert'); }
        else onlineStatus(tx('Lỗi kết nối: ') + e.type);
    });
}

function disconnectPeer() {
    const peer = ONLINE.peer;
    ONLINE.peer = null;
    ONLINE.hostConn = null;
    if (peer) peer.destroy();
}

function onlineExit() {
    resetRoomRecovery();
    releaseWakeLock();
    if (!ONLINE.isHost && ONLINE.hostConn?.open) ONLINE.hostConn.send({ t:'leave' });
    if (ONLINE.isHost && ONLINE.peer) { try { hostBroadcast({ t: 'close' }); } catch (e) {} }
    hostClearC4Timer();
    hostClearTimers();
    clearInterval(ONLINE.timerInt);
    clearTimeout(ONLINE.guessTimer);
    disconnectPeer();
    ONLINE.conns.clear();
    onlineStatus('');
    if (ONLINE.pendingReveal) {
        clearTimeout(caseIntroTimer);
        document.getElementById('case-intro-screen').classList.remove('active');
        ONLINE.pendingReveal = false;
    }
    ONLINE.players = []; ONLINE.phase = 'lobby'; ONLINE.myRole = null; ONLINE.myWord = null; ONLINE.voted = false;
    ONLINE.c4 = null; ONLINE.lastElim = null; ONLINE.myIsDefuser = false; ONLINE.myPin = null;
    ONLINE.gameId = null; ONLINE.guesserId = null;
    closeDefuseModal();
    stopOnlineC4Timer();
    document.getElementById('bomb-container').style.display = 'none';
    try { sessionStorage.removeItem('cc_online'); } catch (e) {}
    switchScreen('mode-screen');
}

function confirmLeaveRoom() {
    const message = ONLINE.isHost && ONLINE.players.length > 1
        ? tx('Bạn là chủ phòng. Rời đi sẽ giải tán phòng của cả nhóm.')
        : ['lobby', 'victory'].includes(ONLINE.phase) ? ''
        : tx('Ván đang diễn ra. Rời phòng rồi thì không vào lại được ván này.');
    if (!message) return onlineExit();
    showModal(`<div style="text-align:center">${message}</div>`, 'confirm', onlineExit);
}

function copyOnlineInvite() {
    // Embedded game files have a different, versioned URL from the public itch.io page.
    const page = document.body.dataset.invitePage;
    const intro = isEnglish ? 'Play online · Room code ' : 'Chơi online · Mã phòng ';
    if (page) {
        const invite = page + '\n' + intro + ONLINE.code;
        const display = copied => showModal(
            '<h3>' + (isEnglish ? (copied ? 'Invite copied' : 'Share this invite') :
                (copied ? 'Đã sao chép lời mời' : 'Gửi lời mời này')) + '</h3>' +
            '<p style="overflow-wrap:anywhere">' + esc(page) + '</p><p>' + intro +
            '<b style="color:var(--gold)">' + esc(ONLINE.code) + '</b></p>');
        if (!navigator.clipboard?.writeText) return display(false);
        return navigator.clipboard.writeText(invite).then(() => display(true), () => display(false));
    }
    const link = location.origin + location.pathname + '?p=' + ONLINE.code + '&lang=' + GAME_LANG;
    const showIt = () => showModal(tx('Gửi link này cho bạn bè qua Zalo/Messenger:<br><b style="color:var(--gold); font-size:16px; overflow-wrap:anywhere;">') + esc(link) + tx('</b><br>Hoặc đưa họ mã phòng: <b style="color:var(--gold)">') + ONLINE.code + '</b>', 'alert');
    // Điện thoại mở bảng chia sẻ của máy, máy tính thì sao chép.
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        return navigator.share({ title: 'CASECLOSED', text: intro + ONLINE.code, url: link })
            .catch((e) => { if (e.name !== 'AbortError') showIt(); });
    }
    if (navigator.clipboard) navigator.clipboard.writeText(link).then(() => { showModal(tx('Đã sao chép link mời!<br><b style="color:var(--gold); overflow-wrap:anywhere;">') + esc(link) + '</b>', 'alert'); }).catch(showIt);
    else showIt();
}

function renderLobby() {
    document.getElementById('lobby-code').innerText = ONLINE.code;
    document.getElementById('lobby-count').innerText = ONLINE.players.length;
    const ul = document.getElementById('lobby-players');
    ul.innerHTML = '';
    ONLINE.players.forEach((p) => {
        const li = document.createElement('li');
        const nm = document.createElement('span');
        nm.textContent = p.name + (p.id === ONLINE.myId ? tx(' (bạn)') : p.gone ? tx(' · Mất mạng') : '');
        const right = document.createElement('div');
        right.style.cssText = 'display:flex; gap:6px; align-items:center;';
        const tag = document.createElement('b');
        if (p.id === 'caseclosed-' + ONLINE.code) { tag.textContent = tx('★ CHỦ PHÒNG'); tag.style.color = 'var(--gold)'; right.appendChild(tag); }
        if (ONLINE.isHost && p.id !== ONLINE.myId) {
            const kick = document.createElement('button');
            kick.type = 'button';
            kick.className = 'nes-btn';
            kick.textContent = '×';
            kick.setAttribute('aria-label', tx('Mời rời phòng: ') + p.name);
            kick.onclick = () => hostKickPlayer(p.id);
            right.appendChild(kick);
        }
        li.append(nm, right);
        ul.appendChild(li);
    });
    document.getElementById('lobby-host-config').style.display = ONLINE.isHost ? 'block' : 'none';
    document.getElementById('lobby-start').style.display = ONLINE.isHost ? 'inline-block' : 'none';
    document.getElementById('lobby-waiting').style.display = ONLINE.isHost ? 'none' : 'block';
}

function hostKickPlayer(id) {
    if (ONLINE.phase !== 'lobby' || id === ONLINE.myId) return;
    const p = onlineGetPlayer(id);
    showModal(tx('<div style=\'text-align:center\'>Mời <b style="color:var(--gold)">') + esc(p ? p.name : '???') + tx('</b> rời khỏi phòng?</div>'), 'confirm', () => {
        const conn = ONLINE.conns.get(id);
        if (conn) { try { conn.send({ t: 'kick' }); } catch (e) {} }
        ONLINE.conns.delete(id);
        ONLINE.players = ONLINE.players.filter((x) => x.id !== id);
        try { if (conn) conn.close(); } catch (e) {}
        hostEmit({ t: 'lobby', players: onlinePublic() });
    });
}

// Chỉ Siêu trộm biết vai của mình. Máy khách không nhận được Thám tử hay Áo đen.
function knownRole(p) { return p.role === 'SieuTrom' ? p.role : p.role && 'unknown'; }
function hostBroadcast(msg) {
    const packet = { ...msg, sentAt: Date.now() };
    ONLINE.conns.forEach((c) => { if (c.open) c.send(packet); });
}
function hostSendTo(id, msg) {
    if (id === ONLINE.myId) { clientOnData(msg); return; }
    const c = ONLINE.conns.get(id);
    if (c && c.open) c.send(msg);
}
function hostEmit(msg) {
    if (['phase', 'voteResult', 'victory'].includes(msg.t)) ONLINE.lastEvent = msg;
    if (msg.t === 'reset' || msg.t === 'start') {
        ONLINE.lastEvent = null;
        roomLog = [];
    }
    if (msg.t === 'chat' || msg.t === 'desc') {
        roomLog.push(msg);
        if (roomLog.length > 80) roomLog.shift();
    }
    hostBroadcast(msg);
    clientOnData(msg);
    saveHostRoom();
}
function hostLater(ms, fn) { ONLINE.hostTimeouts.push(setTimeout(fn, ms)); }
function hostClearTimers() { ONLINE.hostTimeouts.forEach(clearTimeout); ONLINE.hostTimeouts = []; }
function hostClearC4Timer() { if (ONLINE.c4BoomTimer) { clearTimeout(ONLINE.c4BoomTimer); ONLINE.c4BoomTimer = null; } }

function hostOnData(conn, d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'rejoin') return reconnectSeat(conn, d.token);
    const id = conn.seat || conn.peer;
    if (d.t === 'join') {
        if (conn.seat || onlineGetPlayer(id)) return;
        if (ONLINE.phase !== 'lobby') { conn.send({ t: 'busy' }); return; }
        if (ONLINE.players.length >= 12) { conn.send({ t: 'full' }); return; }
        let name = String(d.name || tx('Đặc vụ')).slice(0, 16);
        const used = new Set(ONLINE.players.map((p) => p.name));
        let n = 2;
        while (used.has(name)) { name = String(d.name).slice(0, 16) + ' ' + n; n++; }
        const token = newRoomToken();
        conn.seat = id;
        ONLINE.conns.set(id, conn);
        ONLINE.players.push({ id, name, token, isAlive: true, ready: false });
        conn.send({ t: 'welcome', token, you: id, code: ONLINE.code, players: onlinePublic() });
        hostEmit({ t: 'lobby', players: onlinePublic() });
        SFX.click();
        return;
    }
    const p = onlineGetPlayer(id);
    if (!p || ONLINE.conns.get(id) !== conn) return;
    if (d.t === 'leave') return hostOnLeave(conn, true);
    if (d.t === 'ready' && ONLINE.phase === 'reveal') { p.ready = true; saveHostRoom(); hostCheckReady(); }
    else if (d.t === 'desc' && ONLINE.phase === 'describe') {
        const sp = ONLINE.players[ONLINE.turnIdx];
        if (sp && sp.id === id) hostAcceptDescribe(sp, String(d.text).slice(0, 160));
    }
    else if (d.t === 'chat' && ONLINE.phase === 'discuss' && p.isAlive) {
        hostEmit({ t: 'chat', from: p.name, text: String(d.text).slice(0, 200) });
    }
    else if (d.t === 'vote' && ONLINE.phase === 'vote' && p.isAlive && !ONLINE.votes.has(id)) {
        if (d.target !== 'skip' && !onlineGetPlayer(d.target)?.isAlive) return;
        ONLINE.votes.set(id, String(d.target));
        saveHostRoom();
        hostMaybeCloseVote();
    }
    else if (d.t === 'guess' && ONLINE.guesserId === id) {
        hostResolveGuess(String(d.word ?? d.text ?? '').slice(0, 60));
    }
    else if (d.t === 'defusePin' && ONLINE.c4 && !ONLINE.c4.done && ONLINE.c4.unlocked && !ONLINE.c4.permLocked && p.isDefuser && p.isAlive) {
        hostValidateDefusePin(id, String(d.pin).slice(0, 8));
    }
    else if (d.t === 'defuseWord' && ONLINE.c4 && !ONLINE.c4.done && ONLINE.c4.unlocked && !ONLINE.c4.permLocked && p.isDefuser && p.isAlive) {
        if (ONLINE.c4.verified === id) hostResolveDefuseWord(String(d.word).slice(0, 60));
    }
}

function hostValidateDefusePin(peerId, pin) {
    if (pin === ONLINE.c4.pin) {
        ONLINE.c4.verified = peerId;
        SFX.defuse();
        hostSendTo(peerId, { t: 'c4PinOk' });
    } else {
        SFX.eliminate();
        ONLINE.c4.attempts--;
        if (ONLINE.c4.attempts <= 0) {
            ONLINE.c4.permLocked = true;
            ONLINE.c4.unlocked = false;
            hostEmit({ t: 'c4State', unlocked: false, permLocked: true, attempts: 0 });
            hostSendTo(peerId, { t: 'c4PinFail', attemptsLeft: 0 });
        } else {
            hostSendTo(peerId, { t: 'c4PinFail', attemptsLeft: ONLINE.c4.attempts });
        }
    }
}

function hostResolveDefuseWord(word) {
    if (ONLINE.c4.done) return;
    ONLINE.c4.done = true;
    hostClearC4Timer();
    const ok = sameWord(word, ONLINE.spyWord);
    hostEmit({ t: 'c4Result', ok });
    if (ok) hostVictory('DefusalWin'); else hostVictory('DefusalFail');
}

function hostOnLeave(conn, deliberate = false) {
    const id = conn.seat;
    if (!id || ONLINE.conns.get(id) !== conn) return;
    ONLINE.conns.delete(id);
    const p = onlineGetPlayer(id);
    if (!p) return;
    if (deliberate) p.token = null;
    p.gone = true;
    if (ONLINE.phase === 'lobby' && deliberate) {
        ONLINE.players = ONLINE.players.filter(x => x !== p);
    }
    publishSeats();
    if (ONLINE.phase === 'lobby') return;
    hostEmit({ t:'chat', from:tx('HỆ THỐNG'), text:p.name + (deliberate ? tx(' đã rời phòng.') : tx(' đang kết nối lại.')), kind:'sys' });
    if (deliberate && ONLINE.speakerId === id && ONLINE.phase === 'describe') hostSkipTurn();
    if (deliberate && ONLINE.guesserId === id) hostResolveGuess('');
    if (deliberate && ONLINE.phase === 'vote') hostMaybeCloseVote();
    // Chờ 12 giây cho người rớt mạng quay lại, rồi mở ván với những người còn lại.
    if (ONLINE.phase === 'reveal') deliberate ? hostCheckReady() : hostLater(12000, hostCheckReady);
}

function hostStartGame() {
    if (ONLINE.phase !== 'lobby') return;
    if (ONLINE.players.some(p => p.gone)) {
        showModal(tx('Hãy chờ người mất mạng trở lại hoặc xóa họ khỏi phòng trước khi bắt đầu.'));
        return;
    }
    const fields = ['lobby-spies', 'lobby-kids'];
    if (document.getElementById('lobby-c4').checked) fields.push('lobby-c4-min');
    for (const id of fields) {
        const input = document.getElementById(id);
        if (!input.reportValidity()) return;
    }
    if (ONLINE.players.length < 4) { showModal(tx('Cần tối thiểu 4 đặc vụ để lập chuyên án!'), 'alert'); return; }
    const spies = document.getElementById('lobby-spies').valueAsNumber;
    const kids = document.getElementById('lobby-kids').valueAsNumber;
    const civs = ONLINE.players.length - spies - kids;
    if (civs < spies + kids) { showModal(tx('Lỗi chiến thuật! Thám tử ít hơn tổng số tội phạm.'), 'alert'); return; }
    ONLINE.discussMs = (parseInt(document.getElementById('lobby-discuss').value) || 120) * 1000;
    const roles = [];
    for (let i = 0; i < civs; i++) roles.push('Dan');
    for (let i = 0; i < spies; i++) roles.push('GianDiep');
    for (let i = 0; i < kids; i++) roles.push('SieuTrom');
    shuffleArray(roles);
    const c4Enabled = document.getElementById('lobby-c4').checked;
    const pair = pickBuiltInWordPair(c4Enabled, ONLINE.wordHistory);
    ONLINE.wordHistory.push(pair.id);
    const isA = Math.random() < 0.5;
    ONLINE.civilianWord = isA ? pair.a : pair.b;
    ONLINE.spyWord = isA ? pair.b : pair.a;
    ONLINE.players.forEach((p, i) => {
        p.role = roles[i];
        p.word = p.role === 'SieuTrom' ? tx('Thư Cảnh Cáo') : (p.role === 'Dan' ? ONLINE.civilianWord : ONLINE.spyWord);
        p.isAlive = true; p.ready = false; p.gone = false;
    });
    ONLINE.round = 1; ONLINE.descCount = 0;
    // Giống chơi offline: người mở màn là ngẫu nhiên và không phải Siêu trộm.
    const openers = ONLINE.players.filter(p => p.role !== 'SieuTrom');
    ONLINE.turnIdx = ONLINE.players.indexOf(openers[Math.floor(Math.random() * openers.length)]);
    ONLINE.votes.clear(); ONLINE.voted = false; ONLINE.guesserId = null;
    ONLINE.lastElim = null; ONLINE.elimHistory = [];
    ONLINE.revealedRoles = {};
    const c4Minutes = document.getElementById('lobby-c4-min').valueAsNumber;
    ONLINE.c4 = c4Enabled ? { pin: String(Math.floor(1000 + Math.random() * 9000)), unlocked: false, permLocked: false, attempts: 3, done: false, started: false, minutes: c4Minutes, deadline: 0 } : null;
    if (ONLINE.c4) {
        const danIds = ONLINE.players.filter((p) => p.role === 'Dan').map((p) => p.id);
        const spyIds = ONLINE.players.filter((p) => p.role === 'GianDiep').map((p) => p.id);
        if (danIds.length) onlineGetPlayer(danIds[Math.floor(Math.random() * danIds.length)]).isDefuser = true;
        if (spyIds.length) onlineGetPlayer(spyIds[Math.floor(Math.random() * spyIds.length)]).isDefuser = true;
    }
    currentCaseMeta = { number: 'CASE #' + String(Math.floor(1 + Math.random() * 999)).padStart(3, '0'), title: CASE_TITLES[Math.floor(Math.random() * CASE_TITLES.length)] };
    ONLINE.phase = 'reveal';
    ONLINE.gameId = newRoomToken();
    ONLINE.revealUntil = Date.now() + 90000;
    hostEmit({ t: 'start', meta: currentCaseMeta, gameId: ONLINE.gameId });
    ONLINE.players.forEach((p) => {
        const msg = { t: 'role', role: knownRole(p), word: p.word, isDefuser: !!p.isDefuser, pin: p.isDefuser ? ONLINE.c4.pin : null };
        if (p.id === ONLINE.myId) clientOnData(msg); else hostSendTo(p.id, msg);
    });
    hostLater(90000, () => {
        if (ONLINE.phase !== 'reveal') return;
        let changed = false;
        ONLINE.players.forEach((p) => { if (!p.gone && !p.ready) { p.ready = true; changed = true; } });
        if (changed) {
            hostEmit({ t: 'chat', from: tx('HỆ THỐNG'), text: tx('Tự động xác nhận sẵn sàng sau 90 giây chờ.'), kind: 'sys' });
        }
        hostCheckReady();
    });
}

function playOnlineCaseIntro() {
    renderCaseIdentity();
    const intro = document.getElementById('case-intro-screen');
    document.querySelector('.case-intro-lock').innerText = currentCaseMeta.number;
    document.querySelector('.case-intro-caption').innerText = tx('HIỆN TRƯỜNG ĐÃ ĐƯỢC PHONG TỎA');
    intro.classList.remove('active');
    void intro.offsetWidth;
    intro.classList.add('active');
    SFX.doorclose();
    const finish = () => {
        intro.classList.remove('active');
        clearTimeout(caseIntroTimer);
        ONLINE.pendingReveal = false;
        if (ONLINE.phase === 'reveal' && ONLINE.myRole) showOnlineReveal();
    };
    const flash = intro.querySelector('.case-intro-flash');
    if (flash._caseIntroEndHandler) flash.removeEventListener('animationend', flash._caseIntroEndHandler);
    flash._caseIntroEndHandler = finish;
    flash.addEventListener('animationend', finish, { once: true });
    clearTimeout(caseIntroTimer);
    caseIntroTimer = setTimeout(finish, 6500);
}

function showOnlineReveal() {
    switchScreen('online-reveal-screen');
    renderCaseIdentity();
    document.getElementById('oreveal-turn').innerText = tx('LƯỢT NHẬN HỒ SƠ: ') + ONLINE.myName;
    const board = document.getElementById('oreveal-pillboard');
    board.innerHTML = '';
    const pill = document.createElement('canvas');
    pill.className = 'pixel-canvas pill-item';
    enablePillKeyboard(pill, tx('Nhận hồ sơ'));
    pill.onclick = () => onlineTakePill(pill);
    board.appendChild(pill);
    drawPixelArt(pill, spritePill, 7);
    document.getElementById('oreveal-instruction').style.display = 'block';
    document.querySelector('#online-reveal-screen .pill-wrapper').style.display = 'flex';
    document.getElementById('oreveal-box').style.display = 'none';
    const ready = document.getElementById('oreveal-ready-btn');
    ready.disabled = false;
    ready.innerText = tx('Đã Ghi Nhớ — SẴN SÀNG');
    ready.style.display = 'none';
}

function showReadyWait() {
    const ready = document.getElementById('oreveal-ready-btn');
    ready.disabled = true;
    ready.innerText = tx('Đang chờ những người khác...');
}

function onlineTakePill(pill) {
    if (pill.classList.contains('consumed')) return;
    SFX.swallow();
    pill.classList.add('consumed');
    setTimeout(() => {
        document.getElementById('oreveal-instruction').style.display = 'none';
        document.querySelector('#online-reveal-screen .pill-wrapper').style.display = 'none';
        const w = document.getElementById('oreveal-word'), h = document.getElementById('oreveal-hint');
        const box = document.getElementById('oreveal-box');
        h.style.display = 'none'; box.style.borderColor = '';
        w.innerText = ONLINE.myWord;
        if (ONLINE.myRole === 'SieuTrom') {
            box.style.borderColor = 'var(--kid)'; w.innerText = '???';
            h.style.display = 'block';
            h.innerHTML = tx("Bạn là <b style='color:var(--kid)'>SIÊU TRỘM</b>! Không có mật lệnh — hãy bịa câu miêu tả cho khéo!");
        } else {
            h.style.display = 'block';
            h.innerHTML = tx('Bạn là Thám tử hay Áo đen? Nghe manh mối của cả nhóm để tự suy ra.');
            if (ONLINE.myIsDefuser) {
                h.innerHTML += tx("<br>Bạn còn là <b style='color:var(--gold)'>CHUYÊN GIA GỠ BOM</b>! Mã bảo mật: <b style='color:var(--bad)'>[") + esc(ONLINE.myPin) + "]</b>";
            }
        }
        box.style.display = 'block';
        document.getElementById('oreveal-ready-btn').style.display = 'inline-block';
    }, 300);
}

function onlineReady() {
    SFX.click();
    showReadyWait();
    if (ONLINE.isHost) {
        const me = onlineGetPlayer(ONLINE.myId);
        if (me) me.ready = true;
        hostCheckReady();
    } else if (ONLINE.hostConn) ONLINE.hostConn.send({ t: 'ready' });
}

function hostCheckReady() {
    if (ONLINE.phase !== 'reveal') return;
    const pending = ONLINE.players.filter((p) => !p.gone && !p.ready);
    if (pending.length === 0) hostBeginDescribe();
}

function hostBeginDescribe() {
    ONLINE.phase = 'describe';
    ONLINE.descCount = 0;
    if (ONLINE.c4 && !ONLINE.c4.started && !ONLINE.c4.done) {
        ONLINE.c4.started = true;
        ONLINE.c4.deadline = Date.now() + ONLINE.c4.minutes * 60000;
        hostEmit({ t: 'c4Start', deadline: ONLINE.c4.deadline });
        hostClearC4Timer();
        ONLINE.c4BoomTimer = setTimeout(hostC4TimeUp, ONLINE.c4.minutes * 60000);
    }
    hostStartTurn();
}

function hostC4TimeUp() {
    hostClearC4Timer();
    if (!ONLINE.c4 || ONLINE.c4.done || ONLINE.phase === 'victory') return;
    ONLINE.c4.done = true;
    hostEmit({ t: 'c4Boom' });
    hostVictory('TimeOut');
}

function hostStartTurn() {
    let sp = ONLINE.players[ONLINE.turnIdx];
    let guard = 0;
    while ((!sp || !sp.isAlive || sp.gone) && guard <= ONLINE.players.length) {
        ONLINE.turnIdx = (ONLINE.turnIdx + 1) % ONLINE.players.length;
        sp = ONLINE.players[ONLINE.turnIdx];
        guard++;
    }
    if (!sp || !sp.isAlive || sp.gone) { hostBeginDiscuss(); return; }
    if (ONLINE.descCount === 0) ONLINE.openIdx = ONLINE.turnIdx;
    hostClearTimers();
    hostEmit({ t: 'phase', phase: 'describe', round: ONLINE.round, speaker: { id: sp.id, name: sp.name }, deadline: Date.now() + ONLINE.turnMs });
    hostLater(ONLINE.turnMs, () => hostSkipTurn());
}

function hostAcceptDescribe(sp, text) {
    hostClearTimers();
    hostEmit({ t: 'desc', id: sp.id, from: sp.name, text });
    hostAdvanceTurn();
}

function hostSkipTurn() {
    const sp = ONLINE.players[ONLINE.turnIdx];
    if (!sp || ONLINE.phase !== 'describe') return;
    hostClearTimers();
    hostEmit({ t: 'desc', id: sp.id, from: sp.name, text: tx('(hết thời gian — bỏ lượt)') });
    hostAdvanceTurn();
}

function hostAdvanceTurn() {
    ONLINE.descCount++;
    const aliveCount = ONLINE.players.filter((p) => p.isAlive && !p.gone).length;
    if (ONLINE.descCount >= aliveCount) { hostBeginDiscuss(); return; }
    do { ONLINE.turnIdx = (ONLINE.turnIdx + 1) % ONLINE.players.length; } while (!ONLINE.players[ONLINE.turnIdx] || !ONLINE.players[ONLINE.turnIdx].isAlive || ONLINE.players[ONLINE.turnIdx].gone);
    hostStartTurn();
}

function hostBeginDiscuss() {
    ONLINE.phase = 'discuss';
    hostEmit({ t: 'phase', phase: 'discuss', deadline: Date.now() + ONLINE.discussMs });
    hostLater(ONLINE.discussMs, hostOpenVote);
}

function hostVoteNow() { if (ONLINE.phase === 'discuss') hostOpenVote(); }

function hostOpenVote() {
    if (ONLINE.phase !== 'discuss') return;
    hostClearTimers();
    ONLINE.phase = 'vote';
    ONLINE.votes.clear();
    hostEmit({ t: 'phase', phase: 'vote', deadline: Date.now() + ONLINE.voteMs });
    hostLater(ONLINE.voteMs, hostTallyVotes);
}

function hostMaybeCloseVote() {
    const aliveIds = ONLINE.players.filter((p) => p.isAlive && !p.gone).map((p) => p.id);
    if (aliveIds.length > 0 && aliveIds.every((id) => ONLINE.votes.has(id))) hostTallyVotes();
}

function hostTallyVotes() {
    if (ONLINE.phase !== 'vote') return;
    hostClearTimers();
    const counts = Object.create(null);
    ONLINE.votes.forEach((target) => { if (target !== 'skip') counts[target] = (counts[target] || 0) + 1; });
    let elimId = null, max = 0, tie = false;
    Object.entries(counts).forEach(([id, c]) => {
        if (c > max) { max = c; elimId = id; tie = false; }
        else if (c === max) tie = true;
    });
    if (!elimId || tie) elimId = null;
    let elimRole = null, elimName = null;
    ONLINE.lastElim = null;
    if (elimId) {
        const p = onlineGetPlayer(elimId);
        const previousC4 = ONLINE.c4 ? { unlocked: ONLINE.c4.unlocked, permLocked: ONLINE.c4.permLocked, attempts: ONLINE.c4.attempts } : null;
        p.isAlive = false;
        elimRole = p.role; elimName = p.name;
        ONLINE.elimHistory.push({ name: elimName, role: elimRole });
        if (ONLINE.c4 && !ONLINE.c4.done) {
            if (p.isDefuser && p.role === 'Dan') { ONLINE.c4.permLocked = true; ONLINE.c4.unlocked = false; }
            else if (!ONLINE.c4.unlocked) ONLINE.c4.unlocked = true;
        }
        ONLINE.lastElim = { id: elimId, c4: previousC4 };
    }
    ONLINE.phase = 'reveal-result';
    const thiefCaught = elimRole === 'SieuTrom';
    if (thiefCaught) {
        ONLINE.lastElim = null;
        ONLINE.guesserId = elimId;
        ONLINE.guessUntil = Date.now() + 60000;
    }
    hostEmit({
        t: 'voteResult', guessUntil: thiefCaught ? ONLINE.guessUntil : 0, tally: { ...counts }, eliminatedId: elimId, eliminatedRole: elimRole, eliminatedName: elimName,
        eliminatedIsDefuser: elimId ? !!onlineGetPlayer(elimId).isDefuser : false,
        players: onlinePublic(),
        c4: ONLINE.c4 ? { unlocked: ONLINE.c4.unlocked, permLocked: ONLINE.c4.permLocked, attempts: ONLINE.c4.attempts } : null
    });
    if (thiefCaught) {
        const msg = { t: 'guessAsk' };
        if (elimId === ONLINE.myId) clientOnData(msg); else hostSendTo(elimId, msg);
        if (ONLINE.guessTimer) clearTimeout(ONLINE.guessTimer);
        ONLINE.guessTimer = setTimeout(() => { if (ONLINE.guesserId === elimId) hostResolveGuess(''); }, 60000);
    } else {
        hostAfterElimination();
    }
}

function hostResolveGuess(word) {
    if (ONLINE.guessTimer) { clearTimeout(ONLINE.guessTimer); ONLINE.guessTimer = null; }
    ONLINE.guesserId = null;
    const ok = sameWord(word, ONLINE.civilianWord);
    if (ONLINE.lastEvent) ONLINE.lastEvent.guessUntil = 0;
    hostEmit({ t: 'guessResult', ok });
    if (ok) { hostVictory('SieuTromLatKeo'); return; }
    hostAfterElimination();
}

function hostContinueAfterResult() {
    if (ONLINE.guesserId || ONLINE.phase !== 'reveal-result') return;
    const w = onlineCheckVictory();
    if (w) hostVictory(w);
    else {
        ONLINE.round++;
        ONLINE.turnIdx = (ONLINE.openIdx + 1) % ONLINE.players.length; // mỗi vòng một người khác nói trước
        hostBeginDescribe();
    }
}

function hostAfterElimination() {
    ONLINE.guesserId = null;
    const w = onlineCheckVictory();
    if (w) hostVictory(w);
}

function onlineCheckVictory() {
    const civ = ONLINE.players.filter((p) => p.isAlive && p.role === 'Dan').length;
    const spy = ONLINE.players.filter((p) => p.isAlive && p.role === 'GianDiep').length;
    const kid = ONLINE.players.filter((p) => p.isAlive && p.role === 'SieuTrom').length;
    if (spy === 0 && kid === 0) return 'Dan';
    if (civ <= 1) {
        if (spy >= 1 && kid >= 1) return 'CoWin';
        if (spy >= 1) return 'GianDiep';
        if (kid >= 1) return 'SieuTromSurvive';
    }
    if (spy >= civ + kid) return 'GianDiep';
    if (kid >= civ + spy) return 'SieuTromSurvive';
    return null;
}

function hostVictory(winner) {
    if (ONLINE.phase === 'victory') return;
    clearTimeout(ONLINE.guessTimer); ONLINE.guesserId = null;
    hostClearTimers();
    hostClearC4Timer();
    ONLINE.phase = 'victory';
    const S = DEFAULT_SCORE_SETTINGS;
    const points = {};
    ONLINE.players.forEach((p) => {
        let v = 0;
        if (winner === 'Dan' && p.role === 'Dan') v = p.isAlive ? S.danAlive : S.danDead;
        else if (winner === 'GianDiep' && p.role === 'GianDiep') v = S.spyWin;
        else if (winner === 'SieuTromSurvive' && p.role === 'SieuTrom') v = S.kidSurvive;
        else if (winner === 'SieuTromLatKeo' && p.role === 'SieuTrom') v = S.kidHack;
        else if (winner === 'CoWin') {
            if (p.role === 'GianDiep') v = S.spyWin;
            if (p.role === 'SieuTrom' && p.isAlive) v = S.kidSurvive;
        }
        else if (winner === 'TimeOut' || winner === 'DefusalFail') {
            if (p.role === 'GianDiep') v = S.spyWin; else v = S.timeOutPenalty;
        }
        else if (winner === 'DefusalWin') {
            if (p.role === 'Dan' && p.isDefuser) v = S.defuseWin;
            else if (p.role === 'Dan') v = p.isAlive ? S.danAlive : S.danDead;
        }
        if (v) points[p.id] = v;
        p.score = (p.score || 0) + v;
    });
    hostEmit({ t: 'victory', winner, roles: ONLINE.players.map((p) => ({ name: p.name, role: p.role, isAlive: p.isAlive })), points, totals: Object.fromEntries(ONLINE.players.map((p) => [p.id, p.score])), words: { civ: ONLINE.civilianWord, spy: ONLINE.spyWord }, history: ONLINE.elimHistory });
}

function hostRematch() {
    ONLINE.players = ONLINE.players.filter((p) => p.token !== null); // người đã chủ động rời phòng
    ONLINE.players.forEach((p) => { p.isAlive = true; p.ready = false; p.role = null; p.word = null; p.isDefuser = false; });
    hostClearTimers();
    hostClearC4Timer();
    clearInterval(ONLINE.timerInt);
    stopOnlineC4Timer();
    document.getElementById('bomb-container').style.display = 'none';
    ONLINE.c4 = null; ONLINE.lastElim = null; ONLINE.elimHistory = [];
    ONLINE.gameId = null; ONLINE.revealedRoles = {}; ONLINE.votes.clear();
    ONLINE.phase = 'lobby';
    hostEmit({ t: 'reset', players: onlinePublic() });
}

function clientOnData(d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'resumed') return applyRejoin(d);
    if (d.t === 'expired') {
        onlineExit();
        showModal(tx('Không thể khôi phục chỗ cũ. Hãy xin lại mã phòng từ chủ phòng.'));
        return;
    }
    if (['full','busy','kick','close'].includes(d.t)) resetRoomRecovery();
    if (d.t === 'welcome') {
        roomConnected();
        requestWakeLock();
        roomTicket = { token: d.token, code: ONLINE.code, name: ONLINE.myName };
        saveProgress('sessionStorage', ROOM_SLOT, roomTicket);
        ONLINE.myId = d.you;
        ONLINE.players = d.players.map((x) => ({ ...x }));
        onlineStatus('');
        try { sessionStorage.setItem('cc_online', JSON.stringify({ code: ONLINE.code, name: ONLINE.myName })); } catch (e) {}
        switchScreen('online-lobby-screen');
        renderLobby();
    }
    else if (d.t === 'lobby') {
        if (!ONLINE.isHost) ONLINE.players = d.players;
        if (ONLINE.phase === 'lobby') renderLobby();
        else if (document.querySelector('#online-game-screen.active')) renderOnlineBoard();
    }
    else if (d.t === 'full') { onlineStatus(''); showModal(tx('Phòng đã đầy (tối đa 12 người).'), 'alert'); }
    else if (d.t === 'busy') { onlineStatus(''); showModal(tx('Ván đang diễn ra — không thể vào giữa chừng.'), 'alert'); }
    else if (d.t === 'close') { showModal(tx('Chủ phòng đã giải tán phòng.'), 'alert', () => onlineExit()); }
    else if (d.t === 'kick') { showModal(tx('Bạn đã bị chủ phòng mời ra khỏi phòng.'), 'alert', () => onlineExit()); }
    else if (d.t === 'start') {
        ONLINE.phase = 'reveal';
        ONLINE.revealedRoles = {};
        currentCaseMeta = d.meta;
        ONLINE.gameId = d.gameId;
        ONLINE.myRole = null;
        ONLINE.pendingReveal = true;
        addOnlineChatClear();
        addOnlineChat(null, tx('Hồ sơ mật đã được phát! Đọc kỹ rồi xác nhận sẵn sàng.'), 'sys');
        stopGameMusic();
        playOnlineCaseIntro();
    }
    else if (d.t === 'role') {
        ONLINE.myRole = d.role; ONLINE.myWord = d.word;
        ONLINE.myIsDefuser = !!d.isDefuser; ONLINE.myPin = d.pin || null;
        if (!ONLINE.pendingReveal) showOnlineReveal();
    }
    else if (d.t === 'phase') applyOnlinePhase(d);
    else if (d.t === 'chat') addOnlineChat(d.from, d.text, d.kind || 'chat');
    else if (d.t === 'desc') { ONLINE.clues[d.id] = d.text; addOnlineChat(d.from, d.text, 'desc'); }
    else if (d.t === 'voteResult') applyVoteResult(d);
    else if (d.t === 'c4Start') { if (!ONLINE.c4) ONLINE.c4 = {}; ONLINE.c4.deadline = d.deadline; ONLINE.c4.started = true; onlineUpdateC4UI(); }
    else if (d.t === 'c4State') { if (!ONLINE.c4) ONLINE.c4 = {}; Object.assign(ONLINE.c4, d); onlineUpdateC4UI(); }
    else if (d.t === 'c4PinOk') { SFX.defuse(); openDefuseWordStep(); }
    else if (d.t === 'c4PinFail') {
        SFX.eliminate(); buzz([120, 50, 120]);
        if (d.attemptsLeft <= 0) {
            closeDefuseModal();
            showModal(tx("Nhập sai mã PIN 3 lần!<br><b style='color:var(--bad)'>Hệ thống tự khóa C4 vĩnh viễn.</b>"), 'alert');
        } else {
            document.getElementById('defuse-error-1').style.display = 'block';
            document.getElementById('defuse-pin-input').select();
            document.getElementById('defuse-pin-attempts').innerText = tx('Số lần thử còn lại: ') + d.attemptsLeft;
        }
    }
    else if (d.t === 'c4Boom') { addOnlineChat(null, tx('HẾT GIỜ! BOM ĐÃ NỔ!'), 'sys'); }
    else if (d.t === 'c4Result') {
        closeDefuseModal();
        stopOnlineC4Timer();
        addOnlineChat(null, d.ok ? tx('Mật mã chính xác — ĐÃ VÔ HIỆU HÓA BOM!') : tx('CẮT NHẦM DÂY... BÙM!'), 'sys');
    }
    else if (d.t === 'undo') {
        if (!ONLINE.isHost && d.players) ONLINE.players = d.players.map((x) => ({ ...x }));
        if (d.removedId) delete ONLINE.revealedRoles[d.removedId];
        if (d.c4 && ONLINE.c4) Object.assign(ONLINE.c4, d.c4);
        ONLINE.elimHistory = ONLINE.elimHistory.slice(0, -1);
        addOnlineChat(null, tx('Chủ phòng đã HOÀN TÁC lần bắt giữ gần nhất!'), 'sys');
        renderOnlineBoard();
        onlineUpdateC4UI();
        awaitHost();
    }
    else if (d.t === 'victory') applyOnlineVictory(d);
    else if (d.t === 'guessAsk') {
        if (document.getElementById('ovr-mascot')) closeModal();
        ONLINE.inputMode = 'guess';
        setInputRow(tx('Nhập MẬT LỆNH của Thám tử để LẬT KÈO...'), tx('LẬT KÈO!'));
        document.getElementById('og-turn-banner').innerHTML = tx("<b style='color:var(--kid)'>BẠN LÀ SIÊU TRỘM BỊ BẮT — ĐOÁN TRÚNG ĐỂ THẮNG NGAY!</b>");
    }
    else if (d.t === 'guessResult') {
        awaitHost();
        addOnlineChat(null, d.ok ? tx('Siêu trộm đoán TRÚNG mật lệnh!') : tx('Siêu trộm đoán SAI!'), 'sys');
    }
    else if (d.t === 'reset') {
        if (!ONLINE.isHost && d.players) ONLINE.players = d.players.map((x) => ({ ...x }));
        ONLINE.phase = 'lobby'; ONLINE.myRole = null; ONLINE.myWord = null;
        ONLINE.myIsDefuser = false; ONLINE.myPin = null;
        ONLINE.c4 = null; stopOnlineC4Timer();
        addOnlineChatClear();
        switchScreen('online-lobby-screen');
        renderLobby();
    }
}

function awaitHost() {
    ONLINE.inputMode = 'off';
    setInputRow(tx('Chờ chủ phòng...'), '', true);
    startOnlineTimer(0);
    document.getElementById('og-board-note').innerText = tx('Chờ chủ phòng mở vòng tiếp theo.');
    renderHostControls([{ label: tx('TIẾP TỤC ĐIỀU TRA'), fn: 'hostContinueAfterResult' }]);
}

function applyOnlinePhase(d) {
    ONLINE.phase = d.phase;
    ONLINE.speakerId = d.speaker ? d.speaker.id : null;
    if (!document.getElementById('online-game-screen').classList.contains('active')) switchScreen('online-game-screen');
    renderCaseIdentity();
    const label = document.getElementById('og-phase-label');
    const banner = document.getElementById('og-turn-banner');
    renderHostControls(null);
    if (d.phase === 'describe') {
        label.innerText = tx('MIÊU TẢ');
        const aliveN = ONLINE.players.filter((p) => p.isAlive).length;
        banner.innerText = tx('VÒNG ') + d.round + tx(' — LƯỢT MIÊU TẢ: ') + d.speaker.name.toUpperCase() + tx(' • CÒN SỐNG: ') + aliveN;
        const isMe = d.speaker.id === ONLINE.myId;
        setInputRow(isMe ? tx('Nhập 1 câu miêu tả Mật lệnh của bạn...') : tx('Đang chờ ') + d.speaker.name + tx(' miêu tả...'), isMe ? tx('GỬI') : '');
        ONLINE.inputMode = isMe ? 'describe' : 'off';
        SFX.tick();
        if (isMe) buzz(60);
    } else if (d.phase === 'discuss') {
        label.innerText = tx('THẢO LUẬN');
        banner.innerText = tx('THẢO LUẬN! AI ĐANG DIỄN SÂU?');
        const canTalk = onlineGetPlayer(ONLINE.myId)?.isAlive;
        setInputRow(canTalk ? tx('Nhập tin nhắn thảo luận...') : tx('Bạn đã bị bắt, chỉ theo dõi'), canTalk ? tx('GỬI') : '');
        ONLINE.inputMode = canTalk ? 'chat' : 'off';
        if (ONLINE.isHost) renderHostControls([{ label: tx('BỎ PHIẾU NGAY'), fn: 'hostVoteNow' }]);
        SFX.click();
    } else if (d.phase === 'vote') {
        label.innerText = tx('BỎ PHIẾU');
        banner.innerText = tx('BỎ PHIẾU BÍ MẬT!');
        ONLINE.inputMode = 'off';
        setInputRow(tx('Chat tạm khóa khi bỏ phiếu.'), '', true);
        ONLINE.voted = false;
        SFX.eliminate();
    }
    renderOnlineBoard();
    startOnlineTimer(d.deadline);
    onlineUpdateC4UI();
}

function setInputRow(placeholder, btnLabel, disabled) {
    const inp = document.getElementById('og-input'), btn = document.getElementById('og-send');
    inp.value = '';
    inp.placeholder = placeholder;
    inp.disabled = !!disabled || !btnLabel;
    btn.disabled = !btnLabel;
    btn.innerText = btnLabel || tx('GỬI');
}

function sendOnlineInput() {
    const inp = document.getElementById('og-input');
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    if (ONLINE.inputMode === 'describe') {
        if (ONLINE.isHost) {
            const sp = ONLINE.players[ONLINE.turnIdx];
            if (sp && sp.id === ONLINE.myId) hostAcceptDescribe(sp, text.slice(0, 160));
        } else if (ONLINE.hostConn) ONLINE.hostConn.send({ t: 'desc', text: text.slice(0, 160) });
        ONLINE.inputMode = 'off';
        setInputRow(tx('Đã gửi. Chờ người tiếp theo...'), '', true);
    } else if (ONLINE.inputMode === 'chat') {
        if (ONLINE.isHost) hostEmit({ t: 'chat', from: ONLINE.myName, text: text.slice(0, 200) });
        else if (ONLINE.hostConn) ONLINE.hostConn.send({ t: 'chat', text: text.slice(0, 200) });
    } else if (ONLINE.inputMode === 'guess') {
        ONLINE.inputMode = 'off';
        setInputRow(tx('Đã gửi đáp án. Kết quả sắp có...'), '', true);
        if (ONLINE.isHost) hostResolveGuess(text.slice(0, 60));
        else if (ONLINE.hostConn) ONLINE.hostConn.send({ t: 'guess', word: text.slice(0, 60) });
    }
}

function sendOnlineVote(target) {
    if (ONLINE.phase !== 'vote' || ONLINE.voted || !onlineGetPlayer(ONLINE.myId)?.isAlive) return;
    ONLINE.voted = true;
    SFX.click();
    addOnlineChat(null, tx('Bạn đã bỏ phiếu (bí mật).'), 'sys');
    renderOnlineBoard();
    if (ONLINE.isHost) { ONLINE.votes.set(ONLINE.myId, target); hostMaybeCloseVote(); }
    else if (ONLINE.hostConn) ONLINE.hostConn.send({ t: 'vote', target });
}

function renderOnlineBoard() {
    const grid = document.getElementById('og-suspect-grid');
    grid.innerHTML = '';
    grid.style.setProperty('--cols', evenCols(ONLINE.players.length));
    const voting = ONLINE.phase === 'vote';
    const canVote = voting && !ONLINE.voted && !!onlineGetPlayer(ONLINE.myId)?.isAlive;
    document.getElementById('online-game-screen').dataset.phase = ONLINE.phase;
    ONLINE.players.forEach((p) => {
        const isSpeaker = ONLINE.phase === 'describe' && ONLINE.speakerId === p.id && p.isAlive;
        const rev = ONLINE.revealedRoles[p.id] || null;
        const effRole = p.role || (rev && rev.role) || null;
        const rp = !p.isAlive ? getRolePresentation(effRole) : null;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `suspect-card${isSpeaker ? ' is-speaking' : ''}${p.isAlive ? '' : ` is-eliminated role-${effRole}`}`;
        if (p.gone && p.isAlive) card.style.filter = 'grayscale(.7) brightness(.8)';
        const pin = document.createElement('span'); pin.className = 'suspect-card__pin';
        const portrait = document.createElement('canvas'); portrait.className = 'pixel-canvas suspect-card__portrait';
        const name = document.createElement('span'); name.className = 'suspect-card__name';
        name.innerText = p.id === ONLINE.myId ? p.name + tx(' (bạn)') : p.name + (p.gone && p.isAlive ? ' ⚠' : '');
        const clue = document.createElement('span'); clue.className = 'suspect-card__clue';
        clue.textContent = ONLINE.clues[p.id] || '';
        const roleReveal = document.createElement('span'); roleReveal.className = 'suspect-card__role-reveal';
        const status = document.createElement('span'); status.className = 'suspect-card__status';
        if (p.isAlive) {
            roleReveal.innerText = tx('DANH TÍNH CHƯA RÕ');
            if (isSpeaker) status.innerText = tx('ĐANG MIÊU TẢ');
            else if (canVote) status.innerText = tx('CHẠM ĐỂ BỎ PHIẾU');
            else if (voting && ONLINE.voted && p.id === ONLINE.myId) status.innerText = tx('BẠN ĐÃ BỎ PHIẾU');
            else status.innerText = tx('ĐANG ĐIỀU TRA');
            card.disabled = !canVote;
            card.onclick = () => showModal(`<div style="text-align:center">${tx('Bỏ phiếu bắt giữ')} <b style="color:var(--gold)">${esc(p.name)}</b>?</div>`, 'confirm', () => sendOnlineVote(p.id));
        } else {
            roleReveal.innerText = rp.label;
            status.innerText = (p.isDefuser || (rev && rev.isDefuser)) ? tx('CHUYÊN GIA GỠ BOM ĐÃ HY SINH') : tx('HỒ SƠ ĐÃ ĐÓNG');
            card.disabled = true;
        }
        card.append(pin, portrait, name, clue, roleReveal, status);
        grid.appendChild(card);
        const revealedSprite = effRole === 'Dan' ? spriteDetective : effRole === 'GianDiep' ? spriteSpy : spriteKid;
        drawPixelArt(portrait, p.isAlive ? spriteSuspect : revealedSprite, 4);
    });
    renderOnlineSurvivors();
    const note = document.getElementById('og-board-note');
    if (voting) note.innerText = tx('BỎ PHIẾU BÍ MẬT — chạm hồ sơ để bắt giữ, hoặc BỎ QUA.');
    else if (ONLINE.phase === 'describe') note.innerText = tx('Lượt miêu tả đang diễn ra — theo dõi trên bộ đàm.');
    else if (ONLINE.phase === 'discuss') note.innerText = tx('Thảo luận qua bộ đàm. Hết giờ sẽ bỏ phiếu.');
    else note.innerText = tx('Chờ chủ phòng mở vòng tiếp theo.');
    document.getElementById('og-vote-extra').style.display = canVote ? 'block' : 'none';
}

function renderOnlineSurvivors() {
    const container = document.getElementById('og-survivors');
    container.innerHTML = '';
    let counter = 0;
    ONLINE.players.forEach((p) => {
        if (!p.isAlive) return;
        const cv = document.createElement('canvas');
        cv.className = 'pixel-canvas anim-wave';
        cv.style.animationDelay = (counter * 0.15) + 's';
        container.appendChild(cv);
        drawPixelArt(cv, spriteSuspect, 4);
        counter++;
    });
    if (counter === 0) container.innerHTML = tx('<p style="color:var(--muted);">Không còn ai sống sót...</p>');
}

function applyVoteResult(d) {
    ONLINE.phase = 'reveal-result';
    document.getElementById('og-phase-label').innerText = tx('KẾT QUẢ');
    if (!ONLINE.isHost && d.players) ONLINE.players = d.players.map((x) => ({ ...x }));
    if (d.c4 && ONLINE.c4) Object.assign(ONLINE.c4, d.c4);
    if (d.eliminatedId && d.eliminatedRole) ONLINE.revealedRoles[d.eliminatedId] = { role: d.eliminatedRole, isDefuser: !!d.eliminatedIsDefuser };
    const aliveN = ONLINE.players.filter((p) => p.isAlive).length;
    const tallyText = Object.entries(d.tally).map(([id, c]) => {
        const p = onlineGetPlayer(id);
        return (p ? p.name : '???') + ': ' + c;
    }).join(' • ') || tx('Tất cả BỎ QUA');
    renderOnlineBoard();
    if (d.eliminatedId) {
        SFX.eliminate();
        buzz([70, 40, 70]);
        const rp = getRolePresentation(d.eliminatedRole);
        addOnlineChat(null, tx('Kết quả phiếu: ') + tallyText, 'sys');
        addOnlineChat(null, d.eliminatedName + tx(' bị bắt giữ! Thân phận: ') + rp.label, 'sys');
        document.getElementById('og-turn-banner').innerHTML = esc(d.eliminatedName) + tx(' BỊ BẮT GIỮ — <b style="color:') + rp.color + '">' + rp.label + tx('</b> • CÒN SỐNG: ') + aliveN;
        const sprite = d.eliminatedRole === 'Dan' ? spriteDetective : d.eliminatedRole === 'GianDiep' ? spriteSpy : spriteKid;
        showModal(tx('<div style="text-align:center;"><canvas id="ovr-mascot" class="pixel-canvas"></canvas><p style="font-size:22px; margin:10px 0 0;">Nghi phạm <b style="color:#fff">') + esc(d.eliminatedName) + tx('</b> đã bị khống chế!<br>Thân phận: <b style="color:') + rp.color + '; font-size:26px;">' + rp.label + '</b></p></div>', 'alert');
        drawPixelArt('ovr-mascot', sprite, 9);
        const result = document.getElementById('ovr-mascot');
        setTimeout(() => { if (result?.isConnected) closeModal(); }, 2600);
    } else {
        addOnlineChat(null, tx('Kết quả phiếu: ') + tallyText + tx(' — Không ai bị bắt!'), 'sys');
        document.getElementById('og-turn-banner').innerText = tx('KHÔNG AI BỊ BẮT GIỮ (phiếu hòa / BỎ QUA) • CÒN SỐNG: ') + aliveN;
    }
    awaitHost();
    if (d.guessUntil) {
        setInputRow(tx('Siêu trộm đang đoán mật lệnh...'), '', true);
        document.getElementById('og-board-note').innerText = tx('Siêu trộm đang đoán mật lệnh...');
        startOnlineTimer(d.guessUntil);
        renderHostControls(null);
    } else if (ONLINE.isHost && ONLINE.lastElim) renderHostControls([
        { label: tx('TIẾP TỤC ĐIỀU TRA'), fn: 'hostContinueAfterResult' },
        { label: tx('HOÀN TÁC BẮT GIỮ'), fn: 'hostUndoElimination' }
    ]);
    onlineUpdateC4UI();
}

function renderHostControls(buttons) {
    const box = document.getElementById('og-host-controls');
    box.innerHTML = '';
    if (!ONLINE.isHost) {
        if (buttons) { const p = document.createElement('p'); p.style.cssText = 'color:var(--muted); text-align:center; width:100%;'; p.innerText = tx('Chờ chủ phòng điều khiển...'); box.appendChild(p); }
        return;
    }
    (buttons || []).forEach((b, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = i ? 'nes-btn' : 'nes-btn is-warning';
        btn.style.flex = '1';
        btn.innerText = b.label;
        btn.onclick = () => { SFX.click(); window[b.fn](); };
        box.appendChild(btn);
    });
}

function startOnlineTimer(deadline) {
    ONLINE.deadline = deadline;
    clearInterval(ONLINE.timerInt);
    const fill = document.getElementById('og-timer-fill');
    const total = Math.max(deadline - hostNow(), 1);
    const tick = () => {
        const left = Math.max(deadline - hostNow(), 0);
        fill.style.width = (left / total * 100) + '%';
        fill.className = left > 0 && left < 10000 ? 'warn' : '';
        if (left === 0) clearInterval(ONLINE.timerInt);
    };
    tick();
    ONLINE.timerInt = setInterval(tick, 250);
}

function addOnlineChatClear() { ONLINE.clues = {}; document.getElementById('og-chat-box').innerHTML = ''; }
function addOnlineChat(from, text, kind) {
    const box = document.getElementById('og-chat-box');
    const div = document.createElement('div');
    div.className = 'og-msg' + (kind === 'desc' ? ' kind-desc' : kind === 'sys' ? ' kind-sys' : '');
    if (from) {
        const b = document.createElement('b');
        b.textContent = from + ': ';
        div.appendChild(b);
    }
    div.appendChild(document.createTextNode(text));
    box.appendChild(div);
    while (box.children.length > 120) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
}

function applyOnlineVictory(d) {
    recordRun('online', ONLINE.gameId);
    ONLINE.phase = 'victory';
    clearInterval(ONLINE.timerInt);
    stopOnlineC4Timer();
    closeDefuseModal();
    document.getElementById('bomb-container').style.display = 'none';
    const map = {
        Dan: [tx('THÁM TỬ CHIẾN THẮNG'), 'var(--dan)', 'dan'],
        GianDiep: [tx('TỔ CHỨC ÁO ĐEN CHIẾN THẮNG'), 'var(--spy)', 'spy'],
        SieuTromSurvive: [tx('SIÊU TRỘM CHIẾN THẮNG'), 'var(--kid)', 'kid'],
        SieuTromLatKeo: [tx('SIÊU TRỘM LẬT KÈO THẮNG'), 'var(--kid)', 'kid'],
        CoWin: [tx('THẾ LỰC NGẦM CÙNG CHIẾN THẮNG'), 'var(--spy)', 'spykid'],
        TimeOut: [tx('ÁO ĐEN THẮNG — BOM ĐÃ NỔ'), 'var(--bad)', 'spy'],
        DefusalFail: [tx('ÁO ĐEN THẮNG — CẮT SAI DÂY'), 'var(--bad)', 'spy'],
        DefusalWin: [tx('ĐÃ GỠ BOM THÀNH CÔNG!'), 'var(--ok)', 'dan']
    };
    const info = map[d.winner] || [tx('KẾT THÚC CHUYÊN ÁN'), '#ffffff', 'dan'];
    switchScreen('online-victory-screen');
    renderCaseIdentity();
    SFX.victory();
    buzz([90, 60, 90, 60, 180]);
    document.getElementById('ov-faction').innerHTML = '<b style="color:' + info[1] + '">' + info[0] + '</b>';
    const mascots = document.getElementById('ov-mascots');
    mascots.innerHTML = '';
    const mset = info[2] === 'spykid' ? ['spy', 'kid'] : [info[2]];
    mset.forEach((m, i) => {
        const cv = document.createElement('canvas');
        cv.id = 'ov-mascot-' + i;
        cv.className = 'pixel-canvas anim-wave ' + (m === 'dan' ? 'glow-detective' : m === 'spy' ? 'glow-spy' : 'glow-kid');
        cv.style.animationDelay = (i * 0.15) + 's';
        mascots.appendChild(cv);
        drawPixelArt(cv, m === 'dan' ? spriteDetective : m === 'spy' ? spriteSpy : spriteKid, 6);
    });
    document.getElementById('ov-word-civ').innerText = d.words.civ || '???';
    document.getElementById('ov-word-spy').innerText = d.words.spy || '???';
    const roles = document.getElementById('ov-roles');
    roles.innerHTML = '';
    d.roles.forEach((r) => {
        const rp = getRolePresentation(r.role);
        const row = document.createElement('div');
        row.className = 'rule-point-row';
        const s = document.createElement('span');
        s.textContent = r.name + (r.isAlive ? '' : tx(' (đã bị bắt)'));
        const b = document.createElement('b');
        b.textContent = rp.label;
        b.style.color = rp.color;
        row.append(s, b);
        roles.appendChild(row);
    });
    const histList = Array.isArray(d.history) ? d.history : ONLINE.elimHistory;
    const hist = document.getElementById('ov-history');
    hist.innerHTML = histList.length
        ? tx('<p style="color:var(--gold); margin:0 0 8px;">DIỄN BIẾN BẮT GIỮ</p>') + histList.map((h, i) => {
            const rp = getRolePresentation(h.role);
            return '<div>' + (i + 1) + '. ' + esc(h.name) + ' — <b style="color:' + rp.color + ';">' + rp.label + '</b></div>';
        }).join('')
        : tx('<p style="margin:0;">Chưa có nghi phạm nào bị bắt giữ.</p>');
    const pts = document.getElementById('ov-points');
    pts.innerHTML = tx('<p style="color:var(--gold); margin:0 0 8px;">BẢNG ĐIỂM PHÒNG</p>');
    const total = (p) => d.totals?.[p.id] ?? d.points[p.id] ?? 0;
    [...ONLINE.players].sort((p, q) => total(q) - total(p)).forEach((p) => {
        const row = document.createElement('div');
        row.className = 'rule-point-row';
        const s = document.createElement('span');
        s.textContent = p.name;
        const b = document.createElement('b');
        b.textContent = (d.points[p.id] ? '+' + d.points[p.id] + ' = ' : '') + total(p) + tx('đ');
        b.style.color = 'var(--gold)';
        row.append(s, b);
        pts.appendChild(row);
    });
    document.getElementById('ov-again').style.display = ONLINE.isHost ? 'inline-block' : 'none';
}

function openOnlineDefuse() {
    if (!ONLINE.c4 || ONLINE.c4.done || !ONLINE.c4.unlocked || ONLINE.c4.permLocked || ONLINE.c4.attempts <= 0 || !ONLINE.myIsDefuser) {
        const reason = !ONLINE.c4 || ONLINE.c4.done ? tx('Bom không thể gỡ lúc này.')
            : ONLINE.c4.permLocked ? tx('C4 đã bị khóa vĩnh viễn.')
            : !ONLINE.c4.unlocked ? tx('Chưa có lần bắt giữ nào. C4 vẫn đang khóa.')
            : tx('Chỉ Chuyên gia giữ PIN mới gỡ được bom.');
        showModal('<div style=\'text-align:center\'>' + reason + '</div>', 'alert');
        return;
    }
    document.getElementById('defuse-step-1').style.display = 'block';
    document.getElementById('defuse-step-2').style.display = 'none';
    document.getElementById('defuse-pin-input').value = '';
    document.getElementById('defuse-error-1').style.display = 'none';
    document.getElementById('defuse-error-2').style.display = 'none';
    document.getElementById('defuse-pin-attempts').innerText = tx('Số lần thử còn lại: ') + ONLINE.c4.attempts;
    document.getElementById('defuse-modal-overlay').showModal();
}

function onlineSendDefusePin() {
    const pin = document.getElementById('defuse-pin-input').value.trim();
    if (!pin) return;
    if (ONLINE.isHost) hostValidateDefusePin(ONLINE.myId, pin);
    else if (ONLINE.hostConn) ONLINE.hostConn.send({ t: 'defusePin', pin });
}

function onlineSendDefuseWord() {
    const word = document.getElementById('defuse-word-input').value.trim();
    document.getElementById('defuse-error-2').style.display = 'none';
    if (!word) {
        SFX.eliminate();
        document.getElementById('defuse-error-2').style.display = 'block';
        return;
    }
    closeDefuseModal();
    if (ONLINE.isHost) hostResolveDefuseWord(word.slice(0, 60));
    else if (ONLINE.hostConn) ONLINE.hostConn.send({ t: 'defuseWord', word: word.slice(0, 60) });
}

function onlineUpdateC4UI() {
    const box = document.getElementById('bomb-container');
    const gameActive = document.getElementById('online-game-screen').classList.contains('active');
    if (!ONLINE.c4 || !ONLINE.c4.started || ONLINE.c4.done || ONLINE.phase === 'victory' || ONLINE.phase === 'lobby' || !gameActive) {
        box.style.display = 'none';
        stopOnlineC4Timer();
        return;
    }
    box.style.display = 'flex';
    const btn = document.getElementById('btn-defuse');
    const status = document.getElementById('c4-status');
    const me = onlineGetPlayer(ONLINE.myId);
    const iAmDefuser = !!(ONLINE.myIsDefuser && me && me.isAlive);
    if (ONLINE.c4.permLocked) {
        btn.disabled = true; btn.innerText = tx('C4 VÔ HIỆU');
        status.innerText = tx('C4 ĐÃ BỊ KHÓA VĨNH VIỄN');
    } else if (!ONLINE.c4.unlocked) {
        btn.disabled = true; btn.innerText = tx('ĐANG KHÓA');
        status.innerText = tx('C4 MỞ SAU LẦN BẮT GIỮ ĐẦU TIÊN');
    } else if (iAmDefuser) {
        btn.disabled = false; btn.innerText = tx('GỠ BOM');
        status.innerText = tx('BẠN GIỮ PIN — GỠ NGAY KẺO NỔ!');
    } else {
        btn.disabled = true; btn.innerText = tx('ĐANG KHÓA');
        status.innerText = tx('C4 ĐÃ MỞ — CHUYÊN GIA HÃY HÀNH ĐỘNG');
    }
    clearInterval(ONLINE.c4TimerInt);
    const tick = () => {
        if (!ONLINE.c4 || !ONLINE.c4.deadline) return;
        const left = Math.max(ONLINE.c4.deadline - hostNow(), 0);
        const m = Math.floor(left / 60000).toString().padStart(2, '0');
        const s = Math.floor(left / 1000 % 60).toString().padStart(2, '0');
        document.getElementById('timer-text').innerText = m + ':' + s;
        document.getElementById('bomb-timer').className = left > 0 && left <= 10000 ? 'bomb-warning' : '';
    };
    tick();
    ONLINE.c4TimerInt = setInterval(tick, 250);
}

function stopOnlineC4Timer() { clearInterval(ONLINE.c4TimerInt); ONLINE.c4TimerInt = null; }

function showMyOnlineRole() {
    const w = ONLINE.myRole === 'SieuTrom' ? tx('??? (Siêu trộm)') : ONLINE.myWord;
    let html = tx('Mật lệnh của bạn:<br><b style="color:var(--gold); font-size:30px;">') + esc(w) + '</b>';
    if (ONLINE.myRole === 'SieuTrom') html += tx('<br><span style="color:var(--kid);">Bạn là SIÊU TRỘM — bịa đi!</span>');
    if (ONLINE.myIsDefuser) html += tx('<br>Mã PIN gỡ bom: <b style="color:var(--bad);">[') + esc(ONLINE.myPin) + ']</b>';
    showModal('<div style="text-align:center;">' + html + '</div>', 'alert');
}

function hostUndoElimination() {
    if (!ONLINE.lastElim) return;
    const removedId = ONLINE.lastElim.id;
    const p = onlineGetPlayer(removedId);
    if (p) p.isAlive = true;
    if (ONLINE.c4 && ONLINE.lastElim.c4) Object.assign(ONLINE.c4, ONLINE.lastElim.c4);
    ONLINE.lastElim = null;
    ONLINE.lastEvent = null;
    hostEmit({ t: 'undo', removedId, players: onlinePublic(), c4: ONLINE.c4 ? { unlocked: ONLINE.c4.unlocked, permLocked: ONLINE.c4.permLocked, attempts: ONLINE.c4.attempts } : null });
}
