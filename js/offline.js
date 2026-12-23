/* --- 7. START GAME --- */
function startGame() {
    if (!document.getElementById('setup-screen').classList.contains('active')) return;
    if (setupError()) { updateRoleCount(); return; }
    const numSpies = document.getElementById('input-spies').valueAsNumber;
    const numKids = document.getElementById('input-kids').valueAsNumber;

    const customEnabled = document.getElementById('cb-custom-pair').checked;
    let customPair = null;
    if (customEnabled) {
        const wordA = document.getElementById('custom-word-a').value.trim().replace(/\s+/g, ' ');
        const wordB = document.getElementById('custom-word-b').value.trim().replace(/\s+/g, ' ');
        if (!wordA || !wordB) {
            showModal(tx("<div style='text-align:center'>Hãy nhập đủ hai từ cho cặp tùy chỉnh.</div>"), "alert");
            return;
        }
        if (normalizeWordKey(wordA) === normalizeWordKey(wordB)) {
            showModal(tx("<div style='text-align:center'>Hai từ tùy chỉnh phải khác nhau.</div>"), "alert");
            return;
        }
        customPair = { a: wordA, b: wordB, id: customPairId(wordA, wordB) };
    }

    createCaseMeta();
    const defuserEnabled = document.getElementById('cb-defuser').checked;
    const configuredMinutes = document.getElementById('input-timer').valueAsNumber;
    pendingGameConfig = {
        spies: numSpies,
        kids: numKids,
        civilians: playerNamesInput.length - numSpies - numKids,
        timerMinutes: defuserEnabled ? configuredMinutes : 0,
        defuserEnabled,
        customPair
    };
    renderGameSummary();
    switchScreen('game-summary-screen');
}

function renderGameSummary() {
    const config = pendingGameConfig;
    renderCaseIdentity();
    document.getElementById('summary-players').textContent = playerNamesInput.join(' · ');
    const poolSize = config.defuserEnabled ? c4WordDatabase.length : rawWordDatabase.length;
    const details = [
        [tx('Thám tử'), config.civilians],
        [tx('Áo đen'), config.spies],
        [tx('Siêu trộm'), config.kids],
        [tx('Chế độ C4'), config.defuserEnabled ? config.timerMinutes + tx(' phút') : tx('Tắt')],
        [tx('Mật lệnh'), config.customPair ? tx('Cặp tùy chỉnh') : (isEnglish ? poolSize + ' pairs' : 'Kho ' + poolSize + ' cặp từ')]
    ];
    document.getElementById('game-summary-details').innerHTML = details.map(([label, value]) =>
        '<dt>' + label + '</dt><dd>' + value + '</dd>').join('');
}

function beginRoleDistribution(replace = false) {
    if (readProgress('sessionStorage', CASE_SLOT) && !replace) {
        showModal(tx('Bắt đầu chuyên án mới sẽ thay thế ván dở. Tiếp tục?'), 'confirm', () => beginRoleDistribution(true));
        return;
    }
    caseRunId = 'case-' + Date.now();
    caseDeadline = 0;
    if (!document.getElementById('game-summary-screen').classList.contains('active')) return;
    const config = pendingGameConfig;
    stopGameMusic();
    clearInterval(timerInterval);
    isDefuserMode = config.defuserEnabled;
    defuserPinCode = "";

    generateWordsAndRoles(config.civilians, config.spies, config.kids, config.customPair);

    players = playerNamesInput.map(n => { return {id: n, isAlive: true, role: null, word: null, isDefuser: false}; });

    currentPlayerIndex = Math.floor(Math.random() * players.length);
    pillPickCounter = 0;
    isReviewMode = false; roundPoints = {}; currentWinner = null; lastElimination = null; roundHistory = [];

    totalSeconds = isDefuserMode ? config.timerMinutes * 60 : 0;
    isTimerActive = false;
    c4Unlocked = false;
    c4PermanentlyLocked = false;
    defuseAttemptUsed = false;
    document.getElementById('bomb-container').style.display = 'none';
    document.getElementById('c4-status').innerText = '';

    // Reset UI Gỡ bom
    document.getElementById('defuse-step-1').style.display = 'block';
    document.getElementById('defuse-step-2').style.display = 'none';
    document.getElementById('defuse-pin-input').value = "";
    document.getElementById('defuse-word-input').value = "";
    document.getElementById('defuse-error-1').style.display = 'none';
    document.getElementById('defuse-error-2').style.display = 'none';
    defusePinAttemptsLeft = 3;
    document.getElementById('defuse-pin-attempts').innerText = tx('Số lần thử còn lại: 3');

    saveCase('deal');
    renderPills(); playCaseIntro();
}

function updateC4Settings() {
    const enabled = document.getElementById('cb-defuser').checked;
    const input = document.getElementById('input-timer');
    const panel = document.getElementById('c4-timer-setting');
    input.disabled = !enabled;
    panel.hidden = !enabled;
    updateRoleCount();

}

function updateCustomPairSettings() {
    const enabled = document.getElementById('cb-custom-pair').checked;
    const panel = document.getElementById('custom-pair-setting');
    panel.style.display = enabled ? 'block' : 'none';
    panel.querySelectorAll('input').forEach((input) => { input.disabled = !enabled; });
}

