// What every page needs around its own job: storage, the line at the foot with Undo, settings, the test lab, the shell and the link to the other device.
(function (root) {
  // In the Windows app an open pane lives in a window of its own, see openPane
  let away = null;
  const $ = (id) => document.getElementById(id) || (away && away.document.getElementById(id));
  const make = (tag, name, text) => { const e = document.createElement(tag); if (name) e.className = name; if (text != null) e.textContent = text; return e; };
  const button = (text, name, act) => { const b = make('button', name, text); b.type = 'button'; b.onclick = act; return b; };
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  let buzz = (ms) => { if (navigator.vibrate) navigator.vibrate(ms); };

  /**
   * [name] is the app's, and the shells use it too. [brief] is what the bubble and the tab show while no page runs. [idle] is the text of the quiet line.
   * [draw] shows everything, [opened] fills the app's own settings and [kept] reads them. [calls] are the app's own functions for the shells. Logic has the rules.
   */
  function open({ name, sample, brief, idle, draw, opened = () => {}, kept = () => {}, calls = {} }) {
    const L = root.Logic, KEY = name.toLowerCase(), phone = root[name + 'App'], onPc = !!phone && phone.kind() === 'pc', now = () => Date.now();
    let lab = false, timer = 0, undoTimer = 0, step = null, sync = null, linkOn = false, sure = 0, was = null;
    if (phone) buzz = (ms) => phone.buzz(String(ms));
    const load = () => { try { return L.revive(JSON.parse(localStorage.getItem(KEY))); } catch { return L.fresh(); } };
    const store = (state) => { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } };
    const kit = {
      state: load(), phone, onPc,
      get lab() { return lab; },
      save() { if (lab) return; if (!store(kit.state)) kit.say('Not saved. Storage is full.', 8000); if (phone) phone.brief(JSON.stringify(brief(kit.state))); if (sync) sync.push(); },
      print() { if (!timer) $('line').textContent = idle(); },
      say(text, ms = 3200) { $('line').textContent = text; clearTimeout(timer); timer = setTimeout(() => { timer = 0; kit.print(); }, ms); },
      /** Runs a change that can be taken back for six seconds. */
      change(act, text) { const before = structuredClone(kit.state); act(kit.state); step = [before, structuredClone(kit.state)]; kit.save(); if (text) kit.say(text); $('undo').hidden = false; clearTimeout(undoTimer); undoTimer = setTimeout(kit.settle, 6000); },
      settle() { clearTimeout(undoTimer); step = null; $('undo').hidden = true; },
      /** Everything is ready, so the shells may call. */
      start() { L.tidy(kit.state, now()); draw(true); kit.save(); if (onPc) joinPhone(); else if (phone) drawPhone(); if (phone?.ready) phone.ready(); },
    };
    $('undo').onclick = () => { if (!step) return; L.undo(kit.state, ...step, now()); kit.settle(); kit.save(); kit.say('Taken back.'); Sound.key(); draw(true); };
    /** What the other device or the other page did. A newer change here is never lost, because both are merged. */
    function absorb(other) {
      const mine = lab ? load() : kit.state, merged = L.merge(mine, other); if (L.same(mine, merged)) return;
      if (lab) { store(merged); return; } kit.state = merged; kit.save(); draw(true);
    }

    // ---- Settings ----
    let quiet = false; try { quiet = localStorage.getItem(KEY + '.quiet') === '1'; } catch { /* storage is off */ }
    Sound.setOn(!quiet);
    const tabs = [...document.querySelectorAll('#settings [role=tab]')];
    function turnTo(tab) { for (const t of tabs) { t.setAttribute('aria-selected', t === tab); t.tabIndex = t === tab ? 0 : -1; $(t.getAttribute('aria-controls')).classList.toggle('on', t === tab); } }
    for (const t of tabs) {
      t.onclick = () => turnTo(t);
      t.onkeydown = (e) => { const way = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key]; if (!way) return; e.preventDefault(); const all = tabs.filter((x) => !x.hidden), to = all[(all.indexOf(t) + way + all.length) % all.length]; turnTo(to); to.focus(); };
    }
    // Switches only count once they are saved. `was` is what they said when the window opened.
    const read = () => ({ bubble: $('bubble').checked, nags: $('nags').checked, startup: $('startup').checked, big: $('big').checked, place: JSON.stringify({ corner: $('corner').value, x: Math.round($('padX').value) || 0, y: Math.round($('padY').value) || 0 }) });
    const freePlace = () => { $('padX').disabled = $('padY').disabled = $('corner').value === 'Free'; };
    $('corner').onchange = freePlace;
    function openSettings() {
      if ($('settings').open) return; $('sound').checked = Sound.isOn(); $('labToggle').textContent = lab ? 'Leave' : 'Open';
      if (phone) $('bubble').checked = phone.bubble();
      if (phone && !onPc) $('nags').checked = phone.nags();
      if (onPc) { const { corner, x, y } = phone.place(); $('corner').value = corner; $('padX').value = x; $('padY').value = y; freePlace(); $('relay').value = phone.relay(); $('relayRow').hidden = false; $('relayField').hidden = true; $('startup').checked = phone.startup(); $('big').checked = phone.big(); }
      was = read(); opened(); turnTo(tabs[0]); openPane($('settings'));
    }
    function keep() {
      const next = read(), changed = (k) => next[k] !== was[k]; Sound.setOn($('sound').checked); try { localStorage.setItem(KEY + '.quiet', $('sound').checked ? '0' : '1'); } catch { /* storage is off */ }
      kept(); kit.save(); draw(true);
      if (changed('bubble')) phone.setBubble(next.bubble);
      if (changed('nags')) phone.setNags(next.nags);
      if (changed('startup')) phone.setStartup(next.startup);
      if (changed('place')) phone.setPlace(JSON.parse(next.place));
      if (changed('big')) phone.setBig(next.big);
      was = next;
      // "https://relay.name.workers.dev/" becomes "relay.name.workers.dev". Empty means the one LaunchWick uses.
      if (onPc) { const host = $('relay').value.trim().toLowerCase().replace(/^(https?|wss?):\/\//, '').split('/')[0]; if (host !== phone.relay() && /^([a-z0-9.-]+(:\d+)?)?$/.test(host)) phone.setRelay(host); }
    }
    $('gear').onclick = openSettings; $('settings').querySelector('form').onsubmit = keep;
    for (const d of document.querySelectorAll('dialog')) for (const b of d.querySelectorAll('.shut, .cancel')) b.onclick = () => d.close();
    /** The Windows app shows a pane as a real window. The element moves there and back, so everything tied to it keeps working. */
    function openPane(d) {
      const other = ['settings', 'pair'].map($).find((x) => x.open); if (other) other.close();
      const win = onPc ? window.open('', '_blank') : null; if (!win) { d.showModal(); return; }
      away = win; win.document.head.innerHTML = `<base href="${location.origin}/"><link rel="stylesheet" href="style.css">`; win.document.body.className = 'window'; win.document.body.append(d); d.show(); d.focus();
      // As tall as what is in it
      const fit = () => {
        if (!d.open || !win.document.querySelector('link').sheet) return;
        const body = d.querySelector('.body'), at = body.scrollTop; d.style.height = 'auto'; const tall = d.offsetHeight; d.style.height = ''; body.scrollTop = at; phone.fitPane({ settings: 680, pair: 328 }[d.id], tall);
      };
      win.document.querySelector('link').onload = fit; win.addEventListener('resize', fit);
      const grown = new win.MutationObserver(fit); grown.observe(d, { childList: true, subtree: true });
      win.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); d.close(); } });
      d.addEventListener('close', () => { grown.disconnect(); document.body.append(d); if (away === win) away = null; win.close(); }, { once: true });
      win.addEventListener('pagehide', () => { if (d.open) d.close(); });
    }
    // As in the sibling apps, a click outside keeps the changes
    $('settings').addEventListener('pointerdown', (e) => { const d = $('settings'), r = d.getBoundingClientRect(); if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) { e.preventDefault(); keep(); d.close(); } });

    // ---- Test lab ----
    const setLab = (on) => { if (on) kit.save(); lab = on; kit.state = on ? sample() : load(); kit.settle(); $('lab').hidden = !on; draw(true); };
    $('labToggle').onclick = () => { keep(); $('settings').close(); setLab(!lab); }; $('labLeave').onclick = () => setLab(false);

    // ---- The phone and the PC ----
    const linked = () => (phone.link() ? JSON.parse(phone.link()) : null);
    // Android's navigation bar lies over the page, so the content ends above it
    if (phone && phone.bar) document.documentElement.style.setProperty('--bar', `${phone.bar()}px`);
    function drawPhone() {
      $('bubbleRow').children[0].textContent = onPc ? 'Tab on the screen' : 'Bubble';
      if (onPc) document.body.classList.toggle('barred', !phone.bare());
      else if ($('settings').open && was) { $('bubble').checked = was.bubble = phone.bubble(); $('nags').checked = was.nags = phone.nags(); }
      clearTimeout(sure); sure = 0; const link = linked(), on = onPc ? linkOn : JSON.parse(phone.status()).on;
      $('link').textContent = link ? 'Unpair' : 'Pair with PC';
      // On the PC the same rows as LaunchWick's phone page: a new phone, the paired one, the relay
      $('pairRow').hidden = $('relayCard').hidden = !onPc; $('linkRow').hidden = onPc && !link;
      $('linkTab').querySelector('span').textContent = onPc ? 'Phone app' : 'PC'; $('pageLink').setAttribute('aria-label', onPc ? 'Phone app' : 'PC');
      $('linkInfo').textContent = !link ? 'Keeps both equal.' : (link.name || (onPc ? 'Phone' : 'This PC')) + (on ? ', connected' : '');
    }
    function joinPhone() {
      if (sync) sync.stop(); sync = null; linkOn = false; const link = linked();
      if (link) sync = Sync.start({
        link, role: 'pc', name: phone.name(), get: () => (lab ? load() : kit.state), put: absorb, status(on) { linkOn = on; drawPhone(); }, dropped() { phone.setLink(''); joinPhone(); },
        named(other) { const old = linked(); if (old && old.name !== other) phone.setLink(JSON.stringify({ ...old, name: other })); },
      });
      drawPhone();
    }
    const part = () => { if (sync) { const old = sync; sync = null; old.forget(); } };
    function showCode() {
      const host = phone.relay(); openPane($('pair')); $('code').hidden = !host;
      if (!host) { $('pairHelp').textContent = 'There is no relay yet. Pair your phone with LaunchWick once, or enter an address under Relay.'; return; }
      $('pairHelp').textContent = `On your phone, open the settings of ${name}, tap Pair with PC and point it here.`;
      // A new phone takes the place of the old one
      const offer = Sync.offer(host, (link) => { part(); phone.setLink(JSON.stringify(link)); $('pair').close(); joinPhone(); kit.say('Phone connected.'); });
      Qr.draw($('code'), offer.code); $('pair').addEventListener('close', offer.stop, { once: true });
    }
    const back = () => { const d = ['pair', 'settings'].map($).find((x) => x.open); if (d) d.close(); return !!d; };
    root[name] = { drawPhone, settings: openSettings, back, ...calls };
    if (phone) {
      for (const row of ['bubbleRow', 'linkTab', ...(onPc ? ['startupRow', 'place'] : ['nagsRow'])]) $(row).hidden = false;
      $('link').onclick = () => {
        if (!phone.link()) { keep(); $('settings').close(); phone.scan(); return; }
        // Android asks in a window of its own. On the PC the second press within four seconds does it.
        if (!onPc) { phone.forget(); return; }
        if (!sure) { $('link').textContent = 'Press again'; $('linkInfo').textContent = 'Both keep what they have.'; sure = setTimeout(drawPhone, 4000); return; }
        part(); phone.setLink(''); joinPhone();
      };
      if (onPc) {
        $('pairNew').onclick = () => { keep(); showCode(); }; $('relayChange').onclick = () => { $('relayRow').hidden = true; $('relayField').hidden = false; $('relay').focus(); };
        addEventListener('keydown', (e) => { if (e.key === 'Escape' && !back()) phone.hide(); });
      }
    }
    // The app, the bubble's sheet, the sync page and other tabs share one storage
    addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) absorb(load()); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (sync) sync.hurry(); if (!lab) absorb(load()); });
    return kit;
  }
  root.Kit = { $, make, button, buzz: (ms) => buzz(ms), id, open };
})(window);
