// A seat belongs to a random per-tab ticket, independently of the current PeerJS connection.
const ROOM_SLOT = 'cc_room_session_v1';
const notice = document.getElementById('reconnect-notice');
let roomTicket = null, roomLog = [], roomRetry = 0, roomWatch = 0, failures = 0;

function newRoomToken() {
    return Array.from(crypto.getRandomValues(new Uint8Array(24)), n => n.toString(16).padStart(2, '0')).join('');
}
function roomConnected() {
    clearTimeout(roomRetry);
    clearTimeout(roomWatch);
    roomRetry = roomWatch = failures = 0;
    notice.hidden = true;
}
function resetRoomRecovery() {
    roomConnected();
    roomTicket = null;
    roomLog = [];
    ONLINE.clockOffset = 0;
    const url = new URL(location.href);
    if (url.searchParams.has('p')) {
        url.searchParams.delete('p');
        try { history.replaceState(history.state, '', url); } catch {}
    }
    saveProgress('sessionStorage', ROOM_SLOT, null);
}
function watchConnection() {
    clearTimeout(roomWatch);
    roomWatch = setTimeout(scheduleRoomRetry, 12000);
}
function scheduleRoomRetry() {
    clearTimeout(roomWatch);
    if (roomRetry) return;
    if (!roomTicket) {
        onlineStatus(tx('Chưa kết nối được. Hãy kiểm tra mạng và thử lại.'));
        return;
    }
    notice.hidden = false;
    notice.querySelector('span').textContent = navigator.onLine
        ? tx('Đang nối lại phòng ') + roomTicket.code + '…' : tx('Mất mạng · Đang giữ chỗ');
    if (navigator.onLine) roomRetry = setTimeout(retryRoomNow, Math.min(12000, 900 * 2 ** Math.min(4, failures++)));
}
function retryRoomNow() {
    clearTimeout(roomRetry);
    roomRetry = 0;
    if (!roomTicket) return;
    if (!navigator.onLine) return scheduleRoomRetry();
    document.getElementById('online-name').value = roomTicket.name;
    document.getElementById('online-code').value = roomTicket.code;
    if (roomTicket.host) {
        const peer = ONLINE.peer;
        if (peer?.roomStarted && !peer.destroyed) {
            if (!peer.disconnected) return roomConnected();
            watchConnection();
            try { peer.reconnect(); } catch { scheduleRoomRetry(); }
        } else {
            watchConnection();
            hostCreateRoom(roomTicket);
        }
    } else clientJoinRoom(roomTicket);
}
function publishSeats() {
    hostEmit({ t:'lobby', players:onlinePublic() });
}

function saveHostRoom() {
    if (!ONLINE.isHost || !ONLINE.peer?.roomStarted) return;
    const { code, myName, players, phase, round, turnIdx, openIdx, descCount, votes, discussMs,
        civilianWord, spyWord, wordHistory, guesserId, guessUntil, gameId, lastElim,
        c4, revealedRoles, elimHistory, lastEvent, revealUntil, clues } = ONLINE;
    const fields = ['lobby-spies','lobby-kids','lobby-c4-min','lobby-discuss'];
    const options = Object.fromEntries(fields.map(id => [id, document.getElementById(id).value]));
    roomTicket = {
        host:true, code, name:myName, meta:currentCaseMeta, log:roomLog, options,
        enableC4:document.getElementById('lobby-c4').checked,
        state:{ players, phase, round, turnIdx, openIdx, descCount, votes:[...votes], discussMs,
            civilianWord, spyWord, wordHistory, guesserId, guessUntil, gameId, lastElim,
            c4, revealedRoles, elimHistory, lastEvent, revealUntil, clues }
    };
    saveProgress('sessionStorage', ROOM_SLOT, roomTicket);
}