function resetCustomPairSettings() {
    const checkbox = document.getElementById('cb-custom-pair');
    if (!checkbox) return;
    checkbox.checked = false;
    document.getElementById('custom-word-a').value = '';
    document.getElementById('custom-word-b').value = '';
    updateCustomPairSettings();
}
function updateTimerUI() {
    let m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    let s = (totalSeconds % 60).toString().padStart(2, '0');
    document.getElementById('timer-text').innerText = `${m}:${s}`;

    const timerDiv = document.getElementById('bomb-timer');
    if(totalSeconds <= 10 && totalSeconds > 0) {
        timerDiv.classList.add('bomb-warning');
    } else {
        timerDiv.classList.remove('bomb-warning');
    }
}

function timerTick() {
    if (!isTimerActive) return;
    totalSeconds = Math.max(0, Math.ceil((caseDeadline - Date.now()) / 1000));
    updateTimerUI();

    if(totalSeconds <= 10 && totalSeconds > 0) {
        SFX.tick();
    }
    if (totalSeconds <= 0) {
        triggerTimeOut();
    }
}

function triggerTimeOut() {
    if (document.getElementById('custom-modal-overlay').open) closeModal();
    stopTimer();
    closeDefuseModal(); // Đóng modal gỡ bom nếu đang mở
    SFX.shatter();
    currentWinner = 'TimeOut';
    showVictoryScreen();
}

function updateC4AccessUI() {
    const button = document.getElementById('btn-defuse');
    const status = document.getElementById('c4-status');
    const timer = document.getElementById('bomb-timer');

    if (!isDefuserMode) return;
    timer.style.display = 'flex';
    button.style.display = 'block';

    if (c4PermanentlyLocked) {
        button.disabled = true;
        button.innerText = tx('C4 VÔ HIỆU');
        status.innerText = tx('C4 ĐÃ BỊ KHÓA VĨNH VIỄN');
    } else if (!c4Unlocked) {
        button.disabled = true;
        button.innerText = tx('ĐANG KHÓA');
        status.innerText = tx('C4 SẼ MỞ SAU LẦN BẮT GIỮ ĐẦU TIÊN');
    } else if (defuseAttemptUsed) {
        button.disabled = true;
        button.innerText = tx('ĐÃ CẮT DÂY');
        status.innerText = tx('CHỈ CÓ MỘT LẦN CẮT DÂY');
    } else {
        button.disabled = false;
        button.innerText = tx('GỠ BOM');
        status.innerText = tx('C4 ĐÃ MỞ — CHỈ CHUYÊN GIA CÓ PIN');
    }
}
function rerollWords() {
    showModal(tx("<div style='text-align:center'>Hủy bỏ tài liệu cũ và lấy từ mới?</div>"), "confirm", () => {
        const config = pendingGameConfig;
        generateWordsAndRoles(config.civilians, config.spies, config.kids, config.customPair);
        players.forEach(p => { delete p.cardIndex; p.role = null; p.word = null; p.isDefuser = false; });

        pillPickCounter = 0;
        saveCase('deal');
        renderPills(); prepareNextShooter();
    });
}

function enablePillKeyboard(canvas, label) {
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'button');
    canvas.setAttribute('aria-label', label);
    canvas.onkeydown = event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            canvas.click();
        }
    };
}

function renderPills() {
    const board = document.getElementById('pill-board'); board.innerHTML = '';
    board.style.setProperty('--cols', evenCols(unassignedRoles.length));
    unassignedRoles.forEach((r, i) => {
        const canvas = document.createElement('canvas');
        canvas.className = 'pixel-canvas pill-item';
        enablePillKeyboard(canvas, tx('Nhận hồ sơ số ') + (i + 1));
        canvas.onclick = () => takePill(canvas, i);
        if (players.some(p => p.cardIndex === i)) {
            canvas.classList.add('consumed');
            canvas.tabIndex = -1;
        }
        board.appendChild(canvas);
        drawPixelArt(canvas, spritePill, 7);
    });
}

function prepareNextShooter() {
    isReviewMode = false; hasShotCurrentTurn = false;
    document.getElementById('player-turn-text').innerText = `${tx("HỒ SƠ CỦA:")} ${players[currentPlayerIndex].id}`;
    document.getElementById('reroll-btn').style.display = 'inline-block';

    document.getElementById('pill-wrapper').style.display = 'flex';
    document.getElementById('instruction-text').style.display = 'block';
    document.getElementById('review-btn-container').style.display = 'none';

    document.getElementById('word-reveal-box').style.display = 'none';
    document.getElementById('next-player-btn').style.display = 'none';
}

function showHandoffScreen() {
    document.getElementById('handoff-player-name').innerText = players[currentPlayerIndex].id.toUpperCase();
    saveCase('deal');
    switchScreen('handoff-screen');
}

function openRoleRevealForCurrentPlayer() {
    switchScreen('reveal-screen');
    prepareNextShooter();
    const player = players[currentPlayerIndex];
    if (player.role) {
        hasShotCurrentTurn = true;
        renderSecretReveal(player);
    }
}

