// Which slip comes next, and which ones are kept. No page here, so Node can test it.
(function (root) {
  const GOLDEN = 20;
  const fresh = (seed = Math.floor(Math.random() * 2 ** 31)) => ({ seed, cracked: 0, plain: 0, gold: 0, kept: [] });
  /** Numbers that look random and are the same for the same seed. */
  function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /** The list in a new order for every round, and never the same slip twice in a row. */
  function order(n, seed, round) {
    const roll = dice(seed + round * 7919), out = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const k = Math.floor(roll() * (i + 1)); [out[i], out[k]] = [out[k], out[i]]; }
    if (round && n > 1 && out[0] === order(n, seed, round - 1).at(-1)) [out[0], out[1]] = [out[1], out[0]];
    return out;
  }
  const draw = (list, count, seed) => list[order(list.length, seed, Math.floor(count / list.length))[count % list.length]];
  /** One in twenty is golden. In the test lab it is every third. */
  const isGold = (s, every = GOLDEN) => (every < GOLDEN ? s.cracked % every === every - 1 : dice(s.seed ^ (s.cracked * 2654435761))() < 1 / every);
  /** Cracks the next cookie and gives what is in it. */
  function crack(s, fortunes, every) {
    const gold = isGold(s, every), text = gold ? draw(fortunes.gold, s.gold, s.seed + 1) : draw(fortunes.plain, s.plain, s.seed), roll = dice(s.seed + s.cracked * 31 + 5), lucky = new Set();
    while (lucky.size < 5) lucky.add(1 + Math.floor(roll() * 49));
    s.cracked++; if (gold) s.gold++; else s.plain++;
    return { text, gold, lucky: [...lucky].sort((a, b) => a - b) };
  }
  const has = (s, text) => s.kept.some((k) => k.text === text);
  const keep = (s, slip, id, at) => { if (!has(s, slip.text)) s.kept.unshift({ id, at, text: slip.text, gold: slip.gold }); };
  const drop = (s, text) => { s.kept = s.kept.filter((k) => k.text !== text); };
  const revive = (d) => (d && Number.isFinite(d.seed) && Array.isArray(d.kept) ? { ...fresh(d.seed), ...d } : null);
  const sample = () => fresh(4);
  root.Logic = { GOLDEN, fresh, order, isGold, crack, has, keep, drop, revive, sample };
})(globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Logic;
