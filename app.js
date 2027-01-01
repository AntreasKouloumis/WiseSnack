// The screen: a bowl that never runs out, the Warrior Monk beside it, the cookie in the air and the slip that was in it.
(function () {
  const { $, make, button, buzz } = Kit, { move, grow, rotX, rotY, rotZ, all, lin, surf, smooth, lathe, clamp, mix } = G3;
  const L = Logic, now = () => Date.now(), cap = (n) => n.toLocaleString('en-US');
  let slip = null, open = false, shelf = '', writing = false, last = 0, next = null, wasLab = false, burning = false;
  /** Each device counts its plain cookies by itself, so two at once never count over each other. */
  const DEVICE = (() => { try { const k = 'wisesnack.device', v = localStorage.getItem(k) || Kit.id().slice(-6); localStorage.setItem(k, v); return v; } catch { return 'page'; } })();
  const kit = Kit.open({
    name: 'WiseSnack', sample: L.sample, brief: (s) => L.brief(s, now()), calls: { receive },
    draw() { if (wasLab !== kit.lab) { wasLab = kit.lab; clear(); } drawAll(); game.update(); },
    idle() { const u = L.unbaked(kit.state); return u >= L.DRY ? 'No more gold until you bake one yourself.' : u >= L.DRY - 5 ? `${L.DRY - u} more and the gold stops. Bake one.` : L.count(kit.state) ? 'One bite of wisdom at a time.' : 'Answer lies within, the cookie that is.'; },
  });
  function clear() { open = false; slip = null; halves = null; burning = false; }

  // ---- The cookie: a round of dough, folded once and pressed over the rim of a cup, so it has two lobes and a crease ----
  const DOUGH = lin('#e9ae5c'), BROWN = lin('#8d4312'), GOLD = lin('#ffc23d'), BEND = .92;
  // Where the fold runs: nearly straight in each lobe, and sharply bent in the middle
  const lean = (s) => BEND * Math.tanh(s / .24), FOLD = (() => { const p = [[0, 0]], n = 200; for (let i = 0; i < n; i++) { const a = lean((i + .5) / n), [x, y] = p[i]; p.push([x + Math.cos(a) / n, y - Math.sin(a) / n]); } return p; })();
  const fold = (s) => { const k = Math.min(199.999, Math.abs(s) * 200), i = Math.floor(k), a = FOLD[i], b = FOLD[i + 1]; return [Math.sign(s) * mix(a[0], b[0], k - i), mix(a[1], b[1], k - i)]; };
  const jag = (w, k) => .05 * Math.sin(w * 17 + k) + .035 * Math.sin(w * 41 + k * 3);
  /** A piece of it, from s0 to s1 along the fold (-1 to 1). A break has teeth. */
  function dough(s0, s1) {
    return surf((u, v) => {
      const w = v * 2 - 1, t = Math.abs(w), a = s0 > -1 ? s0 + jag(w, 1) : s0, b = s1 < 1 ? s1 + jag(w, 1) : s1, s = mix(a, b, u) * .999, rim = Math.sqrt(1 - s * s), crease = Math.exp(-((s / .20) ** 2));
      const h = .50 * rim ** .8 * t ** .72 * (1 - .70 * t ** 3) * (w > 0 ? 1 - .16 * crease : -(1 - .62 * crease)), f = lean(s), [x, y] = fold(s);
      return [(x + h * Math.sin(f)) * 1.12, (y + h * Math.cos(f)) * 1.12 + .22, (t * t * .3 + t * .7) * rim * 1.16 - .52 + .16 * crease * (1 - t), clamp(.18 + .60 * t ** 8 + .50 * Math.abs(s) ** 6 + .24 * Math.exp(-t * 8)), 0];
    }, 56, 44);
  }
  const BOWL = smooth([[0, -.62], [.7, -.62], [.82, -.56], [.86, -.46], [1.25, -.30], [1.72, .10], [1.98, .62], [2.03, .74], [1.98, .78], [1.90, .70], [1.62, .16], [1.1, -.20], [0, -.32]], 5), RIM = smooth([[1.95, .70], [2.03, .69], [2.08, .75], [2.04, .82], [1.96, .81], [1.92, .75], [1.95, .70]], 5);

  // ---- The scene ----
  const calm = Stage.calm, G = G3.open($('scene'), { low: '#143a8c', warm: '#ffeeda' });
  const back = G3.sky($('sky'), `float r = length(vec2(s.x * .9, s.y + .12)), smoke = 0.; vec2 q = s * 2.1; for (int i = 0; i < 4; i++) { float k = float(i) + 1.; q += .55 * vec2(sin(q.y * 1.3 + time * .07 * k), cos(q.x * 1.2 - time * .06 * k)); }
    smoke = .5 + .5 * sin(q.x * 1.4 + q.y * 1.7); vec3 c = mix(vec3(.030, .110, .360), vec3(.010, .024, .078), smoothstep(.05, .85, r)); c += vec3(.03, .12, .30) * pow(smoke, 3.) * exp(-r * 1.9) * .55; return c + vec3(.55, .28, .08) * lift * exp(-r * 2.6);`, calm);
  const eye = G3.viewer(back), hero = { y: 0, z: 0, in: 1, spin: 0, squash: 0 }, burst = { v: 0 }, SIDE = .72, SMALL = .66; let halves = null, wasGold = false, clock = 0, fresh = null;
  // The heap in the bowl. The same every time, so it looks like the same bowl.
  const HEAP = [[-1.30, .42, -.2, 20, 40, 10], [1.28, .44, -.3, -15, 200, -14], [0, .34, -.95, 30, 100, 4], [-.72, .36, .72, -30, 150, 24], [.70, .36, .70, 14, 310, -20], [0, .34, .95, -24, 20, 6], [-1.12, .74, -.70, -20, 80, -24], [1.08, .78, -.72, 35, 20, 18], [-1.12, .66, .34, 8, 250, 12], [1.14, .68, .36, 24, 190, -10], [-.40, .74, -.85, -18, 60, 20], [.46, .80, -.80, 12, 130, -22], [-.42, .82, .52, 26, 330, 8], [.42, .84, .50, -20, 215, -12], [-.70, 1.12, -.20, 16, 285, 18], [.70, 1.14, -.22, -26, 95, -16], [.02, 1.22, .04, -34, 8, -6]];
  const paint = (gold) => (gold ? { base: GOLD, spot: GOLD, mat: [.30, .55, 1, .5], glow: lin('#7a4208', .5) } : { base: DOUGH, spot: BROWN, mat: [.52, 0, .55, .45], kind: 1 });
  function frame(t, dt) {
    if (!G) return false;
    const j = eye.begin(t, dt), box = $('stage').getBoundingClientRect(), unit = Math.min(box.width / 4.3, box.height / 5.1), kick = () => (Math.random() - .5) * j * .10; clock += dt * (.2 + .8 * eye.wind);
    G.aim(box.left + box.width / 2, box.top + box.height / 2, unit);
    const low = -box.height / unit / 2, cam = all(move(kick(), kick()), rotX(-eye.y * 3), rotY(eye.x * 5)); if (shelf) { G.draw(clock); return eye.end(); }
    // The bowl stands at the foot of the stage
    const B = all(cam, move(SIDE, low + .56, -.4), rotX(17), grow(SMALL)); G.shadow(all(cam, move(SIDE + .08, low + .10, -.8), grow(1.8, .42, 1)), .55); master(cam, low);
    G.put(G.mesh('bowl', () => lathe(BOWL, 64)), B, { base: lin('#1f5fe0'), mat: [.20, 0, 1.6, .2] }); G.put(G.mesh('rim', () => lathe(RIM, 64)), B, { base: GOLD, mat: [.22, 1, 1, .2] });
    HEAP.forEach(([x, y, z, a, b, c], i) => G.put(G.mesh('cookie', () => dough(-1, 1)), all(B, move(x, y - .02 + (i === 16 ? hero.squash * .1 : 0), z), rotX(a), rotY(b), rotZ(c), grow(.60)), { ...paint(false), dim: .52 + .38 * y }));
    // The one in the air. A new one jumps out of the bowl.
    eye.spring(hero, 'in', 0, dt, 130, 15); eye.spring(hero, 'squash', 0, dt, 420, 16);
    const y0 = low * .02 + .72, bob = Math.sin(clock * 1.5) * .07; eye.fade(burst, 'v', 2.1, dt); back.lift = burst.v * (wasGold ? 1.6 : .6);
    if (!open) {
      const k = hero.in, gold = next?.gold, S = 1.18 * (1 - .66 * clamp(k)), M = all(cam, move(SIDE * clamp(k), mix(y0 + bob, low + 1.1, k), mix(.6, -.6, clamp(k)) + Math.sin(clamp(k) * Math.PI) * .9), rotX(-34 + eye.y * -14 + k * 200), rotY(eye.x * 26 + k * 150), rotZ(-9 + Math.sin(clock * 1.1) * 4), grow(S * (1 + hero.squash * .16), S * (1 - hero.squash * .22), S));
      G.shadow(all(cam, move(.1, low + 2.0, .2), grow(1.2, .4, 1)), .34 * (1 - clamp(k))); if (gold) { G.behind(0, y0, -.5, 2.6, GOLD, .55, 1); G.behind(0, y0, -.5, 1.9, GOLD, .5); }
      G.put(G.mesh('cookie', () => dough(-1, 1)), M, paint(gold));
    }
    // One you wrote falls into the bowl to the others
    if (fresh) { fresh.t += dt; const k = fresh.t / .62; eye.moving = true; if (k >= 1) { fresh = null; hero.squash = 1; Sound.pop(); const [x, y] = G.at(SIDE, low + 1.35); Fx.chips(x, y, 12, '#e9ae5c', .7); Fx.sparks(x, y, 14, .5); } else G.put(G.mesh('cookie', () => dough(-1, 1)), all(cam, move(SIDE * k, mix(-low + .6, low + 1.2, k * k), .3), rotX(-34 + k * 300), rotZ(k * 200), grow(.55)), paint(false)); }
    if (burst.v) { G.behind(0, y0, -.8, 3.4 * (1.2 - burst.v * .4), wasGold ? GOLD : lin('#4f8dff'), burst.v * .9, 1); G.behind(0, y0, -.8, 2.4, wasGold ? lin('#ffb060') : lin('#7fb0ff'), burst.v * .8); }
    if (halves) {
      let alive = false;
      for (const h of halves) {
        // They fly apart, hang beside the slip, and fall when the next cookie comes
        if (h.drop) { h.vy -= 16 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.a += h.spin * dt; if (h.y > low - 2) alive = true; eye.moving = true; } else { eye.spring(h, 'x', h.tx, dt, 120, 13); eye.spring(h, 'y', h.ty + Math.sin(clock * 1.3 + h.side) * .05, dt, 120, 13); eye.spring(h, 'a', h.ta, dt, 90, 9); alive = true; }
        G.put(G.mesh(`half${h.side}`, () => (h.side < 0 ? dough(-1, 0) : dough(0, 1))), all(cam, move(h.x, h.y, h.z), rotX(-34 + eye.y * -14), rotY(eye.x * 20 + h.a * .5), rotZ(h.a), grow(1.12)), paint(h.gold));
      }
      if (!alive) halves = null;
    }
    G.draw(clock); return eye.end();
  }
  /** The Warrior Monk in the clothes from the wardrobe. */
  function master(cam, low) {
    const list = [], D = Doll.maker(list, clock, calm.matches, (key, make) => G.mesh(`monk ${key}`, make)), m = game.feel(); Hero.figure(D, game.look(), { win: m.win, sad: m.sad, streak: 0, state: kit.state, bare: true }); if (!D.ready) { eye.moving = true; return; } const M = all(cam, move(-1.40, low + .82, .1), rotY(18 + eye.x * 10), grow(.62));
    G.shadow(all(cam, move(-1.36, low + .10, -.6), grow(.95, .3, 1)), .5); for (const { mesh, M: own, ...how } of list) G.put(mesh, all(M, own), how); if (m.win > .02 || m.sad > .02) eye.moving = true;
  }
  Stage.add(frame);

  // ---- What you do ----
  function middle() { const b = $('stage').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * .38]; }
  function gain(n, x, y) { if (n > 5) Fx.text(x, y - 20, `+${cap(n)}`, 34, '#ffca6a'); Fx.fly(x, y, Fx.middle($('coin')), Math.min(16, 1 + Math.round(Math.sqrt(n))), (i) => Sound.star(i)); }
  const HELLO = { gift: 'Smuggled in from outside.', back: 'You wrote this one. Past you knew things.' };
  function crack() {
    const [x, y] = middle(); slip = L.crack(kit.state, Kit.id(), now(), DEVICE, kit.lab); kit.settle(); kit.save(); open = true; wasGold = slip.gold; burst.v = 1; hero.in = 0;
    const b = $('stage').getBoundingClientRect(), high = Math.min(1.15, b.height / Math.min(b.width / 4.3, b.height / 5.1) * .24);
    halves = [-1, 1].map((side) => ({ side, gold: slip.gold, x: side * .1, y: .72, z: side < 0 ? .3 : -.3, a: 0, vx: side * 9, vy: 3, tx: side * 1.12, ty: .52 + side * -high, ta: side * -30, va: side * -500 }));
    Sound.crack(slip.gold); buzz(slip.gold ? [40, 30, 40, 30, 140] : [35, 20, 20]); Fx.shake(slip.gold ? 1.3 : .55);
    for (const [n, c] of [[16, '#e9ae5c'], [12, '#c67d33'], [8, '#8d4312']]) Fx.chips(x, y, n, c, 1.1); Fx.sparks(x, y, slip.gold ? 60 : 16, slip.gold ? .9 : .5); gain(slip.gold ? L.PAY.gold : L.PAY.read, x, slip.gold ? y - 90 : y);
    if (slip.gold) { Fx.foil(x, y, 46, .9); Fx.ring(x, y, 260, '#ffb84a'); game.mood('win', 1); kit.say(slip.t >= 0 ? `Forbidden Truth ${slip.t + 1} of 10. The Ministry hates it.` : 'A golden one.', 6000); } else if (HELLO[slip.kind]) kit.say(HELLO[slip.kind], 5000);
    drawAll(); game.update(); if (slip.t >= 0 && L.truths(kit.state).size === 10) setTimeout(library, 1800);
  }
  function library() { Sound.fanfare(); game.tell({ top: 'All ten Forbidden Truths', title: 'The library is open', text: ['The monks roll the stone away. Every line ever smuggled is in there.', 'You carried the last one home.'], rows: [['Cookies read', cap(L.count(kit.state))], ['Written by you', cap(L.live(kit.state, 'own').length)]], close: 'Walk in', mood: 'win', done: () => turn('truths') }); }
  /** The next cookie jumps out of the bowl. */
  function another() { for (const h of halves || []) Object.assign(h, { drop: true, vx: h.side * 1.6, vy: 1.5, spin: h.side * -240 }); open = false; slip = null; burning = false; hero.in = 1; hero.vin = 0; hero.squash = 1; Sound.whoosh(); drawAll(); }
  const unsaid = () => slip?.kind === 'fake' && L.find(kit.state, slip.id)?.done === '';
  /** One button and the whole stage do the same: crack, next, crack, next. A finger that bounces does it once. */
  function act() { const t = performance.now(); if (t - last < 110 || burning) return; last = t; if (writing) { write(false); return; } if (open) { const fooled = unsaid(); kit.settle(); another(); if (fooled) kit.say('That was a Ministry fake. It got past you.', 4500); } else crack(); eye.stir(); }
  $('cookie').onclick = $('go').onclick = act;
  /** Fire decides: a fake pays, and real wisdom takes its crumbs along. */
  $('burn').onclick = () => {
    if (!slip || burning) return; const c = slip, fake = L.burn(kit.state, Kit.id(), now(), c), [x, y] = middle(), b = $('slip').getBoundingClientRect(); burning = true; kit.settle(); kit.save(); $('slip').classList.add('burning'); Sound.burn(); buzz([20, 30, 60]);
    for (let i = 0; i < 6; i++) setTimeout(() => Fx.sparks(b.left + b.width * (.1 + .8 * Math.random()), b.bottom - b.height * i / 6, 7, .45, ['#ffd35a', '#ff8a2a', '#ff4a1f']), i * 100);
    setTimeout(() => { if (slip !== c) return; if (fake) { gain(L.PAY.burn, x, y); game.mood('win', .8); } else { Sound.no(); game.mood('sad', .7); } another(); kit.say(fake ? 'Propaganda burned. The Ministry felt that.' : 'That one was real wisdom. Its 5 crumbs burned too.', 5000); game.update(); }, calm.matches ? 60 : 760);
  };
  $('keep').onclick = () => {
    if (!slip || burning) return;
    if (unsaid()) { const text = slip.text; L.believe(kit.state, now(), slip); kit.settle(); kit.save(); Sound.cut(); drawAll(); game.tell({ top: 'Ministry of Correct Knowledge', title: 'Congratulations, citizen', text: [`You kept: "${text}"`, 'We wrote that one. You were always easy to convince.'], rows: [['Your fine', `${-L.PAY.fooled} crumbs`]], close: 'Burn their letter', mood: 'sad', tone: '#8da2c4', done: () => { if (slip) another(); } }); return; }
    const has = L.kept(kit.state, slip.text); kit.change((s) => (has ? L.unkeep(s, now(), slip.text) : L.keep(s, now(), slip)), has ? 'Back in the pile.' : 'Kept.'); Sound.paper(); buzz(15); if (!has) Fx.fly(...middle(), Fx.middle($('shelf')), 6, (i) => Sound.star(i)); drawAll();
  };

  // ---- Baking your own ----
  function write(on) { writing = on; drawAll(); if (on) $('own').focus(); else $('own').blur(); }
  $('write').onclick = () => { if (burning) return; Sound.key(); if (open) { kit.settle(); another(); } write(true); };
  $('own').onkeydown = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); write(false); } };
  $('bake').onsubmit = (e) => {
    e.preventDefault(); const raw = $('own').value; if (!raw.trim()) { write(false); return; } if (L.unpack(raw)) { receive(raw); $('own').value = ''; write(false); return; }
    const text = L.clean(raw), pay = L.offer(kit.state, 'own', now()); if (!text) { Sound.no(); kit.say(raw.trim().length > L.LONGEST ? `Too long for a cookie. ${L.LONGEST} letters fit.` : 'A little more wisdom, please.'); return; }
    if (L.live(kit.state, 'own').some((x) => x.text === text)) { Sound.no(); kit.say('You baked that one already.'); return; }
    kit.change((s) => L.bake(s, Kit.id(), now(), text), 'Baked. It returns once you forgot it.'); $('own').value = ''; const [x, y] = Fx.middle($('own')); if (G && !calm.matches) fresh = { t: 0 }; else Sound.pop(); gain(pay, x, y); game.mood('win', .6); write(false); game.update();
  };
  /** A cookie from someone else, by link or by code. */
  function receive(link) { if (!L.receive(kit.state, now(), link)) { kit.say(L.unpack(link) ? 'That cookie was here before.' : 'There is no cookie in that.'); return; } kit.save(); clear(); shelf = ''; hero.in = 1; hero.squash = 1; Sound.whoosh(); kit.say('A smuggled cookie lies on top.', 5000); drawAll(); }

  // ---- Smuggling one out ----
  let cargo = '';
  function smuggle(text) {
    cargo = text; const link = L.pack(text), fits = link.length <= 134; $('cargo').textContent = text; $('cargoCode').hidden = $('scanned').hidden = !fits; if (fits) Qr.draw($('cargoCode'), link);
    $('cargoHelp').textContent = fits ? 'Another WiseSnack scans this. No server ever sees it.' : 'The link holds the whole cookie. No server ever sees it.'; $('send').textContent = kit.phone && !kit.onPc ? 'Send as a message' : 'Copy as a message'; Sound.paper(); $('smuggle').showModal();
  }
  function gone() { const pay = L.offer(kit.state, 'pass', now()); $('smuggle').close(); if (!L.pass(kit.state, now(), cargo)) { kit.say('Out again. The same one pays once a day.'); return; } kit.settle(); kit.save(); drawAll(); gain(pay, ...middle()); game.mood('win', .8); kit.say('Smuggled out. The Ministry saw nothing.', 5000); game.update(); }
  async function copy(text) { try { await navigator.clipboard.writeText(text); } catch { const t = make('textarea'); t.value = text; $('smuggle').append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (!ok) throw new Error('copy'); } }
  $('send').onclick = async () => {
    const text = `"${cargo}"\n${L.pack(cargo)}`; if (kit.phone?.share) { kit.phone.share(text); gone(); return; }
    try { if (navigator.share && !kit.onPc && matchMedia('(pointer: coarse)').matches) await navigator.share({ text }); else await copy(text); gone(); } catch (e) { if (e?.name !== 'AbortError') kit.say('Copying did not work.'); }
  };
  $('scanned').onclick = gone; $('pass').onclick = () => { if (slip && !burning) smuggle(slip.text); };

  // ---- The shelf: what you kept, what you wrote, and the Truths with the library behind them ----
  const ROWS = [['kept', 'Kept'], ['mine', 'Mine'], ['truths', 'Truths']];
  function turn(to) { shelf = to; writing = false; if (to) drawShelf(); drawAll(); }
  $('shelf').onclick = () => { Sound.key(); turn(shelf ? '' : 'kept'); };
  $('rows').append(...ROWS.map(([id, name]) => { const b = button(name, '', () => { Sound.key(); turn(id); $('list').scrollTop = 0; }); b.setAttribute('role', 'tab'); b.dataset.id = id; return b; }));
  function drawShelf() {
    const s = kit.state, lived = L.livedToday(s, now()), row = (text, gold, x) => {
      const li = make('li', gold ? 'gold' : ''), acts = make('div'), mine = lived?.text === text, did = button(mine ? 'Lived by it today' : `Lived by it, +${L.PAY.live}`, mine ? 'lived' : '', () => { kit.change((q) => L.liveBy(q, now(), text), 'You did what it said. Rare.'); gain(L.PAY.live, ...Fx.middle(did)); game.mood('win', .5); drawShelf(); drawAll(); game.update(); }); did.disabled = !!lived;
      acts.append(did, button('Pass on', '', () => smuggle(text))); li.append(make('p', '', text)); if (x) { const b = button('×', 'x', () => { kit.change((q) => L.drop(q, x, now()), 'Removed.'); Sound.cut(); drawShelf(); drawAll(); game.update(); }); b.setAttribute('aria-label', `Remove: ${text}`); li.append(b); } li.append(acts); return li;
    };
    for (const b of $('rows').children) b.setAttribute('aria-selected', b.dataset.id === shelf); const newest = (a, b) => b.made - a.made, none = (text) => [make('li', 'none', text)];
    if (shelf === 'kept') { const l = L.live(s, 'keep').sort(newest); $('list').replaceChildren(...(l.length ? l.map((k) => row(k.text, k.gold, k.id)) : none('Nothing kept yet. Crack one and tap Keep it.'))); }
    if (shelf === 'mine') { const l = L.live(s, 'own').sort(newest); $('list').replaceChildren(...(l.length ? l.map((k) => row(k.text, false, k.id)) : none('Nothing written yet. You know more than you think.'))); }
    if (shelf === 'truths') { const have = L.truths(s), all = have.size === 10; $('list').replaceChildren(...Fortunes.truths.map((t, i) => { if (have.has(i)) return row(t, true); const li = make('li', 'sealed'), p = make('p', '', `${i + 1}. `); for (const w of t.split(' ')) { const e = make('i'); e.style.width = `${w.length * 8}px`; p.append(e, ' '); } p.setAttribute('aria-label', `Truth ${i + 1}, still sealed`); li.append(p); return li; }), ...(all ? [make('h2', '', 'The monastery library'), ...[...Fortunes.gold, ...Fortunes.plain].map((t) => row(t, false))] : [make('h2', '', `${have.size} of 10. Golden cookies carry the rest.`)])); }
  }

  // ---- Drawing ----
  let shown = null;
  function drawAll() {
    const s = kit.state, c = L.today(s, now()).circle; next = L.peek(s, now(), kit.lab); score();
    $('shelf').setAttribute('aria-pressed', !!shelf); document.body.classList.toggle('shelf', !!shelf); $('go').textContent = open ? 'Next cookie' : 'Crack it'; $('cookie').setAttribute('aria-label', open ? 'Next cookie' : 'Crack the cookie');
    $('pad').hidden = writing; $('bake').hidden = !writing; $('acts').hidden = !open; $('circle').hidden = open;
    $('circle').replaceChildren(...['Read', 'Write', 'Pass on'].map((name, i) => { const li = make('li', c > i ? 'on' : '', name); if (i) li.append(make('b', '', `x${i + 1}`)); return li; }));
    $('write').replaceChildren('Write one', make('small', '', `+${L.offer(s, 'own', now())}`)); $('pass').replaceChildren('Pass on', make('small', '', `+${L.offer(s, 'pass', now())}`));
    const kept = !!slip && L.kept(s, slip.text); $('keep').textContent = kept ? 'Kept' : 'Keep it'; $('keep').setAttribute('aria-pressed', kept);
    if (slip !== shown) { $('slip').hidden = !slip; if (slip) { $('slip').className = slip.gold ? 'gold' : ''; $('words').textContent = slip.text; $('lucky').textContent = `Lucky numbers ${slip.lucky.join(' ')}`; const e = $('slip'); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; } shown = slip; }
    $('kept').hidden = !shelf; if (shelf) drawShelf(); kit.print(); eye.stir();
  }
  function score() { const s = kit.state, n = L.count(s); $('points').textContent = Game.short(Game.wallet(Game.revive(s.game), L.earned(s)).have); $('count').textContent = `${cap(n)} read`; }

  // ---- The Warrior Monk ----
  const game = Play.open({
    hero: Hero, name: 'WiseSnack', place: $('heroSpot'), get: () => kit.state, save: () => kit.save(), now, lab: () => kit.lab, changed: () => { score(); eye.stir(); },
    sound: { key: () => Sound.key(), buy: () => Sound.pop(), win: () => Sound.fanfare(), no: () => Sound.no() },
    // This app calms people down, so a lost streak ends without a scene
    saved: () => game.cheer('Vow of Silence', 'You said nothing yesterday, and that was wise too.'), lost() {},
  });
  const closePane = WiseSnack.back; WiseSnack.back = () => { if (game.close()) return true; if ($('smuggle').open) { $('smuggle').close(); return true; } if (closePane()) return true; if (writing) { write(false); return true; } if (shelf) { turn(''); return true; } return false; };

  // ---- The test lab ----
  function inLab(fill) { $('settings').close(); if (!kit.lab) $('labToggle').click(); if (!kit.lab) return; const s = kit.state = L.fresh(4), t = now() - 1e6; clear(); shelf = ''; fill(s, t); drawAll(); game.update(); }
  $('labFake').onclick = () => inLab((s, t) => { s.items.push({ id: 'r', kind: 'read', n: 3, made: t, at: t }); });
  $('labTruths').onclick = () => inLab((s, t) => { s.items.push({ id: 'r', kind: 'read', n: 2, made: t, at: t }, ...Fortunes.truths.slice(0, 9).map((text, i) => ({ id: `t${i}`, kind: 'gold', t: i, text, made: t, at: t }))); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { drawAll(); game.update(); } });
  drawAll(); kit.start(); game.update();
})();