function takePill(pillCanvas, roleIndex) {
    if(hasShotCurrentTurn || pillCanvas.classList.contains('consumed')) return;
    hasShotCurrentTurn = true;

    SFX.swallow();
    pillCanvas.tabIndex = -1;
    pillCanvas.classList.add('consumed');

    const player = players[currentPlayerIndex];
    Object.assign(player, unassignedRoles[roleIndex], {cardIndex: roleIndex});
    saveCase('deal');
    setTimeout(() => {
        if (player === players[currentPlayerIndex] && hasShotCurrentTurn) renderSecretReveal(player);
    }, 300);
}

function handleNextAction() {
    document.getElementById('word-reveal-box').style.display = 'none';
    document.getElementById('next-player-btn').style.display = 'none';
    if(isReviewMode) goToVoteScreen();
    else {
        pillPickCounter++;
        if (pillPickCounter < players.length) {
            currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
            showHandoffScreen();
        }
        else {
            let validSpeakers = [];
            players.forEach((p, index) => { if (p.role !== 'SieuTrom') validSpeakers.push(index); });
            currentSpeakerIndex = validSpeakers[Math.floor(Math.random() * validSpeakers.length)];
            saveCase('vote');
            showModal(tx("<div style='text-align:center'>Đã phát xong hồ sơ mật!<br><b style='color:var(--dan)'>Bắt đầu vòng điều tra.</b></div>"), "alert", () => {
                goToVoteScreen();
            });
        }
    }
}

function openReviewMode() {
    switchScreen('select-review-screen');
    const listDiv = document.getElementById('review-player-list'); listDiv.innerHTML = '';
    players.forEach((p, index) => {
        if(p.isAlive) {
            const btn = document.createElement('button'); btn.className = 'nes-btn is-dark'; btn.innerText = p.id;
            btn.onclick = () => { isReviewMode = true; currentPlayerIndex = index; prepareReviewScreen(); };
            listDiv.appendChild(btn);
        }
    });
}

function prepareReviewScreen() {
    switchScreen('reveal-screen');
    document.getElementById('instruction-text').style.display = 'none';
    document.getElementById('player-turn-text').innerText = `${tx("TÁI XÁC NHẬN:")} ${players[currentPlayerIndex].id}`;
    document.getElementById('reroll-btn').style.display = 'none';
    document.getElementById('pill-wrapper').style.display = 'none';
    document.getElementById('word-reveal-box').style.display = 'none';
    document.getElementById('next-player-btn').style.display = 'none';
    document.getElementById('review-btn-container').style.display = 'block';
}

function renderSecretReveal(player) {
    const box = document.getElementById('word-reveal-box'), hint = document.getElementById('role-hint');
    const secretEl = document.getElementById('secret-word');
    hint.style.display = 'none'; box.style.borderColor = '';
    secretEl.innerText = player.word;

    if (player.role === 'SieuTrom') {
        box.style.borderColor = 'var(--kid)'; secretEl.innerText = "???";
        hint.style.display = 'block'; hint.innerHTML = tx("(Bạn là <b style='color:var(--kid)'>SIÊU TRỘM</b>! Hãy khéo léo ngụy trang!)");
    } else if (player.isDefuser) {
        hint.style.display = 'block';
        hint.innerHTML = `${tx("(Bạn là")} <b style='color:var(--gold)'>${tx("CHUYÊN GIA GỠ BOM")}</b>${tx("! Mã bảo mật:")} <b style='color:var(--bad)'>[${defuserPinCode}]</b>)`;
    }

    box.style.display = 'block'; document.getElementById('next-player-btn').style.display = 'inline-block';
}

function showRevealedWordForReview() {
    document.getElementById('review-btn-container').style.display = 'none';
    renderSecretReveal(players[currentPlayerIndex]);
}

function renderSurvivors() {
    const container = document.getElementById('survivor-mascots'); container.innerHTML = '';
    let aliveCiv = players.filter(p => p.isAlive && p.role === 'Dan').length;
    let aliveSpy = players.filter(p => p.isAlive && p.role === 'GianDiep').length;
    let aliveKid = players.filter(p => p.isAlive && p.role === 'SieuTrom').length;

    let canvasHTML = ''; let counter = 0;
    for(let i=0; i<aliveCiv; i++) { canvasHTML += `<canvas id="surv-dan-${counter}" class="pixel-canvas anim-wave glow-detective" style="animation-delay: ${counter * 0.15}s"></canvas>`; counter++; }
    for(let i=0; i<aliveSpy; i++) { canvasHTML += `<canvas id="surv-spy-${counter}" class="pixel-canvas anim-wave glow-spy" style="animation-delay: ${counter * 0.15}s"></canvas>`; counter++; }
    for(let i=0; i<aliveKid; i++) { canvasHTML += `<canvas id="surv-kid-${counter}" class="pixel-canvas anim-wave glow-kid" style="animation-delay: ${counter * 0.15}s"></canvas>`; counter++; }

    container.innerHTML = canvasHTML; counter = 0;
    for(let i=0; i<aliveCiv; i++) drawPixelArt(`surv-dan-${counter++}`, spriteDetective, 4);
    for(let i=0; i<aliveSpy; i++) drawPixelArt(`surv-spy-${counter++}`, spriteSpy, 4);
    for(let i=0; i<aliveKid; i++) drawPixelArt(`surv-kid-${counter++}`, spriteKid, 4);
}

