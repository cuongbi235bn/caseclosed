// Exercise both the supplied theme and the offline Web Audio score.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
    const browser=await chromium.launch();
    try {
        const p=await browser.newPage();
        p.setDefaultTimeout(15000);
        const errors=[];
        p.on('pageerror',e=>errors.push(e.message));
        const open=()=>p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
        const checkScore=async scene=>{
            await p.waitForFunction(scene=>musicScene===scene && scoreBus && audioCtx.state==='running',scene);
            await p.evaluate(()=>{
                window.meter=audioCtx.createAnalyser();
                scoreBus.connect(window.meter);
            });
            await p.waitForFunction(()=>{
                const samples=new Float32Array(meter.fftSize);
                meter.getFloatTimeDomainData(samples);
                return samples.some(v=>Math.abs(v)>.005);
            });
        };
        await open();
        await p.click('#intro-skip');
        await checkScore('theme');
        await p.click('#music-toggle-btn');
        assert(await p.evaluate(()=>!scoreBus && !scoreTimer));
        await p.click('#music-toggle-btn');
        await p.evaluate(()=>switchScreen('vote-screen'));
        await checkScore('case');
        assert(await p.evaluate(()=>musicScene==='case'));
        await p.click('#case-music');
        assert(await p.evaluate(()=>!musicEnabled && !scoreBus));
        await p.click('#case-music');
        await checkScore('case');
        await p.evaluate(()=>switchScreen('mode-screen'));
        await p.click('.arcade');
        await p.click('#arc-start');
        await p.click('[data-char=Dan]');
        await checkScore('arcade');
        await p.keyboard.press('p');
        assert(await p.evaluate(()=>!scoreBus && !scoreTimer));
        await p.keyboard.press('p');
        await checkScore('arcade');
        console.log('PASS theme playback, case & arcade audio signals, mute, pause, resume');
        // Opening audio can block for seconds, so a reloaded page must wait for the first tap.
        await open();
        await p.click('#intro-skip');
        await checkScore('theme');
        await p.click('#lang-switch');
        await p.waitForSelector('html[lang=en] #mode-screen.active');
        assert(await p.evaluate(()=>musicEnabled && !audioCtx));
        await p.mouse.click(5,5);
        await checkScore('theme');
        await p.click('#lang-switch');
        await p.waitForSelector('html[lang=vi] #mode-screen.active');
        console.log('PASS language switch loads without opening audio, first tap brings the music back');
        await p.route('**/*.mp3',route=>route.abort());
        await open();
        await p.click('#intro-skip');
        await checkScore('theme');
        await p.click('#music-toggle-btn');
        assert(await p.evaluate(()=>!scoreBus));
        await p.emulateMedia({reducedMotion:'reduce'});
        const sky=()=>p.evaluate(()=>document.getElementById('night-city').toDataURL());
        await p.waitForTimeout(200);
        const still=await sky();
        await p.waitForTimeout(500);
        assert.equal(await sky()===still,true);
        await p.emulateMedia({reducedMotion:'no-preference'});
        await p.waitForTimeout(500);
        assert.notEqual(await sky()===still,true);
        assert.deepEqual(errors,[]);
        console.log('PASS original synth theme without media files, animated skyline & reduced motion');
    } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
