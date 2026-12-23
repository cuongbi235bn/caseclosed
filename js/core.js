function requestFullScreen() {
    const elem = document.documentElement;
    if (elem.requestFullscreen) { elem.requestFullscreen().catch((e) => console.log(e)); }
    else if (elem.webkitRequestFullscreen) { elem.webkitRequestFullscreen(); }
    else if (elem.msRequestFullscreen) { elem.msRequestFullscreen(); }
}

let wakeLockSentinel = null, keepAwake = false;
async function requestWakeLock() {
    keepAwake = true;
    // Trình duyệt tự nhả khóa khi tab bị ẩn, nên khóa đã nhả phải xin lại.
    if (!('wakeLock' in navigator) || (wakeLockSentinel && !wakeLockSentinel.released)) return;
    try {
        const lock = await navigator.wakeLock.request('screen');
        if (keepAwake) wakeLockSentinel = lock; else lock.release();
    } catch (e) {}
}
function releaseWakeLock() {
    keepAwake = false;
    if (wakeLockSentinel) { wakeLockSentinel.release().catch(() => {}); wakeLockSentinel = null; }
}
function buzz(pattern) {
    if (navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) {} }
}

const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx, gameOutput;
function syncGameOutput() {
    if (gameOutput) gameOutput.gain.value = window.relayPlatform?.muted ? 0 : 1;
}
const SFX_VOLUME_MULTIPLIER = 1.2;

// Mở thiết bị âm thanh có lúc chặn trang vài giây, nên chờ lần chạm đầu tiên thay vì mở lúc đang tải.
let pageTouched = false;
for (const type of ['pointerdown', 'keydown', 'click']) {
    document.addEventListener(type, () => { pageTouched = true; }, { capture: true });
}
function initAudio() {
    if (!AudioContext || !pageTouched) return false;
    try {
        if (!audioCtx) {
            audioCtx = new AudioContext();
            gameOutput = audioCtx.createGain();
            gameOutput.connect(audioCtx.destination);
            syncGameOutput();
            audioCtx.addEventListener('statechange', syncPlaybackIndicator);
        }
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        return audioCtx.state !== 'closed';
    } catch { return false; }
}

function playTone(freq, type, duration, vol = 0.1) {
    if (!initAudio()) return;
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(Math.min(vol * SFX_VOLUME_MULTIPLIER, 0.75), audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    osc.connect(gain); gain.connect(gameOutput); osc.start(); osc.stop(audioCtx.currentTime + duration);
}

function playNoise(duration, vol = 0.2) {
    if (!initAudio()) return;
    const bufferSize = audioCtx.sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = audioCtx.createBufferSource(); noise.buffer = buffer;
    const gain = audioCtx.createGain(); gain.gain.setValueAtTime(Math.min(vol * SFX_VOLUME_MULTIPLIER, 0.75), audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    noise.connect(gain); gain.connect(gameOutput); noise.start();
}

const SFX = {
    click: () => playTone(600, 'square', 0.1, 0.05),
    swallow: () => { duckBackgroundMusic('interaction', 0.25); playTone(800, 'sine', 0.1, 0.1); setTimeout(() => playTone(1200, 'sine', 0.15, 0.1), 100); },
    eliminate: () => { duckBackgroundMusic('impact', 0.8); playTone(300, 'square', 0.2, 0.1); setTimeout(() => playTone(250, 'square', 0.2, 0.1), 200); setTimeout(() => playTone(200, 'square', 0.4, 0.15), 400); },
    defuse: () => { duckBackgroundMusic('impact', 0.45); playTone(740, 'square', 0.1, 0.11); setTimeout(() => playTone(988, 'square', 0.16, 0.13), 110); },
    victory: () => { duckBackgroundMusic('impact', 0.55); playTone(400, 'square', 0.1, 0.1); setTimeout(() => playTone(500, 'square', 0.1, 0.1), 100); setTimeout(() => playTone(600, 'square', 0.3, 0.15), 200); },
    doorclose: () => { duckBackgroundMusic('critical', 1); playNoise(0.6, 0.5); playTone(80, 'square', 0.5, 0.3); setTimeout(() => playTone(50, 'sawtooth', 0.4, 0.4), 100); },
    pointUp: () => { playTone(987, 'sine', 0.1, 0.1); setTimeout(() => playTone(1318, 'sine', 0.2, 0.1), 100); },
    tick: () => { playTone(1200, 'square', 0.05, 0.05); },
    shatter: () => { duckBackgroundMusic('critical', 1.6); playNoise(1.5, 0.8); playTone(150, 'sawtooth', 1.0, 0.4); }
};

let musicEnabled = true;
try { musicEnabled = localStorage.getItem('caseclosed_music_enabled') !== 'false'; } catch {}
let caseIntroTimer = null;
function duckBackgroundMusic(profile, duration = 0) {
    if (!scoreBus || !audioCtx) return;
    const gain = scoreBus.gain;
    gain.cancelScheduledValues(audioCtx.currentTime);
    gain.setTargetAtTime(profile === 'critical' ? .045 : .1, audioCtx.currentTime, .015);
    gain.setTargetAtTime(scoreLevel(musicScene), audioCtx.currentTime + duration + .1, .12);
}

function syncMusicButton() {
    const button = document.getElementById('music-toggle-btn');
    const gameButton = document.getElementById('case-music');
    gameButton.setAttribute('aria-pressed', String(musicEnabled));
    gameButton.textContent = musicEnabled ? tx('♫ Nhạc bật') : tx('♪ Nhạc tắt');
    if (!button) return;
    button.setAttribute('aria-pressed', String(musicEnabled));
    button.querySelector('span').textContent = musicEnabled ? tx('Nhạc bật') : tx('Nhạc tắt');
}

function toggleMusic() {
    musicEnabled = !musicEnabled;
    saveProgress('localStorage', 'caseclosed_music_enabled', musicEnabled);
    syncMusicButton();
    updateGameMusic();
}

function playCaseIntro() {
    const intro = document.getElementById('case-intro-screen');
    document.querySelector('.case-intro-lock').innerText = currentCaseMeta.number;
    document.querySelector('.case-intro-caption').innerText = tx('HIỆN TRƯỜNG ĐÃ ĐƯỢC PHONG TỎA');
    clearTimeout(caseIntroTimer);
    intro.classList.remove('active');
    void intro.offsetWidth;
    intro.classList.add('active');
    SFX.doorclose();
    const finishIntroSequence = () => {
        clearTimeout(caseIntroTimer);
        intro.classList.remove('active');
        showHandoffScreen();
    };
    const flash = intro.querySelector('.case-intro-flash');
    if (flash._caseIntroEndHandler) flash.removeEventListener('animationend', flash._caseIntroEndHandler);
    flash._caseIntroEndHandler = finishIntroSequence;
    flash.addEventListener('animationend', finishIntroSequence, { once: true });
    caseIntroTimer = setTimeout(finishIntroSequence, 6500);
}

document.addEventListener('click', (e) => {
    if (e.target.classList.contains('nes-btn') && !e.target.classList.contains('pill-item') && !e.target.classList.contains('btn-eliminated')) SFX.click();
});

function openGameMenu() {
    switchScreen('mode-screen');
}

function finishIntro() {
    if (!document.getElementById('intro-screen').classList.contains('active')) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return openGameMenu();
    watchIntro();
}

function watchIntro() {
    if (!chaseDone) return;
    document.querySelector('.screen.active').inert = true;
    document.getElementById('game-header').inert = true;
    document.getElementById('cs-dip').classList.remove('on');
    document.querySelector('.chase-skip').textContent = tx('Bỏ qua ►');
    chaseDone = false;
    document.querySelectorAll('.cs-scene.active, #chase-screen .show').forEach(el => el.classList.remove('active', 'show'));
    document.getElementById('cs5').classList.remove('cs-slowmo');
    showChaseIntro();
    document.querySelector('.chase-skip').focus();
    playBackgroundMusic();
}

let chaseDone = true;
let chaseTimers = [];

function cT(ms, fn) { chaseTimers.push(setTimeout(() => { if (!chaseDone) fn(); }, ms)); }
function chaseShowScene(id) {
    const dip = document.getElementById('cs-dip');
    dip.style.transitionDuration = '0.09s';
    dip.classList.add('on');
    cT(160, () => {
        document.querySelectorAll('.cs-scene').forEach((s) => s.classList.remove('active'));
        document.getElementById(id).classList.add('active');
        void dip.offsetWidth;
        dip.style.transitionDuration = '0.3s';
        dip.classList.remove('on');
    });
}
function csShake() {
    const s = document.getElementById('chase-screen');
    s.classList.remove('cs-shake');
    void s.offsetWidth;
    s.classList.add('cs-shake');
}
function sfxThunder() { playNoise(0.7, 0.45); playTone(70, 'sawtooth', 0.4, 0.2); }
function sfxGunshot() { playNoise(0.06, 0.35); playTone(190, 'square', 0.04, 0.18); }
function sfxBoom(big) { playNoise(big ? 0.9 : 0.5, 0.55); playTone(55, 'sine', 0.6, 0.4); playTone(40, 'square', 0.5, 0.25); }
function sfxTach() { playTone(920, 'square', 0.03, 0.16); }
function sfxWhoosh() { playNoise(0.3, 0.22); }
function sfxFwip() { playTone(520, 'sine', 0.12, 0.18); playTone(780, 'sine', 0.08, 0.1); }
function sfxKick() { playTone(150, 'square', 0.1, 0.25); playNoise(0.08, 0.3); }
function sfxGlint() { playTone(1200, 'sine', 0.07, 0.14); setTimeout(() => playTone(1600, 'sine', 0.07, 0.12), 60); setTimeout(() => playTone(2100, 'sine', 0.1, 0.1), 120); }
function sfxCard() { playTone(880, 'square', 0.04, 0.12); playNoise(0.05, 0.18); }
const CUTIN_IDS = ['cutin-eye', 'cutin-gun', 'cs2-pov'];
function hideCutins() {
    CUTIN_IDS.forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('show', 'evil');
    });
}
function showCutin(id, ms) {
    const el = document.getElementById(id);
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    if (ms) chaseTimers.push(setTimeout(() => { if (!chaseDone) el.classList.remove('show'); }, ms));
}