// Only public information and the reconnecting player's own role leave the host.
function seatSnapshot(player) {
    const c = ONLINE.c4;
    return {
        t:'resumed', sentAt:Date.now(), you:player.id, meta:currentCaseMeta, gameId:ONLINE.gameId,
        players:onlinePublic(), phase:ONLINE.phase, event:ONLINE.lastEvent, log:roomLog,
        revealedRoles:ONLINE.revealedRoles, clues:ONLINE.clues, voted:ONLINE.votes.has(player.id),
        guessing:ONLINE.guesserId === player.id, ready:player.ready,
        role:knownRole(player), word:player.word, isDefuser:!!player.isDefuser,
        pin:player.isDefuser ? c?.pin : null,
        c4:c && { started:c.started, deadline:c.deadline, done:c.done, attempts:c.attempts,
            unlocked:c.unlocked, permLocked:c.permLocked }
    };
}
function reconnectSeat(conn, token) {
    const player = token && ONLINE.players.find(p => p.token && p.token === token);
    if (!player || conn.seat) return conn.send({t:'expired'});
    const previous = ONLINE.conns.get(player.id);
    conn.seat = player.id;
    ONLINE.conns.set(player.id, conn);
    previous?.close();
    player.gone = false;
    conn.send(seatSnapshot(player));
    publishSeats();
}
function applyRejoin(d) {
    roomConnected();
    requestWakeLock();
    if (ONLINE.pendingReveal) {
        clearTimeout(caseIntroTimer);
        ONLINE.pendingReveal = false;
        document.getElementById('case-intro-screen').classList.remove('active');
    }
    if (!ONLINE.isHost) {
        ONLINE.players = d.players;
        ONLINE.c4 = d.c4;
        ONLINE.revealedRoles = d.revealedRoles;
    }
    currentCaseMeta = d.meta;
    Object.assign(ONLINE, {myId:d.you, gameId:d.gameId, phase:d.phase, myRole:d.role,
        myWord:d.word, myIsDefuser:d.isDefuser, myPin:d.pin});
    onlineStatus('');
    if (d.phase === 'lobby') {
        switchScreen('online-lobby-screen');
        renderLobby();
        return;
    }
    stopGameMusic();
    renderCaseIdentity();
    addOnlineChatClear();
    for (const item of d.log) clientOnData(item);
    Object.assign(ONLINE.clues, d.clues); // nhật ký chỉ giữ 80 tin gần nhất
    if (d.phase === 'reveal') {
        showOnlineReveal();
        if (d.ready) showReadyWait();
        return;
    }
    if (d.phase === 'victory') return applyOnlineVictory(d.event);
    switchScreen('online-game-screen');
    if (d.phase === 'reveal-result') {
        if (d.event?.t === 'voteResult') applyVoteResult({...d.event, c4:d.c4, players:d.players});
        else awaitHost();
        if (d.guessing) clientOnData({t:'guessAsk'});
    } else {
        applyOnlinePhase(d.event);
        ONLINE.voted = d.voted;
    }
    renderOnlineBoard();
    onlineUpdateC4UI();
}
function restoreHost(ticket) {
    currentCaseMeta = ticket.meta;
    roomLog = ticket.log;
    Object.assign(ONLINE, ticket.state, { votes:new Map(ticket.state.votes) });
    for (const player of ONLINE.players) player.gone = player.id !== ONLINE.myId;
    for (const [id, value] of Object.entries(ticket.options)) document.getElementById(id).value = value;
    const checkbox = document.getElementById('lobby-c4');
    checkbox.checked = ticket.enableC4;
    checkbox.onchange();
    applyRejoin(seatSnapshot(onlineGetPlayer(ONLINE.myId)));
    const delay = end => Math.max(0, end - Date.now());
    if (ONLINE.phase === 'victory' || ONLINE.phase === 'lobby') return;
    if (ONLINE.c4?.started && !ONLINE.c4.done) ONLINE.c4BoomTimer = setTimeout(hostC4TimeUp, delay(ONLINE.c4.deadline));
    const next = {describe:hostSkipTurn, discuss:hostOpenVote, vote:hostTallyVotes}[ONLINE.phase];
    if (next) hostLater(delay(ONLINE.lastEvent.deadline), next);
    if (ONLINE.phase === 'reveal') hostLater(delay(ONLINE.revealUntil), () => {
        if (ONLINE.phase === 'reveal') hostBeginDescribe();
    });
    if (ONLINE.guesserId) ONLINE.guessTimer = setTimeout(() => hostResolveGuess(''), delay(ONLINE.guessUntil));
}

window.addEventListener('pagehide', saveHostRoom);
window.addEventListener('offline', () => { if (roomTicket) scheduleRoomRetry(); });
window.addEventListener('online', () => { if (!notice.hidden) retryRoomNow(); });
document.addEventListener('DOMContentLoaded', () => {
    const saved = readProgress('sessionStorage', ROOM_SLOT);
    const invite = new URLSearchParams(location.search).get('p');
    if (!saved || typeof Peer === 'undefined' || (invite && invite.toUpperCase() !== saved.code)) return;
    roomTicket = saved;
    switchScreen('online-menu-screen');
    notice.hidden = false;
    notice.querySelector('span').textContent = tx('Đang nối lại phòng ') + saved.code + '…';
    retryRoomNow();
});
