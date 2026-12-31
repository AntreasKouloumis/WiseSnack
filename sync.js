// Keeps two devices equal. They meet in a private room on a relay, which only passes on messages it cannot read.
// The room's name and the keys all come from one secret that the pairing code carries. No DOM in here, so Node can test it.
(function (root) {
  const L = root.Logic;
  const CODE = /^wisesnack:\/\/([A-Za-z0-9.-]+(?::\d+)?)\/([A-Za-z0-9_-]{43})$/;
  const PING_MS = 45e3, PONG_MS = 8e3;
  // Typing sends at most four messages a second, and a relay takes a message of up to a megabyte
  const SOON_MS = 250, PART = 250e3;
  const text = new TextEncoder(), words = new TextDecoder();

  const to64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const from64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const secret = () => to64(crypto.getRandomValues(new Uint8Array(32)));
  const code = (host, key) => `wisesnack://${host}/${key}`;
  const parse = (s) => { const m = CODE.exec(String(s).trim()); return m && { host: m[1], secret: m[2] }; };

  // One key for each direction, so a message can never be sent back to the side it came from.
  async function keysOf(link, role) {
    const base = await crypto.subtle.importKey('raw', from64(link.secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const make = async (label) => new Uint8Array(await crypto.subtle.sign('HMAC', base, text.encode('wisesnack ' + label)));
    const aes = async (label, use) => crypto.subtle.importKey('raw', await make(label), 'AES-GCM', false, [use]);
    const other = role === 'pc' ? 'phone' : 'pc';
    return { room: to64(await make('room')).slice(0, 22), out: await aes('from ' + role, 'encrypt'), in: await aes('from ' + other, 'decrypt') };
  }
  async function seal(key, message) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, text.encode(JSON.stringify(message))));
    const all = new Uint8Array(12 + body.length);
    all.set(iv); all.set(body, 12);
    return all;
  }
  /** Two equal states have the same one, so most meetings need no more than this. */
  const sum = async (state) => to64(new Uint8Array(await crypto.subtle.digest('SHA-256', text.encode(L.plain(state)))));
  // Null when it was not made with this secret.
  async function unseal(key, data) {
    try {
      const all = new Uint8Array(data);
      return JSON.parse(words.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, key, all.slice(12))));
    } catch { return null; }
  }

  // One connection that comes back by itself until stop(). `there` and `gone` tell about the other device.
  function connect(link, role, { there, gone = () => {}, message, open = (url) => new WebSocket(url) }) {
    let ws = null, keys = null, stopped = false, delay = 1, retry = 0, check = 0, again = false, heard = 0, count = 0, left = 0, met = false, parts = [], inbox = Promise.resolve(), outbox = Promise.resolve();
    const leave = () => { if (met) { met = false; gone(); } };
    async function start() {
      clearTimeout(retry);
      keys = keys || await keysOf(link, role);
      if (stopped || ws) return;
      // Only a relay on this same machine goes without TLS.
      const mine = ws = open(`${link.host.startsWith('127.0.0.1') ? 'ws' : 'wss'}://${link.host}/${role}/${keys.room}`);
      mine.binaryType = 'arraybuffer';
      heard = Date.now();
      mine.onmessage = ({ data }) => {
        if (mine !== ws) return;
        heard = Date.now(); count++; delay = 1;
        if (data === 'on') { met = true; there(); } else if (data === 'off') leave();
        if (typeof data === 'string') return;
        inbox = inbox.then(async () => { const m = whole(await unseal(keys.in, data)); if (m && !stopped) await message(m); }).catch((e) => console.error(e));
      };
      mine.onclose = mine.onerror = (e) => {
        if (mine !== ws) return;
        ws = null; leave();
        // 4000: another connection of this same device took over.
        if (!stopped) retry = setTimeout(start, (e && e.code === 4000 ? 60 : delay) * 1000);
        delay = Math.min(60, delay * 2);
      };
    }
    /** A long message comes in parts. Null until the last one is here. */
    function whole(m) {
      if (!m || !m.of) return m;
      if (m.part === 0) parts = [];
      if (m.part !== parts.length) return null;
      parts.push(m.text);
      return parts.length === m.of ? JSON.parse(parts.join('')) : null;
    }
    async function pass(m) {
      const data = await seal(keys.out, m);
      if (ws && ws.readyState === 1) { ws.send(data); probe(); }
    }
    function drop() { const old = ws; ws = null; clearTimeout(check); check = 0; leave(); if (old) try { old.close(); } catch { /* already closed */ } }
    // A phone that slept or changed networks keeps a connection that looks open and is dead.
    // The relay answers every ping at once, so silence means it is time for a new connection.
    function probe(ms = PONG_MS) {
      if (!ws) return;
      if (check && ms === PONG_MS) { again = true; return; }
      const asked = ws, before = count;
      if (ws.readyState === 1) ws.send('ping'); else if (Date.now() - heard < PONG_MS) return;
      clearTimeout(check);
      again = false;
      left = ws.bufferedAmount || 0;
      check = setTimeout(() => {
        check = 0;
        // On a slow network a long message may still be on its way out, and the ping behind it
        const moving = ws === asked && (ws.bufferedAmount || 0) < left;
        if (ws === asked && count === before && !moving) { drop(); start(); } else if (again || moving) probe();
      }, ms);
      if (check.unref) check.unref();
    }
    const beat = setInterval(() => probe(), PING_MS);
    if (beat.unref) beat.unref(); // in Node, a waiting link does not keep the tests open
    start();
    return {
      send(m) {
        outbox = outbox.then(async () => {
          const all = JSON.stringify(m), of = Math.ceil(all.length / PART);
          if (of === 1) await pass(m); else for (let i = 0; i < of; i++) await pass({ part: i, of, text: all.slice(i * PART, (i + 1) * PART) });
        }).catch(() => {});
        return outbox;
      },
      // Skips the wait, now that someone is looking.
      hurry() { if (!ws && !stopped) { delay = 1; start(); } else probe(3000); },
      stop() { stopped = true; clearInterval(beat); clearTimeout(check); clearTimeout(retry); drop(); },
    };
  }

  // Keeps `get()` and `put(state)` equal on both sides. `status(on)` is true once the other device has answered.
  // `name` is what this device is called. `named(name)` hears the name of the other one.
  function start({ link, role, name, get, put, status, dropped, named = () => {}, open }) {
    let on = false, sent = null, soon = 0;
    // What the other one holds. A change puts a new entry in place of the old one, so a copy of the list keeps what was sent. Everything else is small, and copied whole.
    const keep = ({ items, ...rest }) => { sent = { ...structuredClone(rest), items: [...items] }; };
    const show = (v) => { if (v !== on) { on = v; status(on); } };
    /** Only the notes that changed travel. */
    function flush() {
      clearTimeout(soon); soon = 0;
      if (!sent) return; // they have not met yet
      const now = get(), gap = L.missing(now, sent, true);
      keep(now);
      if (gap) line.send({ state: gap });
    }
    const line = connect(link, role, {
      open,
      // Both say what they hold in a few letters. Only when that differs the PC sends everything, and the phone answers with what is missing.
      async there() { clearTimeout(soon); soon = 0; keep(get()); line.send({ sum: await sum(sent), name }); },
      gone() { show(false); },
      async message(m) {
        if (m.bye) { stop(); dropped(); return; }
        if (soon) flush();
        if (m.name && typeof m.name === 'string') named(m.name.slice(0, 40));
        if (m.sum && role === 'pc' && m.sum !== await sum(get())) { keep(get()); line.send({ state: sent, all: true }); }
        show(true);
        if (!m.state || !Array.isArray(m.state.items)) return;
        const mine = get(), merged = L.merge(mine, m.state), gap = L.missing(merged, m.state, !!m.all);
        if (!L.same(mine, merged)) put(merged);
        keep(merged);
        if (gap) line.send({ state: gap });
      },
    });
    function stop() { clearTimeout(soon); soon = 0; line.stop(); show(false); }
    return {
      // Call after every change here.
      push() { if (!soon) soon = setTimeout(flush, SOON_MS); },
      hurry: line.hurry,
      async forget() { await line.send({ bye: true }); setTimeout(stop, 400); },
      stop,
    };
  }

  // The PC shows a code and waits. The phone answers with a new secret, so a photo of the code is worthless later.
  function offer(host, done, open) {
    const link = { host, secret: secret() };
    const line = connect(link, 'pc', {
      open, there() {},
      async message(m) {
        if (!/^[A-Za-z0-9_-]{43}$/.test(m.pair || '')) return;
        await line.send({ paired: true });
        setTimeout(line.stop, 1500);
        done({ host, secret: m.pair });
      },
    });
    return { code: code(host, link.secret), stop: line.stop };
  }
  function accept(scanned, done, fail, open) {
    const once = parse(scanned);
    if (!once) { fail('That is not a WiseSnack code.'); return; }
    const link = { host: once.host, secret: secret() };
    const late = setTimeout(() => { line.stop(); fail('Your PC did not answer. Show a new code and scan it again.'); }, 20000);
    const line = connect(once, 'phone', {
      open,
      there() { line.send({ pair: link.secret }); },
      message(m) { if (m.paired) { clearTimeout(late); line.stop(); done(link); } },
    });
  }

  root.Sync = { start, offer, accept, parse, secret, keysOf };
})(globalThis);