function showChaseIntro() {
    document.getElementById('chase-screen').classList.add('active');

    cT(0, () => {
        chaseShowScene('cs1');
        drawPixelArt('cs1-phantom', spriteKid, 5);
        drawPixelArt('cs1-gem', spriteGem, 4);
        drawPixelArt('cs1-b1', spriteSpy, 5);
        drawPixelArt('cs1-b2', spriteSpy, 5);
        drawPixelArt('cs1-b3', spriteSpy, 5);
        sfxThunder();
    });
    cT(550, sfxThunder);
    cT(1900, () => { playNoise(0.25, 0.4); playTone(90, 'square', 0.2, 0.3); csShake(); });
    cT(2600, sfxGunshot);
    cT(3150, () => {
        showCutin('cutin-eye', 900);
        drawPixelArt('cutin-eye-cv', spriteEye, 15);
        sfxGlint();
    });

    cT(4200, () => {
        chaseShowScene('cs2');
        drawPixelArt('cs2-b1', spriteSpy, 5);
        drawPixelArt('cs2-b2', spriteSpy, 5);
        drawPixelArt('cs2-b3', spriteSpy, 5);
        drawPixelArt('cs2-phantom', spriteKid, 5);
    });
    cT(4500, sfxGunshot);
    cT(4650, sfxGunshot);
    cT(4800, sfxGunshot);
    cT(4700, sfxFwip);
    cT(4950, sfxWhoosh);
    cT(6950, sfxWhoosh);
    cT(6900, () => {
        showCutin('cutin-gun', 850);
        drawPixelArt('cutin-gun-cv', spriteCardGun, 9);
        drawPixelArt('cutin-cc1', spriteCard, 6);
        drawPixelArt('cutin-cc2', spriteCard, 6);
        drawPixelArt('cc-kid-face', spriteKid, 3);
    });
    cT(7050, sfxCard);
    cT(7250, sfxFwip);
    cT(7400, sfxFwip);
    cT(7800, () => {
        showCutin('cs2-pov', 1000);
        drawPixelArt('pov-gl', spriteGlove, 6);
        drawPixelArt('pov-gr', spriteGlove, 6);
        sfxWhoosh();
        playNoise(0.5, 0.22);
    });

    cT(8800, () => {
        chaseShowScene('cs3');
        drawPixelArt('cs3-scout', spriteDetective, 5);
        drawPixelArt('cs3-ballc', spriteBall, 4);
        drawPixelArt('cs3-phantomfar', spriteKid, 4);
        drawPixelArt('cs3-phantomfall', spriteKid, 4);
    });
    cT(10050, sfxKick);
    cT(10100, sfxWhoosh);
    cT(11150, () => { playNoise(0.3, 0.35); playTone(70, 'sine', 0.35, 0.25); });

    cT(13400, () => {
        chaseShowScene('cs4');
        drawPixelArt('cs4-phantom', spriteKid, 5);
        drawPixelArt('cs4-dan', spriteDetective, 5);
    });

    cT(16800, () => {
        chaseShowScene('cs5');
        drawPixelArt('cs5-heli', spriteHeli, 5);
        drawPixelArt('cs5-b1', spriteSpy, 4);
        drawPixelArt('cs5-b2', spriteSpy, 4);
        drawPixelArt('cs5-phantom', spriteKid, 5);
        drawPixelArt('cs5-dan', spriteDetective, 5);
        playNoise(0.3, 0.3);
    });
    cT(17100, () => playTone(85, 'sawtooth', 0.9, 0.18));
    cT(18500, () => {
        document.getElementById('cutin-eye').classList.add('evil');
        showCutin('cutin-eye', 750);
        drawPixelArt('cutin-eye-cv', spriteEye, 15);
        sfxGlint();
    });
    cT(18100, sfxGunshot);
    cT(18220, sfxGunshot);
    cT(18340, sfxGunshot);
    cT(18460, sfxGunshot);
    cT(19000, sfxGunshot);
    cT(19120, sfxGunshot);
    cT(19240, sfxGunshot);
    cT(19360, sfxGunshot);
    cT(19480, sfxGunshot);
    cT(20200, sfxKick);
    cT(20750, () => { sfxBoom(false); csShake(); });
    cT(21000, () => document.getElementById('cs5').classList.add('cs-slowmo'));
    cT(21700, () => {
        document.getElementById('cs5').classList.remove('cs-slowmo');
        playNoise(0.4, 0.3);
    });

    cT(22200, () => {
        chaseShowScene('cs6');
        sfxBoom(true);
        const box = document.getElementById('cs6-particles');
        box.innerHTML = '';
        const colors = ['#e8e6e0', '#a8271f', '#e8e6e0', '#c23b2e'];
        for (let i = 0; i < 26; i++) {
            const sp = document.createElement('span');
            const ang = Math.random() * Math.PI * 2;
            const dist = 160 + Math.random() * 320;
            sp.style.setProperty('--px', Math.cos(ang) * dist + 'px');
            sp.style.setProperty('--py', Math.sin(ang) * dist + 'px');
            sp.style.background = colors[i % colors.length];
            box.appendChild(sp);
        }
    });
    cT(23500, () => {
        document.getElementById('cs6-title').classList.add('show');
        document.getElementById('cs6-ring').classList.add('show');
        csShake();
        sfxTach(); setTimeout(sfxTach, 70); setTimeout(sfxTach, 140); setTimeout(sfxTach, 210);
    });
    cT(24700, () => {
        document.getElementById('cs6-sub').classList.add('show');
        document.querySelector('.chase-skip').textContent = tx('Vào game ►');
    });
    cT(28000, finishChase);
}

