// The character of the app: a small 3D renderer that paints a figure into any canvas of the page. The same file lies in every app.
// The shapes, the shader and the studio light come from gl.js of BunkerBugle. The figure itself is in hero.js.
(function (root) {
  const EYE = 9, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2, D = Math.PI / 180;
  // ---- Matrices, column by column ----
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++) o[c + r] = a[r] * b[c] + a[r + 4] * b[c + 1] + a[r + 8] * b[c + 2] + a[r + 12] * b[c + 3]; return o; };
  const move = (x, y, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], grow = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const rotX = (a) => { const c = Math.cos(a * D), s = Math.sin(a * D); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const rotY = (a) => { const c = Math.cos(a * D), s = Math.sin(a * D); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const rotZ = (a) => { const c = Math.cos(a * D), s = Math.sin(a * D); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const all = (...m) => m.reduce(mul);
  const lin = (hex, k = 1) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2 * k);

  // ---- Shapes: 8 numbers per point, which are place, normal and two free values for the material ----
  /** A bent sheet. fn(u, v) gives [x, y, z, tone, extra]. The shader turns normals toward you, so their sign is free. */
  function surf(fn, nu, nv) {
    const v = [], idx = [], e = 1e-3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, w = j / nv, p = fn(u, w), a = fn(Math.min(1, u + e), w), b = fn(Math.max(0, u - e), w), c = fn(u, Math.min(1, w + e)), d = fn(u, Math.max(0, w - e));
      const f = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], g = [c[0] - d[0], c[1] - d[1], c[2] - d[2]], n = [f[1] * g[2] - f[2] * g[1], f[2] * g[0] - f[0] * g[2], f[0] * g[1] - f[1] * g[0]], l = Math.hypot(...n) || 1;
      v.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, p[3] || 0, p[4] || 0);
      if (i && j) { const m = nv + 1, q = i * m + j; idx.push(q, q - 1, q - m, q - 1, q - m - 1, q - m); }
    }
    return { v: new Float32Array(v), i: new Uint16Array(idx) };
  }
  /** More points between the corners of a profile, on a soft curve. */
  function smooth(p, k = 5) {
    const out = [];
    for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let s = 0; s < k; s++) { const t = s / k; out.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } }
    out.push(p.at(-1)); return out;
  }
  /** A profile of [radius, height, tone] turned around the y axis. */
  function lathe(prof, n = 40) {
    const v = [], idx = [], m = prof.length;
    prof.forEach((p, i) => {
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(m - 1, i + 1)], l = Math.hypot(b[1] - a[1], b[0] - a[0]) || 1, nr = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
      for (let k = 0; k <= n; k++) { const t = k / n * TAU, c = Math.cos(t), s = Math.sin(t); v.push(p[0] * c, p[1], p[0] * s, nr * c, ny, nr * s, p[2] || 0, k / n); if (i && k) { const q = i * (n + 1) + k; idx.push(q, q - 1, q - n - 1, q - 1, q - n - 2, q - n - 1); } }
    });
    return { v: new Float32Array(v), i: new Uint16Array(idx) };
  }
  /** A rod along a path of points. */
  function tube(path, r, n = 8) {
    const v = [], idx = []; let side = [0, 0, 1];
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], d = b.map((x, k) => x - a[k]), l = Math.hypot(...d) || 1; d.forEach((x, k) => { d[k] = x / l; });
      const dot = side[0] * d[0] + side[1] * d[1] + side[2] * d[2]; side = side.map((x, k) => x - d[k] * dot); const sl = Math.hypot(...side) || 1; side = side.map((x) => x / sl);
      const up = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]];
      for (let k = 0; k <= n; k++) { const t = k / n * TAU, c = Math.cos(t), s = Math.sin(t), q = [0, 1, 2].map((j) => side[j] * c + up[j] * s); v.push(p[0] + q[0] * r, p[1] + q[1] * r, p[2] + q[2] * r, ...q, 0, i / (path.length - 1)); if (i && k) { const w = i * (n + 1) + k; idx.push(w, w - 1, w - n - 1, w - 1, w - n - 2, w - n - 1); } }
    });
    return { v: new Float32Array(v), i: new Uint16Array(idx) };
  }
  /** A block with round corners seen from the front (z) and soft edges. */
  function slab(w, h, d, r = .1, b = .04) {
    const ring = [], v = [], idx = [], K = 4;
    for (const [cx, cy, from] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]]) for (let k = 0; k <= 6; k++) { const a = (from + k * 15) * D; ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
    const rows = []; for (let k = 0; k <= K; k++) { const a = k / K * Math.PI / 2; rows.push([b * (1 - Math.sin(a)), d / 2 - b + b * Math.cos(a), Math.sin(a), Math.cos(a)]); } for (let k = K; k >= 0; k--) { const [i, z, s, c] = rows[k]; rows.push([i, -z, s, -c]); }
    const m = ring.length;
    rows.forEach(([i, z, s, c], y) => ring.forEach((p, k) => { v.push(p[0] - p[2] * i, p[1] - p[3] * i, z, p[2] * s, p[3] * s, c, 0, 0); if (y) { const q = y * m + k, o = y * m + (k + 1) % m; idx.push(q, o, q - m, o, o - m, q - m); } }));
    for (const [y, z] of [[0, 1], [rows.length - 1, -1]]) { const c = v.length / 8; v.push(0, 0, rows[y][1], 0, 0, z, 0, 0); for (let k = 0; k < m; k++) idx.push(c, y * m + k, y * m + (k + 1) % m); }
    return { v: new Float32Array(v), i: new Uint16Array(idx) };
  }
  const join = (...list) => { const v = [], i = []; let n = 0; for (const s of list) { for (const x of s.v) v.push(x); for (const k of s.i) i.push(k + n); n += s.v.length / 8; } return { v: new Float32Array(v), i: new Uint16Array(i) }; };
  /** A shape moved by a matrix, to join it with others. */
  const bake = (s, M) => { const v = new Float32Array(s.v); for (let k = 0; k < v.length; k += 8) { const [x, y, z, a, b, c] = v.subarray(k, k + 6); for (let r = 0; r < 3; r++) { v[k + r] = M[r] * x + M[r + 4] * y + M[r + 8] * z + M[r + 12]; v[k + 3 + r] = M[r] * a + M[r + 4] * b + M[r + 8] * c; } } return { v, i: s.i }; };

  // ---- Sculpting: shapes that melt into each other. Each one is a distance, a colour between 0 (base) and 1 (spot), and the block it fits in. ----
  const C = (() => {
    const len = (a, b, c) => Math.sqrt(a * a + b * b + c * c), grown = (b, k) => [b[0] - k, b[1] - k, b[2] - k, b[3] + k, b[4] + k, b[5] + k], around = (l) => l.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])]);
    const off = (b, x, y, z) => Math.max(b[0] - x, x - b[3], b[1] - y, y - b[4], b[2] - z, z - b[5]), part = (f, box) => ({ f, box, t: () => 0 });
    /** An egg around a point. [turn] is [x, y, z] in degrees. */
    const egg = (x, y, z, a, b = a, c = a, turn) => { const p = part((u, v, w) => { u -= x; v -= y; w -= z; const k = len(u / a, v / b, w / c), l = len(u / a / a, v / b / b, w / c / c); return l < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / l; }, [x - a, y - b, z - c, x + a, y + b, z + c]); return turn ? spin(p, x, y, z, turn) : p; };
    /** A limb from one point to another with a radius at each end. */
    const limb = (x, y, z, r, X, Y, Z, R = r) => { const a = X - x, b = Y - y, c = Z - z, l = a * a + b * b + c * c || 1e-6; return part((u, v, w) => { const k = clamp(((u - x) * a + (v - y) * b + (w - z) * c) / l); return len(u - x - a * k, v - y - b * k, w - z - c * k) - r - (R - r) * k; }, around([[x - r, y - r, z - r, x + r, y + r, z + r], [X - R, Y - R, Z - R, X + R, Y + R, Z + R]])); };
    /** A limb through many points of [x, y, z, r]. */
    const vein = (k, ...p) => blend(k, ...p.slice(1).map((b, i) => limb(...p[i], ...b)));
    const block = (x, y, z, a, b, c, r = .04, turn) => { const p = part((u, v, w) => { const i = Math.abs(u - x) - a + r, j = Math.abs(v - y) - b + r, k = Math.abs(w - z) - c + r; return len(Math.max(i, 0), Math.max(j, 0), Math.max(k, 0)) + Math.min(Math.max(i, j, k), 0) - r; }, [x - a, y - b, z - c, x + a, y + b, z + c]); return turn ? spin(p, x, y, z, turn) : p; };
    /** The same shape turned around a point. */
    const spin = (p, x, y, z, [a, b, c]) => { const m = all(rotZ(c), rotY(b), rotX(a)), back = (f) => (u, v, w) => { u -= x; v -= y; w -= z; return f(m[0] * u + m[1] * v + m[2] * w + x, m[4] * u + m[5] * v + m[6] * w + y, m[8] * u + m[9] * v + m[10] * w + z); }, b0 = p.box, on = []; for (const i of [0, 3]) for (const j of [1, 4]) for (const k of [2, 5]) { const q = [b0[i] - x, b0[j] - y, b0[k] - z], r = [0, 1, 2].map((n) => m[n] * q[0] + m[n + 4] * q[1] + m[n + 8] * q[2] + [x, y, z][n]); on.push([...r, ...r]); } return { f: back(p.f), t: back(p.t), box: around(on) }; };
    /** Melts shapes together. [k] is how soft the seam is. */
    const blend = (k, ...l) => ({ box: grown(around(l.map((p) => p.box)), k * .2), f(x, y, z) { let d = 9; for (const p of l) { if (off(p.box, x, y, z) > d + k) continue; const e = p.f(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return d; }, t(x, y, z) { const keen = Math.max(90, Math.min(360, 5 / k)); let a = 0, b = 1e-9; for (const p of l) { const w = Math.exp(-Math.max(-.06, p.f(x, y, z)) * keen); a += w * p.t(x, y, z); b += w; } return a / b; } });
    /** Takes the later shapes out of the first. */
    const cut = (k, p, ...l) => ({ box: p.box, t: p.t, f(x, y, z) { let d = p.f(x, y, z); for (const q of l) { const e = -q.f(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k * .25; } return d; } });
    /** Left and right. */
    const both = (p) => ({ box: [Math.min(p.box[0], -p.box[3]), ...p.box.slice(1, 3), Math.max(p.box[3], -p.box[0]), ...p.box.slice(4)], f: (x, y, z) => p.f(Math.abs(x), y, z), t: (x, y, z) => p.t(Math.abs(x), y, z) });
    /** A thin layer on a shape, only where it lies inside one of the others. For lapels, stripes and patches. */
    const patch = (p, high, ...where) => ({ box: grown(p.box, high), t: p.t, f(x, y, z) { let d = 9; for (const q of where) d = Math.min(d, q.f(x, y, z)); return Math.max(p.f(x, y, z) - high, d); } });
    const tint = (p, c = 1) => ({ ...p, t: () => c });
    return { egg, limb, vein, block, spin, blend, cut, both, patch, tint };
  })();
  /** Turns a sculpture into a mesh. The first free value is how deep a point lies in a fold, the second its colour. */
  function sculpt(s, cell = .045) {
    const lo = s.box.slice(0, 3).map((x) => x - cell * 1.6), n = [0, 1, 2].map((i) => Math.ceil((s.box[i + 3] + cell * 1.6 - lo[i]) / cell) + 1), [X, Y, Z] = n, F = new Float32Array(X * Y * Z), B = 5, far = B * cell * .87, near = new Uint8Array(X * Y * Z);
    // Only blocks near the skin are measured point by point
    for (let k = 0; k < Z; k += B) for (let j = 0; j < Y; j += B) for (let i = 0; i < X; i += B) {
      const h = (B - 1) / 2, d = s.f(lo[0] + (i + h) * cell, lo[1] + (j + h) * cell, lo[2] + (k + h) * cell), skip = Math.abs(d) > far * 1.4;
      for (let c = k; c < Math.min(Z, k + B); c++) for (let b = j; b < Math.min(Y, j + B); b++) for (let a = i; a < Math.min(X, i + B); a++) { const o = a + X * (b + Y * c); F[o] = skip ? d : s.f(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell); near[o] = skip ? 0 : 1; }
    }
    // Where the skin crosses the grid, and how it stands there. Two shapes that meet then keep a clean edge.
    const v = [], idx = [], at = new Int32Array(X * Y * Z).fill(-1), cross = new Map(), step = [1, X, X * Y], E = [[0, 0], [2, 0], [4, 0], [6, 0], [0, 1], [1, 1], [4, 1], [5, 1], [0, 2], [1, 2], [2, 2], [3, 2]], G = [0, 0, 0];
    const lean = (x, y, z, e) => { const q0 = s.f(x + e, y - e, z - e), q1 = s.f(x - e, y - e, z + e), q2 = s.f(x - e, y + e, z - e), q3 = s.f(x + e, y + e, z + e), a = q0 - q1 - q2 + q3, b = q2 + q3 - q0 - q1, c = q1 + q3 - q0 - q2, l = Math.sqrt(a * a + b * b + c * c) || 1; G[0] = a / l; G[1] = b / l; G[2] = c / l; };
    const meet = (o, i, j, k, axis) => { const id = o * 3 + axis; let c = cross.get(id); if (c) return c; let a = F[o], b = F[o + step[axis]], lo0 = 0, hi = 1, t = a / (a - b); const q = [lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell], from = q[axis];
      for (let r = 0; r < 2; r++) { q[axis] = from + t * cell; const d = s.f(q[0], q[1], q[2]); if (d < 0 === a < 0) { a = d; lo0 = t; } else { b = d; hi = t; } t = lo0 + (hi - lo0) * Math.max(.05, Math.min(.95, a / (a - b))); } q[axis] = from + t * cell; lean(q[0], q[1], q[2], cell * .12); c = [q[0], q[1], q[2], G[0], G[1], G[2]]; cross.set(id, c); return c; };
    for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
      const o = i + X * (j + Y * k); if (!near[o] && !near[o + 1 + X + X * Y]) continue; const n0 = F[o] < 0; if (n0 === F[o + 1] < 0 && n0 === F[o + X] < 0 && n0 === F[o + X + 1] < 0 && n0 === F[o + X * Y] < 0 && n0 === F[o + X * Y + 1] < 0 && n0 === F[o + X * Y + X] < 0 && n0 === F[o + X * Y + X + 1] < 0) continue;
      const hits = []; for (const [c, axis] of E) { const I = i + (c & 1), J = j + (c >> 1 & 1), K = k + (c >> 2), q = I + X * (J + Y * K); if (F[q] < 0 !== F[q + step[axis]] < 0) hits.push(meet(q, I, J, K, axis)); }
      let x = 0, y = 0, z = 0; for (const h of hits) { x += h[0]; y += h[1]; z += h[2]; } x /= hits.length; y /= hits.length; z /= hits.length; const mx = x, my = y, mz = z;
      // The point moves to where the planes of all crossings meet, which is the edge itself
      for (let r = 0; r < 10; r++) { let a = 0, b = 0, c = 0; for (const h of hits) { const d = h[3] * (x - h[0]) + h[4] * (y - h[1]) + h[5] * (z - h[2]); a -= d * h[3]; b -= d * h[4]; c -= d * h[5]; } x += a / hits.length * 1.1; y += b / hits.length * 1.1; z += c / hits.length * 1.1; }
      const r = cell * .9; x = Math.max(mx - r, Math.min(mx + r, x)); y = Math.max(my - r, Math.min(my + r, y)); z = Math.max(mz - r, Math.min(mz + r, z));
      lean(x, y, z, Math.min(.012, cell * .4)); const N = [G[0], G[1], G[2]];
      let fold = 0; for (const [h, w] of [[.05, 7], [.12, 3.4], [.26, 1.3]]) fold += Math.max(0, h - s.f(x + N[0] * h, y + N[1] * h, z + N[2] * h)) * w;
      at[o] = v.length / 8; v.push(x, y, z, ...N, Math.min(1, fold), s.t(x, y, z));
      const quad = (a, b, c) => { if (a >= 0 && b >= 0 && c >= 0) idx.push(at[o], a, c, at[o], c, b); };
      if (j && k && n0 !== F[o + 1] < 0) quad(at[o - X], at[o - X * Y], at[o - X - X * Y]); if (i && k && n0 !== F[o + X] < 0) quad(at[o - 1], at[o - X * Y], at[o - 1 - X * Y]); if (i && j && n0 !== F[o + X * Y] < 0) quad(at[o - 1], at[o - X], at[o - 1 - X]);
    }
    return { v: new Float32Array(v), i: new Uint16Array(idx) };
  }

  // Sculpting takes time, so a frame only does a little of it. Every shape is made once, for all renderers of the page.
  const shaped = new Map(); let spent = 0, resting = false;
  /** The points of a sculpture, or nothing when this frame has done enough. */
  function shapeOf(key, build, cell) {
    let s = shaped.get(key); if (s) return s; if (spent > 10 && root.requestAnimationFrame) return null;
    const t = performance.now(); s = sculpt(build(C), cell); shaped.set(key, s); spent += performance.now() - t; if (!resting && root.requestAnimationFrame) { resting = true; requestAnimationFrame(() => { spent = 0; resting = false; }); } return s;
  }

  // ---- Shaders ----
  const PLACE = `vec4 place(vec4 w) { float d = ${EYE}. - w.z; return vec4(w.x * cam.z * ${EYE}. + cam.x * d, w.y * cam.w * ${EYE}. + cam.y * d, (d * 40.5 - 40.) / 39.5, d); }`;
  const VERT = `attribute vec3 p, n; attribute vec2 t; uniform mat4 M; uniform vec4 cam, mat; uniform float kind; varying vec3 vN, vW, vL; varying vec2 vT; ${PLACE}
void main() { vec4 w = M * vec4(p, 1.); vW = w.xyz; vL = p; vT = t; vN = mat3(M[0].xyz, M[1].xyz, M[2].xyz) * n; if (kind == 9.) { vec3 m = n + (mat.y > .5 ? vec3(p.xy, 0.) * pow(abs(n.z), 4.) : vec3(p.x, 0., p.z) * pow(abs(n.y), 4.)) * mat.x; vN = mat3(M[0].xyz / dot(M[0], M[0]), M[1].xyz / dot(M[1], M[1]), M[2].xyz / dot(M[2], M[2])) * m; } gl_Position = place(w); }`;
  const SIGHTS = [[-.50, .72, .55], [.15, .95, .28], [.80, .30, .52], [-.55, .05, .83]].map((d) => { const l = Math.hypot(...d), z = d.map((x) => x / l), r = Math.hypot(z[0], z[2]), x = [z[2] / r, 0, -z[0] / r], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; return [x, y, z]; });
  const DARK = `attribute vec3 p; uniform mat4 M; uniform vec3 X, Y, Z; uniform vec3 fit; varying float d; void main() { vec3 w = (M * vec4(p, 1.)).xyz - vec3(fit.xy, 0.); d = .5 - dot(w, Z) * fit.z * .5; gl_Position = vec4(dot(w, X) * fit.z, dot(w, Y) * fit.z, d * 2. - 1., 1.); }`, DEPTH = `precision highp float; varying float d; void main() { vec3 e = fract(d * vec3(1., 255., 65025.)); gl_FragColor = vec4(e.xy - e.yz / 255., e.z, 1.); }`;
  const LAMPS = `uniform sampler2D dark; uniform vec3 X0, Y0, Z0, X1, Y1, Z1, X2, Y2, Z2, X3, Y3, Z3, fit; uniform float grain;
float seen(vec2 at, vec2 tile, float d) { at = clamp(at, grain, 1. - grain); return step(d, dot(texture2D(dark, (at + tile) * .5).xyz, vec3(1., 1. / 255., 1. / 65025.))); }
float spy(vec3 w, vec3 N, vec3 X, vec3 Y, vec3 Z, vec2 tile, float wide) { float n = dot(N, Z); w = (w - vec3(fit.xy, 0.) + N * .022) * fit.z; vec2 at = vec2(dot(w, X), dot(w, Y)) * .5 + .5; float d = .5 - dot(w, Z) * .5 - .006, s = 0., a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) * 6.283;
  for (int i = 0; i < 8; i++) { float k = (float(i) + .5) / 8., b = a + float(i) * 2.4; s += seen(at + vec2(cos(b), sin(b)) * sqrt(k) * wide, tile, d); } return s / 8.; }
/** How much of the lamp and of the sky gets here. */
vec2 lamps(vec3 w, vec3 N) { if (grain == 0.) return vec2(1.); float a = spy(w, N, X1, Y1, Z1, vec2(1., 0.), .030) * max(0., dot(N, Z1) + .25) * 1.2, b = spy(w, N, X2, Y2, Z2, vec2(0., 1.), .030) * max(0., dot(N, Z2) + .25), c = spy(w, N, X3, Y3, Z3, vec2(1.), .030) * max(0., dot(N, Z3) + .25), all = max(0., dot(N, Z1) + .25) * 1.2 + max(0., dot(N, Z2) + .25) + max(0., dot(N, Z3) + .25);
  return vec2(spy(w, N, X0, Y0, Z0, vec2(0.), .010), all > .01 ? (a + b + c) / all : .6); }`;
  const NOISE = `float hash(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
  // A studio: a large soft lamp at the upper left, a thin one at the right, and light in the colour of the app from below.
  // kind: 0 plain, 1 baked dough, 2 thin glass, 3 light, 4 pie (tone 1 is crust, 0 is filling), 5 wood, 9 minted gold (tone is shadow), 10 paint like on a game figure (tone is a fold, the second value blends to spot)
  const FRAG = `precision highp float; varying vec3 vN, vW, vL; varying vec2 vT; uniform vec4 base, spot, mat; uniform vec3 glow, low, warm; uniform float kind, dim; uniform vec4 cut[20];
