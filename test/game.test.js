const test = require('node:test'), assert = require('node:assert/strict'), G = require('../game.js');
const T = new Date(2026, 0, 1, 12).getTime(), DAY = 864e5, D = (n) => G.addDays('2026-01-01', n);
/** Days written as letters: m met, r rest, anything else missed. */
const daily = (text) => ({ first: D(0), of: (day) => { const c = text[G.daysBetween(D(0), day)]; return { v: c === 'm' ? 1 : 0, met: c === 'm', rest: c === 'r' }; } });
const run = (text, more = {}, today = text.length - 1) => G.streak({ ...G.fresh(), from: D(0), ...more }, daily(text), D(today));
const both = (a, b) => { const x = G.merge(a, b), y = G.merge(b, a); assert.ok(G.same(x, y)); assert.ok(G.same(G.merge(x, a), x)); assert.ok(G.same(G.merge(x, b), x)); return x; };

test('a streak counts days in a row, and an unfinished today does not end it', () => { assert.equal(run('mmm').n, 3); assert.equal(run('mmm-').n, 3); assert.equal(run('mrm').n, 2); });
test('the first freeze saves one missed day without adding to the streak', () => { const v = run('mm-mm'); assert.equal(v.n, 4); assert.equal(v.stock, 0); assert.equal(v.kinds.get(D(2)), 'ice'); assert.equal(v.last, D(2)); });
test('without a freeze the streak ends, and the lost length is known', () => { const v = run('mm--m'); assert.equal(v.n, 1); assert.deepEqual(v.lost, { day: D(3), n: 2 }); assert.equal(v.best, 2); });
test('every tenth day adds a freeze, never more than three', () => { assert.equal(run('m'.repeat(10)).stock, 2); assert.equal(run('m'.repeat(50)).stock, 3); });
test('a bought freeze counts from its day, and an undone one does not', () => { const buys = { x: { day: D(1), price: 5, at: 1 } }; assert.equal(run('mm--m', { buys }).n, 3); assert.equal(run('mm--m', { buys: { x: { ...buys.x, gone: true } } }).n, 1); });
test('days from before the game count, but have no freezes', () => { const v = G.streak({ ...G.fresh(), from: D(4) }, daily('mm-mmm'), D(5)); assert.equal(v.n, 3); assert.equal(v.kinds.get(D(2)), 'miss'); });
test('milestones: the next one follows from the best streak', () => { const v = run('m'.repeat(12)); assert.equal(v.next, 100); assert.equal(v.left, 88); });
test('squares of the heat map', () => { const g = { ...G.fresh(), from: D(0) }, d = daily('m--'), v = G.streak(g, d, D(2)); G.plan(g, D(5), true, T); const k = (n) => G.square(g, d, v, D(n), D(2)).kind; assert.deepEqual([-1, 0, 1, 2, 3, 5].map(k), ['before', 'met', 'ice', 'open', 'future', 'ice']); });

const hero = { slots: [{ id: 'hat' }], items: [{ id: 'none', slot: 'hat' }, { id: 'cap', slot: 'hat', price: 100 }, { id: 'crown', slot: 'hat', streak: 10 }, { id: 'pin', slot: 'hat', badge: 'first' }], badges: [{ id: 'first', pay: 50, test: (s) => s.n > 0 }] };
test('buying takes the price, wears the thing, and works once', () => { const g = G.fresh(), cap = hero.items[1]; assert.equal(G.buy(g, cap, T, 99), false); assert.equal(G.buy(g, cap, T, 100), true); assert.equal(G.buy(g, cap, T, 999), false); assert.equal(G.wallet(g, 130).have, 30); assert.equal(G.wallet(g, 130).life, 130); assert.equal(G.look(g, hero, 0).hat.id, 'cap'); });
test('undo gives the price back and puts the old thing on', () => { const g = G.fresh(), a = structuredClone(g); G.buy(g, hero.items[1], T, 100); const b = structuredClone(g); G.undo(g, a, b, T + 5); assert.equal(G.wallet(g, 100).have, 100); assert.equal(G.look(g, hero, 0).hat.id, 'none'); });
test('a thing won with a streak or an achievement is worn only once it was won', () => { const g = G.fresh(); G.wear(g, hero.items[2], T); assert.equal(G.look(g, hero, 9).hat.id, 'none'); assert.equal(G.look(g, hero, 10).hat.id, 'crown'); });
test('an achievement pays once', () => { const g = G.fresh(); assert.equal(G.award(g, hero, { n: 0 }, { now: T }).length, 0); assert.equal(G.award(g, hero, { n: 1 }, { now: T }).length, 1); assert.equal(G.award(g, hero, { n: 1 }, { now: T }).length, 0); assert.equal(G.wallet(g, 0).have, 50); });
test('undoing work after spending never shows less than nothing', () => { const g = G.fresh(); G.buy(g, hero.items[1], T, 100); assert.equal(G.wallet(g, 20).have, 0); });
test('two devices agree, whatever the order', () => {
  const a = G.begin(G.fresh(), D(3)), b = G.begin(G.fresh(), D(1)); G.buy(a, hero.items[1], T, 100); G.award(b, hero, { n: 1 }, { now: T }); G.award(a, hero, { n: 1 }, { now: T + 9 }); G.buyFreeze(b, 10, T, 10, 1, 'x'); G.wear(b, hero.items[3], T + 1); G.close(a, D(1), .4); G.close(b, D(1), 1);
  const c = both(a, b); assert.equal(c.from, D(1)); assert.equal(c.badges.first.at, T); assert.equal(c.days[D(1)], 1); assert.equal(c.wear.hat.id, 'pin'); assert.equal(G.wallet(c, 100).have, 40);
});
test('a freeze needs the price and a free place', () => { const g = G.fresh(); assert.equal(G.buyFreeze(g, 10, T, 9, 0, 'x'), false); assert.equal(G.buyFreeze(g, 10, T, 10, 3, 'x'), false); assert.equal(G.buyFreeze(g, 10, T, 10, 2, 'x'), true); });
test('an older app without a game never starts an endless exchange', () => { assert.ok(G.agrees(G.begin(G.fresh(), D(1)), undefined)); assert.ok(!G.agrees(G.begin(G.fresh(), D(1)), G.fresh())); });

test('a freeze is kept while there is no streak to save, unless the day was taken off ahead', () => {
  const g = Game.begin(Game.fresh(), '2026-12-01'), none = { first: '2026-12-01', of: () => ({ v: 0, met: false, rest: false }) };
  assert.equal(Game.streak(g, none, '2026-12-05').stock, 1);
  Game.plan(g, '2026-12-03', true, 1);
  const seen = Game.streak(g, none, '2026-12-05');
  assert.equal(seen.kinds.get('2026-12-03'), 'ice');
  assert.equal(seen.stock, 0);
});