function finishChase() {
    if (chaseDone) return;
    chaseDone = true;
    chaseTimers.forEach(clearTimeout);
    chaseTimers = [];
    hideCutins();
    const s = document.getElementById('chase-screen');
    s.classList.remove('active', 'cs-shake');
    document.querySelector('.screen.active').inert = false;
    document.getElementById('game-header').inert = false;
    if (document.getElementById('intro-screen').classList.contains('active')) switchScreen('mode-screen');
    else document.getElementById('watch-intro').focus({preventScroll:true});
}
document.getElementById('chase-screen')?.addEventListener('click', finishChase);

const modeChoices = [...document.querySelectorAll('.mode-card')];
function highlightMode(button) {
    for (const item of modeChoices) item.classList.toggle('chosen', item === button);
}
highlightMode(modeChoices[0]);
modeChoices.forEach(button => {
    button.addEventListener('focus', () => highlightMode(button));
    button.addEventListener('pointerenter', () => highlightMode(button));
});
document.addEventListener('keydown', event => {
    if (relayOnly || !chaseDone || !document.getElementById('mode-screen').classList.contains('active') ||
        document.querySelector('dialog[open]') || event.altKey || event.ctrlKey || event.metaKey) return;
    const delta = {ArrowLeft:-1, ArrowUp:-1, ArrowRight:1, ArrowDown:1}[event.key];
    const selected = modeChoices.findIndex(item => item.classList.contains('chosen'));
    if (delta) {
        event.preventDefault();
        modeChoices[(selected + delta + modeChoices.length) % modeChoices.length].focus();
    } else if (event.key === 'Enter' && event.target === document.body && !event.repeat) {
        modeChoices[selected].click();
    }
});

function backToModes() {
    if (document.getElementById('online-menu-screen').classList.contains('active')) onlineExit();
    else switchScreen('mode-screen');
}

function enterOffline() {
    switchScreen('init-screen');
}
function enterOnline() {
    if (typeof Peer === 'undefined') {
        showModal(tx('Chế độ Online cần kết nối mạng. Vui lòng kiểm tra internet rồi thử lại.'), 'alert');
        return;
    }
    switchScreen('online-menu-screen');
}

let modalConfirmCallback = null;
function showModal(message, type = 'alert', callback = null) {
    document.getElementById('custom-modal-text').innerHTML = message;
    modalConfirmCallback = callback;
    const btnCancel = document.getElementById('custom-modal-btn-cancel'), btnOk = document.getElementById('custom-modal-btn-ok');
    if (type === 'confirm') {
        btnCancel.style.display = 'inline-block'; btnOk.className = 'nes-btn is-error'; btnOk.innerText = tx('XÁC NHẬN');
        document.getElementById('custom-modal-text').style.textAlign = "center";
    } else {
        btnCancel.style.display = 'none'; btnOk.className = 'nes-btn is-primary'; btnOk.innerText = tx('ĐÃ HIỂU');
        document.getElementById('custom-modal-text').style.textAlign = "left";
    }
    const dialog = document.getElementById('custom-modal-overlay');
    dialog.setAttribute('aria-label', type === 'confirm' ? tx('Xác nhận') : tx('Thông báo'));
    dialog.oncancel = event => {
        event.preventDefault();
        closeModal(type !== 'confirm');
    };
    if (!dialog.open) dialog.showModal();
    (type === 'confirm' ? btnCancel : btnOk).focus({ preventScroll: true });
    dialog.scrollTop = 0;
}

function closeModal(accepted = false) {
    const callback = modalConfirmCallback;
    modalConfirmCallback = null;
    document.getElementById('custom-modal-overlay').close();
    if (accepted && callback) callback();
}