function goToVoteScreen() {
    isReviewMode = false;

    switchScreen('vote-screen');
    renderCaseIdentity();

    const list = document.getElementById('player-list'); list.innerHTML = '';
    list.style.setProperty('--cols', evenCols(players.length));
    players.forEach((p, i) => {
        const isSpeaker = (i === currentSpeakerIndex && p.isAlive);
        const revealedRole = !p.isAlive ? getRolePresentation(p.role) : null;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `suspect-card${isSpeaker ? ' is-speaking' : ''}${p.isAlive ? '' : ` is-eliminated role-${p.role}`}`;
        card.setAttribute('aria-label', `${p.id}: ${p.isAlive ? (isSpeaker ? tx('đang phát biểu') : tx('đang điều tra')) : `${tx("đã bắt giữ, lộ vai")} ${revealedRole.label}`}`);
        const pin = document.createElement('span'); pin.className = 'suspect-card__pin';
        const portrait = document.createElement('canvas'); portrait.className = 'pixel-canvas suspect-card__portrait';
        const name = document.createElement('span'); name.className = 'suspect-card__name'; name.innerText = p.id;
        const roleReveal = document.createElement('span'); roleReveal.className = 'suspect-card__role-reveal';
        const status = document.createElement('span'); status.className = 'suspect-card__status';
        if (p.isAlive) {
            status.innerText = isSpeaker ? tx('ĐANG PHÁT BIỂU') : tx('ĐANG ĐIỀU TRA');
            roleReveal.innerText = tx('DANH TÍNH CHƯA RÕ');
            card.onclick = () => { showModal(`<div style='text-align:center'>${tx("Phát lệnh bắt giữ")} <b style='color:var(--gold)'>${esc(p.id)}</b>?</div>`, "confirm", () => eliminatePlayer(i)); };
        } else {
            roleReveal.innerText = revealedRole.label;
            status.innerText = p.isDefuser ? tx('CHUYÊN GIA GỠ BOM ĐÃ HY SINH') : tx('HỒ SƠ ĐÃ ĐÓNG');
            card.disabled = true;
        }
        card.appendChild(pin); card.appendChild(portrait); card.appendChild(name); card.appendChild(roleReveal); card.appendChild(status);
        list.appendChild(card);
        const revealedSprite = p.role === 'Dan' ? spriteDetective : p.role === 'GianDiep' ? spriteSpy : spriteKid;
        drawPixelArt(portrait, p.isAlive ? spriteSuspect : revealedSprite, 4);
    });
    renderSurvivors();
    requestWakeLock();

    if (isDefuserMode) {
        document.getElementById('bomb-container').style.display = 'flex';
        updateC4AccessUI();
        if (!isTimerActive) {
            isTimerActive = true;
            if (!caseDeadline) caseDeadline = Date.now() + totalSeconds * 1000;
            totalSeconds = Math.max(0, Math.ceil((caseDeadline - Date.now()) / 1000));
            updateTimerUI();
            clearInterval(timerInterval);
            timerInterval = setInterval(timerTick, 1000);
        }
    }
    saveCase('vote');
}

// --- CƠ CHẾ GỠ BOM (DEFUSAL) ---
function openDefuseModal() {
    if (ONLINE.c4 && ONLINE.c4.started) return openOnlineDefuse();
    if (!isDefuserMode || !c4Unlocked || c4PermanentlyLocked || defuseAttemptUsed) {
        const reason = c4PermanentlyLocked
            ? tx('C4 đã bị khóa vĩnh viễn. Không thể vô hiệu hóa.')
            : !c4Unlocked
                ? tx('Chưa có lần bắt giữ nào. C4 vẫn đang khóa.')
                : tx('Lần cắt dây duy nhất đã được dùng.');
        showModal(`<div style='text-align:center'>${reason}</div>`, 'alert');
        return;
    }
    document.getElementById('defuse-step-1').style.display = 'block';
    document.getElementById('defuse-step-2').style.display = 'none';
    document.getElementById('defuse-pin-input').value = "";
    document.getElementById('defuse-word-input').value = "";
    document.getElementById('defuse-error-1').style.display = 'none';
    document.getElementById('defuse-error-2').style.display = 'none';
    document.getElementById('defuse-pin-attempts').innerText = `${tx("Số lần thử còn lại:")} ${defusePinAttemptsLeft}`;
    document.getElementById('defuse-modal-overlay').showModal();
}

function closeDefuseModal() {
    document.getElementById('defuse-modal-overlay').close();
}

function checkDefusePin() {
    const field = document.getElementById('defuse-pin-input');
    if (field.value.trim().length < 4) { field.focus(); return; } // gõ thiếu số thì không trừ lượt
    if (ONLINE.c4 && ONLINE.c4.started) return onlineSendDefusePin();
    if (field.value.trim() === defuserPinCode) {
        SFX.defuse();
        openDefuseWordStep();
        return;
    }
    SFX.eliminate();
    buzz([120, 50, 120]);
    defusePinAttemptsLeft--;
    saveCase('vote');
    if (defusePinAttemptsLeft <= 0) {
        c4PermanentlyLocked = true;
        c4Unlocked = false;
        saveCase('vote');
        closeDefuseModal();
        updateC4AccessUI();
        showModal(tx("<div style='text-align:center'>Nhập sai mã PIN 3 lần!<br><b style='color:var(--bad)'>Hệ thống tự khóa C4 vĩnh viễn.</b></div>"), 'alert');
        return;
    }
    document.getElementById('defuse-error-1').style.display = 'block';
    field.select();
    document.getElementById('defuse-pin-attempts').innerText = `${tx("Số lần thử còn lại:")} ${defusePinAttemptsLeft}`;
}

