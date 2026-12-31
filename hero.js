// The Grand Master of the last wise monks, and everything he can wear. No page here, so Node can test it.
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
    { id: 'white', slot: 'beard', name: 'White Whisper' },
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

  const SKIN = '#e0a878', DOUGH = '#e9ae5c';
  function figure(D, look, { win = 0, sad = 0 }) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, { robe, beard, beads, bowl } = look, fly = bowl.id === 'fly', skin = M.skin(SKIN), breath = Math.sin(D.t * 1.5) * .012, rise = fly ? .2 + (D.calm ? 0 : Math.sin(D.t * 1.3) * .05) : 0;
    if (fly) { D.ring([0, -1.18, .05], .62 + (D.calm ? 0 : Math.sin(D.t * 2) * .03), .012, M.light('#ffd98a', 1.4)); D.ring([0, -1.12, .05], .40, .009, M.light('#ffd98a', 1)); for (let i = 0; i < 7; i++) { const k = D.calm ? i / 7 : (D.t * .28 + i / 7) % 1, a = i * 2.4 + k * 2; D.ball([Math.cos(a) * (.9 - k * .25), -1.1 + k * 1.3, .05 + Math.sin(a) * .5], .022 * Math.sin(k * 3.14), M.light('#ffe9b0', 2)); } }
    D.group(all(move(0, -.10 + rise + win * Math.abs(Math.sin(D.t * 7)) * .16, 0), rotZ(win * Math.sin(D.t * 8) * 4), rotX(sad * 8)), () => {
      robes(D, robe, breath);
      // Crossed legs give the robe its wide foot, and two bare feet look out
      D.pair((s) => { D.ball([s * .3, -1.0, .72], [.17, .085, .12], skin, rotY(s * 40)); for (let i = 0; i < 4; i++) D.ball([s * (.19 + i * .055), -.985 + (i === 0 ? .01 : 0), .84 - i * .028], .032, skin); });
      hands(D, bowl, skin, robe, win);
      // The head: bald, big ears, brows that have seen things
      D.group(all(move(0, .56 + breath, .06), rotX(sad * 15 - win * 9 + 2), rotZ(Math.sin(D.t * .7) * 1.8)), () => {
        D.ball([0, 0, 0], [.47, .50, .45], skin); D.ball([0, .03, .03], [.462, .49, .44], M.shiny(SKIN)); D.pair((s) => { D.ball([s * .475, -.03, -.02], [.075, .15, .09], skin); D.ball([s * .485, -.16, -.01], [.05, .075, .055], skin); D.ball([s * .29, -.10, .345], [.085, .055, .04], M.matt('#e2876a')); });
        for (let i = 0; i < 6; i++) D.ball([-.075 + (i % 2) * .15, .24 + Math.floor(i / 2) * .07, .39 - Math.floor(i / 2) * .045], .017, M.matt('#9a5f3a'));
        const shut = win > .25 || (!D.calm && D.t % 4.7 < .14); D.pair((s) => { if (shut) D.rod([[s * .09, .045, .432], [s * .165, .085, .425], [s * .24, .045, .40]], .015, M.matt('#3a1d10')); else { D.ball([s * .165, .05, .405], [.05, sad > .4 ? .038 : .058, .035], M.shiny('#1c0f0a')); D.ball([s * .165 + .016, .075, .436], .015, M.light('#ffffff', 1.3)); } });
        D.ball([0, -.055, .455], [.07, .062, .06], M.skin('#d99866')); const w = beard.id === 'cloud' ? M.cloth('#8d96ab') : beard.id === 'noodle' ? M.shiny('#f6d98a') : M.cloth('#f7f4ee');
        D.pair((s) => D.rod([[s * .06, .17 - sad * .02, .455], [s * .17, .205 + win * .03 + sad * .04, .43], [s * .30, .15 - sad * .06, .37], [s * .38, .04 - sad * .05, .33]], .032, w));
        beards(D, beard, w, win);
      });
      strings(D, beads, breath);
    });
  }
  function robes(D, it, breath) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, silk = it.id === 'silk', glowing = it.id === 'ember', cloth = silk ? M.shiny(it.c) : glowing ? M.stone(it.c, '#5a1a0c') : M.cloth(it.c), trim = it.id === 'truth' || silk ? M.gold(it.d) : glowing ? M.lit(it.d, 1) : M.cloth(it.d);
    const PROF = [[0, -1.12], [.94, -1.12], [1.02, -1.06], [.99, -.96], [.80, -.82], [.60, -.62], [.53, -.36], [.51, -.06], [.44, .12], [.25, .22], [0, .24]]; D.turn([0, breath, 0], PROF, cloth, grow(1), false, .80);
    // One shoulder wrapped, the other one bare for the monk, both closed for the rest
    const chest = (x, y, out = 0) => { const r = .53 + Math.max(0, -.36 - y) * .55 + out; return Math.sqrt(Math.max(.01, 1 - (x / r) ** 2)) * r * .80; }, wrap = (from, to, h, r = .055) => D.rod(Array.from({ length: 9 }, (_, i) => { const k = i / 8, x = from[0] + (to[0] - from[0]) * k, y = from[1] + (to[1] - from[1]) * k; return [x, y, chest(x, y, .02)]; }), r, h);
    if (it.id === 'saffron') { wrap([-.33, .13], [.24, -.46], trim, .07); wrap([-.40, .06], [.14, -.50], cloth, .06); D.ring([0, -.60, 0], .625, .035, trim, grow(1, 1, .82)); }
    if (it.id === 'night') { D.turn([0, .06, -.05], [[.30, .10], [.47, .15], [.53, .04], [.50, -.08], [.44, -.1]], cloth, grow(1), false, .9); wrap([-.25, .1], [.05, -.55], trim, .022); wrap([.25, .1], [-.05, -.55], trim, .022); D.ring([0, -.58, 0], .61, .045, trim, grow(1, 1, .82)); D.ball([.0, -.585, .53], [.09, .065, .04], trim); D.pair((s) => D.rod([[s * .03, -.6, .55], [s * .09, -.72, .60], [s * .12, -.84, .69]], .026, trim)); }
    if (it.id === 'apron') { D.sheet('monk apron', (u, v) => { const x = (u - .5) * (.62 + (1 - v) * .5), y = -1.0 + v * 1.04; const r = y < -.62 ? .60 + (-.62 - y) * 1.05 : .55, z = Math.sqrt(Math.max(.02, 1 - (x / r) ** 2)) * r * .80 + .035; return [x, y, z, 0, 0]; }, trim); D.ring([0, -.56, 0], .605, .022, trim, grow(1, 1, .82)); D.pair((s) => D.rod([[s * .28, .02, .45], [s * .3, .16, .3], [s * .2, .25, .05]], .022, trim)); for (const [x, y] of [[-.22, -.2], [.18, -.42], [.24, -.08], [-.1, -.72], [.32, -.8]]) D.ball([x, y, chest(x, y, .035)], [.05, .035, .015], M.cloth('#d8c49a')); D.pair((s) => D.ball([s * .5, .0, .14], [.1, .08, .1], M.cloth('#f4ead6'))); }
    if (it.id === 'silk') { for (const y of [-1.03, -.88]) D.ring([0, y, 0], y < -1 ? 1.0 : .87, .025, trim, grow(1, 1, .80)); wrap([-.24, .13], [.06, -.55], trim, .035); wrap([.24, .13], [-.06, -.55], trim, .035); D.ring([0, -.58, 0], .61, .055, trim, grow(1, 1, .82)); for (const [x, y] of [[-.5, -.80], [.5, -.80], [0, -.84]]) D.group(all(move(x, y, chest(x, y, .20) + .02), rotY(x * 50), rotX(-38)), () => { D.ring([0, 0, 0], .085, .016, trim, rotX(90)); D.box([0, 0, 0], [.055, .055, .02], trim, rotZ(45), .005, .004); }); }
    if (it.id === 'ember') { for (const y of [-1.06, -.93]) D.ring([0, y, 0], y < -1 ? 1.015 : .92, .022, M.light('#ff6a1f', 1.5), grow(1, 1, .80)); for (let i = 0; i < 9; i++) { const k = D.calm ? i / 9 : (D.t * .35 + i * .37) % 1, a = i * .7 - .3; D.ball([Math.cos(a * 2.3) * (.9 - k * .4), -.95 + k * 1.1, .25 + Math.sin(a * 3) * .5], .026 * (1 - k), M.light(i % 2 ? '#ffb03a' : '#ff5a1f', 2.2)); } D.rod([[-.5, -.75, .55], [-.38, -.88, .72], [-.45, -.98, .76]], .012, M.light('#ff8a3a', 1.8), false); D.rod([[.4, -.72, .55], [.5, -.84, .66], [.42, -.95, .76]], .012, M.light('#ff8a3a', 1.8), false); D.ring([0, -.58, 0], .60, .04, trim, grow(1, 1, .82)); }
    if (it.id === 'truth') { D.ring([0, -1.05, 0], 1.02, .04, trim, grow(1, 1, .80)); D.ring([0, -.58, 0], .61, .05, trim, grow(1, 1, .82)); wrap([-.33, .13], [.24, -.46], trim, .05); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + (D.calm ? 0 : D.t * .35); D.box([Math.cos(a) * .80, .74 + Math.sin(a) * .74, -.42], [.17, .055, .012], M.light('#ffe9b0', 1.25), rotZ(a * 57.3 + 90), .008, .003); } D.ring([0, .74, -.45], .66, .014, M.light('#ffc23d', 1.5), rotX(90)); }
    // Sleeves that meet in front
    const sleeve = glowing ? M.matt(it.c) : cloth; D.pair((s) => { D.rod([[s * .40, .02, .06], [s * .60, -.22, .16], [s * .50, -.40, .42], [s * .30, -.44, .56]], .145, sleeve); D.ring([s * .29, -.44, .565], .13, .022, trim, all(rotY(s * -52), rotX(90))); });
  }
  function hands(D, it, skin, robe, win) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, cookie = (p, k, turn) => D.group(all(move(...p), rotZ(turn), grow(k)), () => { const h = M.stone(DOUGH, '#c67d33'); D.ball([-.062, .012, 0], [.10, .085, .07], h, rotZ(24)); D.ball([.062, .012, 0], [.10, .085, .07], h, rotZ(-24)); });
    if (it.id === 'fly') { D.pair((s) => { D.ball([s * .22, -.42, .66], [.075, .06, .085], skin); D.rod([[s * .19, -.39, .71], [s * .16, -.35, .74], [s * .19, -.33, .72]], .02, skin); }); cookie([0, -.18 + (D.calm ? 0 : Math.sin(D.t * 2) * .04), .74], 1.15, 8); D.ring([0, -.17, .74], .2, .008, M.light('#ffd98a', 1.6), rotX(74)); return; }
    D.pair((s) => D.ball([s * .20, -.47, .66], [.075, .09, .08], skin));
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
    if (it.id === 'goatee') { lip(.026); D.ball([0, -.33, .42], [.13, .11, .07], w); D.rod([[0, -.30, .43], [0, -.42, .43], [sway, -.55, .46]], .075, w); D.cone([sway * 1.2, -.64, .47], .07, .2, w, rotX(176)); }
    if (it.id === 'braid') { lip(); chin(); for (const i of [-1, 0, 1]) { for (let k = 0; k < 6; k++) D.ball([i * .16 + sway * k / 5 + (k % 2 ? .016 : -.016), -.36 - k * .085, .42 + k * .012 - Math.abs(i) * .04], [.062 - k * .004, .055, .055], w); D.ring([i * .16 + sway, -.845, .48 - Math.abs(i) * .04], .04, .018, M.gold()); D.cone([i * .16 + sway, -.91, .48 - Math.abs(i) * .04], .038, .09, w, rotX(180)); } }
    if (it.id === 'slips') { lip(.026); chin(); for (let i = -2; i <= 2; i++) D.group(all(move(i * .115, -.36, .42 - Math.abs(i) * .045), rotY(i * 12), rotX(-6), rotZ(i * 4 + sway * 60 + Math.sin(i * 9) * 4)), () => { const h = .42 - Math.abs(i) * .06; D.box([0, -h / 2, .02], [.10, h, .008], M.matt('#fff8e6'), grow(1), .006, .002); for (let k = 0; k < 4; k++) D.box([0, -.08 - k * .075, .026], [k === 3 ? .04 : .062, .012, .003], M.matt('#c2321f'), grow(1), .002, .001); }); }
    if (it.id === 'noodle') { lip(.03); for (let i = -3; i <= 3; i++) D.rod(Array.from({ length: 12 }, (_, k) => { const u = k / 11; return [i * .075 + Math.sin(u * 13 + i * 1.7 + (D.calm ? 0 : D.t * 2)) * .032 + sway * u, -.27 - u * (.66 - Math.abs(i) * .07), .42 - Math.abs(i) * .03 + Math.cos(u * 11 + i) * .02 + u * .05]; }), .036, w); D.ball([.12, -.5, .50], [.06, .06, .02], M.shiny('#fff3e6')); D.ball([.12, -.5, .517], [.03, .03, .008], M.shiny('#ff7a9a')); for (const [x, y] of [[-.14, -.45], [.02, -.68], [-.06, -.58]]) D.ring([x, y, .51], .024, .011, M.shiny('#4fae4a'), rotX(70)); }
    if (it.id === 'cloud') { lip(.036); chin(); for (const [x, y, z, r] of [[-.24, -.34, .34, .15], [.24, -.34, .34, .15], [0, -.36, .42, .17], [-.15, -.52, .42, .15], [.15, -.52, .42, .15], [0, -.66, .44, .14]]) D.ball([x + sway * -y, y, z], r, w); const on = D.calm || (D.t % 2.6) < .22 || (D.t % 2.6 > .34 && D.t % 2.6 < .42); D.rod([[.05, -.40, .585], [-.05, -.55, .60], [.05, -.56, .60], [-.05, -.74, .60]], .021, M.light(on ? '#fff3a0' : '#c79a2a', on ? 2.6 : .7), false); }
  }
  /** A string around the neck that hangs over the chest. */
  function strings(D, it, breath) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, n = { wood: 21, garlic: 11, dozen: 13, lamps: 7, jade: 17, pearl: 19 }[it.id], at = (k) => { const a = (k - .5) * 4.4, x = Math.sin(a) * .43, down = (Math.cos(a) + .6) / 1.6; return [x, .12 - Math.max(0, down) ** 1.5 * .44 + breath, Math.cos(a) * .40 + Math.max(0, down) * .17]; }, line = (h, r = .012) => D.rod(Array.from({ length: 25 }, (_, i) => at(i / 24)), r, h);
    line(M.matt('#4a2413')); for (let i = 0; i < n; i++) {
      const p = at((i + .5) / n), mid = i === (n - 1) / 2;
      if (it.id === 'wood') D.ball(p, mid ? .058 : .043, M.wood('#5a2a14', '#8a4a24')); if (it.id === 'jade') { D.ball(p, mid ? .078 : .055, M.shiny('#22a86a')); if (mid) D.ring([p[0], p[1] - .12, p[2] + .02], .062, .024, { ...M.shiny('#3fd08a'), glow: M.light('#1f9a5a', .3).glow }, rotX(80)); }
      if (it.id === 'pearl') { D.ball(p, mid ? .085 : .036 + .02 * (1 - Math.abs(i / (n - 1) - .5) * 2), { ...M.shiny('#fbf3f0'), glow: M.light('#ffd9ea', mid ? .5 : .12).glow }); if (mid) D.ball(p, .12, M.glass('#ffd9f0', .12)); }
      if (it.id === 'garlic') D.group(all(move(p[0], p[1] - .03, p[2] + .02), rotZ(i * 40 % 30 - 15)), () => { D.turn([0, 0, 0], [[0, -.055], [.045, -.05], [.062, -.01], [.045, .035], [.014, .06], [.01, .10], [0, .10]], M.shiny('#f8f1e6')); D.ball([.022, -.01, .045], [.014, .04, .012], M.matt('#d8b8c8')); });
      if (it.id === 'dozen') D.group(all(move(p[0], p[1] - .02, p[2] + .03), rotZ(i * 53 % 50 - 25), grow(.62)), () => { const h = M.stone(DOUGH, '#c67d33'); D.ball([-.062, .012, 0], [.10, .085, .07], h, rotZ(24)); D.ball([.062, .012, 0], [.10, .085, .07], h, rotZ(-24)); });
      if (it.id === 'lamps') D.group(all(move(p[0], p[1] - .07, p[2] + .03), rotZ(D.calm ? 0 : Math.sin(D.t * 1.7 + i) * 7)), () => { const c = i % 2 ? '#ffb03a' : '#ff4a2f'; D.turn([0, 0, 0], [[0, -.065], [.04, -.065], [.072, -.02], [.072, .02], [.04, .065], [0, .065]], { ...M.matt(c), glow: M.light(c, .55 + (D.calm ? 0 : Math.sin(D.t * 5 + i * 2) * .1)).glow }); for (const y of [-.068, .068]) D.turn([0, y, 0], [[0, -.01], [.04, -.01], [.04, .01], [0, .01]], M.gold(), grow(1), true); D.rod([[0, -.07, 0], [0, -.13, 0]], .009, M.shiny('#ffc23d')); });
    }
  }

  const nice = (n) => Math.round(n).toLocaleString('en-US');
  /** The currency as an object, for the top bar. */
  function currency(D) { const { M } = D; const crust = (c) => M.stone(c, '#a45f22'); D.box([-.42, -.4, .1], [.86, .72, .7], crust('#eab061'), D.all(D.rotZ(18), D.rotX(22), D.rotY(30)), .26, .2); D.box([.5, -.46, 0], [.66, .62, .62], crust('#dd9a48'), D.all(D.rotZ(-24), D.rotX(-14)), .24, .2); D.box([.08, .42, -.05], [.84, .74, .7], crust('#f4c27a'), D.all(D.rotZ(-12), D.rotX(14), D.rotY(-24)), .28, .22); D.ball([.78, .34, .2], [.15, .13, .14], crust('#eab061')); D.ball([-.72, .3, .2], [.12, .14, .12], crust('#dd9a48')); }
  root.Hero = {
    money: currency,
    name: 'The Grand Master', color: '#3f86ff', ink: '#041532', night: '#060d20', low: '#143a8c', coin: 'crumbs', goal: 'read or write one cookie.', view: { at: [0, -.04], zoom: 1.02 }, small: { zoom: 1.95, at: [0, .6] },
    slots: [{ id: 'robe', name: 'Robes', view: { at: [0, -.42], zoom: 1.12 } }, { id: 'beard', name: 'Beards', view: { at: [0, .28], zoom: 1.75 } }, { id: 'beads', name: 'Beads', view: { at: [0, -.12], zoom: 1.9 } }, { id: 'bowl', name: 'Bowls', view: { at: [0, -.42], zoom: 1.75 } }],
    items, badges, earned: (s) => L.earned(s), daily: (s) => L.daily(s), figure, freeze: { name: 'Vow of Silence', a: 'a', price: 400, how: 'Saying nothing for a day is wise too.' },
    heat: { name: 'The Baking Tray', colors: ['#f3d9a0', '#e3a850', '#b86a22', '#7a3a10'], miss: '#0b1530' },
    facts: (s) => [['Cookies read', nice(L.count(s))], ['Written by you', nice(L.live(s, 'own').length)], ['Smuggled out', nice(L.live(s, 'pass').length)], ['Fakes burned', nice(L.live(s, 'fake').filter((x) => x.done === 'burned').length)], ['Forbidden Truths', `${L.truths(s).size} of 10`]],
    day(s, day, q) { const d = L.tally(s).days.get(day); return !d ? (q.kind === 'open' ? 'the tray is empty so far' : 'an empty tray') : [d.read && `${nice(d.read)} read`, d.own && `${d.own} written`, d.pass && `${d.pass} passed on`].filter(Boolean).join(', ') || 'lived by one'; },
  };
})(globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Hero;
