// Every sound is generated here. No samples, so nothing to license.
(function (root) {
  let ctx, out, noise, on = true;
  function ready() {
    if (!on) return false;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      out = ctx.createGain(); out.gain.value = .6; out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  function env(at, peak, decay) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, at); g.gain.exponentialRampToValueAtTime(.0001, at + decay);
    g.connect(out); return g;
  }
  function hiss(wait, peak, decay, freq, q = 1) {
    const at = ctx.currentTime + wait, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    s.connect(f).connect(env(at, peak, decay)); s.start(at, Math.random() * .5, decay);
  }
  function tone(wait, freq, peak, decay, to = freq, type = 'sine', grow) {
    const at = ctx.currentTime + wait, o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(freq, at); o.frequency.exponentialRampToValueAtTime(to, at + decay);
    if (grow) { const g = ctx.createGain(); g.gain.setValueAtTime(.001, at); g.gain.exponentialRampToValueAtTime(peak, at + decay * .95); g.gain.linearRampToValueAtTime(0, at + decay); o.connect(g).connect(out); } else o.connect(env(at, peak, decay));
    o.start(at); o.stop(at + decay);
  }
  // Air rushing past. With [grow] it gets louder until it stops.
  function sweep(wait, peak, long, from, to, grow) {
    const at = ctx.currentTime + wait, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + long);
    g.gain.setValueAtTime(.001, at); g.gain.exponentialRampToValueAtTime(peak, at + long * (grow ? .95 : .4)); g.gain.exponentialRampToValueAtTime(.001, at + long);
    s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + long);
  }
  const shimmer = (wait, n) => { for (let i = 0; i < n; i++) { const f = 1568 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][i % 9] / 12); tone(wait + i * .045, f, .06, .5, f); } };
  const note = (n, base = 262) => base * 2 ** (Math.floor(n / 5) + [0, 2, 4, 7, 9][n % 5] / 12);
  const bell = (wait, f, peak) => { tone(wait, f, peak, .9, f, 'triangle'); tone(wait, f * 2.76, peak * .3, .35); };
  const play = (sound) => (...x) => { if (ready()) sound(...x); };
  root.Sound = {
    setOn(v) { on = v; if (!v && ctx) ctx.suspend(); },
    isOn: () => on,
    key: play(() => { hiss(0, .4, .05, 2400, 2); tone(0, 1250, .06, .04, 1250, 'square'); }),
    cut: play(() => { hiss(0, .5, .13, 1100, .7); tone(.12, 150, .8, .16, 48); }),
    no: play(() => { tone(0, 220, .2, .16, 150, 'square'); }),
    burn: play(() => { sweep(0, .30, .7, 500, 1500); for (let i = 0; i < 12; i++) hiss(.05 + Math.random() * .6, .25 + Math.random() * .3, .03, 1600 + Math.random() * 2600, 3); }),
    whoosh: play(() => { sweep(0, .35, .34, 300, 2200); }),
    star: play((i) => { tone(0, note(i % 12, 1046), .05, .09, note(i % 12, 1046), 'triangle'); }),
    // Dough snaps, and the crumbs fall after it
    crack: play((gold) => { hiss(0, 1, .05, 2100, .8); hiss(.018, .9, .07, 900, .7); tone(0, 260, .5, .09, 90, 'triangle'); for (let i = 0; i < 16; i++) hiss(.04 + Math.random() * .34, .35 * Math.random() + .05, .018, 1800 + Math.random() * 3600, 3); if (gold) { shimmer(.12, 9); [523, 659, 784, 1047].forEach((f, i) => bell(.12 + i * .07, f, .16)); } else bell(.14, 784, .07); }),
    paper: play(() => { for (let i = 0; i < 7; i++) hiss(i * .024 + Math.random() * .01, .16, .05, 3000 + Math.random() * 2600, 1.2); }),
    // A switch, a hot wire and a glass bell
    light: play((n) => { hiss(0, .6, .02, 3400, 2); tone(0, 900, .12, .03, 600, 'square'); tone(.03, 118, .10, .5, 121, 'sawtooth'); bell(.05, note(n % 10, 523), .16); bell(.12, note(n % 10 + 2, 523), .10); }),
    pop: play(() => { hiss(0, .9, .06, 2600, .7); for (let i = 0; i < 12; i++) tone(.02 + Math.random() * .22, 2400 + Math.random() * 3600, .035, .09, 2200, 'triangle'); }),
    // Coins on a plate. Larger sums drop more of them.
    coin: play((n) => { for (let i = 0; i < n; i++) { const w = i * .065, f = 2100 + Math.random() * 500; tone(w, f, .10, .26, f * .995, 'triangle'); tone(w, f * 1.48, .06, .2, f * 1.48); hiss(w, .25, .02, 5200, 2); } tone(n * .06, 140, .4, .14, 60); }),
    // The rubber stamp comes down
    stamp: play((step) => { sweep(0, .25, .1, 400, 1400); tone(.1, 130, 1.1, .3, 36); hiss(.1, 1, .1, 460, .6); [0, 2, 4].forEach((k, i) => bell(.2 + i * .06, note(step + k, 392), .13)); }),
    tear: play(() => { for (let i = 0; i < 9; i++) hiss(i * .024, .45, .05, 1500 + i * 330, 1.2); }),
    fanfare: play(() => { [392, 523, 659, 784, 1047].forEach((f, i) => bell(i * .09, f, .18)); shimmer(.3, 9); tone(0, 98, .5, .9, 60); }),
  };
})(globalThis);
