// The browser may require a gesture, especially after a reload or a room invitation.
let musicScene = '', scoreTimer = 0, scoreBus = null;
const caseScenes = new Set(['handoff-screen','reveal-screen','select-review-screen','vote-screen',
    'result-screen','online-reveal-screen','online-game-screen']);
const bassNotes = [0,7,12,7,0,10,12,7];
const motifs = [
    [12,0,19,0,22,19,15,0,17,0,15,14,12,0,7,0],
    [19,0,22,24,0,22,19,0,15,17,0,19,17,0,14,0],
    [12,15,19,0,24,0,22,19,0,17,19,0,14,15,17,0],
    [24,22,19,17,15,0,12,0,14,17,19,0,12,0,0,0]
];

function syncPlaybackIndicator() {
    const playing = musicEnabled && scoreBus && audioCtx?.state === 'running';
    document.getElementById('music-toggle-btn')?.classList.toggle('playing', !!playing);
}

function silenceScore() {
    clearInterval(scoreTimer);
    scoreTimer = 0;
    if (scoreBus) {
        const retiring = scoreBus;
        retiring.gain.cancelScheduledValues(audioCtx.currentTime);
        retiring.gain.setTargetAtTime(0, audioCtx.currentTime, .012);
        setTimeout(() => retiring.disconnect(), 90);
        scoreBus = null;
    }
    syncPlaybackIndicator();
}

function stopGameMusic() {
    musicScene = '';
    silenceScore();
}

// Schedule short phrases against the audio clock. A dropped video frame never doubles a beat.
function scoreLevel(scene) { return scene === 'case' ? .18 : .37; }

// Night Shift, an original 16-bar loop. MIDI note numbers, 0 is a rest.
const nightShift = [
    [76,0,72,0,0,71,0,67,69,0,0,0,72,0,74,0],
    [76,0,0,79,0,76,74,0,72,0,69,0,0,0,0,0],
    [74,0,71,0,0,67,0,64,66,0,69,0,71,0,74,0],
    [72,0,0,0,71,0,69,0,68,0,0,0,64,0,0,0],
    [81,0,0,76,0,79,0,81,84,0,83,0,79,0,76,0],
    [77,0,0,0,76,0,72,0,69,0,0,72,0,76,0,0],
    [79,0,0,0,74,0,0,71,72,0,0,0,69,0,67,0],
    [68,0,71,0,74,0,76,0,0,0,0,0,0,0,0,0]
];
function playScore(scene) {
    if (scoreTimer || !initAudio()) return;
    const bus = scoreBus = audioCtx.createGain();
    syncPlaybackIndicator();
    bus.gain.value = scoreLevel(scene);
    bus.connect(gameOutput);
    let next = audioCtx.currentTime + .018, tick = 0;
    function note(freq, wave, length, level, slide = 1) {
        const osc = audioCtx.createOscillator(), env = audioCtx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, next);
        if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, next + length);
        env.gain.setValueAtTime(0, next);
        env.gain.linearRampToValueAtTime(level, next + .004);
        env.gain.exponentialRampToValueAtTime(.0001, next + length);
        osc.connect(env).connect(bus);
        osc.start(next);
        osc.stop(next + length + .005);
    }
    function schedule() {
        if (next < audioCtx.currentTime) next = audioCtx.currentTime + .01;
        while (next < audioCtx.currentTime + .12) {
            if (scene === 'theme') {
                const bar = (tick >> 4) % 16, step = tick % 16;
                const beat = .142;
                const hz = midi => 440 * 2 ** ((midi - 69) / 12);
                const root = [45,41,43,40,45,41,43,40,38,41,43,40,45,41,40,40][bar];
                const lead = nightShift[bar % 8][step];
                if (lead) note(hz(lead), 'square', beat * 2.7, .14);
                if (!(step % 2)) note(hz(root + [0,12,7,0,12,7,0,7][step/2]), 'triangle', .27, .48);
                if (step % 4 === 2) note(hz(root + 19), 'square', .07, .056);
                if (bar >= 8 && step % 2) note(hz(root + (step % 4 === 1 ? 24 : 31)), 'triangle', .16, .13);
                if (step === 0 || step === 8 || step === 11) note(146,'sine',.135,.46,.25);
                if (step === 4 || step === 12) note(460,'triangle',.085,.23,.22);
                tick++;
                next += beat;
                continue;
            }
            const step = tick % 16, bar = Math.floor(tick / 16) % 8;
            const chord = [0,-4,-2,-5][bar % 4];
            const pitch = key => 110 * 2 ** ((chord + key) / 12);
            const beat = .215;
            if (step % 2 === 0) note(pitch(bassNotes[step / 2]), 'triangle', beat * 2.2, .43);
            const key = motifs[bar % 4][step];
            if (key && step % 4 === 0) note(pitch(key + 12), 'triangle', beat * 1.7, .105);
            tick++;
            next += beat;
        }
    }
    schedule();
    scoreTimer = setInterval(schedule, 45);
}

function playBackgroundMusic() {
    if (!musicEnabled || document.hidden || (musicScene === 'theme' && scoreTimer)) return;
    stopGameMusic();
    musicScene = 'theme';
    playScore('theme');
}

function updateGameMusic() {
    const id = document.querySelector('.screen.active')?.id;
    const inCase = caseScenes.has(id);
    const showMusicButton = inCase || id === 'intro-screen';
    document.getElementById('case-music').hidden = !showMusicButton;
    if (!musicEnabled || document.hidden) return stopGameMusic();
    if (id === 'intro-screen' && chaseDone && !navigator.userActivation?.hasBeenActive) return stopGameMusic();
    if (!inCase) return playBackgroundMusic();
    if (musicScene === 'case' && scoreTimer) return;
    stopGameMusic();
    musicScene = 'case';
    playScore('case');
}
function unlockMusic() {
    if (!musicEnabled) return;
    if (audioCtx?.state === 'suspended') initAudio();
    if (!scoreTimer) updateGameMusic();
}
document.addEventListener('pointerdown', event => {
    if (!event.target.closest('#case-music,#music-toggle-btn')) unlockMusic();
}, {capture:true});
document.addEventListener('keydown', unlockMusic, {capture:true});
document.addEventListener('visibilitychange', updateGameMusic);
