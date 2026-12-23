// Run: node scripts/check-word-selection.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dir = path.join(__dirname, '../js');
for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.js'))) {
    new Function(fs.readFileSync(path.join(dir, file), 'utf8'));
}
const database = fs.readFileSync(path.join(dir, 'words.js'), 'utf8');
const context = vm.createContext({ assert, console });
const englishSource = fs.readFileSync(path.join(dir, 'english-words.js'), 'utf8');
vm.runInNewContext(englishSource + database + `
    const terms = new Set();
    for(const pair of rawWordDatabase) {
        assert(pair.id >= 10000);
        for(const word of [pair.a, pair.b]) {
            assert(word && /^[a-z ]+$/i.test(word), word);
            assert(!terms.has(word.toLowerCase()), word);
            terms.add(word.toLowerCase());
        }
    }
    assert.equal(terms.size,1050);
    assert(c4WordDatabase.length>100);
    assert.equal(pickBuiltInWordPair(true,[]).tier,'c4');
    console.log('English pairs:', rawWordDatabase.length, 'C4:',c4WordDatabase.length);
`,{isEnglish:true,assert,console});
vm.runInContext(database + `
let playedHistory = [], isDefuserMode = false;
let civilianWordToGuess, spyWordToGuess, unassignedRoles, defuserPinCode;
function saveData() {}
assert.equal(normalizeWordKey('  CÀ   PHÊ  '), normalizeWordKey('cà phê'));
assert.equal(customPairId('Trà', 'Cà phê'), customPairId('CÀ PHÊ', 'TRÀ'));
assert(sameWord(' HOÁ  đơn', 'Hóa đơn') && sameWord('Thuỷ thủ', 'Thủy thủ'));
assert(!sameWord('Má', 'Mã') && !sameWord('Cân', 'Can') && !sameWord('Bá đào', 'Ba đáo'));
// The picker relies on each term appearing in exactly one pair.
const terms = new Set();
const ids = new Set();
for (const { id, a, b, tier } of rawWordDatabase) {
    assert(Number.isSafeInteger(id) && id >= 0 && !ids.has(id), 'Invalid or duplicate ID: ' + id);
    ids.add(id);
    assert(['chuan', 'c4'].includes(tier), 'Unknown tier: ' + tier);
    for (const word of [a, b]) {
        const key = normalizeWordKey(word);
        assert.equal(word.toLocaleLowerCase('vi-VN'), key);
        assert.match(key, /^[abcdeghiklmnopqrstuvxyđàáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ ]+$/u);
        assert(!terms.has(key), 'Repeated term: ' + word);
        terms.add(key);
    }
}
assert(c4WordDatabase.length > 1 && c4WordDatabase.length < rawWordDatabase.length);
console.log('Checked', rawWordDatabase.length, 'pairs,', terms.size, 'unique terms,', c4WordDatabase.length, 'C4 pairs');
for (const c4 of [false, true]) {
    isDefuserMode = c4;
    playedHistory = ['custom:keep'];
    const eligible = rawWordDatabase.filter(pair => !c4 || pair.tier === 'c4');
    const seen = new Set();
    for (let i = 0; i < eligible.length; i++) {
        const pair = pickBuiltInWordPair();
        assert(!seen.has(pair.id), 'Pair repeated before pool exhaustion');
        if (c4) assert.equal(pair.tier, 'c4');
        seen.add(pair.id);
        playedHistory.push(pair.id);
    }
    assert.equal(seen.size, eligible.length);
    assert(seen.has(pickBuiltInWordPair().id));
    assert.deepEqual(playedHistory, ['custom:keep']);
}
isDefuserMode = false;
// A room can exhaust its C4 pairs without clearing its regular pairs or the offline session.
const regular = rawWordDatabase.find(pair => pair.tier === 'chuan');
const room = [regular.id, ...c4WordDatabase.slice(1).map(pair => pair.id)];
const last = pickBuiltInWordPair(true, room);
assert.equal(last.id, c4WordDatabase[0].id);
room.push(last.id);
assert.equal(pickBuiltInWordPair(true, room).tier, 'c4');
assert.deepEqual(room, [regular.id]);
assert.deepEqual(playedHistory, ['custom:keep']);
const custom = { a: 'Cà phê', b: 'Trà', id: customPairId('Cà phê', 'Trà') };
for (const random of [0.1, 0.9]) {
    Math.random = () => random;
    generateWordsAndRoles(3, 1, 0, custom);
    assert.equal(civilianWordToGuess, random < 0.5 ? custom.a : custom.b);
    assert.equal(spyWordToGuess, random < 0.5 ? custom.b : custom.a);
    assert.equal(unassignedRoles.length, 4);
    assert.equal(playedHistory.filter(id => id === custom.id).length, 1);
}
console.log('PASS: script syntax, full-pool no-repeat, C4 restriction, custom random sides');
`, context);