document.getElementById('custom-modal-btn-ok').onclick = () => closeModal(true);

const ruleSlides = [
    `
    <h3>${tx("1. TỔNG QUAN CHUYÊN ÁN")}</h3>
    <div class="rule-art-row"><canvas id="rule-art-bubble" class="pixel-canvas"></canvas></div>
    <p>${tx("Bạn và nhóm đang tham gia một cuộc họp kín. Hệ thống sẽ phát cho mỗi người 1")} <b>${tx("Hồ sơ mật")}</b> ${tx("chứa 1 Mật Lệnh (Từ khóa).")}</p>
    <p>${tx("► Mỗi vòng, từng người sẽ dùng")} <b>${tx("1 câu/cụm từ ngắn gọn")}</b> ${tx("để miêu tả Mật Lệnh của mình.")}</p>
    <p>► <b>${tx("Lưu ý:")}</b> ${tx("Không được nói quá rõ (kẻ thù sẽ biết), cũng không được quá chung chung (đồng đội sẽ nghi ngờ).")}</p>
    <p>${tx("Sau khi miêu tả xong, cả nhóm sẽ")} <b>${tx("thảo luận và biểu quyết")}</b> ${tx("để tìm ra kẻ tình nghi và loại bỏ kẻ đó.")}</p>
    `,
    `
    <h3>${tx("2. CÁC THẾ LỰC TÌNH BÁO")}</h3>
    <div class="rule-role-card"><canvas id="rule-art-dan" class="pixel-canvas"></canvas><b style="color:var(--dan)">${tx("THÁM TỬ (DÂN LÀNG)")}</b><span>${tx("Chiếm số đông. Cùng nhận chung 1 Từ khóa. Phải tìm và loại trừ mọi kẻ xâm nhập để chiến thắng.")}</span></div>
    <div class="rule-role-card"><canvas id="rule-art-spy" class="pixel-canvas"></canvas><b style="color:var(--spy)">${tx("ÁO ĐEN (GIÁN ĐIỆP)")}</b><span>${tx("Nhận Từ khóa")} <b>${tx("khác biệt nhưng rất giống")}</b> ${tx("với Thám tử. Phải diễn sâu để trà trộn. Thắng khi sống sót đến lúc số lượng ngang bằng Thám tử.")}</span></div>
    <div class="rule-role-card"><canvas id="rule-art-kid" class="pixel-canvas"></canvas><b style="color:var(--kid)">${tx("SIÊU TRỘM")}</b><span>${tx("Không nhận từ khóa nào! Phải \"hóng hớt\" để bịa câu miêu tả. Có thể")} <b>${tx("Lật Kèo")}</b> ${tx("thắng độc lập nếu bị bắt nhưng đoán trúng Mật lệnh của Thám tử.")}</span></div>
    `,
    `
    <h3>${tx("3. CƠ CHẾ BOM HẸN GIỜ (C4)")}</h3>
    <div class="rule-art-row"><canvas id="rule-art-boom" class="pixel-canvas"></canvas></div>
    <p>${tx("Khi quản trò kích hoạt C4, ván game sẽ biến thành cuộc chiến sinh tồn:")}</p>
    <p class="rule-warn">${tx("Bộ từ C4 là mức")} <b>${tx("SIÊU KHÓ")}</b>${tx(": hai mật lệnh gần như đồng nhất, chỉ khác nhau từng sắc thái!")}</p>
    <p>${tx("► Hệ thống cấp một")} <b>${tx("Mã PIN (4 số)")}</b> ${tx("cho 1 Thám Tử (Chuyên gia thật) VÀ 1 Áo Đen (Kẻ mạo danh). Cả 2 đều không biết thân phận thật của mình lúc bốc bài!")}</p>
    <p>${tx("► Đồng hồ đếm ngược bắt đầu khi vòng điều tra mở ra.")} <b>${tx("C4 chỉ được mở khóa")}</b> ${tx("sau khi có 1 người bị bắt giữ thành công.")}</p>
    <p>${tx("► Nhóm phải cãi nhau xem ai giữ mã PIN thật. Người cầm máy nhập PIN, sau đó nhập")} <b>${tx("TỪ KHÓA CỦA ÁO ĐEN")}</b> ${tx("để gỡ bom.")}</p>
    <p class="rule-warn">${tx("► Chỉ có 1 lần cắt dây! Nhập đúng: Thám tử thắng ngay. Hết giờ hoặc nhập sai: Bom nổ, Áo đen thắng!")}</p>
    `,
    `
    <h3>${tx("4. HỆ THỐNG ĐIỂM THƯỞNG")}</h3>
    <div class="rule-art-row"><canvas id="rule-art-trophy" class="pixel-canvas"></canvas></div>
    <p>${tx("Điểm được cộng tự động qua các ván (giá trị mặc định — quản trò có thể chỉnh):")}</p>
    <div class="rule-point-row" style="color:var(--dan)"><span>${tx("Thám tử còn sống")}</span><b>${tx("+3đ")}</b></div>
    <div class="rule-point-row" style="color:var(--dan)"><span>${tx("Thám tử hi sinh")}</span><b>${tx("+2đ")}</b></div>
    <div class="rule-point-row" style="color:var(--spy)"><span>${tx("Áo đen chiến thắng")}</span><b>${tx("+5đ")}</b></div>
    <div class="rule-point-row" style="color:var(--kid)"><span>${tx("Siêu trộm sống sót")}</span><b>${tx("+6đ")}</b></div>
    <div class="rule-point-row" style="color:var(--kid)"><span>${tx("Siêu trộm lật kèo")}</span><b>${tx("+10đ")}</b></div>
    <div class="rule-point-row" style="color:var(--gold)"><span>${tx("MVP gỡ bom thành công")}</span><b>${tx("+10đ")}</b></div>
    <div class="rule-point-row" style="color:var(--bad)"><span>${tx("Bom nổ: Áo đen ăn điểm, phe khác")}</span><b>${tx("0đ")}</b></div>
    `
];

let currentRuleSlide = 0;

function drawRuleSlideArt() {
    if (currentRuleSlide === 0) drawPixelArt('rule-art-bubble', spriteBubble, 5);
    else if (currentRuleSlide === 1) {
        drawPixelArt('rule-art-dan', spriteDetective, 4);
        drawPixelArt('rule-art-spy', spriteSpy, 4);
        drawPixelArt('rule-art-kid', spriteKid, 4);
    }
    else if (currentRuleSlide === 2) drawPixelArt('rule-art-boom', spriteDynamite, 3);
    else if (currentRuleSlide === 3) drawPixelArt('rule-art-trophy', spriteTrophy, 4);
}

