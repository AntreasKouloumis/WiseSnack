// The screen: a bowl that never runs out, the cookie in the air and the slip that was in it.
(function () {
  const { $, make, button, buzz } = Kit, { move, grow, rotX, rotY, rotZ, all, lin, surf, smooth, lathe, clamp, mix } = G3;
  let slip = null, open = false, shelf = false, last = 0;
  const kit = Kit.open({
    key: 'wisesnack', fresh: Logic.fresh, sample: Logic.sample, revive: Logic.revive, draw: drawAll,
    idle: () => (kit.state.cracked ? 'One bite of wisdom at a time.' : 'Answer lies within, the cookie that is.'),
  });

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
  const eye = G3.viewer(back), hero = { y: 0, z: 0, in: 1, spin: 0, squash: 0 }, burst = { v: 0 }; let halves = null, wasGold = false, clock = 0;
  // The heap in the bowl. The same every time, so it looks like the same bowl.
const HEAP = [[-1.30, .42, -.2, 20, 40, 10], [1.28, .44, -.3, -15, 200, -14], [0, .34, -.95, 30, 100, 4], [-.72, .36, .72, -30, 150, 24], [.70, .36, .70, 14, 310, -20], [0, .34, .95, -24, 20, 6], [-1.12, .74, -.70, -20, 80, -24], [1.08, .78, -.72, 35, 20, 18], [-1.12, .66, .34, 8, 250, 12], [1.14, .68, .36, 24, 190, -10], [-.40, .74, -.85, -18, 60, 20], [.46, .80, -.80, 12, 130, -22], [-.42, .82, .52, 26, 330, 8], [.42, .84, .50, -20, 215, -12], [-.70, 1.12, -.20, 16, 285, 18], [.70, 1.14, -.22, -26, 95, -16], [.02, 1.22, .04, -34, 8, -6]];
  const paint = (gold) => (gold ? { base: GOLD, spot: GOLD, mat: [.30, .55, 1, .5], glow: lin('#7a4208', .5) } : { base: DOUGH, spot: BROWN, mat: [.52, 0, .55, .45], kind: 1 });
  function frame(t, dt) {
    if (!G) return false;
    const j = eye.begin(t, dt), box = $('stage').getBoundingClientRect(), unit = Math.min(box.width / 4.3, box.height / 5.1), kick = () => (Math.random() - .5) * j * .10; clock += dt * (.2 + .8 * eye.wind);
    G.aim(box.left + box.width / 2, box.top + box.height / 2, unit);
    const low = -box.height / unit / 2, cam = all(move(kick(), kick()), rotX(-eye.y * 3), rotY(eye.x * 5)); if (shelf) { G.draw(clock); return eye.end(); }
    // The bowl stands at the foot of the stage
    const B = all(cam, move(0, low + .78, -.4), rotX(17)); G.shadow(all(cam, move(.12, low + .12, -.8), grow(2.7, .62, 1)), .55);
    G.put(G.mesh('bowl', () => lathe(BOWL, 64)), B, { base: lin('#1f5fe0'), mat: [.20, 0, 1.6, .2] }); G.put(G.mesh('rim', () => lathe(RIM, 64)), B, { base: GOLD, mat: [.22, 1, 1, .2] });
    HEAP.forEach(([x, y, z, a, b, c], i) => G.put(G.mesh('cookie', () => dough(-1, 1)), all(B, move(x, y - .02 + (i === 16 ? hero.squash * .1 : 0), z), rotX(a), rotY(b), rotZ(c), grow(.60)), { ...paint(false), dim: .52 + .38 * y }));
    // The one in the air. A new one jumps out of the bowl.
    eye.spring(hero, 'in', 0, dt, 130, 15); eye.spring(hero, 'squash', 0, dt, 420, 16);
    const y0 = low * .02 + .72, bob = Math.sin(clock * 1.5) * .07; eye.fade(burst, 'v', 2.1, dt); back.lift = burst.v * (wasGold ? 1.6 : .6);
    if (!open) {
      const k = hero.in, gold = Logic.isGold(kit.state, kit.lab ? 3 : undefined), S = 1.18 * (1 - .52 * clamp(k)), M = all(cam, move(0, mix(y0 + bob, low + 1.5, k), mix(.6, -.6, clamp(k)) + Math.sin(clamp(k) * Math.PI) * .9), rotX(-34 + eye.y * -14 + k * 200), rotY(eye.x * 26 + k * 150), rotZ(-9 + Math.sin(clock * 1.1) * 4), grow(S * (1 + hero.squash * .16), S * (1 - hero.squash * .22), S));
      G.shadow(all(cam, move(.1, low + 2.0, .2), grow(1.2, .4, 1)), .34 * (1 - clamp(k))); if (gold) { G.behind(0, y0, -.5, 2.6, GOLD, .55, 1); G.behind(0, y0, -.5, 1.9, GOLD, .5); }
      G.put(G.mesh('cookie', () => dough(-1, 1)), M, paint(gold));
    }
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
  Stage.add(frame);

  // ---- What you do ----
  function middle() { const b = $('stage').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * .38]; }
  function crack() {
    const [x, y] = middle(); slip = Logic.crack(kit.state, Fortunes, kit.lab ? 3 : undefined); kit.settle(); kit.save(); open = true; wasGold = slip.gold; burst.v = 1; hero.in = 0;
    const b = $('stage').getBoundingClientRect(), high = Math.min(1.15, b.height / Math.min(b.width / 4.3, b.height / 5.1) * .24);
    halves = [-1, 1].map((side) => ({ side, gold: slip.gold, x: side * .1, y: .72, z: side < 0 ? .3 : -.3, a: 0, vx: side * 9, vy: 3, tx: side * 1.12, ty: .52 + side * -high, ta: side * -30, va: side * -500 }));
    Sound.crack(slip.gold); buzz(slip.gold ? [40, 30, 40, 30, 140] : [35, 20, 20]); Fx.shake(slip.gold ? 1.3 : .55);
    for (const [n, c] of [[16, '#e9ae5c'], [12, '#c67d33'], [8, '#8d4312']]) Fx.chips(x, y, n, c, 1.1); Fx.sparks(x, y, slip.gold ? 60 : 16, slip.gold ? .9 : .5); if (slip.gold) { Fx.foil(x, y, 46, .9); Fx.ring(x, y, 260, '#ffb84a'); kit.say('A golden one.'); }
    drawAll();
  }
  function next() { for (const h of halves || []) Object.assign(h, { drop: true, vx: h.side * 1.6, vy: 1.5, spin: h.side * -240 }); open = false; slip = null; hero.in = 1; hero.vin = 0; hero.squash = 1; Sound.whoosh(); kit.settle(); drawAll(); }
  /** One button and the whole stage do the same: crack, next, crack, next. A finger that bounces does it once. */
  function act() { const t = performance.now(); if (t - last < 110) return; last = t; if (open) next(); else crack(); eye.stir(); }
  $('cookie').onclick = $('go').onclick = act;
  $('keep').onclick = () => { if (!slip) return; const has = Logic.has(kit.state, slip.text); kit.change((s) => (has ? Logic.drop(s, slip.text) : Logic.keep(s, slip, Kit.id(), Date.now())), has ? 'Back in the pile.' : 'Kept.'); Sound.paper(); buzz(15); if (!has) Fx.fly(...middle(), Fx.middle($('shelf')), 6, (i) => Sound.star(i)); drawAll(); };
  $('shelf').onclick = () => { shelf = !shelf; Sound.key(); drawAll(); };

  // ---- Drawing ----
  let shown = null;
  function drawAll(anew) {
    const s = kit.state; if (anew) { open = false; slip = null; halves = null; }
    $('count').textContent = s.cracked.toLocaleString('en-US'); $('unit').textContent = s.cracked === 1 ? 'cookie cracked' : 'cookies cracked';
    $('shelf').textContent = shelf ? 'Back' : `Kept ${s.kept.length || ''}`; $('shelf').setAttribute('aria-pressed', shelf); document.body.classList.toggle('shelf', shelf);
    $('go').textContent = open ? 'Next cookie' : 'Crack it'; $('cookie').setAttribute('aria-label', open ? 'Next cookie' : 'Crack the cookie');
    const kept = !!slip && Logic.has(s, slip.text); $('keep').disabled = !slip; $('keep').textContent = kept ? 'Kept' : 'Keep it'; $('keep').setAttribute('aria-pressed', kept);
    if (slip !== shown) { $('slip').hidden = !slip; if (slip) { $('slip').className = slip.gold ? 'gold' : ''; $('words').textContent = slip.text; $('lucky').textContent = `Lucky numbers ${slip.lucky.join(' ')}`; const e = $('slip'); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; } shown = slip; }
    $('kept').hidden = !shelf;
    if (shelf) $('kept').replaceChildren(...(s.kept.length ? s.kept.map((k) => { const li = make('li', k.gold ? 'gold' : '', k.text), x = button('×', '', () => { kit.change((q) => Logic.drop(q, k.text), 'Removed.'); Sound.cut(); drawAll(); }); x.setAttribute('aria-label', `Remove: ${k.text}`); li.append(x); return li; }) : [make('li', 'none', 'Nothing kept yet. Crack one and tap Keep it.')]));
    kit.print(); eye.stir();
  }
  drawAll();
})();
