const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../logic.js'), F = globalThis.Fortunes, DAY = 864e5, T = new Date(2026, 5, 10, 9).getTime();
let n = 0; const id = () => `i${n++}`, eat = (s, t = T, lab) => L.crack(s, id(), t, 'pc', lab);
/** A bowl whose next cookie is of this kind. */
function until(kind, s = L.fresh(3), t = T) { for (let i = 0; i < 2000; i++) { if (L.peek(s, t).kind === kind) return s; eat(s, t); if (L.unbaked(s) > 15) L.bake(s, id(), t, `A line number ${n}`); } assert.fail(kind); }

test('no plain slip repeats before the list is through, and never twice in a row', () => {
  const s = L.fresh(11), seen = []; while (seen.length < F.plain.length) { const x = eat(s); if (x.kind === 'plain') seen.push(x.text); } assert.equal(new Set(seen).size, F.plain.length);
  for (let seed = 0; seed < 12; seed++) { const q = L.fresh(seed); let last = ''; for (let i = 0; i < 250; i++) { const x = eat(q).text; assert.notEqual(x, last); last = x; } }
});
test('about one in twenty is golden and one in fifteen is a fake', () => { let gold = 0, fake = 0; for (let seed = 0; seed < 40; seed++) { const s = L.fresh(seed * 977); for (let i = 0; i < 150; i++) { if (i % 10 === 0) L.bake(s, id(), T, `Number ${n} is a fine line`); const k = eat(s).kind; if (k === 'gold') gold++; if (k === 'fake') fake++; } } assert.ok(gold > 230 && gold < 370, String(gold)); assert.ok(fake > 320 && fake < 480, String(fake)); });
test('looking does not change what comes', () => { const s = L.fresh(5); for (let i = 0; i < 80; i++) { const a = L.peek(s, T), b = eat(s); assert.equal(a.text, b.text); assert.deepEqual(a.lucky, b.lucky); } });
test('five different lucky numbers from 1 to 49, in order', () => { const s = L.fresh(3); for (let i = 0; i < 60; i++) { const { lucky } = eat(s); assert.equal(new Set(lucky).size, 5); assert.ok(lucky.every((x, k) => x >= 1 && x <= 49 && (!k || x > lucky[k - 1]))); } });
test('every slip is unique and short enough for the paper', () => { const all = [...F.plain, ...F.gold, ...F.truths, ...F.fakes]; assert.equal(new Set(all).size, all.length); assert.equal(F.truths.length, 10); for (const t of all) assert.equal(L.clean(t), t); });

test('golden ones bring the ten Truths first, one of each', () => { const s = L.fresh(8), got = []; while (got.length < 11) { until('gold', s); got.push(eat(s)); } assert.deepEqual(got.slice(0, 10).map((x) => x.text), F.truths); assert.ok(F.gold.includes(got[10].text)); assert.ok(L.feats(s).truths); });
test('after 20 read without baking the golden ones stop, and one bake brings them back', () => {
  const s = L.fresh(2); for (let i = 0; i < 20; i++) eat(s); assert.ok(L.isDry(s)); for (let i = 0; i < 150; i++) assert.notEqual(eat(s).kind, 'gold');
  L.bake(s, id(), T + 5, 'Bread first, then opinions.'); assert.equal(L.unbaked(s), 0); assert.ok(!L.isDry(s)); eat(s, T + 9); assert.equal(L.unbaked(s), 1);
});
test('one of yours comes back after weeks, and pays for reading', () => {
  const s = L.fresh(1), own = L.bake(s, 'mine', T, 'Water the plants and the friends.'); assert.equal(L.due(s, T + 13 * DAY), null); assert.equal(L.due(s, T + 36 * DAY).id, 'mine');
  until('back', s, T + 40 * DAY); const x = eat(s, T + 40 * DAY); assert.equal(x.text, own.text); assert.equal(L.tally(s).pay.get(x.id), 5); assert.ok(L.feats(s).back); assert.equal(L.due(s, T + 41 * DAY), null); assert.ok(L.due(s, T + 80 * DAY));
});

