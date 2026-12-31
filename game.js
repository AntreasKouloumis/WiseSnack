// What all VitaGrade apps share: the daily streak with its freezes, the heat map, the wallet, the wardrobe and the achievements.
// The same file lies in every app. No page here, so Node can test it. The app's own rules come from its Logic and Hero.
(function (root) {
  const STEPS = [10, 100, 365, 1000], STOCK = 3, AHEAD = 30;
  const pad = (n) => String(n).padStart(2, '0');
  const dayOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  // Noon avoids landing on the wrong date when the clocks change
  const dateOf = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (key, n) => { const d = dateOf(key); d.setDate(d.getDate() + n); return dayOf(d.getTime()); };
  const daysBetween = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5);
  const plain = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
  const same = (a, b) => plain(a) === plain(b);

  /**
   * `from` is the day this part started, and freezes count from then on. `own` holds what was bought, `wear` what is worn in each slot,
   * `ice` the days that were frozen ahead, `buys` the freezes that were bought, `badges` the achievements and `days` how past days ended.
   */
  const fresh = () => ({ from: '', own: {}, wear: {}, ice: {}, buys: {}, badges: {}, days: {} });
  const revive = (g) => ({ ...fresh(), ...(g && typeof g === 'object' ? g : {}) });

  // ---- Two devices ----
  // Any fixed choice works, as long as both devices make the same one
  const newer = (a, b) => (a.at > b.at ? a : b.at > a.at ? b : plain(a) > plain(b) ? a : b), older = (a, b) => (a.at < b.at ? a : b.at < a.at ? b : plain(a) > plain(b) ? a : b);
  const join = (a = {}, b = {}, pick) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = k in o ? pick(o[k], v) : v; return Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]])); };
  /** Both devices get the same result, whatever the order. */
  function merge(a, b) {
    a = revive(a); b = revive(b);
    return structuredClone({
      from: !a.from || !b.from ? a.from || b.from : a.from < b.from ? a.from : b.from, own: join(a.own, b.own, newer), wear: join(a.wear, b.wear, newer), ice: join(a.ice, b.ice, newer),
      buys: join(a.buys, b.buys, newer), badges: join(a.badges, b.badges, older), days: join(a.days, b.days, Math.max),
    });
  }
  /** An app from before this part sends no game. Then there is nothing to compare, or both would send forever. */
  const agrees = (mine, theirs) => theirs === undefined || same(revive(mine), revive(theirs));

  // ---- The streak ----
  /**
   * Everything follows from the days, so two devices always agree. [daily] is { first, of(day) } from the app, and of gives { v, met, rest }:
   * how full the day is from 0 to 1, whether its goal was reached, and whether nothing was due.
   * A missed day takes a freeze by itself. You start with one, every tenth day in a row adds one, up to three.
   */
  function streak(g, daily, today) {
    const from = g.from || today, bought = {}, kinds = new Map(); let n = 0, best = 0, stock = 0, lost = null, last = null;
    for (const b of Object.values(g.buys)) if (!b.gone) bought[b.day] = (bought[b.day] || 0) + 1;
    let day = daily.first && daily.first < from ? daily.first : from; if (daysBetween(day, today) > 4000) day = addDays(today, -4000);
    for (; day <= today; day = addDays(day, 1)) {
      if (day === from) stock = 1; if (bought[day]) stock = Math.min(STOCK, stock + bought[day]);
      const d = daily.of(day);
      if (d.met) { n++; best = Math.max(best, n); if (day >= from && n % 10 === 0) stock = Math.min(STOCK, stock + 1); kinds.set(day, 'met'); } else if (d.rest) kinds.set(day, 'rest'); else if (day === today) kinds.set(day, 'open');
      else if (day >= from && stock > 0 && (n || planned(g, day))) { stock--; kinds.set(day, 'ice'); last = day; } else { if (n) lost = { day, n }; n = 0; kinds.set(day, 'miss'); }
    }
    const next = STEPS.find((x) => x > best) || null;
    return { n, best, stock, kinds, lost, last, next, left: next ? next - n : 0 };
  }
  /** Is this day frozen ahead, by hand? */
  const planned = (g, day) => !!g.ice[day]?.on;
  const plan = (g, day, on, now) => { g.ice[day] = { on: !!on, at: Math.max(now, (g.ice[day]?.at || 0) + 1) }; };
  /** A square of the heat map: { kind, v }. Kinds: future, before, met, rest, ice, miss, open. */
  function square(g, daily, view, day, today) {
    if (day > today) return { kind: planned(g, day) ? 'ice' : 'future', v: 0 }; if (!view.kinds.has(day)) return { kind: 'before', v: 0 };
    const kind = view.kinds.get(day), v = Math.max(0, Math.min(1, daily.of(day).v || 0)); return { kind: kind === 'open' && planned(g, day) ? 'ice' : kind, v };
  }

  // ---- The wallet ----
  const sum = (o, fn) => Object.values(o).reduce((n, x) => n + fn(x), 0);
  /** [earned] is what the app's actions paid. `have` can be spent, `life` is everything that ever came in, for ranks. */
  function wallet(g, earned) { const paid = sum(g.badges, (b) => b.pay || 0), spent = sum(g.own, (o) => (o.gone ? 0 : o.price)) + sum(g.buys, (b) => (b.gone ? 0 : b.price)); return { have: Math.max(0, earned + paid - spent), life: earned + paid, spent }; }

  // ---- The wardrobe ----
  const slotItems = (hero, slot) => hero.items.filter((x) => x.slot === slot);
  /** Things that were there from the start, bought, or won with a streak or an achievement. */
  const owns = (g, item, best) => (item.price ? !!g.own[item.id] && !g.own[item.id].gone : item.streak ? best >= item.streak : item.badge ? !!g.badges[item.badge] : true);
  function look(g, hero, best) { const o = {}; for (const { id } of hero.slots) { const list = slotItems(hero, id), it = list.find((x) => x.id === g.wear[id]?.id); o[id] = it && owns(g, it, best) ? it : list[0]; } return o; }
  const wear = (g, item, now) => { g.wear[item.slot] = { id: item.id, at: Math.max(now, (g.wear[item.slot]?.at || 0) + 1) }; };
  /** Returns false when there is not enough. */
  function buy(g, item, now, have) { if (!item.price || have < item.price || (g.own[item.id] && !g.own[item.id].gone)) return false; g.own[item.id] = { price: item.price, at: Math.max(now, (g.own[item.id]?.at || 0) + 1) }; wear(g, item, now); return true; }
  function buyFreeze(g, price, now, have, stock, id) { if (have < price || stock >= STOCK) return false; g.buys[id] = { day: dayOf(now), price, at: now }; return true; }
  /** Puts back what changed in the wardrobe between [before] and [after]. Later changes from the other device stay. */
  function undo(g, before, after, now) {
    for (const part of ['own', 'wear', 'ice', 'buys']) for (const [k, v] of Object.entries(after[part])) { const old = before[part][k]; if (same(v, old) || !same(g[part][k], v)) continue; const at = Math.max(now, v.at + 1); g[part][k] = old ? { ...old, at } : part === 'wear' ? { id: '', at } : part === 'ice' ? { on: false, at } : { ...v, gone: true, at }; }
  }

  // ---- Achievements ----
  /** Gives the new ones and writes them down. Each pays once. */
  function award(g, hero, state, ctx) { const got = []; for (const b of hero.badges) if (!g.badges[b.id] && b.test(state, ctx)) { g.badges[b.id] = { at: ctx.now, pay: b.pay }; got.push(b); } return got; }
  /** How a past day ended, for apps that forget its details later. The better result of two devices counts. */
  const close = (g, day, v) => { if (!(g.days[day] >= v)) g.days[day] = v; };
  const begin = (g, today) => { if (!g.from) g.from = today; return g; };
  /** Whole numbers up to 9,999. Then 12.3K, 1.23M. Never rounded up. */
  function short(n) { if (n < 1e4) return Math.floor(n).toLocaleString('en-US'); const [size, unit] = n < 1e6 ? [1e3, 'K'] : n < 1e9 ? [1e6, 'M'] : [1e9, 'B'], v = n / size, p = v < 10 ? 2 : v < 100 ? 1 : 0; return Number((Math.floor(v * 10 ** p + 1e-9) / 10 ** p).toFixed(p)) + unit; }

  root.Game = { STEPS, STOCK, AHEAD, dayOf, dateOf, addDays, daysBetween, plain, same, fresh, revive, merge, agrees, streak, planned, plan, square, wallet, slotItems, owns, look, wear, buy, buyFreeze, undo, award, close, begin, short };
})(globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Game;