function changeRuleSlide(dir) {
    currentRuleSlide += dir;
    if(currentRuleSlide < 0) currentRuleSlide = 0;
    if(currentRuleSlide >= ruleSlides.length) currentRuleSlide = ruleSlides.length - 1;

    const content = document.getElementById('rule-slide-content');
    content.innerHTML = ruleSlides[currentRuleSlide];
    document.getElementById('rule-slider-container').scrollTop = 0;
    drawRuleSlideArt();
    content.classList.remove('rule-slide-anim');
    void content.offsetWidth;
    content.classList.add('rule-slide-anim');

    document.getElementById('rule-prev-btn').style.visibility = (currentRuleSlide === 0) ? 'hidden' : 'visible';
    document.getElementById('rule-next-btn').style.visibility = (currentRuleSlide === ruleSlides.length - 1) ? 'hidden' : 'visible';
    document.getElementById('rule-page-indicator').innerText = tx('TRANG ') + (currentRuleSlide + 1) + ' / ' + ruleSlides.length;
    document.querySelectorAll('#rule-progress i').forEach((dot, i) => dot.classList.toggle('on', i === currentRuleSlide));
}

function showRules() {
    currentRuleSlide = 0;
    let html = `
        <div class="rule-header">
            <span class="case-classified-stamp">${tx("TUYỆT MẬT")}</span>
            <h3>${tx("HỒ SƠ HƯỚNG DẪN")}</h3>
            <span class="rule-file-no">FILE #CC-101</span>
        </div>
        <div id="rule-slider-container">
            <div id="rule-slide-content"></div>
        </div>
        <div class="rule-nav">
            <button id="rule-prev-btn" aria-label="${tx("Trang trước")}" class="nes-btn" onclick="changeRuleSlide(-1)">◀</button>
            <div>
                <div id="rule-progress"><i></i><i></i><i></i><i></i></div>
                <span id="rule-page-indicator"></span>
            </div>
            <button id="rule-next-btn" aria-label="${tx("Trang sau")}" class="nes-btn" onclick="changeRuleSlide(1)">▶</button>
        </div>
    `;
    showModal(html, 'alert');
    document.getElementById('custom-modal-overlay').setAttribute('aria-label', tx('Luật chơi'));
    changeRuleSlide(0);
}

const COLORS = {
    '0':'transparent', '1':'#4a3018', '2':'#ffcba4', '3':'#2980b9',
    '4':'#2b2b2b', '5':'#ecf0f1', '6':'#000000',
    '8':'#e74c3c', '9':'#95a5a6', 'A':'#f1c40f',
    'B':'#e3a857', 'C':'#c07b32'
};

const spriteDetective = ["0000100000", "0001111000", "0011111100", "0012222100", "0056226500", "0022222200", "0003883000", "0033553300", "0333553330", "0333333330", "0660000660"];
const spriteSpy = ["0004444000", "0004444000", "0009999000", "0444444440", "0022626200", "0022222200", "0000220000", "0004444000", "0044444400", "0444444440", "0440000440"];
const spriteKid = ["0005555000", "0055555500", "0033333300", "0555555550", "0022623200", "0022222200", "0005555000", "0055855500", "0555555550", "0555555550", "0550000550"];
// Bóng đen nghi phạm với hai mắt trắng — chỉ được thay bằng linh vật thật sau khi hồ sơ bị đóng.
const spriteSuspect = ["0000440000",
    "0004444000",
    "0044444400",
    "0045445400", // Đôi mắt trắng dã (màu 5)
    "0044444400",
    "0044555400", // Nụ cười nhếch mép lệch sang một bên
    "0004444000", // Cổ / Vai
    "0044444400", // Thân hình
    "0444444440", // Tay đang đánh xa
    "0444444440", // Chân
    "0440000440"];
const spriteBee = ["0005550055500","0055555055555","0005550005550","0000AAAAAAA00","000AA6666AA00","000AAAAAAAA00","000AA6666AA00","0000AAAAAAA00","000000AA00000","0000006600000","0000000600000"];
const spritePill = ["0666600000","6BBBB66660","6AAAAAAAB6","6555555556","6BBBBBBBB6","6AA888AAA6","6AAA8AAA56","0666666660"];
const spriteBubble = [
    "0555555550",
    "5444444445",
    "54A44A4445",
    "5444444445",
    "5444444445",
    "0544444440",
    "0054444400",
    "0005444000",
    "0000500000"
];
const spriteTrophy = [
    "AA0000000AA",
    "0A0000000A0",
    "00AAAAAAAA0",
    "000AAAAAA00",
    "000AAAAAA00",
    "0000AAAA000",
    "00000AA0000",
    "00000AA0000",
    "0000AAAA000",
    "000AAAAAA00"
];
const spriteGem = [
    "00300",
    "03330",
    "33333",
    "03330",
    "00300"
];
const spriteBall = [
    "055550",
    "555555",
    "566655",
    "566655",
    "555555",
    "055550"
];
const spriteHeli = [
    "0000000000000000",
    "0000099000000000",
    "0666666666000000",
    "0626666666699900",
    "0666666666669900",
    "0009900099000000"
];
// Mat anime cuong dao — dung cho cut-in glint (monocle vẽ bằng CSS)
const spriteEye = [
    "0000000000000000",
    "0000666666660000",
    "0006666666660000",
    "0005555555550000",
    "0055555555555000",
    "0055666655555000",
    "0055666555555000",
    "0055555555555000",
    "0005555555550000",
    "0000000000000000"
];
// Sung bai cua Sieu Trom — nong dai, duoi tay co, nap san quan bai do
const spriteCardGun = [
    "000008800000",
    "005555555555",
    "005555555555",
    "005550600000",
    "005550000000",
    "005550000000",
    "005550000000",
    "006660000000"
];
const spriteCard = [
    "0555555",
    "5666655",
    "5555555",
    "5666555",
    "5555555",
    "5665555",
    "5555555",
    "0555555"
];
const spriteGlove = [
    "0555550",
    "5555555",
    "5555555",
    "0555550",
    "0003300"
];

