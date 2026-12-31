// The bowl, the cookies you write, what the Ministry slips in, and what all of it pays. No page here, so Node can test it.
if (typeof module !== 'undefined') { require('./game.js'); require('./fortunes.js'); }
(function (root) {
  const Game = root.Game, F = root.Fortunes, DAY = 864e5, GOLDEN = 20, FAKE = 15, DRY = 20, LONGEST = 88, SHORTEST = 6;
  const PAY = { read: 5, own: 50, pass: 100, live: 25, burn: 50, gold: 250, fooled: -100, waste: -5 };
  /**
   * `items`, all { id, kind, made, at }, and removed ones stay as { id, gone, at }:
   * read { n } counts the plain ones of one device on one day, gold { t, text } holds Truth number t or -1, fake { text, done: '' | 'burned' | 'kept' }, waste is a real one that was burned,
   * own { text } you wrote, back { ref } is one of yours that returned, gift { text, open } came from someone else, keep { text, gold }, pass { text } and live { text } are what you did with one.
   */
  const fresh = (seed = Math.floor(Math.random() * 2 ** 31)) => ({ v: 2, seed, items: [], game: Game.fresh() });
  const dayOf = (at) => { const d = new Date(at); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const live = (s, kind) => s.items.filter((x) => !x.gone && (!kind || x.kind === kind)), sum = (l) => l.reduce((n, x) => n + x, 0), find = (s, id) => s.items.find((x) => x.id === id && !x.gone);
  function put(s, now, x) { const i = s.items.findIndex((y) => y.id === x.id), next = { ...x, made: x.made ?? now, at: Math.max(now, (s.items[i]?.at || 0) + 1) }; if (i < 0) s.items.push(next); else s.items[i] = next; return next; }
  function drop(s, id, now) { const i = s.items.findIndex((x) => x.id === id); if (i >= 0 && !s.items[i].gone) s.items[i] = { id, gone: true, at: Math.max(now, s.items[i].at + 1) }; }

  // ---- What the bowl gives ----
  /** Numbers that look random and are the same for the same seed. */
  function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hash = (text) => { let a = 2166136261, b = 5381; for (const c of text) { const k = c.codePointAt(0); a = Math.imul(a ^ k, 16777619); b = (Math.imul(b, 33) + k) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  /** The list in a new order for every round, and never the same slip twice in a row. */
  function order(n, seed, round) {
    const roll = dice(seed + round * 7919), out = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const k = Math.floor(roll() * (i + 1)); [out[i], out[k]] = [out[k], out[i]]; }
    if (round && n > 1 && out[0] === order(n, seed, round - 1).at(-1)) [out[0], out[1]] = [out[1], out[0]];
    return out;
  }
  const draw = (list, count, seed) => list[order(list.length, seed, Math.floor(count / list.length))[count % list.length]];
  const READS = new Set(['read', 'gold', 'fake', 'back', 'gift']), plainRead = (s) => sum(live(s, 'read').map((x) => x.n)), size = (x) => (x.kind === 'read' ? x.n : x.kind === 'gift' && !x.open ? 0 : READS.has(x.kind) ? 1 : 0);
  const count = (s) => sum(live(s).map(size));
  const lastOwn = (s) => live(s, 'own').reduce((a, x) => (!a || x.made > a.made || (x.made === a.made && x.id > a.id) ? x : a), null);
  /** Cookies read since you baked one. At 20 the golden ones stop. */
  function unbaked(s) { const own = lastOwn(s); return sum(live(s).filter((x) => !own || (x.open || x.made) > own.made).map(size)); }
  const isDry = (s) => unbaked(s) >= DRY, truths = (s) => new Set(live(s, 'gold').filter((x) => x.t >= 0).map((x) => x.t));
  /** One of yours comes back two to five weeks after you wrote it, or after it was here last. */
  function due(s, now) { const back = new Map(); for (const x of live(s, 'back')) back.set(x.ref, Math.max(back.get(x.ref) || 0, x.made)); return live(s, 'own').filter((x) => now - Math.max(x.made, back.get(x.id) || 0) > (14 + parseInt(hash(x.id).slice(-3), 36) % 22) * DAY).sort((a, b) => a.made - b.made)[0] || null; }
  /** The next cookie, without cracking it: { kind, text, gold, lucky, t, ref }. The same question gives the same cookie. [lab] makes the rare ones common. */
  function peek(s, now, lab) {
    const n = count(s), roll = dice(s.seed ^ (n * 2654435761)), r = roll(), own = roll() < 1 / 3 && due(s, now), gift = live(s, 'gift').filter((x) => !x.open).sort((a, b) => a.made - b.made)[0], lucky = new Set(); while (lucky.size < 5) lucky.add(1 + Math.floor(roll() * 49));
    const out = (kind, text, more = {}) => ({ kind, text, gold: kind === 'gold', lucky: [...lucky].sort((a, b) => a - b), ...more });
    if (gift) return out('gift', gift.text, { ref: gift.id });
    if (own) return out('back', own.text, { ref: own.id });
    if ((lab ? n % 3 === 2 : r < 1 / GOLDEN) && !isDry(s)) { const have = truths(s), t = F.truths.findIndex((_, i) => !have.has(i)), g = live(s, 'gold').length; return out('gold', t < 0 ? draw(F.gold, g, s.seed + 1) : F.truths[t], { t }); }
    if (lab ? n % 4 === 3 : r > 1 - 1 / FAKE) return out('fake', draw(F.fakes, live(s, 'fake').length, s.seed + 2));
    return out('plain', draw(F.plain, plainRead(s), s.seed));
  }
  /** Cracks it. Gives the cookie, and `id` when it has an item of its own. [device] is any fixed word for this device. */
  function crack(s, id, now, device, lab) {
    const c = peek(s, now, lab);
    if (c.kind === 'plain') { const own = lastOwn(s), key = `r:${dayOf(now)}:${device}:${own ? own.id : ''}`, old = find(s, key); put(s, now, { id: key, kind: 'read', n: (old?.n || 0) + 1, made: old?.made ?? now }); return c; }
    if (c.kind === 'gift') { const g = find(s, c.ref); put(s, now, { ...g, open: now }); return { ...c, id: g.id }; }
    put(s, now, { id, kind: c.kind, ...(c.kind === 'gold' ? { t: c.t, text: c.text } : c.kind === 'fake' ? { text: c.text, done: '' } : { ref: c.ref }) }); return { ...c, id };
  }

  // ---- What you do with one ----
  /** A line you wrote, tidied, or '' when it is too short or too long to bake. */
  function clean(text) { const t = String(text).replace(/[\s\p{C}]+/gu, ' ').trim(); return t.length >= SHORTEST && t.length <= LONGEST ? t : ''; }
  const bake = (s, id, now, text) => { const t = clean(text); return t && !live(s, 'own').some((x) => x.text === t) ? put(s, now, { id, kind: 'own', text: t }) : null; };
  const kept = (s, text) => !!find(s, `keep:${hash(text)}`);
  const keep = (s, now, c) => put(s, now, { id: `keep:${hash(c.text)}`, kind: 'keep', text: c.text, gold: !!c.gold });
  const unkeep = (s, now, text) => drop(s, `keep:${hash(text)}`, now);
  /** Burning a fake pays. A real one takes the crumbs of reading it along. True when it was a fake. */
  function burn(s, id, now, c) { if (c.kind === 'fake') { const x = find(s, c.id); if (x && !x.done) put(s, now, { ...x, done: 'burned' }); return true; } unkeep(s, now, c.text); put(s, now, { id, kind: 'waste' }); return false; }
  function believe(s, now, c) { const x = find(s, c.id); if (x && !x.done) put(s, now, { ...x, done: 'kept' }); }
  /** The same cookie pays once a day, however many people get it. */
  const pass = (s, now, text) => (find(s, `pass:${dayOf(now)}:${hash(text)}`) ? null : put(s, now, { id: `pass:${dayOf(now)}:${hash(text)}`, kind: 'pass', text }));
  const livedToday = (s, now) => find(s, `live:${dayOf(now)}`) || null;
  const liveBy = (s, now, text) => (livedToday(s, now) ? null : put(s, now, { id: `live:${dayOf(now)}`, kind: 'live', text }));

  // ---- Smuggling: a link that holds the cookie itself, so no server ever sees it ----
  const LINK = /wisesnack:\/\/eat\/([\w-]{4,600})/;
  const pack = (text) => `wisesnack://eat/${btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
  function unpack(link) { const m = LINK.exec(String(link)); if (!m) return ''; try { return clean(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); } catch { return ''; } }
  /** Puts a cookie from someone else on top of the bowl. Null if it is yours or was here before. */
  function receive(s, now, link) { const text = unpack(link), id = `gift:${hash(text)}`; return !text || s.items.some((x) => x.id === id) || live(s, 'own').some((x) => x.text === text) ? null : put(s, now, { id, kind: 'gift', text, open: 0 }); }

  // ---- Crumbs ----
  /** What every item pays. The Circle, once a day: read one, then the first one you write pays double, then the first one you pass on pays triple. */
  function tally(s) {
    const days = new Map(), pay = new Map(), when = (x) => (x.kind === 'gift' ? x.open : x.made);
    for (const x of live(s).filter((y) => y.kind !== 'keep' && !(y.kind === 'gift' && !y.open)).sort((a, b) => when(a) - when(b) || (a.id < b.id ? -1 : 1))) {
      const day = dayOf(when(x)); if (!days.has(day)) days.set(day, { read: 0, own: 0, pass: 0, circle: 0 }); const d = days.get(day); let p = 0;
      if (READS.has(x.kind)) { d.read += size(x); if (!d.circle) d.circle = 1; p = x.kind === 'gold' ? PAY.gold : PAY.read * size(x) + (x.kind !== 'fake' ? 0 : x.done === 'burned' ? PAY.burn : x.done === 'kept' ? PAY.fooled : 0); }
      if (x.kind === 'own') { d.own++; p = PAY.own; if (d.circle === 1) { p *= 2; d.circle = 2; } }
      if (x.kind === 'pass') { d.pass++; p = PAY.pass; if (d.circle === 2) { p *= 3; d.circle = 3; } }
      if (x.kind === 'live') p = PAY.live; if (x.kind === 'waste') p = PAY.waste; pay.set(x.id, p);
    }
    return { days, pay };
  }
  const earned = (s) => Math.max(0, sum([...tally(s).pay.values()])), today = (s, now) => tally(s).days.get(dayOf(now)) || { read: 0, own: 0, pass: 0, circle: 0 };
  /** What writing or passing one on pays right now. */
  const offer = (s, kind, now) => { const c = today(s, now).circle; return kind === 'own' ? PAY.own * (c === 1 ? 2 : 1) : PAY.pass * (c === 2 ? 3 : 1); };
  /** Reading or writing one wins the day. The more wisdom moved, the browner the cookie. */
  function daily(s) { const { days } = tally(s); return { first: [...days].filter(([, d]) => d.read || d.own).map(([k]) => k).sort()[0] || '', of: (k) => { const d = days.get(k); return d && (d.read || d.own) ? { v: Math.min(1, .25 + (d.own ? .35 : 0) + (d.pass ? .4 : 0)), met: true } : { v: 0, met: false }; } }; }
  const feats = (s) => ({ first: live(s, 'own').length >= 1, dozen: live(s, 'own').length >= 13, heretic: live(s, 'fake').filter((x) => x.done === 'burned').length >= 10, back: live(s, 'back').length >= 1, truths: truths(s).size >= F.truths.length });

  // ---- Two devices ----
  const plain = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x)), equal = (a, b) => plain(a) === plain(b);
  // Any fixed choice works, as long as both devices make the same one
  const newer = (a, b) => (a.at > b.at ? a : b.at > a.at ? b : plain(a) > plain(b) ? a : b);
  /** Both devices get the same result, whatever the order. [b] may hold only some of the items. */
  function merge(a, b) { const all = new Map(a.items.map((x) => [x.id, x])); for (const x of b.items) all.set(x.id, all.has(x.id) ? newer(all.get(x.id), x) : x); return structuredClone({ v: 2, seed: Math.min(a.seed, b.seed), items: [...all.values()].sort((x, y) => (x.id < y.id ? -1 : 1)), game: Game.merge(a.game, b.game) }); }
  /** What the other device still misses after its message, or null. Items it did not send count only when it sent [all]. */
  function missing(merged, theirs, all) { const known = new Map(theirs.items.map((x) => [x.id, x])), items = merged.items.filter((x) => (known.has(x.id) ? !equal(x, known.get(x.id)) : all)); return items.length || merged.seed !== theirs.seed || !Game.agrees(merged.game, theirs.game) ? { ...merged, items } : null; }
  /** Takes the step from [before] to [after] back. What the other device did in the meantime stays. */
  function undo(s, before, after, now) { const was = new Map(before.items.map((x) => [x.id, x])), then = new Map(after.items.map((x) => [x.id, x])); s.items = s.items.map((x) => { const old = was.get(x.id); return !equal(x, then.get(x.id)) || equal(x, old) ? x : { ...(old || { id: x.id, gone: true }), at: Math.max(now, x.at + 1) }; }); }
  /** Marks of removed items are forgotten after a year. By then every device has seen them. */
  const tidy = (s, now) => { s.items = s.items.filter((x) => !x.gone || now - x.at < 366 * DAY); };
  /** What the bubble and the tab show while no page is running. */
  function brief(s, now) { const d = today(s, now); return { day: dayOf(now), done: d.read + d.own > 0, read: d.read, circle: d.circle }; }
  /** What was saved. The first draft of the page only counted. */
  function revive(d) {
    if (d?.v === 2 && Array.isArray(d.items) && Number.isFinite(d.seed)) return { ...fresh(d.seed), ...d, game: Game.revive(d.game) }; if (!d || !Number.isFinite(d.seed) || !Array.isArray(d.kept)) return fresh();
    const s = fresh(d.seed), old = Math.min(Date.now(), ...d.kept.map((k) => k.at)); if (d.plain) put(s, old, { id: 'r:old', kind: 'read', n: d.plain }); for (let i = 0; i < (d.gold || 0); i++) put(s, old, { id: `g:old:${i}`, kind: 'gold', t: -1, text: '' }); for (const k of d.kept) put(s, k.at, { id: `keep:${hash(k.text)}`, kind: 'keep', text: k.text, gold: !!k.gold }); return s;
  }
  function sample(now = Date.now()) { const s = fresh(4); bake(s, 'a', now - 40 * DAY, 'Call your mother before the news does.'); bake(s, 'b', now - 3 * DAY, 'Leave the party while you still like it.'); put(s, now - 2 * DAY, { id: 'r:lab', kind: 'read', n: 5 }); keep(s, now - 2 * DAY, { text: F.plain[3] }); return s; }
  root.Logic = { GOLDEN, FAKE, DRY, LONGEST, PAY, fresh, dayOf, live, find, order, hash, count, unbaked, isDry, truths, due, peek, crack, clean, bake, kept, keep, unkeep, burn, believe, pass, livedToday, liveBy, pack, unpack, receive, tally, earned, today, offer, daily, feats, drop, merge, missing, same: equal, plain, undo, tidy, brief, revive, sample };
})(globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Logic;
