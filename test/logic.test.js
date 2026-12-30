const test = require('node:test'), assert = require('node:assert/strict');
require('../fortunes.js'); const L = require('../logic.js'), F = globalThis.Fortunes;
test('no plain slip repeats before the list is through', () => {
  const s = L.fresh(11), seen = []; while (seen.length < F.plain.length) { const x = L.crack(s, F); if (!x.gold) seen.push(x.text); }
  assert.equal(new Set(seen).size, F.plain.length);
});
test('never the same slip twice in a row, over many rounds', () => { for (let seed = 0; seed < 40; seed++) { const s = L.fresh(seed); let last = ''; for (let i = 0; i < 400; i++) { const x = L.crack(s, F).text; assert.notEqual(x, last); last = x; } } });
test('about one in twenty is golden', () => { let n = 0; for (let seed = 0; seed < 50; seed++) { const s = L.fresh(seed * 977); for (let i = 0; i < 200; i++) if (L.crack(s, F).gold) n++; } assert.ok(n > 380 && n < 620, String(n)); });
test('five different lucky numbers from 1 to 49, in order', () => { const s = L.fresh(3); for (let i = 0; i < 100; i++) { const { lucky } = L.crack(s, F); assert.equal(new Set(lucky).size, 5); assert.ok(lucky.every((n, k) => n >= 1 && n <= 49 && (!k || n > lucky[k - 1]))); } });
test('keeping twice keeps once, and dropping removes it', () => { const s = L.fresh(1), x = L.crack(s, F); L.keep(s, x, 'a', 1); L.keep(s, x, 'b', 2); assert.equal(s.kept.length, 1); L.drop(s, x.text); assert.equal(s.kept.length, 0); });
test('broken storage gives nothing, good storage comes back', () => { assert.equal(L.revive(null), null); assert.equal(L.revive({ seed: 'x' }), null); const s = L.fresh(5); L.crack(s, F); assert.deepEqual(L.revive(JSON.parse(JSON.stringify(s))), s); });
test('every slip is unique and short enough for the paper', () => { const all = [...F.plain, ...F.gold]; assert.equal(new Set(all).size, all.length); for (const t of all) assert.ok(t.length <= 90, t); });