function openDefuseWordStep() {
    document.getElementById('defuse-step-1').style.display = 'none';
    document.getElementById('defuse-step-2').style.display = 'block';
    document.getElementById('defuse-word-input').focus();
}

function submitDefuseWord() {
    if (ONLINE.c4 && ONLINE.c4.started) return onlineSendDefuseWord();
    if (!isDefuserMode || !c4Unlocked || c4PermanentlyLocked || defuseAttemptUsed) return;
    if (caseDeadline && Date.now() >= caseDeadline) return triggerTimeOut();
    const wordInput = document.getElementById('defuse-word-input').value.trim();
    document.getElementById('defuse-error-2').style.display = 'none';
    if (!wordInput) {
        SFX.eliminate();
        document.getElementById('defuse-error-2').style.display = 'block';
        return;
    }
    defuseAttemptUsed = true;
    updateC4AccessUI();
    closeDefuseModal();
    stopTimer(); // Bấm cắt dây là timer dừng
    switchScreen('result-screen');
    renderCaseIdentity();
    document.getElementById('result-title').innerText = tx('SỰ CỐ C4');
    document.getElementById('undo-elimination-btn').style.display = 'none';

    const msg = document.getElementById('result-message'), canvas = document.getElementById('mascot-display'), mwGuess = document.getElementById('mr-white-guess');
    document.getElementById('next-round-btn').style.display = 'none';
    document.getElementById('btn-to-victory').style.display = 'none';
    mwGuess.style.display = 'none';

    canvas.className = 'pixel-canvas reveal-mascot'; void canvas.offsetWidth;

    if (sameWord(wordInput, spyWordToGuess)) {
        SFX.defuse();
        buzz([120, 60, 120]);
        drawPixelArt('mascot-display', spriteDetective, 12);
        msg.innerHTML = `${tx("Mật mã nhập vào chính xác!")}<br><b style='color:var(--ok); font-size: 28px;'>${tx("ĐÃ VÔ HIỆU HÓA BOM")}</b>`;
        currentWinner = 'DefusalWin';
        setTimeout(() => { document.getElementById('btn-to-victory').style.display = 'inline-block'; }, 1000);
    } else {
        SFX.shatter();
        buzz([400]);
        drawPixelArt('mascot-display', spriteSpy, 12);
        msg.innerHTML = `${tx("Mật mã SAI!")}<br><b style='color:var(--bad); font-size: 28px;'>${tx("ĐÃ CẮT NHẦM DÂY... BÙM!")}</b>`;
        currentWinner = 'DefusalFail';
        setTimeout(() => { document.getElementById('btn-to-victory').style.display = 'inline-block'; }, 1000);
    }
    saveCase('result');
}

/* --- PHÁN QUYẾT TRUYỀN THỐNG --- */
function eliminatePlayer(index) {
    SFX.eliminate();
    buzz([70, 40, 70]);
    const player = players[index];
    lastElimination = {
        playerIndex: index,
        previousSpeakerIndex: currentSpeakerIndex,
        c4Unlocked,
        c4PermanentlyLocked,
        pinAttempts: defusePinAttemptsLeft
    };
    roundHistory.push({ playerId: player.id, role: player.role });
    player.isAlive = false;

    if (isDefuserMode) {
        // Chỉ khóa C4 vĩnh viễn nếu Thám Tử Gỡ Bom (hàng thật) bị loại.
        if (player.isDefuser && player.role === 'Dan') {
            c4PermanentlyLocked = true;
            c4Unlocked = false;
        } else if (!c4Unlocked) {
            c4Unlocked = true;
        }
        updateC4AccessUI();
    }

    showArrestStamp();
    renderArrest(index, player.role === 'SieuTrom');
    saveCase(player.role === 'SieuTrom' ? 'guess' : 'result');
}

