// The Warrior Monk, last of the wise ones, and everything to wear. No page here, so Node can test it.
(function (root) {
  const L = root.Logic;
  // A thing without a price is won with a streak or an achievement.
  const items = [
    { id: 'saffron', slot: 'robe', name: 'Saffron Robe', c: '#f08a1c', d: '#b3301e' },
    { id: 'apron', slot: 'robe', name: 'Floury Apron', streak: 10, tier: 'rare', c: '#7d5a3c', d: '#fbf6ec' },
    { id: 'night', slot: 'robe', name: 'Smuggler Black', price: 450, c: '#1d2130', d: '#c2321f' },
    { id: 'silk', slot: 'robe', name: 'Fortune Silk', price: 1500, tier: 'rare', c: '#c81e32', d: '#ffc23d' },
    { id: 'ember', slot: 'robe', name: 'Ember Robe', badge: 'heretic', tier: 'epic', c: '#2a1512', d: '#ff6a1f' },
    { id: 'truth', slot: 'robe', name: 'Robe of Truths', badge: 'truths', tier: 'epic', c: '#f7edd2', d: '#ffc23d' },
    { id: 'white', slot: 'beard', name: 'Clean Chin' },
    { id: 'goatee', slot: 'beard', name: 'Thinking Goatee', price: 450 },
    { id: 'braid', slot: 'beard', name: 'Triple Braid', price: 1500, tier: 'rare' },
    { id: 'slips', slot: 'beard', name: 'Paper Slips', badge: 'back', tier: 'rare' },
    { id: 'noodle', slot: 'beard', name: 'Noodle Beard', price: 4500, tier: 'epic' },
    { id: 'cloud', slot: 'beard', name: 'Thundercloud', streak: 365, tier: 'epic' },
    { id: 'wood', slot: 'beads', name: 'Wooden Beads' },
    { id: 'garlic', slot: 'beads', name: 'Garlic Wreath', price: 450 },
    { id: 'dozen', slot: 'beads', name: 'Thirteen Cookies', badge: 'dozen', tier: 'rare' },
    { id: 'lamps', slot: 'beads', name: 'Paper Lanterns', price: 1500, tier: 'rare' },
    { id: 'jade', slot: 'beads', name: 'Jade Beads', streak: 100, tier: 'epic' },
    { id: 'pearl', slot: 'beads', name: 'Pearls of Wisdom', price: 4500, tier: 'epic' },
    { id: 'blue', slot: 'bowl', name: 'Blue Bowl' },
    { id: 'batter', slot: 'bowl', name: 'Batter Bowl', badge: 'first' },
    { id: 'box', slot: 'bowl', name: 'Takeaway Box', price: 450 },
    { id: 'pot', slot: 'bowl', name: 'Teapot', price: 1500, tier: 'rare' },
    { id: 'dragon', slot: 'bowl', name: 'Dragon Egg', price: 4500, tier: 'epic' },
    { id: 'fly', slot: 'bowl', name: 'Levitation', streak: 1000, tier: 'epic' },
  ];
  const cache = new WeakMap(), feats = (s, c) => { if (!cache.has(c)) cache.set(c, L.feats(s)); return cache.get(c); };
  const badges = [
    { id: 'first', name: 'First Batch', how: 'Write your first cookie.', pay: 100, test: (s, c) => feats(s, c).first },
    { id: 'back', name: 'Note to Self', how: 'Crack a cookie you wrote yourself.', pay: 250, test: (s, c) => feats(s, c).back },
    { id: 'heretic', name: 'Heretic', how: 'Burn 10 fakes of the Ministry.', pay: 500, test: (s, c) => feats(s, c).heretic },
    { id: 'dozen', name: 'Baker’s Dozen', how: 'Write 13 cookies.', pay: 500, test: (s, c) => feats(s, c).dozen },
    { id: 'truths', name: 'Enlightened', how: 'Find all ten Forbidden Truths.', pay: 1000, test: (s, c) => feats(s, c).truths },
  ];

  const SKIN = '#e6a673', RED = '#cf7350', DOUGH = '#e9ae5c', INK = '#1f1a26';
  /** The warrior monk. [bare] leaves out the floor for a scene that has its own. */
  function figure(D, look, { win = 0, sad = 0, bare = false }) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, { robe, beard, beads, bowl } = look, fly = bowl.id === 'fly', skin = M.skin(SKIN, RED), breath = Math.sin(D.t * 1.5) * .012, rise = fly ? .16 + (D.calm ? 0 : Math.sin(D.t * 1.3) * .05) : 0, open = robe.id === 'saffron', hair = M.paint(INK, '#4a3f58', .35);
    if (!bare) { D.turn([0, -1.34, 0], [[0, .12], [.80, .12], [.86, .06], [.86, -.05], [.74, -.11], [0, -.11]], M.stone('#5d6f92', '#42516f')); D.ring([0, -1.42, 0], .83, .03, M.light('#3f86ff', 1.5)); }
    if (fly) { D.ring([0, -1.16, .05], .62 + (D.calm ? 0 : Math.sin(D.t * 2) * .03), .012, M.light('#ffd98a', 1.4)); for (let i = 0; i < 7; i++) { const k = D.calm ? i / 7 : (D.t * .28 + i / 7) % 1, a = i * 2.4 + k * 2; D.ball([Math.cos(a) * (.9 - k * .25), -1.1 + k * 1.3, .05 + Math.sin(a) * .5], .022 * Math.sin(k * 3.14), M.light('#ffe9b0', 2)); } }
    D.group(all(move(0, rise + win * Math.abs(Math.sin(D.t * 7)) * .16, 0), rotZ(win * Math.sin(D.t * 8) * 3), rotX(sad * 8)), () => {
      // Feet wide apart, wrapped shins, wide trousers
      const wrap = M.cloth('#efe3cc', '#c9b48e'), baggy = M.cloth(robe.id === 'truth' ? '#d9c79a' : robe.id === 'ember' ? '#3a201a' : '#3a4058', robe.id === 'ember' ? '#ff6a1f' : undefined); D.pair((s) => { D.clay('baggy', (c) => c.blend(.07, c.limb(.19, -.56, 0, .20, .31, -.82, .05, .195), c.egg(.32, -.88, .04, .18, .11, .17)), baggy, grow(s, 1, 1)); D.clay('shin', (c) => c.blend(.02, ...[0, 1, 2].map((i) => c.egg(.33, -.97 - i * .055, .03, .125 - i * .006, .042, .125 - i * .006, [0, 0, i * 9 - 9]))), wrap, grow(s, 1, 1), .028); D.clay('bare foot', (c) => c.cut(.02, c.blend(.06, c.egg(.34, -1.13, .03, .115, .10, .13), c.egg(.37, -1.16, .18, .125, .075, .17, [0, 16, 0]), ...[0, 1, 2, 3].map((i) => c.egg(.315 + i * .052, -1.175, .335 - i * .026, .038 - i * .003, .036, .04))), c.block(0, -1.44, 0, 2, .22, 2, .01)), skin, grow(s, 1, 1), .03); D.rod([[s * .25, -1.15, .18], [s * .36, -1.07, .20], [s * .47, -1.15, .14]], .022, M.wood('#5a2a14', '#8a4a24')); });
      const chest = (c, g = 0) => c.blend(.08, c.egg(0, .05, -.01, .46 + g, .30 + g, .30 + g), c.egg(0, -.30, .01, .34 + g, .32 + g, .26 + g), c.both(c.egg(.20, .09, .17, .22 + g, .15 + g, .14 + g, [0, 14, -8])), c.both(c.limb(.05, .33, -.06, .14 + g, .40, .22, -.02, .13 + g))); D.clay('chest', (c) => c.blend(.04, chest(c), ...[0, 1].map((i) => c.both(c.egg(.08, -.13 - i * .12, .235, .085, .06, .05)))), skin);
      robes(D, robe, chest, open);
      // One arm throws cookies like ninja stars, the other one holds the bowl and spills nothing
      const arm = (s, a, b, cover, key) => { D.clay('arm' + key, (c) => c.blend(.05, c.egg(s * .48, .11, -.01, .19, .18, .18), c.limb(s * .47, .10, 0, .14, ...a, .115), c.egg(...a.map((x, i) => (x + [s * .48, .11, 0][i]) / 2 + [0, .02, .05][i]), .15), c.limb(...a, .125, ...b, .095), c.egg(...a.map((x, i) => x * .65 + b[i] * .35), .135)), skin); if (cover) D.clay('sleeve' + key, (c) => c.blend(.06, c.egg(s * .48, .11, -.01, .215, .205, .205), c.limb(s * .48, .10, 0, .17, s * .48 * .35 + a[0] * .65, .10 * .35 + a[1] * .65, a[2] * .65, .175)), robe.id === 'ember' ? M.stone(robe.c, '#5a1a0c') : robe.id === 'silk' ? M.shiny(robe.c) : M.cloth(robe.c)); D.clay('wrist' + key, (c) => c.blend(.02, ...[.62, .80, .98].map((k) => c.egg(...a.map((x, i) => x + (b[i] - x) * k), .125, .05, .125, [-50, 0, 0]))), wrap, grow(1), .028); };
      const swing = win > .1 ? Math.sin(D.t * 12) * 24 : Math.sin(D.t * 1.5) * 1.5; D.group(all(move(-.47, .10, 0), rotX(-swing + sad * 40), move(.47, -.10, 0)), () => { arm(-1, [-.84, .10, -.02], [-.80, .42, .20], !open, 'L'); D.fist([-.79, .56, .27], -1, skin, all(rotX(-18), rotZ(-6)), 1.12); D.group(all(move(-.80, .96, .36), rotX(-10), rotZ(D.calm ? 12 : D.t * (40 + win * 700))), () => star(D)); });
      D.group(move(0, win * .06 - sad * .10 + breath, 0), () => { arm(1, [.80, -.22, .12], [.60, -.14, .42], true, 'R'); D.fist([.54, -.13, .52], 1, skin, all(rotX(64), rotZ(-10)), 1.0); D.group(all(move(.54, .10, .56), grow(1.15), move(0, .44, -.72)), () => hands(D, bowl, skin, robe, win)); });
      D.group(all(move(0, .09, .0), grow(.98, 1.05, .98)), () => strings(D, beads, breath));
      // The head: shaved, with the six dots of a monk, and brows that have seen things
      D.group(all(move(0, .56 + breath, .06), rotX(sad * 15 - win * 7), rotZ(Math.sin(D.t * .7) * 1.8), rotY(-4), grow(1.05)), () => {
        D.face('monk', skin, { jaw: .335, chin: .155, nose: .088, brow: .072, ears: 1.15 }); const shut = win > .25 || (!D.calm && D.t % 4.7 < .14); D.pair((s) => D.eye([s * .158, .02, .325], s, { r: .078, iris: '#4a2a14', mad: .85 - sad, skin, shut }));
        D.brows(hair, { mad: .62 - sad * 1.4, thick: .043, lift: [.0, .035 + win * .03], at: [.16, .150] });
        if (sad < .4 && win < .2) D.rod([[-.085, -.215, .345], [-.02, -.222, .362], [.05, -.212, .358], [.10, -.188, .335]], .015, M.matt('#6a2c1c')); else D.mouth([0, -.215, .345], { wide: .11, smile: sad > .4 ? -.8 : .8, open: win > .2 ? .7 : 0 });
        for (const y of [0, 1]) for (const x of [-1, 0, 1]) { const u = x * .085, v = .345 + y * .070; D.ball([u, v, -.04 + .385 * Math.sqrt(Math.max(.01, 1 - (u / .395) ** 2 - ((v - .10) / .375) ** 2)) + .002], [.020, .018, .012], M.matt('#a4532f'), rotX(-50)); }
        if (beard.id !== 'white') D.group(all(move(0, -.055, .0), grow(.85, .85, .87)), () => beards(D, beard, beard.id === 'cloud' ? M.cloth('#8d96ab') : beard.id === 'noodle' ? M.shiny('#f6d98a') : hair, win));
      });
    });
  }
  /** Four cookies that fly like a ninja star. */
  function star(D) {
    const { M, rotZ, grow } = D, h = M.cloth(DOUGH, '#c67d33'); for (let i = 0; i < 4; i++) { D.group(rotZ(i * 90), () => D.clay('cookie', (c) => c.cut(.012, c.blend(.025, c.limb(-.045, .08, 0, .062, .02, .36, 0, .010), c.limb(.060, .06, 0, .058, .02, .36, 0, .010), c.egg(.01, .10, 0, .10, .075, .070)), c.limb(.01, .06, .085, .022, .02, .34, .030, .008)), h, grow(1.06, 1.06, 1), .022)); }
    D.ring([0, 0, .03], .055, .026, M.gold(), D.rotX(90)); D.ring([0, 0, -.03], .41, .008, M.light('#ffca6a', 1.5), D.rotX(90));
  }
  function robes(D, it, chest, open) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, silk = it.id === 'silk', glowing = it.id === 'ember', cloth = silk ? M.shiny(it.c) : glowing ? M.stone(it.c, '#5a1a0c') : M.cloth(it.c), trim = it.id === 'truth' || silk ? M.gold(it.d) : glowing ? M.lit(it.d, 1) : M.cloth(it.d);
    // Wrapped over one shoulder for the monk, closed for the rest
    const top = (c) => c.cut(.03, chest(c, .028), ...(open ? [c.egg(-.42, .34, .1, .46, .38, .7, [0, 0, 30])] : [c.egg(0, .30, .30, .13, .34, .26)])), skirt = (c) => c.cut(.02, c.blend(.06, c.limb(0, -.46, 0, .315, 0, -.72, .01, .40)), c.block(0, -1.20, 0, 2, .34, 2, .01), c.egg(0, -.98, 0, .29, .28, .29));
    D.clay('robe' + open, top, cloth); D.clay('skirt', skirt, cloth); D.clay('hem', (c) => c.patch(skirt(c), .014, c.block(0, -.84, 0, 1, .035, 1, .01)), trim, grow(1), .03);
    D.clay('edge' + open, (c) => c.patch(chest(c, .04), .012, ...(open ? [c.block(-.06, -.10, .5, .035, .48, .5, .01, [0, 0, 42])] : [c.block(.105, .02, .5, .026, .30, .5, .01, [0, 0, -22]), c.block(-.105, .02, .5, .026, .30, .5, .01, [0, 0, 22])])), trim, grow(1), .028);
    D.ring([0, -.47, .01], .36, .068, trim, grow(1, 1, .82)); D.clay('knot', (c) => c.blend(.03, c.egg(.10, -.47, .33, .085, .075, .055), c.vein(.03, [.12, -.50, .33, .045], [.20, -.66, .385, .05], [.19, -.84, .41, .045]), c.vein(.03, [.08, -.50, .33, .045], [.07, -.62, .38, .045], [.10, -.74, .41, .04])), trim, grow(1), .03);
    if (it.id === 'night') D.clay('shawl', (c) => c.cut(.03, c.blend(.06, c.egg(0, .17, -.03, .50, .18, .34), c.egg(0, .26, -.28, .26, .17, .18)), c.egg(0, .20, .34, .17, .40, .28), c.egg(0, .0, 0, .46, .12, .28)), cloth);
    if (it.id === 'apron') { D.clay('apron', (c) => c.patch(c.blend(.06, chest(c, .05), skirt(c)), .018, c.block(0, -.06, .5, .21, .20, .5, .04), c.block(0, -.60, .5, .30, .22, .5, .05)), trim, grow(1), .034); for (const [x, y, z] of [[-.16, -.04, .35], [.14, -.16, .345], [-.10, -.64, .45], [.18, -.72, .455]]) D.ball([x, y, z], [.05, .035, .015], M.cloth('#d8c49a')); D.pair((s) => D.rod([[s * .19, .12, .36], [s * .25, .30, .14], [s * .16, .34, -.08]], .024, trim)); }
    if (silk) for (const [x, y, z] of [[-.27, -.14, .30], [.27, -.14, .30], [-.01, -.70, .445]]) D.group(all(move(x, y, z), rotY(x * 100)), () => { D.ring([0, 0, 0], .075, .016, trim, rotX(90)); D.box([0, 0, 0], [.05, .05, .02], trim, rotZ(45), .005, .004); });
    if (glowing) { for (let i = 0; i < 9; i++) { const k = D.calm ? i / 9 : (D.t * .35 + i * .37) % 1, a = i * .7 - .3; D.ball([Math.cos(a * 2.3) * (.9 - k * .4), -.95 + k * 1.1, .25 + Math.sin(a * 3) * .5], .026 * (1 - k), M.light(i % 2 ? '#ffb03a' : '#ff5a1f', 2.2)); } for (const p of [[[-.30, .0, .31], [-.20, -.12, .345], [-.27, -.24, .30]], [[.28, -.06, .32], [.20, -.18, .33], [.28, -.30, .28]], [[-.06, -.58, .40], [.02, -.66, .425], [-.04, -.76, .44]]]) D.rod(p, .013, M.light('#ff8a3a', 1.8), false); }
    if (it.id === 'truth') { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + (D.calm ? 0 : D.t * .35); D.box([Math.cos(a) * .80, .62 + Math.sin(a) * .74, -.52], [.17, .055, .012], M.light('#ffe9b0', 1.25), rotZ(a * 57.3 + 90), .008, .003); } D.ring([0, .62, -.55], .66, .014, M.light('#ffc23d', 1.5), rotX(90)); }
  }
  function hands(D, it, skin, robe, win) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, cookie = (p, k, turn) => D.group(all(move(...p), rotZ(turn), grow(k)), () => { const h = M.stone(DOUGH, '#c67d33'); D.ball([-.062, .012, 0], [.10, .085, .07], h, rotZ(24)); D.ball([.062, .012, 0], [.10, .085, .07], h, rotZ(-24)); });
    if (it.id === 'fly') { cookie([0, -.18 + (D.calm ? 0 : Math.sin(D.t * 2) * .04), .74], 1.15, 8); D.ring([0, -.17, .74], .2, .008, M.light('#ffd98a', 1.6), rotX(74)); return; }
    D.group(all(move(0, -.44 + win * .08, .72), rotX(8)), () => {
      const bowl = (h, rim) => { D.turn([0, 0, 0], [[0, -.15], [.09, -.15], [.10, -.12], [.19, -.05], [.245, .07], [.25, .10], [.225, .10], [.17, -.02], [0, -.06]], h); if (rim) D.ring([0, .1, 0], .238, .014, rim); }, heap = () => { cookie([-.09, .11, .06], .85, 14); cookie([.10, .12, .03], .85, -18); cookie([0, .17, -.05], .9, 4); };
      if (it.id === 'blue') { bowl(M.shiny('#1f5fe0'), M.gold()); heap(); }
      if (it.id === 'batter') { bowl(M.shiny('#f3ead8'), M.shiny('#c2321f')); D.ball([0, .06, 0], [.215, .05, .215], M.shiny('#f2cf83')); D.group(all(move(.07, .07, .02), rotY(D.calm ? 0 : D.t * 120), rotZ(-24)), () => D.rod([[0, 0, 0], [0, .34, 0]], .02, M.wood())); D.ball([-.17, .04, .17], [.03, .06, .02], M.shiny('#f2cf83')); }
      if (it.id === 'box') { D.turn([0, 0, 0], [[0, -.16], [.17, -.16], [.25, .10], [.235, .10], [.16, -.13], [0, -.13]], M.matt('#fbfaf6'), rotY(45), true); D.ball([0, 0, .2], [.055, .07, .012], M.matt('#e0243a'), rotX(-16)); D.rod([[-.2, .1, 0], [-.17, .27, 0], [0, .33, 0], [.17, .27, 0], [.2, .1, 0]], .009, M.metal()); heap(); }
      if (it.id === 'pot') { D.turn([0, 0, 0], [[0, -.16], [.12, -.16], [.21, -.08], [.225, .0], [.17, .10], [.08, .135], [0, .14]], M.shiny('#2f7a5a')); D.ball([0, .165, 0], .032, M.gold()); D.ring([0, .1, 0], .165, .012, M.gold()); D.rod([[.19, -.02, 0], [.28, .02, .02], [.31, .13, .03]], .034, M.shiny('#2f7a5a')); D.rod([[-.19, .06, 0], [-.31, .06, 0], [-.3, -.07, 0], [-.19, -.08, 0]], .02, M.gold()); if (!D.calm) for (let i = 0; i < 3; i++) { const k = (D.t * .45 + i / 3) % 1; D.ball([.32 + Math.sin(k * 5 + i) * .03, .17 + k * .36, .03], .03 + k * .035, M.glass('#ffffff', .22 * (1 - k))); } }
      if (it.id === 'dragon') { bowl(M.gold(), null); D.ball([0, .14, 0], [.165, .21, .165], M.dots('#7a1230', '#ff5a3a')); D.rod([[-.05, .30, .11], [.0, .22, .155], [-.04, .16, .165], [.03, .09, .165]], .009, M.light('#ffd35a', D.calm ? 1.8 : 1.4 + Math.sin(D.t * 4) * .8), false); D.ball([.05, .2, .135], [.03, .036, .02], M.light('#ffe45a', 2)); D.ball([.05, .2, .152], [.008, .03, .01], M.matt('#1a0508')); }
    });
  }
  /** On the head, whose chin lies at (0, -.45, .2) and the lip at (0, -.13, .45). */
  function beards(D, it, w, win) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, sway = D.calm ? 0 : Math.sin(D.t * 1.4) * .03, lip = (r = .034) => D.pair((s) => D.rod([[s * .02, -.135, .465], [s * .12, -.155, .455], [s * .22, -.24, .41], [s * .25, -.36, .38]], r, w)), chin = () => D.rod(Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - .5) * 2.5; return [Math.sin(a) * .43, -.30 + (1 - Math.cos(a)) * .22, Math.cos(a) * .40]; }), .075, w);
    if (it.id === 'white') { lip(); chin(); for (let i = -2; i <= 2; i++) D.rod([[i * .10, -.30, .39 - Math.abs(i) * .035], [i * .085 + sway * .5, -.52, .44], [i * .045 + sway, -.80 + Math.abs(i) * .10, .47]], .066 - Math.abs(i) * .006, w); D.cone([sway, -.86, .47], .055, .16, w, rotX(180)); }
    if (it.id === 'goatee') D.clay('goatee', (c) => c.blend(.03, c.egg(0, -.315, .405, .125, .065, .065), c.vein(.03, [0, -.34, .425, .085], [.005, -.47, .455, .066], [.02, -.64, .45, .010])), w, move(0, .02, 0), .026);
    if (it.id === 'braid') { lip(); chin(); for (const i of [-1, 0, 1]) { for (let k = 0; k < 6; k++) D.ball([i * .16 + sway * k / 5 + (k % 2 ? .016 : -.016), -.36 - k * .085, .42 + k * .012 - Math.abs(i) * .04], [.062 - k * .004, .055, .055], w); D.ring([i * .16 + sway, -.845, .48 - Math.abs(i) * .04], .04, .018, M.gold()); D.cone([i * .16 + sway, -.91, .48 - Math.abs(i) * .04], .038, .09, w, rotX(180)); } }
    if (it.id === 'slips') { lip(.026); chin(); for (let i = -2; i <= 2; i++) D.group(all(move(i * .115, -.36, .42 - Math.abs(i) * .045), rotY(i * 12), rotX(-6), rotZ(i * 4 + sway * 60 + Math.sin(i * 9) * 4)), () => { const h = .42 - Math.abs(i) * .06; D.box([0, -h / 2, .02], [.10, h, .008], M.matt('#fff8e6'), grow(1), .006, .002); for (let k = 0; k < 4; k++) D.box([0, -.08 - k * .075, .026], [k === 3 ? .04 : .062, .012, .003], M.matt('#c2321f'), grow(1), .002, .001); }); }
    if (it.id === 'noodle') { lip(.03); for (let i = -3; i <= 3; i++) D.rod(Array.from({ length: 12 }, (_, k) => { const u = k / 11; return [i * .075 + Math.sin(u * 13 + i * 1.7 + (D.calm ? 0 : D.t * 2)) * .032 + sway * u, -.27 - u * (.66 - Math.abs(i) * .07), .42 - Math.abs(i) * .03 + Math.cos(u * 11 + i) * .02 + u * .05]; }), .036, w); D.ball([.12, -.5, .50], [.06, .06, .02], M.shiny('#fff3e6')); D.ball([.12, -.5, .517], [.03, .03, .008], M.shiny('#ff7a9a')); for (const [x, y] of [[-.14, -.45], [.02, -.68], [-.06, -.58]]) D.ring([x, y, .51], .024, .011, M.shiny('#4fae4a'), rotX(70)); }
    if (it.id === 'cloud') { lip(.036); chin(); for (const [x, y, z, r] of [[-.24, -.34, .34, .15], [.24, -.34, .34, .15], [0, -.36, .42, .17], [-.15, -.52, .42, .15], [.15, -.52, .42, .15], [0, -.66, .44, .14]]) D.ball([x + sway * -y, y, z], r, w); const on = D.calm || (D.t % 2.6) < .22 || (D.t % 2.6 > .34 && D.t % 2.6 < .42); D.rod([[.05, -.40, .585], [-.05, -.55, .60], [.05, -.56, .60], [-.05, -.74, .60]], .021, M.light(on ? '#fff3a0' : '#c79a2a', on ? 2.6 : .7), false); }
  }
  /** A string around the neck that hangs over the chest. */
  function strings(D, it, breath) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, n = { wood: 13, garlic: 9, dozen: 13, lamps: 7, jade: 11, pearl: 13 }[it.id], at = (k) => { const a = (k - .5) * 4.4, x = Math.sin(a) * .43, down = (Math.cos(a) + .6) / 1.6; return [x, .12 - Math.max(0, down) ** 1.5 * .44 + breath, Math.cos(a) * .40 + Math.max(0, down) * .17]; }, line = (h, r = .012) => D.rod(Array.from({ length: 25 }, (_, i) => at(i / 24)), r, h);
    line(M.matt('#4a2413')); for (let i = 0; i < n; i++) {
      const P = at((i + .5) / n), p = [0, 0, 0], mid = i === (n - 1) / 2; D.group(all(move(...P), grow({ wood: 1.95, jade: 1.7, pearl: 1.6, garlic: 1.35, dozen: 1.25, lamps: 1.25 }[it.id])), () => {
      if (it.id === 'wood') D.ball(p, mid ? .058 : .043, M.wood('#5a2a14', '#8a4a24')); if (it.id === 'jade') { D.ball(p, mid ? .078 : .055, M.shiny('#22a86a')); if (mid) D.ring([p[0], p[1] - .12, p[2] + .02], .062, .024, { ...M.shiny('#3fd08a'), glow: M.light('#1f9a5a', .3).glow }, rotX(80)); }
      if (it.id === 'pearl') { D.ball(p, mid ? .085 : .036 + .02 * (1 - Math.abs(i / (n - 1) - .5) * 2), { ...M.shiny('#fbf3f0'), glow: M.light('#ffd9ea', mid ? .5 : .12).glow }); if (mid) D.ball(p, .12, M.glass('#ffd9f0', .12)); }
      if (it.id === 'garlic') D.group(all(move(p[0], p[1] - .03, p[2] + .02), rotZ(i * 40 % 30 - 15)), () => { D.turn([0, 0, 0], [[0, -.055], [.045, -.05], [.062, -.01], [.045, .035], [.014, .06], [.01, .10], [0, .10]], M.shiny('#f8f1e6')); D.ball([.022, -.01, .045], [.014, .04, .012], M.matt('#d8b8c8')); });
      if (it.id === 'dozen') D.group(all(move(p[0], p[1] - .02, p[2] + .03), rotZ(i * 53 % 50 - 25), grow(.62)), () => { const h = M.stone(DOUGH, '#c67d33'); D.ball([-.062, .012, 0], [.10, .085, .07], h, rotZ(24)); D.ball([.062, .012, 0], [.10, .085, .07], h, rotZ(-24)); });
      if (it.id === 'lamps') D.group(all(move(p[0], p[1] - .07, p[2] + .03), rotZ(D.calm ? 0 : Math.sin(D.t * 1.7 + i) * 7)), () => { const c = i % 2 ? '#ffb03a' : '#ff4a2f'; D.turn([0, 0, 0], [[0, -.065], [.04, -.065], [.072, -.02], [.072, .02], [.04, .065], [0, .065]], { ...M.matt(c), glow: M.light(c, .55 + (D.calm ? 0 : Math.sin(D.t * 5 + i * 2) * .1)).glow }); for (const y of [-.068, .068]) D.turn([0, y, 0], [[0, -.01], [.04, -.01], [.04, .01], [0, .01]], M.gold(), grow(1), true); D.rod([[0, -.07, 0], [0, -.13, 0]], .009, M.shiny('#ffc23d')); });
    }); }
  }

  const nice = (n) => Math.round(n).toLocaleString('en-US');
  /** The currency for the top bar: a golden fortune cookie, folded like the one in app.js. */
  function currency(D) {
    const lean = (s) => .92 * Math.tanh(s / .24), FOLD = [[0, 0]]; for (let i = 0; i < 60; i++) { const a = lean((i + .5) / 60), [x, y] = FOLD[i]; FOLD.push([x + Math.cos(a) / 60, y - Math.sin(a) / 60]); }
    const at = (u, v) => {
      const w = v * 2 - 1, t = Math.abs(w), s = (u * 2 - 1) * .999, rim = Math.sqrt(1 - s * s), crease = Math.exp(-((s / .20) ** 2)), k = Math.min(59.999, Math.abs(s) * 60), i = Math.floor(k), a = FOLD[i], b = FOLD[i + 1], x = Math.sign(s) * D.mix(a[0], b[0], k - i), y = D.mix(a[1], b[1], k - i);
      const h = .50 * rim ** .8 * t ** .72 * (1 - .70 * t ** 3) * (w > 0 ? 1 - .16 * crease : -(1 - .62 * crease)), f = lean(s);
      return [(x + h * Math.sin(f)) * 1.12, (y + h * Math.cos(f)) * 1.12 + .22, (t * t * .3 + t * .7) * rim * 1.16 - .52 + .16 * crease * (1 - t), w < 0 ? .75 * (1 - t) ** .6 + .25 * crease : .2 * crease * (1 - t)];
    };
    // The two edges of the dough shine like the rim of a coin
    D.group(D.all(D.move(0, .12, 0), D.rotX(-16), D.grow(1.12)), () => { D.sheet('goldcookie', at, D.M.mint(-.02, { sky: .05 }), undefined, 64, 48); for (const v of [0, 1]) D.rod(Array.from({ length: 29 }, (_, i) => at(.02 + .96 * i / 28, v).slice(0, 3)), .05, D.M.mint(.14), false); });
  }
  root.Hero = {
    money: currency,
    name: 'The Warrior Monk', color: '#3f86ff', ink: '#041532', night: '#060d20', low: '#143a8c', coin: 'crumbs', goal: 'read or write one cookie.', view: { at: [0, .03], zoom: .9 }, small: { zoom: 1.95, at: [0, .62] },
    slots: [{ id: 'robe', name: 'Robes', view: { at: [0, -.35], zoom: 1.35 } }, { id: 'beard', name: 'Beards', view: { at: [0, .35], zoom: 2.0 } }, { id: 'beads', name: 'Beads', view: { at: [0, .02], zoom: 1.75 } }, { id: 'bowl', name: 'Bowls', view: { at: [.52, .05], zoom: 2.1 } }],
    items, badges, earned: (s) => L.earned(s), daily: (s) => L.daily(s), figure, freeze: { name: 'Vow of Silence', a: 'a', price: 400, how: 'Saying nothing for a day is wise too.' },
    heat: { name: 'The Baking Tray', colors: ['#f3d9a0', '#e3a850', '#b86a22', '#7a3a10'], miss: '#0b1530' },
    facts: (s) => [['Cookies read', nice(L.count(s))], ['Written by you', nice(L.live(s, 'own').length)], ['Smuggled out', nice(L.live(s, 'pass').length)], ['Fakes burned', nice(L.live(s, 'fake').filter((x) => x.done === 'burned').length)], ['Forbidden Truths', `${L.truths(s).size} of 10`]],
    day(s, day, q) { const d = L.tally(s).days.get(day); return !d ? (q.kind === 'open' ? 'the tray is empty so far' : 'an empty tray') : [d.read && `${nice(d.read)} read`, d.own && `${d.own} written`, d.pass && `${d.pass} passed on`].filter(Boolean).join(', ') || 'lived by one'; },
  };
})(globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Hero;
