// The relay endpoint hands out temporary credentials and never leaks the key.
const assert = require('node:assert/strict');
const handler = require('../api/turn.js');
const iceServers = [{ urls: ['turn:relay.test'], username: 'temp', credential: 'temp' }];

async function call(env, upstream) {
    delete process.env.TURN_KEY_ID; delete process.env.TURN_KEY_API_TOKEN;
    Object.assign(process.env, env);
    const seen = { calls: 0 };
    global.fetch = async (url, options) => { seen.calls++; Object.assign(seen, { url, options }); return upstream(); };
    const res = { setHeader: (k, v) => { seen[k] = v; }, status(code) { seen.code = code; return this; }, json(body) { seen.body = body; } };
    await handler({}, res);
    assert.equal(seen['Cache-Control'], 'no-store');
    assert(!JSON.stringify(seen.body).includes('SECRET'));
    return seen;
}
(async () => {
    console.error = () => {};
    const env = { TURN_KEY_ID: 'key-1', TURN_KEY_API_TOKEN: 'SECRET' };
    const off = await call({}, () => assert.fail('must not call Cloudflare'));
    assert.deepEqual([off.code, off.calls], [503, 0]);
    const ok = await call(env, () => Response.json({ iceServers }, { status: 201 }));
    assert.equal(ok.code, 200);
    assert.deepEqual(ok.body, { iceServers });
    assert(ok.url.includes('/keys/key-1/') && ok.options.headers.Authorization === 'Bearer SECRET');
    assert.equal((await call(env, () => Response.json({ error: 'SECRET' }, { status: 401 }))).code, 502);
    assert.equal((await call(env, () => Response.json({}, { status: 201 }))).code, 502);
    assert.equal((await call(env, () => { throw new Error('offline'); })).code, 502);
    console.log('PASS: relay credentials, missing key, rejected key, outage, no key in replies');
})().catch(error => { console.log(error); process.exitCode = 1; });