function renderArrest(index, pendingGuess) {
    const player = players[index];
    switchScreen('result-screen');
    renderCaseIdentity();
    document.getElementById('result-title').innerText = tx('HỒ SƠ NGHI PHẠM');
    const msg = document.getElementById('result-message'), canvas = document.getElementById('mascot-display'), mwGuess = document.getElementById('mr-white-guess');
    document.getElementById('next-round-btn').style.display = 'none'; document.getElementById('undo-elimination-btn').style.display = 'none'; document.getElementById('btn-to-victory').style.display = 'none';
    mwGuess.style.display = 'none'; document.getElementById('guess-input').value = "";

    let nextIndex = (index + 1) % players.length;
    let loopGuard = 0;
    while(players[nextIndex] && !players[nextIndex].isAlive && loopGuard < players.length) {
        nextIndex = (nextIndex + 1) % players.length; loopGuard++;
    }
    currentSpeakerIndex = nextIndex;

    canvas.className = 'pixel-canvas'; void canvas.offsetWidth;
    let roleName, color;
    if (player.role === 'Dan') { roleName = tx("THÁM TỬ ĐIỀU TRA"); color = "var(--dan)"; drawPixelArt('mascot-display', spriteDetective, 12); }
    else if (player.role === 'GianDiep') { roleName = tx("TỔ CHỨC ÁO ĐEN"); color = "var(--spy)"; drawPixelArt('mascot-display', spriteSpy, 12); }
    else if (player.role === 'SieuTrom') { roleName = tx("SIÊU TRỘM"); color = "var(--kid)"; drawPixelArt('mascot-display', spriteKid, 12); }

    canvas.classList.add('reveal-mascot');

    // Hiện thông báo C4 bị khóa nếu Thám tử Auth chết
    const c4Note = isDefuserMode && player.isDefuser && player.role === 'Dan'
        ? `<br><span style='color:var(--bad)' class='text-pop'>${tx("CHUYÊN GIA GỠ BOM ĐÃ HY SINH — C4 VÔ HIỆU")}</span>`
        : '';

    msg.innerHTML = `${tx("Nghi phạm")} <b>${esc(player.id)}</b> ${tx("đã bị khống chế!")}<br>${tx("Khám xét ra thân phận:")}<br><b style='color:${color}; font-size: 28px;'>${roleName}</b>${c4Note}`;
    if (pendingGuess) mwGuess.style.display = 'block'; else checkGameStatus();
}

function checkSieuTromGuess() {
    const input = document.getElementById('guess-input');
    if (!input.value.trim()) { input.focus(); return; }
    const msg = document.getElementById('result-message'); document.getElementById('mr-white-guess').style.display = 'none';

    if (sameWord(input.value, civilianWordToGuess)) {
        msg.innerHTML += `<br><br><span style="color:var(--kid)" class="text-pop">${tx("Siêu Trộm đã giải mã được bảo vật!")}</span>`;
        stopTimer();
        currentWinner = 'SieuTromLatKeo';
        document.getElementById('btn-to-victory').style.display = 'inline-block';
    } else {
        msg.innerHTML += `<br><br><span style="color:var(--spy)" class="text-pop">${tx("Siêu Trộm giải mã SAI!")}</span>`;
        checkGameStatus();
    }
    saveCase('result');
}

function checkGameStatus() {
    let aliveCiv = players.filter(p => p.isAlive && p.role === 'Dan').length;
    let aliveSpy = players.filter(p => p.isAlive && p.role === 'GianDiep').length;
    let aliveKid = players.filter(p => p.isAlive && p.role === 'SieuTrom').length;

    let isGameOver = false;

    if (aliveSpy === 0 && aliveKid === 0) { isGameOver = true; currentWinner = 'Dan'; }
    else if (aliveCiv <= 1) {
        isGameOver = true;
        if (aliveSpy >= 1 && aliveKid >= 1) currentWinner = 'CoWin';
        else if (aliveSpy >= 1 && aliveKid === 0) currentWinner = 'GianDiep';
        else if (aliveKid >= 1 && aliveSpy === 0) currentWinner = 'SieuTromSurvive';
    }
    else if (aliveSpy >= aliveCiv + aliveKid) { isGameOver = true; currentWinner = 'GianDiep'; }
    else if (aliveKid >= aliveCiv + aliveSpy) { isGameOver = true; currentWinner = 'SieuTromSurvive'; }

    if (isGameOver) {
        stopTimer();
        document.getElementById('btn-to-victory').style.display = 'inline-block';
    } else {
        document.getElementById('undo-elimination-btn').style.display = lastElimination ? 'inline-block' : 'none';
        document.getElementById('next-round-btn').style.display = 'inline-block';
    }
}

function undoLastElimination() {
    if (!lastElimination) return;
    const { playerIndex, previousSpeakerIndex, c4Unlocked: previousC4Unlocked, c4PermanentlyLocked: previousC4Lock, pinAttempts: previousPinAttempts } = lastElimination;
    players[playerIndex].isAlive = true;
    currentSpeakerIndex = previousSpeakerIndex;
    c4Unlocked = previousC4Unlocked;
    c4PermanentlyLocked = previousC4Lock;
    defusePinAttemptsLeft = typeof previousPinAttempts === 'number' ? previousPinAttempts : 3;
    roundHistory.pop();
    lastElimination = null;
    document.getElementById('undo-elimination-btn').style.display = 'none';
    goToVoteScreen();
}