const spriteDynamite = [
    "000000070000000077000700000000000000000000",
    "000000007700000700007000000000000000000000",
    "00BBBB6BBBBBBBBBBBBBBBBBBBBBBBBBB6BBBB0000",
    "00BBBB6BBBBBBBBBBBBBBBBBBBBBBBBBB6BBBB0000",
    "00CCCC6CCCCCCCCCCCCCCCCCCCCCCCCCC6CCCC0000",
    "00BBBB6444444444444444444444444446BBBB0000",
    "00BBBB6446666666666666666444444446BBBB0000",
    "00CCCC6446666666666666666444955946CCCC0000",
    "00BBBB64A6666666666666666444555546BBBB0000",
    "00BBBB64A6666666666666666444555546BBBB0000",
    "00CCCC64A6666666666666666444955946CCCC0000",
    "00BBBB6444444444444444444444444446BBBB0000",
    "00BBBB64444A44A4444449944444444446BBBB0000",
    "00CCCC6CCCCCCCCCCCCCCCCCCCCCCCCCC6CCCC0000",
    "00BBBB6BBBBBBBBBBBBBBBBBBBBBBBBBB6BBBB0000",
    "00BBBB6BBBBBBBBBBBBBBBBBBBBBBBBBB6BBBB0000",
    "00CCCC6CCCCCCCCCCCCCCCCCCCCCCCCCC6CCCC0000",
    "000000000000000000000000000000000000000000"
];

// Even rows, so the last card never sits alone: 6 people are 3 + 3, not 5 + 1.
function evenCols(n) { return n <= 5 ? n : Math.ceil(n / Math.ceil(n / 5)); }

function drawPixelArt(canvasOrId, matrix, scale) {
    const canvas = typeof canvasOrId === 'string' ? document.getElementById(canvasOrId) : canvasOrId;
    if(!canvas) return;
    const ctx = canvas.getContext('2d'); canvas.width = matrix[0].length * scale; canvas.height = matrix.length * scale;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for(let y=0; y<matrix.length; y++) {
        for(let x=0; x<matrix[y].length; x++) {
            if(matrix[y][x] !== '0') { ctx.fillStyle = COLORS[matrix[y][x]]; ctx.fillRect(x*scale, y*scale, scale, scale); }
        }
    }
}

/* --- GLOBAL VARIABLES --- */
let currentSessionId = null;
let globalScores = Object.create(null); let playerNamesInput = []; let players = []; let unassignedRoles = [];
let currentPlayerIndex = 0; let currentSpeakerIndex = 0; let pillPickCounter = 0;
let civilianWordToGuess = ""; let spyWordToGuess = ""; let hasShotCurrentTurn = false; let playedHistory = [];
let isReviewMode = false; let currentWinner = null; let roundPoints = {};
let pendingGameConfig = null; let lastElimination = null; let roundHistory = [];
let currentCaseMeta = { number: 'CASE #---', title: tx('HỒ SƠ ĐANG KHỞI TẠO') };
const CASE_TITLES = [
    tx('Ngọn hải đăng im lặng'), tx('Nửa đêm ở bến số chín'),
    tx('Chuyến tàu đêm cuối cùng'), tx('Cuốn sổ thất lạc'),
    tx('Mật mã nhà kính'), tx('Chứng cứ của người thợ đồng hồ'), tx('Nhiễu sóng kênh số bảy')
]; // Đã rút vụ án C4 ra khỏi danh sách random thường

function createCaseMeta() {
    // Kiểm tra trực tiếp xem chế độ C4 có đang bật không
    const isC4Enabled = document.getElementById('cb-defuser').checked;

    currentCaseMeta = {
        number: `CASE #${String(Math.floor(1 + Math.random() * 999)).padStart(3, '0')}`,
        title: isC4Enabled
            ? tx('CUỘC HẸN TRÊN MÁI NHÀ')
            : CASE_TITLES[Math.floor(Math.random() * CASE_TITLES.length)]
    };
}

function renderCaseIdentity() {
    document.querySelectorAll('.case-number').forEach(el => { el.innerText = currentCaseMeta.number; });
    document.querySelectorAll('.case-title').forEach(el => { el.innerText = currentCaseMeta.title; });
}

function showCaseRevealFlash(label = tx('HỒ SƠ MẬT ĐÃ MỞ')) {
    const flash = document.getElementById('case-reveal-flash');
    flash.querySelector('.case-reveal-flash__label').innerText = label;
    flash.classList.remove('active');
    void flash.offsetWidth;
    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), 560);
}

function showArrestStamp() {
    const overlay = document.getElementById('case-arrest-overlay');
    overlay.classList.remove('active');
    void overlay.offsetWidth;
    overlay.classList.add('active');
    setTimeout(() => overlay.classList.remove('active'), 780);
}

let timerInterval = null;
let totalSeconds = 0;
let isTimerActive = false;

let isDefuserMode = false;
let defuserPinCode = "";
let c4Unlocked = false;
let c4PermanentlyLocked = false;
let defuseAttemptUsed = false;
let defusePinAttemptsLeft = 3;

const DEFAULT_SCORE_SETTINGS = Object.freeze({ danAlive: 3, danDead: 2, spyWin: 5, kidSurvive: 6, kidHack: 10, defuseWin: 10, timeOutPenalty: 0 });
let currentScoreSettings = { ...DEFAULT_SCORE_SETTINGS };

document.addEventListener("DOMContentLoaded", () => {
    if (relayOnly) {
        syncMusicButton();
        enterContra();
        return;
    }
    drawPixelArt('intro-bee', spriteBee, 10);
    updateGameMusic();
    drawPixelArt('bee-logo', spriteBee, 3);
    drawPixelArt('main-logo-1', spriteDetective, 8);
    drawPixelArt('main-logo-2', spriteSpy, 8);
    drawPixelArt('main-logo-3', spriteKid, 8);

    drawPixelArt('bomb-icon', spriteDynamite, 6);

    const confettiLayer = document.getElementById('confetti-layer');
    const palette = ['var(--gold)', 'var(--spy)', 'var(--dan)', 'var(--kid)', '#e0e0e0'];
    for (let i = 0; i < 16; i++) {
        const piece = document.createElement('span');
        piece.style.left = (Math.random() * 100) + 'vw';
        piece.style.width = piece.style.height = (4 + Math.random() * 5) + 'px';
        piece.style.background = palette[i % palette.length];
        piece.style.animationDelay = (Math.random() * 2.2) + 's';
        piece.style.animationDuration = (2.6 + Math.random() * 2) + 's';
        confettiLayer.appendChild(piece);
    }

    updateMenuButtons();
    updateC4Settings();
    updateCustomPairSettings();
    syncMusicButton();
    drawPixelArt('mode-dan', spriteDetective, 8);
    drawPixelArt('mode-spy', spriteSpy, 8);
    drawPixelArt('mode-contra', spriteKid, 8);
    drawPixelArt('om-dan', spriteDetective, 5);
    drawPixelArt('om-spy', spriteSpy, 5);
    drawPixelArt('om-kid', spriteKid, 5);
    const inviteCode = new URLSearchParams(location.search).get('p');
    if (inviteCode && /^[A-Z0-9]{5}$/i.test(inviteCode) && typeof Peer !== 'undefined') {
        document.getElementById('online-code').value = inviteCode.toUpperCase();
        switchScreen('online-menu-screen');
    } else if (location.hash === '#menu' || readProgress('sessionStorage', CASE_SLOT) ||
        (performance.getEntriesByType('navigation')[0]?.type === 'reload' && readArcadeSave())) {
        switchScreen('mode-screen');
    }
    try {
        const saved = JSON.parse(sessionStorage.getItem('cc_online'));
        if (saved && saved.code && !inviteCode) {
            document.getElementById('online-code').value = saved.code;
            document.getElementById('online-name').value = saved.name || '';
        }
    } catch (e) {}
});

