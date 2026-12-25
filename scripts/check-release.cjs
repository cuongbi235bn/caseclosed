// Run after python scripts/build-release.py --sdk
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'relay-release-'));
const types = {css:'text/css',js:'application/javascript',woff2:'font/woff2',html:'text/html',
    svg:'image/svg+xml',webmanifest:'application/manifest+json',png:'image/png'};
const server = http.createServer((req,res)=>{
    let name = new URL(req.url, 'http://localhost').pathname.slice(1);
    if (name.endsWith('/')) name += 'index.html';
    const file = path.resolve(root, name);
    const type = types[name.split('.').pop()];
    if (!file.startsWith(root + path.sep) || !type || !fs.existsSync(file)) return res.writeHead(404).end();
    res.setHeader('Content-Type', type);
    fs.createReadStream(file).pipe(res);
});
async function check(browser, edition) {
    execFileSync('python',['-m','zipfile','-e',path.join(__dirname,'../output/release',edition+'.zip'),path.join(root,edition)]);
    const p = await browser.newPage({viewport:{width:960,height:540}});
    const errors = [];
    p.setDefaultTimeout(10000);
    p.on('pageerror', e=>errors.push(e.message));
    p.on('response', r=>{if (!r.ok()) errors.push(r.url())});
    const sdk = edition.endsWith('-test');
    const web = edition.startsWith('CASECLOSED');
    const base = 'http://127.0.0.1:'+server.address().port+'/'+edition+'/';
    if (sdk) {
        await p.route('https://sdk.crazygames.com/**',route=>route.fulfill({contentType:'application/javascript',body:
            `window.events=[];
            window.CrazyGames={SDK:{
                init:async()=>{},
                game:{settings:{muteAudio:true},addSettingsChangeListener:f=>window.setMute=f,
                    gameplayStart:()=>events.push('start'),gameplayStop:()=>events.push('stop')},
                ad:{requestAd:(type,cb)=>{events.push(type);window.callback=cb;cb.adStarted()}}
            }};`}));
    }
    await p.goto(base);
    await p.evaluate(()=>document.fonts.ready);
    const lang = edition.endsWith('VI') ? 'vi' : 'en';
    assert.equal(await p.getAttribute('html','lang'),lang);
    if (web) {
        await p.waitForFunction(()=>navigator.serviceWorker.controller);
        assert(await p.evaluate(async()=>{
            for (let i=0;i<100;i++) {
                const saved = await navigator.serviceWorker.getRegistration('./relay07/');
                if (saved?.active && saved.scope.endsWith('/relay07/')) return true; // the root scope matches too
                await new Promise(resolve=>setTimeout(resolve,100));
            }
        }),'Relay 07 is saved for offline play from the main menu');
        await p.context().setOffline(true);
        await p.reload();
        await p.click('#intro-skip');
        await p.waitForFunction(()=>musicScene==='theme' && !!scoreBus && audioCtx.state==='running');
        await p.click('[onclick="showPrivacy()"]');
        await p.waitForSelector('dialog[open]');
        await p.keyboard.press('Escape');
        await p.click('#lang-switch');
        await p.waitForSelector('html[lang='+(lang==='en'?'vi':'en')+'] #mode-screen.active');
        await p.click('.arcade');
        await p.click('#start');
        await p.click('[data-hero=Dan]');
        await p.waitForFunction(()=>G.running && G.tick>3);
        await p.click('#pause');
        await p.click('#pause-menu button:last-child');
        await p.click('#home');
        await p.waitForSelector('#mode-screen.active');
        assert.deepEqual(errors,[]);
        console.log('PASS',edition,'offline, audio, privacy, switch, Relay 07 and back');
        await p.close();
        return;
    } else {
        assert.equal(await p.evaluate(()=>typeof Peer), 'undefined');
        assert.equal(await p.locator('#mode-screen, #home').count(),0);
        await p.click('#title-screen [onclick="showHelp()"]');
        await p.keyboard.press('Escape');
    }
    await p.click('#start');
    await p.click('[data-hero=Dan]');
    await p.waitForFunction(()=>G.running && G.tick>3);
    if (sdk) {
        assert.equal(await p.evaluate(()=>gameOutput.gain.value),0);
        await p.evaluate(()=>setMute({muteAudio:false}));
        assert.equal(await p.evaluate(()=>gameOutput.gain.value),1);
        await p.keyboard.press('p');
        await p.keyboard.press('p');
        for (const result of ['adError','adFinished']) {
            await p.evaluate(()=>{G.stageIdx=1;finishStage()});
            await p.click('#supply button:first-of-type');
            assert.deepEqual(await p.evaluate(()=>[relayPlatform.pending,gameOutput.gain.value,G.stageIdx]),[true,0,2]);
            await p.keyboard.press('2');
            await p.evaluate(key=>{callback[key]();callback.adFinished()},result);
            await p.waitForFunction(()=>G.stageIdx===2 && G.state==='play');
            assert.deepEqual(await p.evaluate(()=>[relayPlatform.pending,gameOutput.gain.value]),[false,1]);
        }
        assert.deepEqual(await p.evaluate(()=>events),['start','stop','start','stop','midgame','start','stop','midgame','start']);
    }
    await p.click('#pause');
    await p.click('#pause-menu button:last-child');
    await p.click('#resume');
    await p.waitForSelector('#pause-menu:not([hidden])');
    await p.click('#pause-menu button:last-child');
    await p.click('#lang-switch');
    await p.waitForSelector('html[lang=vi] #title-screen.active');
    assert.deepEqual(errors,[]);
    console.log('PASS',edition,sdk ? 'mock SDK, host mute, ad success & failure' : 'help, play, resume, language');
    await p.close();
}
(async()=>{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const browser=await chromium.launch();
    try {
        for (const edition of ['CASECLOSED-EN','CASECLOSED-VI','Relay-07-Basic','Relay-07-SDK-test']) await check(browser,edition);
    } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
    server.closeAllConnections();
    server.close();
    fs.rmSync(root,{recursive:true,force:true});
});