function showVictoryScreen() {
    if (!caseRunId || !currentWinner) return;
    stopTimer();
    releaseWakeLock();
    buzz(currentWinner === 'DefusalWin' || currentWinner === 'Dan' ? [90, 60, 90, 60, 180] : [320]);
    switchScreen('victory-screen');
    renderCaseIdentity();
    const title = document.getElementById('victory-faction-name');
    const mascotContainer = document.getElementById('victory-mascots');

    document.getElementById('victory-word-civ').innerText = civilianWordToGuess || "???";
    document.getElementById('victory-word-spy').innerText = spyWordToGuess || "???";
    renderVictoryHistory();

    if (currentWinner === 'TimeOut') {
        SFX.doorclose();
        title.innerHTML = tx('<b style="color:var(--bad)" class="text-pop"> ÁO ĐEN THẮNG — BOM ĐÃ NỔ </b>');
        mascotContainer.innerHTML = `<p style="color:#fff; font-size: 24px;" class="text-pop">${tx("Áo Đen đã kéo dài thời gian thành công!")}</p>`;
    }
    else if (currentWinner === 'DefusalFail') {
        SFX.doorclose();
        title.innerHTML = tx('<b style="color:var(--bad)" class="text-pop"> ÁO ĐEN THẮNG — CẮT SAI DÂY </b>');
        mascotContainer.innerHTML = `<p style="color:#fff; font-size: 24px;" class="text-pop">${tx("Tổ chức Áo Đen đã giăng bẫy thành công!")}</p>`;
    }
    else if (currentWinner === 'DefusalWin') {
        SFX.victory();
        title.innerHTML = tx('<b style="color:var(--ok)" class="text-pop">ĐÃ GỠ BOM THÀNH CÔNG</b>');
        mascotContainer.innerHTML = `<p style="color:#fff; font-size: 24px;" class="text-pop">${tx("Thám tử xuất sắc lật ngược thế cờ!")}</p>`;
    }
    else if(currentWinner === 'Dan') {
        SFX.victory();
        title.innerHTML = tx('<b style="color:var(--dan)" class="text-pop">THÁM TỬ CHIẾN THẮNG</b>');
        mascotContainer.innerHTML = `<canvas id="vic-dan" class="pixel-canvas anim-wave glow-detective"></canvas>`;
        drawPixelArt('vic-dan', spriteDetective, 8);
    }
    else if(currentWinner === 'GianDiep') {
        SFX.doorclose();
        title.innerHTML = tx('<b style="color:var(--spy)" class="text-pop">TỔ CHỨC ÁO ĐEN CHIẾN THẮNG</b>');
        mascotContainer.innerHTML = `<canvas id="vic-spy" class="pixel-canvas anim-wave glow-spy"></canvas>`;
        drawPixelArt('vic-spy', spriteSpy, 8);
    }
    else if(currentWinner === 'SieuTromSurvive' || currentWinner === 'SieuTromLatKeo') {
        SFX.doorclose();
        title.innerHTML = tx('<b style="color:var(--kid)" class="text-pop">SIÊU TRỘM CHIẾN THẮNG</b>');
        if(currentWinner === 'SieuTromLatKeo') title.innerHTML += tx('<br><span style="font-size:20px;" class="text-pop">(Đã giải mã thành công bảo vật)</span>');
        mascotContainer.innerHTML = `<canvas id="vic-kid" class="pixel-canvas anim-wave glow-kid"></canvas>`;
        drawPixelArt('vic-kid', spriteKid, 8);
    }
    else if(currentWinner === 'CoWin') {
        SFX.doorclose();
        title.innerHTML = tx('<b style="color:var(--spy)" class="text-pop">THẾ LỰC NGẦM CÙNG CHIẾN THẮNG</b>');
        mascotContainer.innerHTML = `
            <canvas id="vic-spy" class="pixel-canvas anim-wave glow-spy" style="animation-delay: 0s"></canvas>
            <canvas id="vic-kid" class="pixel-canvas anim-wave glow-kid" style="animation-delay: 0.15s"></canvas>
        `;
        drawPixelArt('vic-spy', spriteSpy, 8);
        drawPixelArt('vic-kid', spriteKid, 8);
    }
    mascotContainer.classList.remove('reveal-mascot'); void mascotContainer.offsetWidth; mascotContainer.classList.add('reveal-mascot');

    distributePoints(currentWinner);
    recordRun('offline', caseRunId);
    caseRunId = '';
    discardCase();
}

function getRolePresentation(role) {
    if (role === 'Dan') return { label: tx('THÁM TỬ'), color: 'var(--dan)' };
    if (role === 'GianDiep') return { label: tx('ÁO ĐEN'), color: 'var(--spy)' };
    return { label: tx('SIÊU TRỘM'), color: 'var(--kid)' };
}

function renderVictoryHistory() {
    const roleHistory = document.getElementById('victory-role-history');
    const eliminationHistory = document.getElementById('victory-elimination-history');
    roleHistory.innerHTML = players.map(player => {
        const role = getRolePresentation(player.role);
        return `<div class="rule-point-row"><span>${esc(player.id)}</span><b style="color:${role.color};">${role.label}</b></div>`;
    }).join('');
    eliminationHistory.innerHTML = roundHistory.length
        ? `<p style="color:var(--gold); margin:0 0 8px;">${tx("DIỄN BIẾN BẮT GIỮ")}</p>${roundHistory.map((item, index) => { const role = getRolePresentation(item.role); return `<div>${index + 1}. ${esc(item.playerId)} — <b style="color:${role.color};">${role.label}</b></div>`; }).join('')}`
        : tx('<p style="margin:0;">Chưa có nghi phạm nào bị bắt giữ.</p>');
}

