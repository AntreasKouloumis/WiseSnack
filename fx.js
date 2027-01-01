// The stage: one frame loop for everything that moves, and the sparks, foil and paper that fly.
// The loop stops as soon as nothing moves, so an open page costs nothing.
(function (root) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), canvas = document.getElementById('fx'), g = canvas.getContext('2d');
  // The colours of the app, set in index.html
  const TINT = root.TINT;
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);

  // ---- The loop ----
  const acts = [];
  let running = 0, last = 0;
  function frame(t) {
    const dt = Math.min(.04, (t - last) / 1000 || .016); last = t;
    let busy = false;
    for (const act of acts) if (act(t, dt)) busy = true;
    running = busy && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  function wake() { if (!running && !document.hidden) { last = performance.now(); running = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', wake);
  root.Stage = { calm, add(act) { acts.push(act); }, wake, jolt: 0, asleep: () => !running };

  // ---- What flies ----
  const MOST = 240;
  let parts = [], W = 0, H = 0;
  function size() {
    const r = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight; canvas.width = W * r; canvas.height = H * r; g.setTransform(r, 0, 0, r, 0, 0);
  }
  addEventListener('resize', () => { if (parts.length) size(); });
  function add(p) {
    if (!parts.length) { size(); canvas.style.display = 'block'; }
    if (parts.length >= MOST) parts.shift();
    parts.push({ age: 0, vx: 0, vy: 0, turn: 0, spin: 0, ...p }); wake();
  }
  const FOIL = Array.from({ length: 24 }, (_, i) => `hsl(${TINT.hue + (i % 8) * 4} ${70 + i % 3 * 10}% ${30 + (i % 5) * 11}%)`);
  let film = null;
  /** The four-pointed star that flies until the film of the currency is there. */
  const STAR = (() => { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 64; const r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, `rgb(${TINT.star} / .85)`); r.addColorStop(.35, `rgb(${TINT.star} / .25)`); r.addColorStop(1, `rgb(${TINT.star} / 0)`); q.fillStyle = r; q.fillRect(0, 0, 64, 64); q.translate(32, 32); q.fillStyle = '#fffaf0'; q.beginPath(); q.moveTo(0, -26); for (const [x, y] of [[26, 0], [0, 26], [-26, 0], [0, -26]]) q.quadraticCurveTo(0, 0, x, y); q.fill(); return c; })();
  /** Words with their glow, blurred once. */
  function words(text, size, color) {
    const r = Math.min(devicePixelRatio || 1, 2), font = `700 ${size}px Bahnschrift, "Roboto Condensed", sans-serif-condensed, sans-serif`, c = document.createElement('canvas'), q = c.getContext('2d'); q.font = font;
    const w = q.measureText(text).width + size * 1.6, h = size * 2.4; c.width = w * r; c.height = h * r; q.scale(r, r); q.font = font; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round';
    q.shadowColor = '#05030c'; q.shadowBlur = size * .25 * r; q.fillStyle = color; q.fillText(text, w / 2, h / 2); q.shadowColor = color; for (const b of [.6, .3]) { q.shadowBlur = size * b * r; q.fillText(text, w / 2, h / 2); } q.shadowBlur = 0; q.fillStyle = '#fff'; q.globalAlpha = .82; q.fillText(text, w / 2, h / 2);
    return { img: c, w, h };
  }
  Stage.add((t, dt) => {
    if (!parts.length) return false;
    g.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.age += dt;
      if (p.age < 0) continue;
      const k = p.age / p.life, drag = Math.exp(-(p.drag || 1.6) * dt);
      p.vx *= drag; p.vy = p.vy * drag + (p.fall ?? 900) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.turn += p.spin * dt;
      if (p.kind === 'spark') {
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, 1 - k); g.strokeStyle = p.color; g.lineWidth = p.size; g.lineCap = 'round';
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .028, p.y - p.vy * .028); g.stroke();
      } else if (p.kind === 'ring') {
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, 1 - k) ** 2; g.strokeStyle = p.color; g.lineWidth = 1 + 16 * Math.max(0, 1 - k);
        g.beginPath(); g.arc(p.x, p.y, p.size * (1 - (1 - Math.min(1, k)) ** 3), 0, TAU); g.stroke();
      } else if (p.kind === 'text') {
        // It slams in large, stands for a moment and rises
        const s = 1 + 1.3 * Math.exp(-p.age * 17) + .12 * k;
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, p.age * 14) * Math.min(1, (1 - k) * 3.2 * (k < 1)); g.drawImage(p.img, p.x - p.w * s / 2, p.y - p.h * s / 2 - 46 * k * k, p.w * s, p.h * s);
      } else if (p.kind === 'fly') {
        // Thrown out, then pulled into the score, faster and faster
        const a = Math.min(1, k), m = a < .42 ? 0 : ((a - .42) / .58) ** 2.4, o = 1 - (1 - Math.min(1, a / .5)) ** 3, was = [p.x, p.y];
        p.x = (p.ox + (p.sx - p.ox) * o) * (1 - m) + p.to[0] * m; p.y = (p.oy + (p.sy - p.oy) * o) * (1 - m) + p.to[1] * m;
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; g.strokeStyle = TINT.main; g.lineCap = 'round'; g.lineWidth = p.size * .14; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - (p.x - was[0]) * 3, p.y - (p.y - was[1]) * 3); g.stroke();
        const s = p.size * (1 - .35 * m) * (.8 + .2 * Math.sin(p.age * 26 + p.lean)); g.globalAlpha = 1;
        if (film) { const c = film.height, i = Math.floor((p.age * 1.1 + p.lean) * film.width / c) % (film.width / c), r = s * 2.2; g.globalCompositeOperation = 'source-over'; g.drawImage(film, i * c, 0, c, c, p.x - r, p.y - r, r * 2, r * 2); } else g.drawImage(STAR, p.x - s, p.y - s, s * 2, s * 2);
        if (k >= 1) p.land();
      } else {
        // Foil and paper turn over as they fall, and catch the light when they face it
        const flip = Math.cos(p.turn * 1.7 + p.lean);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, (1 - k) * 3) * (k < 1 ? 1 : 0);
        g.save(); g.translate(p.x, p.y); g.rotate(p.turn * .6); g.scale(1, Math.max(.08, Math.abs(flip)));
        g.fillStyle = p.foil && Math.abs(flip) > .93 ? '#fff' : p.color; g.fillRect(-p.size / 2, -p.size * .3, p.size, p.size * .6);
        g.restore();
      }
    }
    parts = parts.filter((p) => p.age < p.life && p.y < H + 80);
    if (!parts.length) { g.clearRect(0, 0, W, H); canvas.style.display = 'none'; }
    return parts.length > 0;
  });
  const few = (n) => (calm.matches ? 0 : n);
  const middle = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  root.Fx = {
    middle,
    /** The currency while it turns once, as square pictures side by side. play.js makes it. It flies in place of the stars. */
    film(canvas) { film = canvas; },
    sparks(x, y, n, power = 1, colors = TINT.sparks) {
      for (let i = 0; i < few(n); i++) { const a = rnd(0, TAU), v = rnd(120, 950) * power; add({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: rnd(.35, .95), size: rnd(1.2, 3.2), color: colors[i % colors.length] }); }
    },
    foil(x, y, n, power = 1) {
      for (let i = 0; i < few(n); i++) { const a = rnd(-Math.PI, 0), v = rnd(250, 1100) * power; add({ kind: 'foil', foil: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.2, fall: 620, life: rnd(1.3, 2.6), size: rnd(6, 13), spin: rnd(-9, 9), lean: rnd(0, TAU), color: FOIL[i % FOIL.length] }); }
    },
    chips(x, y, n, color, power = 1) {
      for (let i = 0; i < few(n); i++) { const a = rnd(0, TAU), v = rnd(60, 480) * power; add({ kind: 'chip', x: x + rnd(-6, 6), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140, fall: 1300, life: rnd(.4, .9), size: rnd(3, 9), spin: rnd(-14, 14), lean: rnd(0, TAU), color }); }
    },
    ring(x, y, size, color = TINT.main) { if (few(1)) add({ kind: 'ring', x, y, fall: 0, life: .7, size, color }); },
    /** Words made of light. */
    text(x, y, text, size, color = TINT.main) { if (!few(1)) return; const w = words(text, size, color); add({ kind: 'text', fall: 0, life: 1.25, ...w, x: Math.max(w.w / 2 - size * .4, Math.min(innerWidth - w.w / 2 + size * .4, x)), y }); },
    /** The currency bursts out and flies into the score. [land] hears about each one. */
    fly(x, y, to, n, land) {
      if (!few(1)) { land(n - 1, n); return; }
      for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(50, 170); add({ kind: 'fly', fall: 0, x, y, ox: x, oy: y, sx: Math.max(16, Math.min(innerWidth - 16, x + Math.cos(a) * v)), sy: y + Math.sin(a) * v * .8 - 20, to, age: -i * .035, life: rnd(.8, 1), size: rnd(8, 15), lean: rnd(0, TAU), land: () => land(i, n) }); }
    },
    /** The ground jumps. */
    shake(power = 1) {
      if (!calm.matches) { root.Stage.jolt = Math.max(root.Stage.jolt, power); wake(); }
    },
  };
})(window);
