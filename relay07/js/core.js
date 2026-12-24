// Storage, sound, dialogs and screens shared by the rest of the game.
function readStore(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function writeStore(key, value) {
    try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
function buzz(pattern) { try { navigator.vibrate?.(pattern); } catch {} }

const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx, gameOutput, pageTouched = false;
let musicEnabled = readStore('caseclosed_music_enabled') !== false;
// Opening the audio device can stall the page, so it waits for the first touch.
for (const type of ['pointerdown', 'keydown', 'click']) document.addEventListener(type, () => { pageTouched = true; }, { capture: true });
function initAudio() {
    if (!AudioContext || !pageTouched) return false;
    try {
        if (!audioCtx) {
            audioCtx = new AudioContext();
            gameOutput = audioCtx.createGain();
            gameOutput.connect(audioCtx.destination);
            syncGameOutput();
        }
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        return audioCtx.state !== 'closed';
    } catch { return false; }
}
function syncGameOutput() { if (gameOutput) gameOutput.gain.value = window.relayPlatform?.muted ? 0 : 1; }

function tone(freq, type, length, vol, slide = 1, wait = 0) {
    if (!initAudio()) return;
    const at = audioCtx.currentTime + wait, osc = audioCtx.createOscillator(), env = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, at + length);
    env.gain.setValueAtTime(vol, at);
    env.gain.exponentialRampToValueAtTime(.001, at + length);
    osc.connect(env).connect(gameOutput);
    osc.start(at); osc.stop(at + length);
}
let noiseData;
function noise(length, vol, cut = 6000) {
    if (!initAudio()) return;
    if (!noiseData) {
        noiseData = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
        const data = noiseData.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const at = audioCtx.currentTime, src = audioCtx.createBufferSource(), env = audioCtx.createGain(), low = audioCtx.createBiquadFilter();
    src.buffer = noiseData;
    low.type = 'lowpass'; low.frequency.value = cut;
    env.gain.setValueAtTime(vol, at);
    env.gain.exponentialRampToValueAtTime(.001, at + length);
    src.connect(low).connect(env).connect(gameOutput);
    src.start(at, Math.random() * .4, length);
}
const sfx = {
    shoot(k) {
        if (k === 'L') tone(1250, 'sawtooth', .12, .06, .3);
        else if (k === 'R') { noise(.16, .12, 1400); tone(190, 'square', .14, .07, .5); }
        else if (k === 'S') { noise(.07, .09); tone(420, 'square', .07, .06, .5); }
        else tone(k === 'M' ? 780 : 660, 'square', .055, .05, .5);
    },
    jump() { tone(260, 'square', .1, .05, 1.9); },
    flip() { tone(420, 'triangle', .14, .11, 2); },
    skill() { tone(520, 'triangle', .22, .16, 1.5); tone(1040, 'square', .13, .05, 1.3, .06); },
    hit() { tone(210, 'square', .04, .05, .7); },
    ping() { tone(1700, 'triangle', .07, .09, 1.2); },
    down() { tone(330, 'square', .13, .08, .35); noise(.08, .06, 2500); },
    boom(big) { noise(big ? .7 : .32, big ? .34 : .2, big ? 900 : 1500); tone(big ? 70 : 105, 'sine', big ? .5 : .24, big ? .34 : .2, .4); },
    hurt() { tone(240, 'sawtooth', .2, .13, .4); noise(.12, .12, 2200); },
    foe() { tone(300, 'square', .05, .03, .6); },
    lob() { tone(360, 'triangle', .16, .08, 1.6); },
    tick() { tone(1200, 'square', .04, .05); },
    pickup() { tone(780, 'square', .07, .07); tone(1170, 'square', .11, .07, 1, .07); },
    pod() { tone(540, 'triangle', .1, .08, 1.4); },
    crack() { noise(.12, .12, 1800); },
    splash() { noise(.25, .15, 3000); },
    slam() { noise(.4, .3, 500); tone(58, 'square', .3, .16, .6); },
    flame() { noise(.4, .13, 1100); },
    alarm() { for (let i = 0; i < 3; i++) tone(620, 'square', .13, .07, .75, i * .17); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 'square', .16, .09, 1, i * .12)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 'triangle', .24, .16, 1, i * .17)); },
    click() { tone(600, 'square', .06, .05); }
};
// Many hits can land on one frame. One voice per sound is enough.
for (const name in sfx) {
    const play = sfx[name];
    let last = 0;
    sfx[name] = arg => { const now = performance.now(); if (now - last < 32) return; last = now; play(arg); };
}

function showModal(html) {
    const box = document.getElementById('modal');
    box.querySelector('div').innerHTML = html;
    if (!box.open) box.showModal();
    box.scrollTop = 0;
}
// A dialog from the page itself, because some game portals block window.confirm.
function ask(text, yes) {
    showModal(`<p>${text}</p><button type="button" id="ask-yes">${tx('Đồng ý')}</button>`);
    document.getElementById('ask-yes').onclick = () => { document.getElementById('modal').close(); yes(); };
}
function switchScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    updateGameMusic();
}
function toggleMusic() {
    musicEnabled = !musicEnabled;
    writeStore('caseclosed_music_enabled', musicEnabled);
    syncMusicLabels();
    updateGameMusic();
}
function syncMusicLabels() {
    for (const b of document.querySelectorAll('.music-switch')) b.textContent = musicEnabled ? tx('Tắt nhạc') : tx('Bật nhạc');
}

let wakeLock = null;
async function holdScreen(on) {
    try {
        if (on && (!wakeLock || wakeLock.released)) wakeLock = await navigator.wakeLock?.request('screen');
        if (!on) { await wakeLock?.release(); wakeLock = null; }
    } catch {}
}
if (location.protocol !== 'file:' && 'serviceWorker' in navigator && window.isSecureContext && document.documentElement.dataset.edition !== 'portal')
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