function distributePoints(winnerLabel) {
    roundPoints = {};
    players.forEach(p => {
        let pts = 0;
        if (winnerLabel === 'TimeOut' || winnerLabel === 'DefusalFail') {
            if (p.role === 'GianDiep') pts = currentScoreSettings.spyWin;
            else pts = currentScoreSettings.timeOutPenalty;
        }
        else if (winnerLabel === 'DefusalWin') {
            if (p.role === 'Dan' && p.isDefuser) pts = currentScoreSettings.defuseWin;
            else if (p.role === 'Dan') pts = p.isAlive ? currentScoreSettings.danAlive : currentScoreSettings.danDead;
        }
        else if (winnerLabel === 'Dan' && p.role === 'Dan') pts = p.isAlive ? currentScoreSettings.danAlive : currentScoreSettings.danDead;
        else if (winnerLabel === 'GianDiep' && p.role === 'GianDiep') pts = currentScoreSettings.spyWin;
        else if (winnerLabel === 'SieuTromSurvive' && p.role === 'SieuTrom') pts = currentScoreSettings.kidSurvive;
        else if (winnerLabel === 'CoWin') {
            if (p.role === 'GianDiep') pts = currentScoreSettings.spyWin;
            if (p.role === 'SieuTrom' && p.isAlive) pts = currentScoreSettings.kidSurvive;
        }
        else if (winnerLabel === 'SieuTromLatKeo' && p.role === 'SieuTrom') pts = currentScoreSettings.kidHack;

        if (pts !== 0) {
            roundPoints[p.id] = pts;
            globalScores[p.id] += pts;
        }
    });
    saveData();
}

function startNextRound() { goToVoteScreen(); }

function openScoreEditor() {
    const list = document.getElementById('score-editor-list');
    list.innerHTML = '';
    Object.keys(globalScores).sort((a, b) => a.localeCompare(b, 'vi')).forEach(name => {
        const row = document.createElement('label');
        row.className = 'score-row';
        const input = document.createElement('input');
        input.type = 'number';
        input.value = globalScores[name] || 0;
        input.dataset.playerName = name;
        row.append(name, input);
        list.appendChild(row);
    });
    document.getElementById('score-editor-overlay').showModal();
}

function closeScoreEditor() {
    document.getElementById('score-editor-overlay').close();
}

function saveScoreEdits() {
    const inputs = document.querySelectorAll('#score-editor-list input[data-player-name]');
    for (const input of inputs) {
        const score = Number.parseInt(input.value, 10);
        if (!Number.isFinite(score)) {
            showModal(tx("<div style='text-align:center'>Điểm phải là một số nguyên.</div>"), 'alert');
            return;
        }
        globalScores[input.dataset.playerName] = score;
    }
    roundPoints = {};
    saveData();
    closeScoreEditor();
    showLeaderboard();
}

function showLeaderboard() {
    switchScreen('leaderboard-screen');
    const tbody = document.getElementById('leaderboard-body'); tbody.innerHTML = '';

    let oldScoreArray = Object.keys(globalScores).map(name => {
        let current = globalScores[name] || 0;
        let added = roundPoints[name] || 0;
        return { name: name, old: current - added, added: added, new: current };
    });

    oldScoreArray.sort((a, b) => b.old - a.old);
    let hasAddedPoints = oldScoreArray.some(p => p.added !== 0);

    if(hasAddedPoints) {
        document.getElementById('btn-edit-scores').style.display = 'none';
        document.getElementById('btn-next-case').style.display = 'none';
        document.getElementById('btn-menu').style.display = 'none';

        oldScoreArray.forEach((p, index) => {
            let sign = p.added > 0 ? '+' : '';
            let color = p.added > 0 ? 'var(--ok)' : 'var(--bad)';
            let addedHtml = p.added !== 0 ? `<span class="added-score" style="color:${color}; margin-left:10px; font-size:22px;">${sign}${p.added}</span>` : '';
            tbody.innerHTML += `<tr id="row-${index}">
                <td>${esc(p.name)}</td>
                <td><span id="score-${index}">${p.old}</span>${addedHtml}</td>
            </tr>`;
        });

        setTimeout(() => {
            oldScoreArray.forEach((p, index) => {
                if(p.added !== 0) {
                    let scoreEl = document.getElementById(`score-${index}`);
                    let rowEl = document.getElementById(`row-${index}`);
                    let addedEl = rowEl.querySelector('.added-score');

                    scoreEl.innerText = p.new;
                    scoreEl.style.color = p.added > 0 ? 'var(--ok)' : 'var(--bad)';
                    if(addedEl) addedEl.style.display = 'none';
                }
            });
            SFX.pointUp();

            setTimeout(() => {
                oldScoreArray.sort((a, b) => b.new - a.new);
                tbody.innerHTML = '';
                oldScoreArray.forEach(p => {
                    tbody.innerHTML += `<tr>
                        <td>${esc(p.name)}</td>
                        <td>${p.new}</td>
                    </tr>`;
                });

                SFX.click();
                document.getElementById('btn-edit-scores').style.display = 'block';
                document.getElementById('btn-next-case').style.display = 'block';
                document.getElementById('btn-menu').style.display = 'block';
                roundPoints = {};
            }, 1500);
        }, 1000);
    }
    else {
        document.getElementById('btn-edit-scores').style.display = 'block';
        document.getElementById('btn-next-case').style.display = 'block';
        document.getElementById('btn-menu').style.display = 'block';
        oldScoreArray.sort((a, b) => b.new - a.new);
        oldScoreArray.forEach(p => {
            tbody.innerHTML += `<tr><td>${esc(p.name)}</td><td>${p.new}</td></tr>`;
        });
    }
}