if (!relayOnly && !document.body.dataset.invitePage && location.protocol !== 'file:' && 'serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
}

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && keepAwake) requestWakeLock();
});

document.addEventListener('keydown', (e) => {
    if (relayOnly) return;
    if (chaseDone && document.getElementById('intro-screen').classList.contains('active') &&
        ['Escape','Enter',' '].includes(e.key) && !['intro-skip','case-music','lang-switch'].includes(e.target.id)) {
        e.preventDefault();
        if (e.key === 'Escape') openGameMenu();
        else if (!e.repeat) finishIntro();
        return;
    }
    if (!chaseDone && ['Escape', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) finishChase();
    }
});

function readSessions() {
    try { return JSON.parse(localStorage.getItem('uc_all_sessions')) || {}; } catch (e) { return {}; }
}

function esc(text) {
    return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function updateMenuButtons() {
    let allSessions = readSessions();
    if (Object.keys(allSessions).length > 0) document.getElementById('btn-continue').style.display = 'inline-block';
    else document.getElementById('btn-continue').style.display = 'none';
}

function saveData() {
    let allSessions = readSessions();
    if (!currentSessionId) currentSessionId = 'CASE_' + Date.now();
    let sessionName = playerNamesInput.length > 0 ? tx("Hồ Sơ: ") + playerNamesInput.slice(0, 3).join(", ") + (playerNamesInput.length > 3 ? "..." : "") : tx("Hồ sơ Trống");
    allSessions[currentSessionId] = {
        name: sessionName, date: new Date().toLocaleString(isEnglish ? 'en-GB' : 'vi-VN'), players: playerNamesInput,
        scores: globalScores, history: playedHistory, scoreSettings: currentScoreSettings
    };
    saveProgress('localStorage', 'uc_all_sessions', allSessions);
    updateMenuButtons();
}

function stopTimer() {
    clearInterval(timerInterval);
    isTimerActive = false;
    document.getElementById('bomb-container').style.display = 'none';
}

function switchScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
    placeLanguageButton();
    updateGameMusic();
    document.body.classList.toggle('victory-party', screenId === 'victory-screen' || screenId === 'online-victory-screen');
    window.scrollTo(0, 0);
    if (screenId === 'setup-screen') {
        updateRecentPlayers();
        updateRoleCount();
    }
}

function startNewSession() {
    requestFullScreen();
    stopTimer();
    releaseWakeLock();
    currentSessionId = 'CASE_' + Date.now(); playerNamesInput = []; globalScores = Object.create(null); playedHistory = [];
    currentScoreSettings = { ...DEFAULT_SCORE_SETTINGS };
    prepareTeamSetup();
}

function prepareTeamSetup() {
    document.getElementById('player-name').value = '';
    document.getElementById('input-spies').value = 1;
    document.getElementById('input-kids').value = 1;
    document.getElementById('cb-defuser').checked = false;
    document.getElementById('input-timer').value = 5;
    updateC4Settings();
    clearNameError();
    resetCustomPairSettings();
    updateNameList();
    switchScreen('setup-screen');
}

function showLoadScreen() {
    requestFullScreen(); stopTimer(); releaseWakeLock();
    let allSessions = readSessions();
    const list = document.getElementById('session-list');
    list.replaceChildren();
    const ids = Object.keys(allSessions).sort((a, b) => b.localeCompare(a));
    if (!ids.length) list.textContent = tx('Chưa có đội hình nào trên thiết bị này.');
    for (const id of ids) {
        const session = allSessions[id];
        const row = document.createElement('div');
        const open = document.createElement('button');
        const remove = document.createElement('button');
        open.innerHTML = '<small>' + esc(session.date) + ' · ' + session.players.length +
            tx(' người</small>') + esc(session.players.join(', ') || tx('Đội hình trống'));
        open.onclick = () => loadSession(id);
        remove.textContent = tx('Xóa');
        remove.onclick = () => deleteSession(id);
        row.append(open, remove);
        list.appendChild(row);
    }
    switchScreen('load-screen');
}

function loadSession(id) {
    if (readProgress('sessionStorage', CASE_SLOT)?.currentSessionId === id) {
        showModal(tx('Đội này còn một ván dở. Bỏ ván đó để sửa đội hình?'), 'confirm', () => {
            discardCase();
            loadSession(id);
        });
        return;
    }
    let allSessions = readSessions(), s = allSessions[id];
    if(s) {
        currentSessionId = id; playerNamesInput = s.players || []; globalScores = Object.assign(Object.create(null), s.scores); playedHistory = s.history || [];
        currentScoreSettings = Object.assign({}, DEFAULT_SCORE_SETTINGS, s.scoreSettings || {});
        prepareTeamSetup();
    }
}

function deleteSession(id) {
    showModal(tx("<div style='text-align:center'>Xóa vĩnh viễn đội hình và điểm số này khỏi thiết bị?</div>"), "confirm", () => {
        let allSessions = readSessions(); delete allSessions[id];
        if (readProgress('sessionStorage', CASE_SLOT)?.currentSessionId === id) discardCase();
        localStorage.setItem('uc_all_sessions', JSON.stringify(allSessions)); showLoadScreen(); updateMenuButtons();
    });
}

function exitToMenu() {
    stopTimer();
    releaseWakeLock();
    switchScreen('init-screen');
    updateMenuButtons();
}

