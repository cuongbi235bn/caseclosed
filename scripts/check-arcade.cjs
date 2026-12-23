// Playwright + Chromium. Advance the same simulation used by RAF to exercise all four stages.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

(async () => {
    const b = await chromium.launch();
    const errors = [];
    async function open(options) {
        const page = await b.newPage(options);
        page.on('pageerror', err => { errors.push(err.message); console.error(err); });
        page.setDefaultTimeout(12000);
        await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
        await page.click('#intro-skip');
        await page.click('#music-toggle-btn');
        await page.click('.arcade');
        await page.click('#arc-start');
        return page;
    }
    try {
        const p = await open();
        await p.click('#contra-coop');
        await p.click('[data-char=Dan]');
        await p.click('[data-char=GianDiep]');
        await p.evaluate(()=>cancelAnimationFrame(CONTRA.raf));
        const advance = frames => p.evaluate(n=>{
            for (let frame=0;frame<n;frame++) contraUpdate();
            contraDraw();
            return CONTRA.players.map(a=>[a.jumps,a.vy,a.flipTicks]);
        }, frames);
        await advance(1);
        await p.keyboard.press('Space');
        await p.keyboard.press('l');
        const first = await advance(12);
        assert(first.every(([j,v,flip])=>j===1 && v<0 && flip===0));
        await p.keyboard.press('Space');
        await p.keyboard.press('l');
        const second = await advance(1);
        assert(second.every(([j,v,flip])=>j===2 && v<-6 && flip>0));
        await p.keyboard.press('Space');
        await p.keyboard.press('l');
        const third = await advance(2);
        assert(third.every(([j,v],i)=>j===2 && v>second[i][1]));
        assert((await advance(48)).every(([j,v,flip])=>j===0 && v===0 && flip===0));
        await p.evaluate(()=>{CONTRA.lastTs=performance.now();CONTRA.raf=requestAnimationFrame(contraLoop);});
        console.log('PASS both players double jump, flip, no third jump, landing reset');
        await p.keyboard.press('e');
        await p.keyboard.press('i');
        await p.keyboard.down('d');
        await p.waitForFunction(()=>CONTRA.players[0].x > 70);
        await p.keyboard.up('d');
        await p.keyboard.press('p');
        const focused = () => p.evaluate(()=>[...document.querySelectorAll('#cg-pause-menu button')].indexOf(document.activeElement));
        assert.equal(await focused(),0);
        await p.keyboard.press('ArrowDown');
        assert.equal(await focused(),1);
        await p.keyboard.press('ArrowUp');
        await p.keyboard.press('ArrowUp');
        assert.equal(await focused(),await p.locator('#cg-pause-menu button').count()-1);
        const run = () => p.evaluate(()=>[CONTRA.stageIdx, CONTRA.frame, CONTRA.score, CONTRA.stats.skills,
            CONTRA.players.map(q=>[q.charKey,q.x,q.y,q.hp,q.skillCd])]);
        const saved = await run();
        assert.equal(saved[3],2);
        await p.setViewportSize({width:900,height:510});
        assert.deepEqual(await run(),saved);
        await p.reload();
        const restore = async () => {
            await p.click('.arcade');
            await p.click('#arc-resume');
        };
        await restore();
        assert(await p.isVisible('#cg-pause-menu'));
        assert.deepEqual(await run(),saved);
        console.log('PASS co-op skills, pause, resize, mid-level reload');
        await p.keyboard.press('p');
        const kills = await p.evaluate(()=>{
            cancelAnimationFrame(CONTRA.raf);
            playTone = playNoise = ()=>{};
            const g = CONTRA, e = g.enemies[0];
            e.hp = 1;
            for(let i=0;i<2;i++) contraSpawnBullet(e.x+10,e.y+10,0,0,{owner:i});
            contraUpdate();
            return g.stats.kills;
        });
        assert.equal(kills,1);
        for (let i=0; i<4; i++) {
            const result = await p.evaluate(()=>{
                const g=CONTRA, a=g.players[0];
                cancelAnimationFrame(g.raf);
                playTone = playNoise = ()=>{};
                // Keep P1 alive for this traversal test. P2 can drop out and rejoin next stage.
                a.inv=20000;
                a.keys.fire=true;
                const revived=!g.players[1].out;
                let climbed=false;
                for(let step=0; step<5000 && g.state==='play'; step++) {
                    if (g.gate) {
                        const gap=g.gate.x-a.x;
                        a.keys.right=gap>65;
                        if (a.onGround && gap<325 && gap>70) a.jumpQueued=true;
                        if (a.y===86 && a.onGround) climbed=true;
                    } else {
                        const lane=g.base.kills<g.base.targets && g.enemies.length ? g.enemies[0].lane : 0;
                        const dx=230+lane*150-a.x;
                        a.keys.left=dx < -2;
                        a.keys.right=dx > 2;
                    }
                    contraUpdate();
                    if(step%100===0) contraDraw();
                }
                contraDraw();
                return {stage:g.stageIdx,state:g.state,climbed,revived,score:g.score,hp:g.gate?.coreHp ?? g.base.core.hp, x:a.x,y:a.y};
            });
            console.log(result);
            assert.equal(result.stage,i);
            assert.equal(result.state,'stageclear');
            assert(result.revived);
            if(i!==2) assert(result.climbed);
            if(i===3) break;
            await p.waitForSelector('#cg-supply');
            if(i===0) {
                await p.reload();
                await restore();
                await p.waitForSelector('#cg-supply');
            }
            await p.keyboard.press(['2','3','1'][i]);
            assert(await p.evaluate(()=>CONTRA.players[0].rapid===1));
        }
        await p.waitForSelector('#cg-overlay.is-win');
        assert.deepEqual(await p.evaluate(()=>[getRecords().wins,getRecords().arcade,readArcadeSave()]),[1,1,null]);
        await p.click('#cg-overlay button:first-of-type');
        await p.evaluate(()=>CONTRA.players.forEach(a=>{a.lives=0;contraLoseLife(a);}));
        await p.waitForSelector('#cg-overlay:not(.is-win)');
        assert.equal(await p.evaluate(()=>getRecords().arcade),2);
        await p.click('#cg-overlay button:nth-of-type(2)');
        await p.selectOption('#arc-level','rush');
        await p.click('#contra-coop');
        await p.click('[data-char=SieuTrom]');
        assert(await p.evaluate(()=>CONTRA.spawns.length===0 && CONTRA.cam>4000));
        console.log('PASS campaign, supply reload, win, retry, defeat, boss rush');

        const touch=await open({isMobile:true,hasTouch:true,viewport:{width:844,height:390}});
        await touch.selectOption('#arc-level','story');
        await touch.tap('[data-char=SieuTrom]');
        await touch.evaluate(()=>cancelAnimationFrame(CONTRA.raf));
        await touch.tap('.ct-jump');
        await touch.tap('.ct-jump');
        assert(await touch.evaluate(()=>{
            contraUpdate(); contraUpdate(); contraDraw();
            const a=CONTRA.players[0];
            return a.jumps===2 && a.flipTicks>0;
        }));
        await touch.tap('.ct-skill');
        await touch.evaluate(()=>{
            for(let i=0;i<45;i++) contraUpdate();
            CONTRA.lastTs=performance.now();
            CONTRA.raf=requestAnimationFrame(contraLoop);
        });
        await touch.tap('.ct-jump');
        await touch.waitForFunction(()=>CONTRA.players[0].y < 205 && CONTRA.stats.skills===1);
        await touch.tap('#cg-pause');
        await touch.setViewportSize({width:390,height:844});
        await touch.tap('#cg-pause-menu button:first-of-type');
        await touch.tap('.ct-fire');
        await touch.waitForFunction(()=>CONTRA.stats.shots>0);
        assert.equal(await touch.evaluate(()=>CONTRA.level),'story');
        assert.deepEqual(errors,[]);
        console.log('PASS touch double jump, skill, jump, pause, rotate, story mode');
    } finally { await b.close(); }
})().catch(err => {console.error(err); process.exitCode=1;});
