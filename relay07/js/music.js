// Chip music scheduled against the audio clock, so a dropped frame never doubles a beat.
let scoreTimer = 0, scoreBus = null, scoreScene = '';
const motifs = [
    [12,0,19,0,22,19,15,0,17,0,15,14,12,0,7,0],
    [19,0,22,24,0,22,19,0,15,17,0,19,17,0,14,0],
    [12,15,19,0,24,0,22,19,0,17,19,0,14,15,17,0],
    [24,22,19,17,15,0,12,0,14,17,19,0,12,0,0,0]
];
const bassLine = [0,7,12,7,0,10,12,7];
// Root note, chord walk and speed for each of the ten stages.
const stageTunes = [
    [110,[0,-4,-2,-5],.128], [98,[0,3,-2,-4],.132], [123.47,[0,0,-1,-5],.12], [103.83,[0,-3,-5,-2],.134], [116.54,[0,-2,-4,-5],.108],
    [92.5,[0,3,5,-2],.13], [110,[0,1,0,-2],.116], [87.31,[0,-2,3,-4],.122], [130.81,[0,-1,-4,-5],.118], [98,[0,-4,-7,-5],.112]
];

function stopGameMusic() {
    clearInterval(scoreTimer);
    scoreTimer = 0; scoreScene = '';
    if (!scoreBus) return;
    const old = scoreBus;
    old.gain.setTargetAtTime(0, audioCtx.currentTime, .012);
    setTimeout(() => old.disconnect(), 90);
    scoreBus = null;
}
function updateGameMusic() {
    const playing = document.querySelector('.screen.active')?.id === 'game-screen';
    if (!musicEnabled || document.hidden || (playing && (G.paused || !['play', 'clear'].includes(G.state)))) return stopGameMusic();
    const scene = playing ? (G.boss ? 'boss' : 'run') + G.stageIdx : 'title';
    if (scene === scoreScene || !initAudio()) return;
    stopGameMusic();
    scoreScene = scene;
    playScore(playing ? stageTunes[G.stageIdx] : [110, [0,-4,-2,-5], .164], !!(playing && G.boss), playing ? G.stageIdx : 0);
}
function playScore([root, chords, pace], boss, shift) {
    const bus = scoreBus = audioCtx.createGain(), beat = boss ? pace * .86 : pace;
    bus.gain.value = .27;
    bus.connect(gameOutput);
    let next = audioCtx.currentTime + .02, tick = 0;
    function note(freq, wave, length, level, slide = 1) {
        const osc = audioCtx.createOscillator(), env = audioCtx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, next);
        if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, next + length);
        env.gain.setValueAtTime(0, next);
        env.gain.linearRampToValueAtTime(level, next + .004);
        env.gain.exponentialRampToValueAtTime(.0001, next + length);
        osc.connect(env).connect(bus);
        osc.start(next); osc.stop(next + length + .005);
    }
    function schedule() {
        if (next < audioCtx.currentTime) next = audioCtx.currentTime + .01;
        while (next < audioCtx.currentTime + .12) {
            const step = tick % 16, bar = (tick >> 4) % 8, chord = chords[bar % 4] + (boss && bar > 3 ? 1 : 0);
            const pitch = key => root * 2 ** ((chord + key) / 12);
            if (step % 2 === 0) note(pitch(bassLine[step / 2]), 'triangle', beat * 1.7, .46);
            const key = motifs[(bar + shift) % 4][(step + (boss ? 4 : 0)) % 16];
            if (key) note(pitch(key + 12), 'square', beat * (boss ? .9 : 1.6), boss ? .13 : .11);
            if (boss && step % 4 === 2) note(pitch(31), 'square', beat * .6, .06);
            if (step % 8 === 0 || (boss && step % 8 === 6)) note(146, 'sine', .13, .5, .25);
            if (step % 8 === 4) note(460, 'triangle', .08, .24, .22);
            tick++; next += beat;
        }
    }
    schedule();
    scoreTimer = setInterval(schedule, 45);
}
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => { if (!scoreTimer) updateGameMusic(); });
document.addEventListener('visibilitychange', updateGameMusic);
