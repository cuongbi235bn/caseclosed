// Active roles stay in this tab. Never restore a secret face-up.
const CASE_SLOT = 'cc_case_in_progress_v1';
let caseRunId = '', caseDeadline = 0;
function readProgress(storage, key) {
    try { return JSON.parse(window[storage].getItem(key)); } catch { return null; }
}
function saveProgress(storage, key, data) {
    try {
        if (data === null) window[storage].removeItem(key);
        else window[storage].setItem(key, JSON.stringify(data));
        return true;
    } catch { return false; }
}

function refreshResume() {
    const save = readProgress('sessionStorage', CASE_SLOT);
    document.getElementById('resume-case').hidden = !save;
    document.getElementById('home-resume').hidden = !save;
}
document.addEventListener('DOMContentLoaded', refreshResume);

function saveCase(phase) {
    const state = { phase, caseRunId, caseDeadline, currentSessionId, players, unassignedRoles,
        currentPlayerIndex, currentSpeakerIndex, pillPickCounter, pendingGameConfig, currentCaseMeta,
        civilianWordToGuess, spyWordToGuess, totalSeconds, defuserPinCode, c4Unlocked,
        c4PermanentlyLocked, defuseAttemptUsed, defusePinAttemptsLeft, lastElimination,
        roundHistory, currentWinner };
    saveProgress('sessionStorage', CASE_SLOT, state);
    refreshResume();
}

function discardCase() {
    saveProgress('sessionStorage', CASE_SLOT, null);
    refreshResume();
}

function resumeCase() {
    const data = readProgress('sessionStorage', CASE_SLOT);
    const team = data && readSessions()[data.currentSessionId];
    if (!team || !data.players?.length || !data.pendingGameConfig ||
        JSON.stringify(team.players) !== JSON.stringify(data.players.map(p => p.id))) {
        discardCase();
        showModal(tx('Đội hình đã thay đổi hoặc bị xóa. Hãy mở đội hình đã lưu để chơi ván mới.'));
        return;
    }
    stopGameMusic();
    stopTimer();
    ({ caseRunId, caseDeadline, currentSessionId, players, unassignedRoles, currentPlayerIndex,
        currentSpeakerIndex, pillPickCounter, pendingGameConfig, currentCaseMeta,
        civilianWordToGuess, spyWordToGuess, totalSeconds, defuserPinCode, c4Unlocked,
        c4PermanentlyLocked, defuseAttemptUsed, defusePinAttemptsLeft, lastElimination,
        roundHistory, currentWinner } = data);
    globalScores = Object.assign(Object.create(null), team.scores);
    playerNamesInput = team.players;
    playedHistory = team.history;
    currentScoreSettings = { ...DEFAULT_SCORE_SETTINGS, ...team.scoreSettings };
    roundPoints = {};
    isReviewMode = false;
    isDefuserMode = pendingGameConfig.defuserEnabled;
    document.getElementById('input-spies').value = pendingGameConfig.spies;
    document.getElementById('input-kids').value = pendingGameConfig.kids;
    document.getElementById('cb-defuser').checked = isDefuserMode;
    document.getElementById('input-timer').value = pendingGameConfig.timerMinutes || 5;
    updateC4Settings();
    updateNameList();
    resetCustomPairSettings();
    renderCaseIdentity();
    if (currentWinner) return showVictoryScreen();
    if (data.phase === 'deal') {
        renderPills();
        showHandoffScreen();
        return;
    }
    if (caseDeadline && Date.now() >= caseDeadline) return triggerTimeOut();
    goToVoteScreen();
    if (data.phase === 'guess' || data.phase === 'result') {
        renderArrest(lastElimination.playerIndex, data.phase === 'guess');
        saveCase(data.phase);
    }
}

const RECORD_SLOT = 'cc_records_v1';
function getRecords() {
    const data = readProgress('localStorage', RECORD_SLOT);
    return Array.isArray(data?.recent) ? data :
        { offline: 0, online: 0, recent: [] };
}
function recordRun(kind, key) {
    const book = getRecords();
    if (!key || book.recent.includes(key)) return;
    book.recent = [key, ...book.recent.slice(0, 31)];
    book[kind]++;
    saveProgress('localStorage', RECORD_SLOT, book);
}

function showRecords() {
    const book = getRecords();
    const stats = [[tx('Ván offline'), book.offline], ['Online', book.online]];
    const awards = [
        [tx('Khép hồ sơ'), tx('Hoàn thành 1 ván offline'), book.offline > 0],
        [tx('Đường dây nóng'), tx('Hoàn thành 1 ván online'), book.online > 0]
    ];
    showModal(`<section class="record-book"><h3>${tx("THÀNH TÍCH")}</h3>
        <dl>${stats.map(([name, value]) => '<div><dt>' + name + '</dt><dd>' + value + '</dd></div>').join('')}</dl>
        ${awards.map(([name, goal, got]) => '<p class="award' + (got ? ' earned' : '') + '">' +
            (got ? '★ ' : '☆ ') + name + '<small>' + goal + '</small></p>').join('')}
        <small>${tx("Lưu trên thiết bị này · Tính từ khi cập nhật")}</small></section>`);
}
