// The character of the app: a small 3D renderer that paints a figure into any canvas of the page. The same file lies in every app.
// The shapes, the shader and the studio light come from gl.js of BunkerBugle. The figure itself is in hero.js.
(function (root) {
  const EYE = 9, TAU = Math.PI * 2, D = Math.PI / 180;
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

  // ---- Shaders ----
  const PLACE = `vec4 place(vec4 w) { float d = ${EYE}. - w.z; return vec4(w.x * cam.z * ${EYE}. + cam.x * d, w.y * cam.w * ${EYE}. + cam.y * d, (d * 40.5 - 40.) / 39.5, d); }`;
  const VERT = `attribute vec3 p, n; attribute vec2 t; uniform mat4 M; uniform vec4 cam; varying vec3 vN, vW, vL; varying vec2 vT; ${PLACE}
void main() { vec4 w = M * vec4(p, 1.); vW = w.xyz; vL = p; vT = t; vN = mat3(M[0].xyz, M[1].xyz, M[2].xyz) * n; gl_Position = place(w); }`;
  const NOISE = `float hash(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
  // A studio: a large soft lamp at the upper left, a thin one at the right, and light in the colour of the app from below.
  // kind: 0 plain, 1 baked dough, 2 thin glass, 3 light, 4 pie (tone 1 is crust, 0 is filling), 5 wood
  const FRAG = `precision highp float; varying vec3 vN, vW, vL; varying vec2 vT; uniform vec4 base, spot, mat; uniform vec3 glow, low, warm; uniform float kind, dim;
${NOISE}
vec3 room(vec3 d, float r) { float s = mix(.02, .55, r), a = dot(d, normalize(vec3(-.55, .72, .50))), b = dot(d, normalize(vec3(.93, .12, .32))), c = dot(d, normalize(vec3(-.2, .95, -.3)));
  return low * mix(1.25, .35, smoothstep(-.9, .6, d.y)) + warm * (.10 + .10 * d.y) + warm * mix(3.4, 1.15, r) * smoothstep(.86 - s, .86 + s, a) + warm * mix(1.5, .4, r) * smoothstep(.93 - s * .7, .93 + s * .7, b) + warm * .5 * smoothstep(.8 - s, .8 + s, c); }
void main() {
  vec3 N = normalize(vN), V = normalize(vec3(0., 0., ${EYE}.) - vW); if (dot(N, V) < 0.) N = -N;
  vec3 body = base.rgb; float rough = mat.x, metal = mat.y, a = base.a, coat = mat.z;
  if (kind == 1.) { float g = noise(vL * 7.) * .6 + noise(vL * 19.) * .4, f = noise(vL * 60.); float brown = clamp(vT.x * 1.05 + (g - .5) * .55, 0., 1.); body = mix(base.rgb, spot.rgb, brown * brown * (3. - 2. * brown)); body *= .90 + .2 * f; N = normalize(N + (vec3(noise(vL * 34.), noise(vL * 34. + 7.), noise(vL * 34. + 13.)) - .5) * .16); rough += .12 * f; }
  if (kind == 4.) { float g = noise(vec3(vL.xz * 9., vL.y * 14.)), f = noise(vL * 44.), k = smoothstep(.35, .65, vT.x); vec3 crust = spot.rgb * (.78 + .42 * g) * (.92 + .16 * f), fill = base.rgb * (.80 + .45 * noise(vL * 5.)); body = mix(fill, crust, k); rough = mix(.16, .62, k); coat = mix(.9, .15, k); N = normalize(N + (vec3(g, noise(vL * 12. + 5.), noise(vL * 12. + 9.)) - .5) * mix(.22, .30, k)); }
  if (kind == 6.) body = mix(base.rgb, spot.rgb, smoothstep(.42, .5, abs(fract(vL.y * mat.w * 10.) - .5) * 2.));
  if (kind == 7.) { vec3 q = fract(vL * 5.) - .5; body = mix(spot.rgb, base.rgb, smoothstep(.26, .31, length(q))); }
  if (kind == 8.) { float g = noise(vL * 9.) * .6 + noise(vL * 27.) * .4; body = mix(base.rgb, spot.rgb, smoothstep(.35, .7, g)); }
  if (kind == 5.) { float w = noise(vec3(vL.x * 3., vL.y * 22., vL.z * 3.)) * .5 + .5 * noise(vec3(vL.x * 9., vL.y * 3., vL.z * 9.)); body = mix(base.rgb, spot.rgb, w); }
  float nv = max(dot(N, V), 0.), F = .04 + .96 * pow(1. - nv, 5.); vec3 R = reflect(-V, N), L = normalize(vec3(-.55, .72, .50));
  float key = clamp(dot(N, L) * (1. - mat.w * .5) + mat.w * .5, 0., 1.), sky = .5 + .5 * N.y;
  vec3 light = warm * (key * 1.25 + .16 + .22 * sky + .18 * max(0., dot(N, normalize(vec3(.8, .1, .6))))) + low * (1. - sky) * .9;
  vec3 col = body * light * (1. - metal) + room(R, rough) * mix(vec3(F * coat * 1.4 + F * (1. - rough) * .5), body * (.75 + .5 * F), metal) + glow;
  if (kind == 2.) { float e = pow(1. - nv, 2.6); col = room(R, .03) * (.05 + .75 * F) + base.rgb * (.03 + .55 * e) + glow * (.12 + .9 * e); a = clamp(base.a + e * .55 + dot(col, vec3(.25)), 0., 1.); }
  if (kind == 3.) col = glow;
  col *= dim; col = col / (1. + max(col.r, max(col.g, col.b)) * .30) * 1.12; gl_FragColor = vec4(pow(max(col, 0.), vec3(1. / 2.2)) * (kind == 2. ? 1. : a), a);
}`;
  const compile = (gl, vs, fs) => { const p = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } ['p', 'n', 't'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const at = {}; for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0); i++) { const n = gl.getActiveUniform(p, i).name; at[n] = gl.getUniformLocation(p, n); } return { p, at }; };

  /** One hidden WebGL canvas paints every figure and every picture in the wardrobe, and the result is copied to where it belongs. */
  let studio = null;
  function open() {
    if (studio) return studio.gl ? studio : null; const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' }); studio = { canvas, gl, meshes: new Map() }; if (!gl) return null;
    const setup = () => { studio.solid = compile(gl, VERT, FRAG); studio.meshes = new Map(); }; setup();
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { setup(); for (const f of again) f(); }); return studio;
  }
  const again = new Set();
  function store(key, make) { let m = studio.meshes.get(key); if (!m) { const gl = studio.gl, s = make(); m = { v: gl.createBuffer(), i: gl.createBuffer(), n: s.i.length }; gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bufferData(gl.ARRAY_BUFFER, s.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.i, gl.STATIC_DRAW); studio.meshes.set(key, m); } return m; }

  // ---- Materials ----
  const how = (c, mat, more = {}) => ({ base: lin(c), mat, ...more, ...(more.spot && { spot: lin(more.spot) }), ...(more.glow && { glow: lin(more.glow, more.lit ?? 1) }) });
  const M = {
    gold: (c = '#ffc23d') => how(c, [.22, 1, 1, .2], { glow: '#5a3403', lit: .5 }), metal: (c = '#c9d2dc') => how(c, [.25, 1, 1, .2]), shiny: (c) => how(c, [.18, 0, 1.4, .4]), matt: (c) => how(c, [.75, 0, .25, .6]), skin: (c) => how(c, [.5, 0, .5, .7]), cloth: (c) => how(c, [.8, 0, .15, .5]),
    light: (c, k = 1.4) => ({ kind: 3, glow: lin(c, k) }), glass: (c, a = .16) => ({ ...how(c, [.05, 0, 1.4, .3], { kind: 2 }), a }), stripes: (c, d, n = .5) => how(c, [.6, 0, .4, n], { kind: 6, spot: d }), dots: (c, d) => how(c, [.6, 0, .4, .5], { kind: 7, spot: d }),
    stone: (c, d) => how(c, [.7, 0, .3, .4], { kind: 8, spot: d }), wood: (c = '#6b3a1a', d = '#a8642f') => how(c, [.4, 0, .8, .4], { kind: 5, spot: d }), lit: (c, k = .5) => how(c, [.3, 0, 1, .4], { glow: c, lit: k }),
  };
  /** What a figure is made of. Places are relative to the group that is open, see `group`. */
  function maker(list, t, calm, mesh = store) {
    let at = grow(1); const put = (m, N, h) => { if (h) list.push({ mesh: m, M: mul(at, N), ...h }); };
    const BALL = Array.from({ length: 19 }, (_, i) => { const a = i / 18 * Math.PI; return [Math.sin(a), Math.cos(a)]; }), RING = (r) => Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU; return [1 + Math.cos(a) * r, Math.sin(a) * r]; });
    const D = {
      t, calm, M, all, move, grow, rotX, rotY, rotZ, mix: (a, b, k) => a + (b - a) * k,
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
      /** Two of the same, left and right. fn gets -1 and 1. */
      pair(fn) { fn(-1); fn(1); },
    };
    return D;
  }
  /**
   * Paints [scene] into [target]. The figure stands around the origin and is about 2.6 units tall. [zoom] makes it larger, [at] is the point in the middle,
   * [turn] and [tilt] are degrees. `low` is the light from below, in the colour of the app.
   */
  function paint(target, scene, { zoom = 1, at = [0, 0], turn = 0, tilt = 4, time = 0, low = '#223344', warm = '#fff1dd', calm = false } = {}) {
    const s = open(); if (!s || s.gl.isContextLost()) return false; const { gl, canvas } = s, r = Math.min(devicePixelRatio || 1, 2), w = Math.round(target.clientWidth * r) || target.width, h = Math.round(target.clientHeight * r) || target.height; if (!w || !h) return false;
    if (target.width !== w || target.height !== h) { target.width = w; target.height = h; } if (canvas.width < w) canvas.width = w; if (canvas.height < h) canvas.height = h;
    const list = [], D = maker(list, time, calm); D.group(all(rotX(tilt), rotY(turn), move(-at[0], -at[1], 0)), () => scene(D));
    const unit = Math.min(h / 2.9, w / 2.4) * zoom, cam = [0, 0, unit / w * 2, unit / h * 2], { p, at: u } = s.solid; gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h);
    gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.useProgram(p); for (const i of [0, 1, 2]) gl.enableVertexAttribArray(i);
    gl.uniform4fv(u.cam, cam); gl.uniform3fv(u.low, lin(low)); gl.uniform3fv(u.warm, lin(warm)); const glass = list.filter((x) => x.kind === 2).sort((a, b) => a.M[14] - b.M[14]);
    for (const b of [...list.filter((x) => x.kind !== 2), ...glass]) {
      gl.depthMask(b.kind !== 2); gl.bindBuffer(gl.ARRAY_BUFFER, b.mesh.v); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.mesh.i);
      const c = b.base || [1, 1, 1]; gl.uniformMatrix4fv(u.M, false, b.M); gl.uniform4f(u.base, c[0], c[1], c[2], b.a ?? 1); gl.uniform4f(u.spot, ...(b.spot || c), 1); gl.uniform4fv(u.mat, b.mat || [.5, 0, .4, .3]); gl.uniform3fv(u.glow, b.glow || [0, 0, 0]); gl.uniform1f(u.kind, b.kind || 0); gl.uniform1f(u.dim, 1); gl.drawElements(gl.TRIANGLES, b.mesh.n, gl.UNSIGNED_SHORT, 0);
    }
    const q = target.getContext('2d'); q.clearRect(0, 0, w, h); q.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h); return true;
  }
  // `maker` lets a scene of its own draw the same things. It brings a mesh function that keeps the shapes.
  root.Doll = { paint, again, M, maker };
})(window);