${NOISE}
${LAMPS}
vec3 room(vec3 d, float r) { float s = mix(.02, .55, r), a = dot(d, normalize(vec3(-.55, .72, .50))), b = dot(d, normalize(vec3(.93, .12, .32))), c = dot(d, normalize(vec3(-.2, .95, -.3)));
  return low * mix(1.25, .35, smoothstep(-.9, .6, d.y)) + warm * (.10 + .10 * d.y) + warm * mix(3.4, 1.15, r) * smoothstep(.86 - s, .86 + s, a) + warm * mix(1.5, .4, r) * smoothstep(.93 - s * .7, .93 + s * .7, b) + warm * .5 * smoothstep(.8 - s, .8 + s, c); }
void main() {
  vec3 N = normalize(vN), V = normalize(vec3(0., 0., ${EYE}.) - vW); if (dot(N, V) < 0.) N = -N;
  vec3 body = base.rgb; float rough = mat.x, metal = mat.y, a = base.a, coat = mat.z;
  if (kind == 9.) {
    // The gold of the halos in HabitHell: from brown over yellow to cream, shaded like the coin in TaskTuxedo, with a sharp glint and the colour of the app at the edges. base.r makes a part brighter or darker.
    // The raised lines in cut throw a soft shadow on it, spot.x is how wide. mat.x domes the flat faces, mat.w is how many notches the edge has.
    vec2 q = mat.y > .5 ? vec2(vL.z < 0. ? -vL.x : vL.x, vL.y) : vec2(vL.y < 0. ? -vL.x : vL.x, -vL.z), c = q + vec2(-.035, .055); float near = 9.;
    for (int i = 0; i < 20; i++) { vec2 e = cut[i].zw - cut[i].xy, o = c - cut[i].xy; near = min(near, length(o - e * clamp(dot(o, e) / max(dot(e, e), 1e-5), 0., 1.))); }
    float shade = (1. - .85 * clamp(vT.x, 0., 1.)) * (1. - .62 * smoothstep(spot.x, spot.x * .4, near) * step(.001, spot.x)), side = mat.w > 0. ? .5 + .5 * sin(atan(vL.z, vL.x) * mat.w) : 1.;
    float k = clamp(.37 + .52 * dot(N, vec3(-.42, .74, .52)) + .10 * N.z + base.r, 0., 1.) * 3., nz = max(N.z, 0.);
    vec3 gold = mix(mix(mix(vec3(.41, .18, .02), vec3(.88, .55, .09), min(k, 1.)), vec3(1.06, .84, .34), clamp(k - 1., 0., 1.)), vec3(1.12, 1.08, .92), clamp(k - 2., 0., 1.)) * mix(vec3(.50, .27, .12), vec3(1.), shade);
    float glint = pow(max(dot(N, normalize(vec3(-.42, .74, 1.52))), 0.), 46.); vec3 m = reflect(vec3(0., 0., -1.), N); vec2 f = m.xy / max(m.z, .12); float a = -f.x * .8 + f.y * .6;
    vec3 sky = vec3(1., .94, .84) * step(0., m.z) * (1.1 * (1. - smoothstep(-.06, .06, abs(a - .15) - .06)) + .5 * (1. - smoothstep(-.06, .06, abs(a - .275) - .012)) + .25 * (1. - smoothstep(-.06, .06, abs(a + .42) - .09)));
    vec3 c9 = gold * mix(.55, 1., side) + glow * pow(nz, 1.5) + vec3(1., .95, .80) * glint * 1.3 + sky * mat.z * shade + low / max(max(low.r, low.g), max(low.b, .01)) * pow(1. - nz, 3.) * .32;
    gl_FragColor = vec4(c9 * 1.18 / (1. + max(c9.r, max(c9.g, c9.b)) * .2), 1.); return;
  }
  if (kind == 1.) { float g = noise(vL * 7.) * .6 + noise(vL * 19.) * .4, f = noise(vL * 60.); float brown = clamp(vT.x * 1.05 + (g - .5) * .55, 0., 1.); body = mix(base.rgb, spot.rgb, brown * brown * (3. - 2. * brown)); body *= .90 + .2 * f; N = normalize(N + (vec3(noise(vL * 34.), noise(vL * 34. + 7.), noise(vL * 34. + 13.)) - .5) * .16); rough += .12 * f; }
  if (kind == 4.) { float g = noise(vec3(vL.xz * 9., vL.y * 14.)), f = noise(vL * 44.), k = smoothstep(.35, .65, vT.x); vec3 crust = spot.rgb * (.78 + .42 * g) * (.92 + .16 * f), fill = base.rgb * (.80 + .45 * noise(vL * 5.)); body = mix(fill, crust, k); rough = mix(.16, .62, k); coat = mix(.9, .15, k); N = normalize(N + (vec3(g, noise(vL * 12. + 5.), noise(vL * 12. + 9.)) - .5) * mix(.22, .30, k)); }
  if (kind == 6.) body = mix(base.rgb, spot.rgb, smoothstep(.42, .5, abs(fract(vL.y * mat.w * 10.) - .5) * 2.));
  if (kind == 7.) { vec3 q = fract(vL * 5.) - .5; body = mix(spot.rgb, base.rgb, smoothstep(.26, .31, length(q))); }
  if (kind == 8.) { float g = noise(vL * 9.) * .6 + noise(vL * 27.) * .4; body = mix(base.rgb, spot.rgb, smoothstep(.35, .7, g)); }
  if (kind == 5.) { float w = noise(vec3(vL.x * 3., vL.y * 22., vL.z * 3.)) * .5 + .5 * noise(vec3(vL.x * 9., vL.y * 3., vL.z * 9.)); body = mix(base.rgb, spot.rgb, w); }
  if (kind >= 5. && kind <= 8. || kind == 10.) {
    // Paint like on a game figure: a soft warm lamp from the upper left that casts shadows, a cool sky, saturated shade and a line of light around the far edge
    vec3 c = kind == 10. ? mix(base.rgb, spot.rgb, clamp(vT.y, 0., 1.)) : body, L = normalize(vec3(-.50, .72, .55)); vec2 reach = lamps(vW, N); float open = (1. - .80 * clamp(vT.x, 0., 1.)) * mix(.30, 1., reach.y), top = max(c.r, max(c.g, c.b)), nl = dot(N, L);
    float day = smoothstep(-.28, .92, nl) * mix(.16, 1., reach.x); vec3 hue = c / max(top, .02), shade = c * mix(vec3(.30, .26, .46), hue * .52, .55);
    vec3 t = mix(shade, c * vec3(1.13, 1.05, .94), day) * mix(.42, 1., open); t += c * vec3(.16, .20, .30) * (.5 + .5 * N.y) * open; t += low * (c + .05) * 1.5 * max(0., -N.y * .8 + .15) * open;
    t += c * vec3(.30, .05, .02) * mat.w * (1. - abs(day * 2. - .85)) * step(abs(day * 2. - .85), 1.);
    if (mat.y > .5) { // Metal: a dark horizon, a bright sky above it and a broad glint
      vec3 Q = reflect(-V, N); float h = Q.y * .86 - Q.x * .42 + Q.z * .16, sun = smoothstep(.60, .92, h) * mix(.35, 1., reach.x), sheen = smoothstep(.28, .48, h) * (1. - smoothstep(.60, .76, h)), warmth = step(c.b * 1.6, c.r);
      vec3 dark = c * mix(vec3(.17, .20, .28), vec3(.40, .19, .07), warmth), peak = mix(vec3(1.02), mix(c * 1.25, vec3(1.08, .98, .70), .55), warmth);
      t = mix(dark, c * .95, smoothstep(-.50, .50, h)); t = mix(t, mix(c, peak, .42), sheen * .7); t = mix(t, peak, sun * .88); t = mix(t, dark, (1. - smoothstep(.02, .19, abs(h - .12))) * .55); t *= mix(.45, 1., open) * mix(.72, 1., reach.x); }
    float nv = max(dot(N, V), 0.), edge = pow(1. - nv, 3.) * smoothstep(-.05, .75, dot(N, normalize(vec3(.66, .50, -.12)))) * open, sky = pow(1. - nv, 4.) * (.5 + .5 * N.y) * open; t += (warm * .50 + low * 1.1) * edge * (.42 + .58 * top) + vec3(.35, .45, .65) * sky * .22 * (.3 + top);
    vec3 H = normalize(L + V); float s = kind == 10. ? mat.x : .2, nh = max(dot(N, H), 0.); t += warm * (pow(nh, 9.) * .07 * (.3 + top) + pow(nh, mix(14., 130., s)) * mix(.0, .85, s * s)) * (1. - mat.y) * mix(.15, 1., reach.x) * open;
    t += glow; t *= dim; t = t / (1. + max(t.r, max(t.g, t.b)) * .16) * 1.10; gl_FragColor = vec4(pow(max(t, 0.), vec3(1. / 2.2)) * a, a); return;
  }
  float nv = max(dot(N, V), 0.), F = .04 + .96 * pow(1. - nv, 5.); vec3 R = reflect(-V, N), L = normalize(vec3(-.55, .72, .50));
  float key = clamp(dot(N, L) * (1. - mat.w * .5) + mat.w * .5, 0., 1.), sky = .5 + .5 * N.y;
  vec3 light = warm * (key * 1.25 + .16 + .22 * sky + .18 * max(0., dot(N, normalize(vec3(.8, .1, .6))))) + low * (1. - sky) * .9;
  vec3 col = body * light * (1. - metal) + room(R, rough) * mix(vec3(F * coat * 1.4 + F * (1. - rough) * .5), body * (.75 + .5 * F), metal) * (kind == 0. ? 1. - .6 * vT.x : 1.) + glow;
  if (kind == 2.) { float e = pow(1. - nv, 2.6); col = room(R, .03) * (.05 + .75 * F) + base.rgb * (.03 + .55 * e) + glow * (.12 + .9 * e); a = clamp(base.a + e * .55 + dot(col, vec3(.25)), 0., 1.); }
  if (kind == 3.) col = glow;
  col *= dim; col = col / (1. + max(col.r, max(col.g, col.b)) * .30) * 1.12; gl_FragColor = vec4(pow(max(col, 0.), vec3(1. / 2.2)) * (kind == 2. ? 1. : a), a);
}`;
  /** Starts a shader program. The browser compiles it beside the page. */
  const compile = (gl, vs, fs) => { const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([kind, text]) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); return s; }); ['p', 'n', 't'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return { p, parts, at: null }; };
  /** True once the program [x] can paint. Asking any earlier for its details would make the page wait. */
  const linked = (gl, x) => {
    if (x.at) return true; const beside = gl.getExtension('KHR_parallel_shader_compile'); if (beside && !gl.isContextLost() && !gl.getProgramParameter(x.p, beside.COMPLETION_STATUS_KHR)) return false;
    for (const s of x.parts) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
    x.at = {}; for (let i = 0; i < (gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS) || 0); i++) { const n = gl.getActiveUniform(x.p, i).name; x.at[n] = gl.getUniformLocation(x.p, n); } return true;
  };

  /** One hidden WebGL canvas paints every figure and every picture in the wardrobe, and the result is copied to where it belongs. */
  let studio = null;
  function open() {
    if (studio) return studio.gl ? studio : null; const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' }); studio = { canvas, gl, meshes: new Map() }; if (!gl) return null;
    const setup = () => { studio.solid = compile(gl, VERT, FRAG); studio.dark = compile(gl, DARK, DEPTH); studio.film = null; studio.meshes = new Map(); }; setup();
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { setup(); for (const f of again) f(); }); return studio;
  }
  /** Paints the depths for the shadows. Returns how fine the picture is, or 0 without shadows. */
  function shadows(s, list, at, zoom, size) {
    const { gl } = s; if (!s.film || s.film.size !== size) { const film = s.film || { t: gl.createTexture(), f: gl.createFramebuffer(), r: gl.createRenderbuffer() }; film.size = size; s.film = film; gl.bindTexture(gl.TEXTURE_2D, film.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindRenderbuffer(gl.RENDERBUFFER, film.r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, size, size); }
    const { film } = s, { p, at: u } = s.dark; gl.bindFramebuffer(gl.FRAMEBUFFER, film.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, film.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, film.r); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); return 0; }
    gl.useProgram(p); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.viewport(0, 0, size, size); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.uniform3f(u.fit, ...at); const half = size / 2;
    SIGHTS.forEach(([x, y, z], i) => { gl.viewport(i % 2 * half, (i >> 1) * half, half, half); gl.uniform3f(u.X, ...x); gl.uniform3f(u.Y, ...y); gl.uniform3f(u.Z, ...z); for (const b of list) { if (b.kind === 2 || b.kind === 3) continue; const m = b.mesh.low || b.mesh; gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.uniformMatrix4fv(u.M, false, b.M); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); } });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); return 2 / size;
  }
  const again = new Set();
  function store(key, make) { let m = studio.meshes.get(key); if (!m) { const gl = studio.gl, s = make(); m = { v: gl.createBuffer(), i: gl.createBuffer(), n: s.i.length }; gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bufferData(gl.ARRAY_BUFFER, s.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.i, gl.STATIC_DRAW); studio.meshes.set(key, m); } return m; }

  // ---- Materials ----
  const how = (c, mat, more = {}) => ({ base: lin(c), mat, ...more, ...(more.spot && { spot: lin(more.spot) }), ...(more.glow && { glow: lin(more.glow, more.lit ?? 1) }) });
  const M = {
    gold: (c = '#ffb928') => how(c, [.3, 1, 1, .2], { kind: 10 }), metal: (c = '#c9d2dc') => how(c, [.3, 1, 1, .2], { kind: 10 }), /** Paint: [shine] from 0 to 1, [spot] is the second colour of a sculpture. */
    paint: (c, spot, shine = .25, more = {}) => how(c, [shine, 0, 0, more.soft || 0], { kind: 10, ...(spot && { spot }), ...more }), shiny: (c, spot) => M.paint(c, spot, .9), matt: (c, spot) => M.paint(c, spot, .06), skin: (c, spot) => M.paint(c, spot, .30, { soft: 1 }), cloth: (c, spot) => M.paint(c, spot, .12),
    /** The gold of a currency. [more] makes a part brighter or darker. [dome] bulges flat faces, [slab] says that they look along z. [cut] are raised lines as [x, y, x, y] that throw a shadow [wide] units wide. [lit] is light from inside. */
    mint: (more = 0, { dome = 0, slab = 0, sky = .3, notch = 0, cut = null, wide = .2, lit = null } = {}) => ({ kind: 9, base: [more, 0, 0], mat: [dome, slab, sky, notch], spot: [cut ? wide : 0, 0, 0], cut, glow: lit }),
    light: (c, k = 1.4) => ({ kind: 3, glow: lin(c, k) }), glass: (c, a = .16) => ({ ...how(c, [.05, 0, 1.4, .3], { kind: 2 }), a }), stripes: (c, d, n = .5) => how(c, [.6, 0, .4, n], { kind: 6, spot: d }), dots: (c, d) => how(c, [.6, 0, .4, .5], { kind: 7, spot: d }),
    stone: (c, d) => how(c, [.7, 0, .3, .4], { kind: 8, spot: d }), wood: (c = '#6b3a1a', d = '#a8642f') => how(c, [.4, 0, .8, .4], { kind: 5, spot: d }), lit: (c, k = .5) => how(c, [.3, 0, 1, .4], { glow: c, lit: k }),
  };
  /** What a figure is made of. Places are relative to the group that is open, see `group`. */
  function maker(list, t, calm, mesh = store, detail = 1) {
    let at = grow(1); const put = (m, N, h) => { if (h) list.push({ mesh: m, M: mul(at, N), ...h }); };
    const BALL = Array.from({ length: 19 }, (_, i) => { const a = i / 18 * Math.PI; return [Math.sin(a), Math.cos(a)]; }), RING = (r) => Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU; return [1 + Math.cos(a) * r, Math.sin(a) * r]; });
    const D = {
      /** [ready] is false while a sculpture is still in the making, [done] while its finer version is. */
      ready: true, done: true, t, calm, M, all, move, grow, rotX, rotY, rotZ, mix: (a, b, k) => a + (b - a) * k,
      /** Everything in [fn] moves with this matrix. */
      group(N, fn) { const was = at; at = mul(at, N); fn(); at = was; },
      ball(p, r, h, turn = grow(1)) { const [x, y, z] = Array.isArray(r) ? r : [r, r, r]; put(mesh('ball', () => lathe(BALL, 32)), all(move(...p), turn, grow(x, y, z)), h); },
      ring(p, R, r, h, turn = grow(1), sx = 1) { const k = (r / R).toFixed(3); put(mesh('ring' + k, () => lathe(RING(Number(k)), 48)), all(move(...p), turn, grow(R * sx, R, R)), h); },
      /** A profile of [radius, height] turned around the y axis, on a soft curve unless [hard]. */
      turn(p, prof, h, turn = grow(1), hard = false, sz = 1) { put(mesh('turn' + hard + JSON.stringify(prof), () => lathe(hard ? prof : smooth(prof, 5), 40)), all(move(...p), turn, grow(1, 1, sz)), h); },
      rod(path, r, h, soft = true) { put(mesh('rod' + r + soft + JSON.stringify(path), () => tube(soft && path.length > 2 ? smooth(path, 6) : path, r, 10)), grow(1), h); for (const e of [path[0], path.at(-1)]) D.ball(e, r, h); },
      box(p, [w, hh, d], h, turn = grow(1), r = .06, b = .03) { put(mesh(`box${w},${hh},${d},${r},${b}`, () => slab(w, hh, d, Math.min(r, w / 2 - .001, hh / 2 - .001), Math.min(b, d / 2 - .001))), all(move(...p), turn), h); },
      cone(p, r, tall, h, turn = grow(1)) { D.turn(p, [[0, tall], [r * .12, tall * .92], [r * .9, .04], [r, 0], [0, 0]], h, turn, true); },
      sheet(key, fn, h, N = grow(1), nu = 16, nv = 12) { put(mesh('sheet' + key, () => surf(fn, nu, nv)), N, h); },
      /** A finished shape of eight numbers per point, such as one from another renderer. */
      shape(key, make, h, N = grow(1)) { put(mesh(key, make), N, h); },
      /** A sculpture. [build] gets the shapes of Clay and gives one back. [fine] is the size of its smallest detail. It is made once for each key. */
      clay(key, build, h, N = grow(1), fine = .045) {
        const s = shapeOf(key, build, fine); if (!s) { D.ready = false; return; } const low = mesh('clay' + key, () => s); let m = low;
        if (detail < 1) { const f = shapeOf(key + '+', build, fine * detail); if (f) { m = mesh('clay+' + key, () => f); m.low = low; } else D.done = false; } put(m, N, h);
      },
      /** A big fist around the origin, thumb toward the middle. It holds something upright. [s] is 1 for the right side and -1 for the left. */
      fist(p, s, h, turn = grow(1), size = 1, tips) { if (tips) D.clay('tips', (c) => c.blend(.02, ...[0, 1, 2, 3].map((i) => c.limb(.03, .128 - i * .083, .145, .056, -.06, .125 - i * .082, .145, .055)), c.limb(-.10, .12, .125, .053, -.045, .165, .152, .053)), tips, all(move(...p), turn, grow(s * size, size, size)), .024); D.clay('fist', (c) => c.blend(.02, c.blend(.05, c.egg(.01, -.01, -.03, .145, .155, .125), c.limb(0, -.10, -.05, .12, 0, -.2, -.08, .115)), ...[0, 1, 2, 3].map((i) => c.vein(.035, [.10, .125 - i * .082, .02, .05], [.075, .13 - i * .084, .135, .055], [-.055, .125 - i * .082, .145, .050])), c.vein(.03, [-.12, -.04, .03, .055], [-.13, .08, .09, .052], [-.05, .165, .15, .048])), h, all(move(...p), turn, grow(s * size, size, size)), .024); },
      /** A heavy boot. Its sole is at 0 and it points to +z. */
      boot(p, s, h, turn = grow(1), size = 1) { D.clay('boot', (c) => c.blend(.012, c.cut(.015, c.blend(.10, c.egg(.01, .1, .14, .15, .125, .21), c.egg(0, .12, -.05, .135, .14, .13), c.limb(0, .14, -.04, .125, 0, .27, -.03, .130)), c.block(0, -.1, 0, .4, .14, .5, .01)), c.tint(c.cut(.012, c.blend(.08, c.egg(.01, .03, .14, .172, .075, .232), c.egg(0, .03, -.05, .157, .075, .152)), c.block(0, -.1, 0, .4, .1, .5, .01), c.block(0, .16, 0, .4, .1, .5, .01))), c.tint(c.cut(.01, c.limb(-.005, .255, -.03, .162, .005, .312, -.03, .166), c.limb(0, .33, -.03, .125, 0, .6, -.03, .13)))), h, all(move(...p), turn, grow(s * size, size, size)), .034); },
      /** An eye that looks angry when [mad] is near 1. [s] is the side it is on. */
      eye(p, s, { r = .09, iris = '#3a1c10', mad = .7, shut = 0, glow = 0, look = 0, skin } = {}) {
        D.group(move(...p), () => { if (shut) { D.rod([[-r * .9, 0, r * .35], [0, -r * .25, r * .55], [r * .9, 0, r * .35]], r * .16, M.matt('#2a130c')); return; }
          D.ball([0, 0, 0], [r, r * .92, r * .62], glow ? M.light(iris, glow) : M.shiny('#fffdf6')); if (glow) D.ball([0, 0, r * .30], [r * .55, r * .5, r * .42], M.light('#fff6d8', glow)); if (!glow) { D.ball([-s * r * .16 + look * r * .3, -r * .02, r * .40], [r * .52, r * .58, r * .30], M.shiny(iris)); D.ball([-s * r * .16 + look * r * .3, -r * .02, r * .56], [r * .28, r * .32, r * .18], M.matt('#0a0605')); D.ball([-s * r * .16 + look * r * .3 - r * .18, r * .24, r * .68], r * .13, M.light('#ffffff', 1.6)); }
          if (skin) D.clay('lid', (c) => c.cut(.02, c.egg(0, 0, 0, 1.22, 1.20, .98), c.block(0, -1.72, 0, 3, 2, 3, .02)), skin, all(rotZ(s * mad * 20), grow(r * s, r, r * .86)), .09); });
      },
      /** A head like on a game figure, around the origin and about .42 wide: heavy brow, big nose, strong jaw. Its second colour reddens nose, ears and cheeks. */
      face(key, h, { jaw = .30, chin = .13, nose = .075, long = 0, brow = .05, ears = 1, cheeks = .11, lip = .6, more } = {}) {
        D.clay('face' + key, (c) => {
          const head = c.blend(.085, c.egg(0, .10, -.04, .395, .375, .385), c.block(0, -.19 - long / 2, .05, jaw, .17 + long / 2, .245, .155), c.egg(0, -.335 - long, .215, chin, .075, .085)), bone = c.blend(.055, head, c.both(c.egg(.225, -.085, .255, cheeks, .070, .095, [0, 30, 14])), c.both(c.limb(.07, .125, .345, brow, .265, .160, .245, brow * .9)), c.egg(0, -.215 - long * .6, .285, .135, .075, .075));
          const eyes = c.cut(.045, bone, c.both(c.egg(.158, .030, .445, .098, .066, .095))), snout = c.blend(.028, c.limb(0, .115, .365, .034, 0, -.05, .435, nose * .66), c.egg(0, -.072, .435, nose * .88, nose * .80, nose * .88), c.both(c.egg(nose * .82, -.090, .395, nose * .48, nose * .42, nose * .55)));
          return c.blend(.032, eyes, c.tint(snout, .42), ...(lip ? [c.tint(c.limb(-.055, -.268 - long * .6, .335, .024, .055, -.268 - long * .6, .335, .024), lip)] : []), ...(ears ? [c.tint(c.both(c.cut(.02, c.egg(.415, .005, -.03, .055, .115 * ears, .082, [0, 20, -8]), c.egg(.452, .005, .025, .028, .068, .05))), .4)] : []), ...(more ? more(c) : []));
        }, h, grow(1), .034);
      },
      /** Two heavy brows over the eyes. [mad] pulls them together and down, [s] may lift only one. */
      brows(h, { mad = .6, lift = 0, thick = .05, z = .36, at: [x, y] = [.16, .145] } = {}) { D.pair((s) => D.group(all(move(s * x, y + (Array.isArray(lift) ? lift[(s + 1) / 2] : lift), z), rotY(s * 24), rotZ(s * mad * 24)), () => D.clay('brow' + thick, (c) => c.blend(.03, c.limb(-.10, -.005, .02, thick, .04, .012, .02, thick * .95), c.limb(.04, .012, .02, thick * .95, .145, -.01, -.02, thick * .45)), h, grow(s, 1, 1), .026))); },
      /** A mouth: a grin with teeth, or a line. [smile] runs from -1 to 1, [open] shows teeth. */
      mouth(p, { wide = .12, smile = .6, open = 0, teeth = '#fffaf0' } = {}) { const at2 = (k, d = 0) => [p[0] + k * wide, p[1] + (k * k - .5) * smile * wide * .55 - d, p[2] - k * k * wide * .42]; if (!open) { D.rod([-1, -.5, 0, .5, 1].map((k) => at2(k)), .016, M.matt('#5a2018')); return; }
        D.sheet(`mouth${wide},${smile.toFixed(1)},${open.toFixed(1)}`, (u, v) => { const k = u * 2 - 1, a = at2(k), low = (1 - k * k) * open * wide * .9 + .012; return [a[0] - p[0], a[1] - p[1] - v * low, a[2] - p[2] + .012, 0, 0]; }, M.matt('#3a0d0c'), move(...p)); D.sheet(`teeth${wide},${smile.toFixed(1)},${open.toFixed(1)}`, (u, v) => { const k = (u * 2 - 1) * .9, a = at2(k), low = (1 - k * k) * open * wide * .9 + .01; return [a[0] - p[0], a[1] - p[1] - .004 - v * Math.min(low, .05), a[2] - p[2] + .022, 0, 0]; }, M.shiny(teeth), move(...p)); D.rod([-1, -.5, 0, .5, 1].map((k) => at2(k)), .012, M.matt('#5a2018')); },
      /** Two of the same, left and right. fn gets -1 and 1. */
      pair(fn) { fn(-1); fn(1); },
    };
    return D;
  }
  /**
   * Paints [scene] into [target]. The figure stands around the origin and is about 2.6 units tall. [zoom] makes it larger, [at] is the point in the middle,
   * [turn] and [tilt] are degrees. `low` is the light from below, in the colour of the app. [shine] is how strongly it glows around the edge.
   * It returns true when the picture is done, and null when it has to be asked again because a sculpture or the shader is still in the making.
   */
  function paint(target, scene, { zoom = 1, at = [0, 0], turn = 0, tilt = 4, time = 0, low = '#223344', warm = '#fff1dd', calm = false, shine = 0 } = {}) {
    const s = open(); if (!s || s.gl.isContextLost()) return false; const { gl, canvas } = s, r = Math.min(devicePixelRatio || 1, 2), w = Math.round(target.clientWidth * r) || target.width, h = Math.round(target.clientHeight * r) || target.height, k = h > 1000 ? 1 : 2, W = w * k, H = h * k; if (!w || !h) return false;
    if (target.width !== w || target.height !== h) { target.width = w; target.height = h; } if (canvas.width < W) canvas.width = W; if (canvas.height < H) canvas.height = H;
    const list = [], D = maker(list, time, calm, store, h > 240 ? .58 : 1); D.group(all(rotX(tilt), rotY(turn), move(-at[0], -at[1], 0)), () => scene(D)); const able = [s.solid, s.dark].filter((x) => linked(gl, x)).length === 2; if (!able || !D.ready) { requestAnimationFrame(() => { for (const f of again) f(); }); return null; }
    const unit = Math.min(h / 2.9, w / 2.4) * zoom, cam = [0, 0, unit / w * 2, unit / h * 2], { p, at: u } = s.solid; near = list.filter((x) => x.kind !== 9); if (!D.done) requestAnimationFrame(() => { for (const f of again) f(); }); root.Doll.done = D.done;
    const fit = [-at[0], -at[1] - .1, 1 / 2.05], grain = near.length > 3 ? shadows(s, list, fit, zoom, h > 240 ? 2048 : 1024) : 0; gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, H);
    gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.useProgram(p); for (const i of [0, 1, 2]) gl.enableVertexAttribArray(i);
    gl.uniform4fv(u.cam, cam); gl.uniform1f(u.grain, grain); gl.uniform3f(u.fit, ...fit); SIGHTS.forEach((d, i) => d.forEach((x, j) => gl.uniform3f(u['XYZ'[j] + i], ...x))); if (s.film) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.film.t); gl.uniform1i(u.dark, 0); } gl.uniform3fv(u.low, lin(low)); gl.uniform3fv(u.warm, lin(warm)); const glass = list.filter((x) => x.kind === 2).sort((a, b) => a.M[14] - b.M[14]);
    for (const b of [...list.filter((x) => x.kind !== 2), ...glass]) {
      gl.depthMask(b.kind !== 2); gl.bindBuffer(gl.ARRAY_BUFFER, b.mesh.v); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.mesh.i);
      const c = b.base || [1, 1, 1]; gl.uniformMatrix4fv(u.M, false, b.M); gl.uniform4f(u.base, c[0], c[1], c[2], b.a ?? 1); gl.uniform4f(u.spot, ...(b.spot || c), 1); gl.uniform4fv(u.mat, b.mat || [.5, 0, .4, .3]); gl.uniform3fv(u.glow, b.glow || [0, 0, 0]); gl.uniform1f(u.kind, b.kind || 0); if (b.kind === 9) { const c9 = new Float32Array(80).fill(99); (b.cut || []).slice(0, 20).forEach((x, i) => c9.set(x, i * 4)); gl.uniform4fv(u.cut || u['cut[0]'], c9); } gl.uniform1f(u.dim, 1); gl.drawElements(gl.TRIANGLES, b.mesh.n, gl.UNSIGNED_SHORT, 0);
    }
    const q = target.getContext('2d'); q.clearRect(0, 0, w, h); const copy = (x) => q.drawImage(canvas, 0, canvas.height - H, W, H, x, 0, w, h); q.imageSmoothingQuality = 'high';
    // The glow of the halos: a wide orange one, then a tight one that is nearly white. The picture itself lies outside, so only its glow lands here.
    if (shine) { q.shadowOffsetX = w * 2; for (const [c, a, blur] of [['255 176 56', .8, .17], ['255 232 160', .8, .06]]) { q.shadowColor = `rgb(${c} / ${Math.min(1, a * shine)})`; q.shadowBlur = w * blur; copy(-w * 2); } q.shadowColor = 'transparent'; q.shadowBlur = q.shadowOffsetX = 0; }
    copy(0); return true;
  }
  // `maker` lets a scene of its own draw the same things. It brings a mesh function that keeps the shapes.
  root.Doll = { paint, again, M, maker };
})(window);
