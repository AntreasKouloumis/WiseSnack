// A small 3D renderer. The origin sits in the middle of an element of the page, x runs right, y up, z toward you,
// and `unit` says how many CSS pixels one unit is. The camera stands EYE units in front.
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
  // kind: 0 plain, 1 baked dough, 2 thin glass, 3 light, 4 pie (tone 1 is crust, 0 is filling), 5 wood, 6 stripes, 7 dots, 8 stone
  const FRAG = `precision highp float; varying vec3 vN, vW, vL; varying vec2 vT; uniform vec4 base, spot, mat; uniform vec3 glow, low, warm; uniform float kind, dim;
${NOISE}
vec3 room(vec3 d, float r) { float s = mix(.02, .55, r), a = dot(d, normalize(vec3(-.55, .72, .50))), b = dot(d, normalize(vec3(.93, .12, .32))), c = dot(d, normalize(vec3(-.2, .95, -.3)));
  return low * mix(1.25, .35, smoothstep(-.9, .6, d.y)) + warm * (.10 + .10 * d.y) + warm * mix(3.4, 1.15, r) * smoothstep(.86 - s, .86 + s, a) + warm * mix(1.5, .4, r) * smoothstep(.93 - s * .7, .93 + s * .7, b) + warm * .5 * smoothstep(.8 - s, .8 + s, c); }
/** No shadows of its own in this scene: how much of the lamp and of the sky gets here. */
vec2 lamps(vec3 w, vec3 N) { return vec2(1.); }
void main() {
  vec3 N = normalize(vN), V = normalize(vec3(0., 0., ${EYE}.) - vW); if (dot(N, V) < 0.) N = -N;
  vec3 body = base.rgb; float rough = mat.x, metal = mat.y, a = base.a, coat = mat.z;
  if (kind == 1.) { float g = noise(vL * 7.) * .6 + noise(vL * 19.) * .4, f = noise(vL * 60.); float brown = clamp(vT.x * 1.05 + (g - .5) * .55, 0., 1.); body = mix(base.rgb, spot.rgb, brown * brown * (3. - 2. * brown)); body *= .90 + .2 * f; N = normalize(N + (vec3(noise(vL * 34.), noise(vL * 34. + 7.), noise(vL * 34. + 13.)) - .5) * .16); rough += .12 * f; }
  if (kind == 4.) { float g = noise(vec3(vL.xz * 9., vL.y * 14.)), f = noise(vL * 44.), k = smoothstep(.35, .65, vT.x); vec3 crust = spot.rgb * (.78 + .42 * g) * (.92 + .16 * f), fill = base.rgb * (.80 + .45 * noise(vL * 5.)); body = mix(fill, crust, k); rough = mix(.16, .62, k); coat = mix(.9, .15, k); N = normalize(N + (vec3(g, noise(vL * 12. + 5.), noise(vL * 12. + 9.)) - .5) * mix(.22, .30, k)); }
  if (kind == 6.) body = mix(base.rgb, spot.rgb, smoothstep(.42, .5, abs(fract(vL.y * mat.w * 10.) - .5) * 2.));
  if (kind == 7.) { vec3 q = fract(vL * 5.) - .5; body = mix(spot.rgb, base.rgb, smoothstep(.26, .31, length(q))); }
  if (kind == 8.) { float g = noise(vL * 9.) * .6 + noise(vL * 27.) * .4; body = mix(base.rgb, spot.rgb, smoothstep(.35, .7, g)); }
  if (kind == 5.) { float w = noise(vec3(vL.x * 3., vL.y * 22., vL.z * 3.)) * .5 + .5 * noise(vec3(vL.x * 9., vL.y * 3., vL.z * 9.)); body = mix(base.rgb, spot.rgb, w); }
  if (kind == 10.) {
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
  vec3 col = body * light * (1. - metal) + room(R, rough) * mix(vec3(F * coat * 1.4 + F * (1. - rough) * .5), body * (.75 + .5 * F), metal) + glow;
  if (kind == 2.) { float e = pow(1. - nv, 2.6); col = room(R, .03) * (.05 + .75 * F) + base.rgb * (.03 + .55 * e) + glow * (.12 + .9 * e); a = clamp(base.a + e * .55 + dot(col, vec3(.25)), 0., 1.); }
  if (kind == 3.) col = glow;
  col *= dim; col = col / (1. + max(col.r, max(col.g, col.b)) * .30) * 1.12; gl_FragColor = vec4(pow(max(col, 0.), vec3(1. / 2.2)) * (kind == 2. ? 1. : a), a);
}`;
  // Light without a body, and soft shadows. kind: 0 glow, 1 rays, 2 shadow, 3 ring
  const VERT2 = `attribute vec3 p; uniform mat4 M; uniform vec4 cam; varying vec2 u; ${PLACE} void main() { u = p.xy; gl_Position = place(M * vec4(p, 1.)); }`;
  const FRAG2 = `precision highp float; varying vec2 u; uniform vec4 color; uniform float kind, time; void main() { float r = length(u), a = pow(max(0., 1. - r), 2.4);
  if (kind == 1.) { float t = atan(u.y, u.x); a = (pow(.5 + .5 * sin(t * 9. + time * .5), 3.) + .6 * pow(.5 + .5 * sin(t * 14. - time * .7), 5.)) * smoothstep(1., .1, r) * smoothstep(.02, .3, r); }
  if (kind == 2.) a = pow(max(0., 1. - r), 1.5); if (kind == 3.) a = smoothstep(.07, 0., abs(r - .9));
  gl_FragColor = kind == 2. ? vec4(0., 0., 0., a * color.a) : vec4(color.rgb * a * color.a, 0.); }`;
  const compile = (gl, vs, fs) => { const p = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } ['p', 'n', 't'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const at = {}; for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0); i++) { const n = gl.getActiveUniform(p, i).name; at[n] = gl.getUniformLocation(p, n); } return { p, at }; };
  const QUAD = new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]);

  /** The background: a small canvas of its own at 25 frames a second. `paint` is the body of `vec3 paint(vec2 s, vec2 p)`, s has square units and p runs from 0 to 1. */
  function sky(canvas, paint, calm) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }), mood = { speed: 1, lift: 0, awake: true, wake() {} };
    if (!gl) return mood;
    let prog, time = Math.random() * 300, last = 0, timer = 0, lift = 0;
    const setup = () => { prog = compile(gl, 'attribute vec3 p; void main() { gl_Position = vec4(p.xy, 0., 1.); }', `precision highp float; uniform vec2 size; uniform float time, lift; ${NOISE} vec3 paint(vec2 s, vec2 p) { ${paint} } void main() { vec2 p = gl_FragCoord.xy / size; vec3 c = paint(vec2((p.x - .5) * size.x / size.y, p.y - .5), p); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(c + (n - .5) / 150., 1.); }`); gl.useProgram(prog.p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, QUAD, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); };
    function frame(t) {
      timer = 0; const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; time += dt * mood.speed; lift += (mood.lift - lift) * (1 - Math.exp(-4 * dt));
      const w = Math.round(innerWidth * .6), h = Math.round(innerHeight * .6); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (!gl.isContextLost()) { gl.viewport(0, 0, w, h); gl.uniform2f(prog.at.size, w, h); gl.uniform1f(prog.at.time, time); gl.uniform1f(prog.at.lift, lift); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      if (mood.awake && !calm.matches) next();
    }
    const next = () => { if (!timer && !document.hidden) timer = setTimeout(() => requestAnimationFrame(frame), 32); };
    mood.wake = next; setup(); requestAnimationFrame(frame);
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { setup(); next(); });
    document.addEventListener('visibilitychange', next); addEventListener('resize', next); return mood;
  }

  /** The scene. `low` is the light from below, `warm` the colour of the lamps. */
  function open(canvas, { low = '#223344', warm = '#fff1dd' } = {}) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' }); if (!gl) return null;
    let solid, shine, quad, meshes, W = 0, H = 0, ox = 0, oy = 0, unit = 100; const lo = lin(low), wa = lin(warm);
    const setup = () => { solid = compile(gl, VERT, FRAG); shine = compile(gl, VERT2, FRAG2); quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, QUAD, gl.STATIC_DRAW); meshes = new Map(); gl.enableVertexAttribArray(0); W = 0; };
    setup(); canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { setup(); Stage.wake(); });
    const load = (m, s) => { gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bufferData(gl.ARRAY_BUFFER, s.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.i, gl.STATIC_DRAW); m.n = s.i.length; return m; };
    const lists = { bodies: [], glass: [], under: [], lights: [] };
    return {
      gl,
      /** Puts the origin at a point of the screen. */
      aim(x, y, u) { ox = x; oy = y; unit = u; },
      /** Where a point of the scene lies on the screen, and how large a unit is there. */
      at(x, y, z = 0) { const k = EYE / (EYE - z); return [ox + x * unit * k, oy - y * unit * k, unit * k]; },
      from: (px, py) => [(px - ox) / unit, (oy - py) / unit],
      mesh(key, make, fresh) { let m = meshes.get(key); if (!m) { m = load({ v: gl.createBuffer(), i: gl.createBuffer() }, make()); meshes.set(key, m); } else if (fresh) load(m, make()); return m; },
      /** how: base and spot are colours, mat is roughness, metal, gloss and softness of the light. */
      put(mesh, M, how) { (how.kind === 2 ? lists.glass : lists.bodies).push({ mesh, M, ...how }); },
      glow(x, y, z, r, color, k, kind = 0) { if (k > .004) lists.lights.push({ M: all(move(x, y, z), grow(r)), color: [...color, k], kind }); },
      behind(x, y, z, r, color, k, kind = 0) { if (k > .004) lists.under.push({ M: all(move(x, y, z), grow(r)), color: [...color, k], kind }); },
      shadow(M, k) { if (k > .01) lists.under.push({ M, color: [0, 0, 0, k], kind: 2 }); },
      draw(time) {
        const r = Math.min(devicePixelRatio || 1, 2);
        if (W !== innerWidth || H !== innerHeight || canvas.width !== Math.round(innerWidth * r)) { W = innerWidth; H = innerHeight; canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); }
        const cam = [ox / W * 2 - 1, 1 - oy / H * 2, unit / W * 2, unit / H * 2];
        gl.viewport(0, 0, canvas.width, canvas.height); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const flat = (list) => { if (!list.length) return; const { p, at } = shine; gl.useProgram(p); gl.disable(gl.DEPTH_TEST); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.uniform4fv(at.cam, cam); gl.uniform1f(at.time, time % 1000); for (const q of list) { gl.uniformMatrix4fv(at.M, false, q.M); gl.uniform4fv(at.color, q.color); gl.uniform1f(at.kind, q.kind); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } };
        flat(lists.under);
        const { p, at } = solid; gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); gl.uniform4fv(at.cam, cam); gl.uniform3fv(at.low, lo); gl.uniform3fv(at.warm, wa);
        lists.glass.sort((a, b) => a.M[14] - b.M[14]);
        for (const b of [...lists.bodies, ...lists.glass]) {
          gl.depthMask(b.kind !== 2); gl.bindBuffer(gl.ARRAY_BUFFER, b.mesh.v); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.mesh.i);
          const c = b.base || [1, 1, 1]; gl.uniformMatrix4fv(at.M, false, b.M); gl.uniform4f(at.base, c[0], c[1], c[2], b.a ?? 1); gl.uniform4f(at.spot, ...(b.spot || c).slice(0, 3), 1); gl.uniform4fv(at.mat, b.mat || [.5, 0, .4, .3]); gl.uniform3fv(at.glow, b.glow || [0, 0, 0]); gl.uniform1f(at.kind, b.kind || 0); gl.uniform1f(at.dim, b.dim ?? 1);
          gl.drawElements(gl.TRIANGLES, b.mesh.n, gl.UNSIGNED_SHORT, 0);
        }
        gl.depthMask(true); flat(lists.lights); for (const k in lists) lists[k] = [];
      },
    };
  }

  // ---- Movement that every app shares ----
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
  /** Where you look from: the mouse or a finger. `awake` turns false twelve seconds after the last touch, so an open page costs nothing. */
  function viewer(back) {
    const calm = Stage.calm, to = { x: 0, y: 0 }, v = { x: 0, y: 0, awake: true, wind: 1, moving: false };
    let seen = performance.now();
    v.stir = () => { seen = performance.now(); back.awake = true; back.wake(); Stage.wake(); };
    const see = (e) => { to.x = clamp(e.clientX / innerWidth * 2 - 1, -1, 1); to.y = clamp(1 - e.clientY / innerHeight * 2, -1, 1); v.stir(); };
    addEventListener('pointermove', see, { passive: true }); addEventListener('pointerdown', see, { passive: true }); addEventListener('keydown', v.stir); addEventListener('resize', v.stir); document.addEventListener('visibilitychange', () => { if (!document.hidden) v.stir(); });
    /** Pulls o[key] to a value like a spring. */
    v.spring = (o, key, goal, dt, stiff = 200, damp = 18) => { if (calm.matches) { o[key] = goal; return; } const s = 'v' + key; o[s] = (o[s] || 0) + ((goal - o[key]) * stiff - (o[s] || 0) * damp) * dt; o[key] += o[s] * dt; if (Math.abs(o[s]) < .004 && Math.abs(goal - o[key]) < .0008) { o[key] = goal; o[s] = 0; } else v.moving = true; };
    v.fade = (o, key, speed, dt) => { if (!o[key]) return; o[key] = o[key] < .01 ? 0 : o[key] * Math.exp(-speed * dt); if (o[key]) v.moving = true; };
    v.begin = (t, dt) => { v.moving = false; const idle = t - seen; v.awake = idle < 12000 && !calm.matches; v.wind = clamp((12000 - idle) / 3000); const k = 1 - Math.exp(-6 * dt); if (calm.matches) to.x = to.y = 0; v.x += (to.x - v.x) * k; v.y += (to.y - v.y) * k; back.speed = v.wind; const j = Stage.jolt; if (j) { Stage.jolt = j < .03 ? 0 : j * Math.exp(-9 * dt); v.moving = true; } return j; };
    v.end = () => { const on = v.moving || v.awake || Math.hypot(to.x - v.x, to.y - v.y) > .004; if (!on) back.awake = false; return on; };
    return v;
  }
  root.G3 = { EYE, mul, move, grow, rotX, rotY, rotZ, all, lin, surf, smooth, lathe, tube, slab, join, bake, sky, open, viewer, clamp, mix };
})(window);