test('reading pays 5, burning a fake 50 more, keeping one costs 100', () => {
  const s = until('fake'), was = L.earned(s), x = eat(s); assert.equal(L.earned(s), was + 5); assert.equal(L.burn(s, id(), T, x), true); assert.equal(L.earned(s), was + 55); L.believe(s, T, x); assert.equal(L.earned(s), was + 55, 'the choice stands');
  const q = until('fake', L.fresh(9)), had = L.earned(q), y = eat(q); L.believe(q, T, y); assert.equal(L.earned(q), had + 5 - 100);
});
test('burning a real one costs what reading it paid, so burning all of them never wins', () => { const s = until('plain'), was = L.earned(s), x = eat(s); L.keep(s, T, x); assert.equal(L.burn(s, id(), T, x), false); assert.equal(L.earned(s), was); assert.ok(!L.kept(s, x.text)); assert.ok(50 / L.FAKE < 5 * (1 - 1 / L.FAKE)); });
test('The Circle: read, write for double, pass on for triple, once a day', () => {
  const s = L.fresh(6); L.crack(s, 'r', T, 'pc'); const read = L.earned(s); assert.equal(L.offer(s, 'own', T), 100); L.bake(s, 'a', T + 1, 'Eat with people you like.'); assert.equal(L.offer(s, 'pass', T), 300); L.pass(s, T + 2, 'Eat with people you like.'); assert.equal(L.earned(s), read + 400); assert.equal(L.today(s, T).circle, 3);
  assert.equal(L.offer(s, 'own', T), 50); L.bake(s, 'b', T + 3, 'A second line of mine.'); assert.equal(L.earned(s), read + 450); assert.equal(L.pass(s, T + 4, 'Eat with people you like.'), null, 'the same one pays once a day'); L.pass(s, T + 5, 'A second line of mine.'); assert.equal(L.earned(s), read + 550);
  const q = L.fresh(6); L.pass(q, T, 'No circle without reading.'); L.bake(q, 'a', T + 1, 'No circle without reading.'); assert.equal(L.earned(q), 150);
});
test('living by one pays once a day', () => { const s = L.fresh(1); assert.ok(L.liveBy(s, T, 'Say no once today and mean it.')); assert.equal(L.liveBy(s, T + 9, 'Another one'), null); assert.equal(L.earned(s), 25); assert.ok(L.liveBy(s, T + DAY, 'Another one')); });
test('too short, too long and already baked lines are refused', () => { const s = L.fresh(1); assert.equal(L.bake(s, 'a', T, '  hm '), null); assert.equal(L.bake(s, 'a', T, 'x'.repeat(89)), null); assert.equal(L.bake(s, 'a', T, ' Two \n  words '), s.items[0]); assert.equal(s.items[0].text, 'Two words'); assert.equal(L.bake(s, 'b', T, 'Two words'), null); });
test('a cookie travels in a link and lies on top of the other bowl', () => {
  const text = 'Μίλα λιγότερο, άκου περισσότερο. 🥠', link = L.pack(text), s = L.fresh(1); assert.equal(L.unpack(`Look: ${link} bye`), text); assert.ok(L.receive(s, T, link)); assert.equal(L.receive(s, T, link), null); const x = eat(s, T + 5); assert.equal(x.kind, 'gift'); assert.equal(x.text, text); assert.equal(L.earned(s), 5); assert.notEqual(L.peek(s, T).kind, 'gift');
  for (const bad of ['', 'https://example.com', 'wisesnack://eat/****', 'wisesnack://eat/_____', `wisesnack://eat/${'A'.repeat(500)}`]) assert.equal(L.unpack(bad), ''); L.bake(s, 'm', T, 'This one is mine.'); assert.equal(L.receive(s, T, L.pack('This one is mine.')), null);
});
test('the day is won by reading or writing, and browner the more moved', () => { const s = L.fresh(1), day = L.dayOf(T); assert.equal(L.daily(s).of(day).met, false); eat(s); const a = L.daily(s).of(day).v; L.bake(s, id(), T + 1, 'Something to think about.'); const b = L.daily(s).of(day).v; L.pass(s, T + 2, 'Something to think about.'); const c = L.daily(s).of(day).v; assert.ok(a < b && b < c && c === 1); assert.equal(L.daily(s).first, day); });

test('both devices end up equal, whatever the order, and nothing counts twice', () => {
  const a = L.fresh(3), b = L.fresh(9); for (let i = 0; i < 9; i++) { L.crack(a, id(), T + i, 'pc'); L.crack(b, id(), T + i, 'phone'); } L.bake(a, 'x', T + 20, 'From the computer.'); L.keep(b, T + 20, { text: 'Kept on the phone.' }); a.game.own.hat = { price: 1, at: 5 };
  const m = L.merge(a, b), w = L.merge(b, a); assert.ok(L.same(m, w)); assert.ok(L.same(L.merge(m, a), m)); assert.equal(L.count(m), 18); assert.equal(L.missing(m, m, true), null); assert.ok(L.missing(m, a, true).items.length > 0); assert.ok(L.missing(m, { ...m, game: b.game }, true));
});
test('undo takes a step back and leaves what came in between', () => { const s = L.fresh(1); L.bake(s, 'a', T, 'First line here.'); const before = structuredClone(s); L.bake(s, 'b', T + 1, 'Second line here.'); const after = structuredClone(s); L.bake(s, 'c', T + 2, 'Third line here.'); L.undo(s, before, after, T + 3); assert.deepEqual(L.live(s).map((x) => x.id).sort(), ['a', 'c']); });
test('the old draft keeps its cookies, broken storage starts fresh', () => {
  const s = L.revive({ seed: 5, cracked: 42, plain: 40, gold: 2, kept: [{ id: 'z', at: T, text: 'Good one.', gold: false }] }); assert.equal(L.count(s), 42); assert.ok(L.kept(s, 'Good one.')); assert.equal(L.truths(s).size, 0); assert.ok(L.same(L.revive(JSON.parse(JSON.stringify(s))), s)); assert.equal(L.revive(null).items.length, 0); assert.equal(L.revive({ seed: 'x' }).items.length, 0);
});
test('ten years of ten cookies a day stay small', () => { const s = L.fresh(1); for (let d = 0; d < 3650; d++) s.items.push({ id: `r:${d}:pc:`, kind: 'read', n: 10, made: T + d * DAY, at: T + d * DAY }); assert.ok(JSON.stringify(s).length < 5e5); const t = performance.now(); L.earned(s); L.daily(s); L.peek(s, T); assert.ok(performance.now() - t < 200); });