function openScoreSettings() {
    document.getElementById('setting-dan-alive').value = currentScoreSettings.danAlive;
    document.getElementById('setting-dan-dead').value = currentScoreSettings.danDead;
    document.getElementById('setting-spy-win').value = currentScoreSettings.spyWin;
    document.getElementById('setting-kid-survive').value = currentScoreSettings.kidSurvive;
    document.getElementById('setting-kid-hack').value = currentScoreSettings.kidHack;
    document.getElementById('setting-defuse-win').value = currentScoreSettings.defuseWin;
    document.getElementById('setting-timeout-penalty').value = currentScoreSettings.timeOutPenalty;
    document.getElementById('score-settings-overlay').showModal();
}

function closeScoreSettings(saveDataFlag) {
    if(saveDataFlag) {
        currentScoreSettings.danAlive = parseInt(document.getElementById('setting-dan-alive').value) || 0;
        currentScoreSettings.danDead = parseInt(document.getElementById('setting-dan-dead').value) || 0;
        currentScoreSettings.spyWin = parseInt(document.getElementById('setting-spy-win').value) || 0;
        currentScoreSettings.kidSurvive = parseInt(document.getElementById('setting-kid-survive').value) || 0;
        currentScoreSettings.kidHack = parseInt(document.getElementById('setting-kid-hack').value) || 0;
        currentScoreSettings.defuseWin = parseInt(document.getElementById('setting-defuse-win').value) || 0;
        currentScoreSettings.timeOutPenalty = parseInt(document.getElementById('setting-timeout-penalty').value) || 0;
        saveData();
    }
    document.getElementById('score-settings-overlay').close();
}

function setupError() {
    const spies = document.getElementById('input-spies');
    const kids = document.getElementById('input-kids');
    const timer = document.getElementById('input-timer');
    if (!spies.validity.valid) return tx('Cần ít nhất 1 Áo đen. Hãy nhập số nguyên.');
    if (!kids.validity.valid) return tx('Số Siêu trộm phải là số nguyên từ 0 trở lên.');
    if (!timer.disabled && !timer.validity.valid) return tx('Nhập số phút từ 1 đến 60, không dùng số lẻ.');
    const minPlayers = Math.max(4, 2 * (spies.valueAsNumber + kids.valueAsNumber));
    const missing = minPlayers - playerNamesInput.length;
    if (missing > 0) return tx('Cần thêm ') + missing + tx(' người cho đội hình này.');
    return '';
}

function updateRoleCount() {
    const spies = document.getElementById('input-spies').valueAsNumber;
    const kids = document.getElementById('input-kids').valueAsNumber;
    const count = playerNamesInput.length;
    const error = setupError();
    document.getElementById('player-count').textContent = count + tx(' người');
    document.getElementById('calc-civilians').textContent =
        Number.isInteger(spies) && spies >= 1 && Number.isInteger(kids) && kids >= 0
            ? Math.max(0, count - spies - kids) : '–';
    document.getElementById('setup-status').textContent = error || tx('Đã đủ người. Sẵn sàng chia vai!');
    document.getElementById('start-game').disabled = !!error;
}

function collectKnownPlayers() {
    const freq = new Map();
    Object.values(readSessions()).forEach((s) => {
        const list = Array.isArray(s.players) ? s.players : [];
        list.forEach((n) => {
            const cur = freq.get(n) || { name: n, count: 0 };
            cur.count++;
            freq.set(n, cur);
        });
    });
    return [...freq.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi')).slice(0, 24);
}

function updateRecentPlayers() {
    const wrap = document.getElementById('recent-players-wrap');
    const box = document.getElementById('recent-players');
    if (!wrap || !box) return;
    box.innerHTML = '';
    const known = collectKnownPlayers().filter(p => !playerNamesInput.some(n => normalizeWordKey(n) === normalizeWordKey(p.name)));
    if (known.length === 0) { wrap.style.display = 'none'; return; }
    wrap.style.display = 'block';
    known.forEach(p => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'recent-player-chip';
        btn.textContent = p.name;
        btn.onclick = () => {
            document.getElementById('player-name').value = p.name;
            addPlayerName();
        };
        box.appendChild(btn);
    });
}

function clearNameError() {
    document.getElementById('name-error').textContent = '';
    document.getElementById('player-name').removeAttribute('aria-invalid');
}

function addPlayerName() {
    const input = document.getElementById('player-name');
    const name = input.value.normalize('NFC').trim().replace(/\s+/g, ' ');
    const duplicate = playerNamesInput.some(n => normalizeWordKey(n) === normalizeWordKey(name));
    if (!name || duplicate) {
        input.setAttribute('aria-invalid', 'true');
        document.getElementById('name-error').textContent = duplicate
            ? tx('Tên này đã có trong đội. Hãy chọn tên khác.') : tx('Hãy nhập tên người chơi.');
        input.focus();
        input.select();
        return;
    }
    playerNamesInput.push(name);
    globalScores[name] = 0;
    input.value = '';
    clearNameError();
    updateNameList();
    updateRoleCount();
    saveData();
    updateRecentPlayers();
    input.focus();
}

function removePlayer(index) {
    delete globalScores[playerNamesInput[index]];
    playerNamesInput.splice(index, 1);
    clearNameError();
    updateNameList();
    updateRoleCount();
    saveData();
    updateRecentPlayers();
}

function movePlayerUp(index) {
    if(index > 0) {
        let temp = playerNamesInput[index]; playerNamesInput[index] = playerNamesInput[index-1]; playerNamesInput[index-1] = temp;
        updateNameList(); saveData();
    }
}
function movePlayerDown(index) {
    if(index < playerNamesInput.length - 1) {
        let temp = playerNamesInput[index]; playerNamesInput[index] = playerNamesInput[index+1]; playerNamesInput[index+1] = temp;
        updateNameList(); saveData();
    }
}

function updateNameList() {
    document.getElementById('name-list').innerHTML = playerNamesInput.map((name, i) => `
        <li>
            <span>${esc(name)}</span>
            ${tx("<button aria-label=\"Đưa")} ${esc(name)} ${tx("lên\" onclick=\"movePlayerUp(")}${i})" ${i === 0 ? 'disabled' : ''}>▲</button>
            ${tx("<button aria-label=\"Đưa")} ${esc(name)} ${tx("xuống\" onclick=\"movePlayerDown(")}${i})" ${i === playerNamesInput.length - 1 ? 'disabled' : ''}>▼</button>
            ${tx("<button aria-label=\"Xóa")} ${esc(name)}" onclick="removePlayer(${i})">×</button>
        </li>`).join('');
}
