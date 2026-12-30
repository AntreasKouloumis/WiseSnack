// What every page needs around its own job: storage, the line at the foot with Undo, settings and the test lab.
(function (root) {
  const $ = (id) => document.getElementById(id);
  const make = (tag, name, text) => { const e = document.createElement(tag); if (name) e.className = name; if (text != null) e.textContent = text; return e; };
  const button = (text, name, act) => { const b = make('button', name, text); b.type = 'button'; b.onclick = act; return b; };
  const buzz = (ms) => { if (navigator.vibrate) navigator.vibrate(ms); };
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /** fresh() and sample() give states, revive(data) checks a stored one, idle() is the text of the quiet line, draw() shows everything. */
  function open({ key, fresh, sample, revive, idle, draw, opened = () => {}, kept = () => {} }) {
    let lab = false, timer = 0, undoTimer = 0, before = null;
    const load = () => { try { return revive(JSON.parse(localStorage.getItem(key))) || fresh(); } catch { return fresh(); } };
    const kit = {
      state: load(),
      get lab() { return lab; },
      save() { if (lab) return; try { localStorage.setItem(key, JSON.stringify(kit.state)); } catch { kit.say('Not saved. Storage is full.', 8000); } },
      print() { if (!timer) $('line').textContent = idle(); },
      say(text, ms = 3200) { $('line').textContent = text; clearTimeout(timer); timer = setTimeout(() => { timer = 0; kit.print(); }, ms); },
      /** Runs a change that can be taken back for six seconds. */
      change(act, text) { before = structuredClone(kit.state); act(kit.state); kit.save(); if (text) kit.say(text); $('undo').hidden = false; clearTimeout(undoTimer); undoTimer = setTimeout(kit.settle, 6000); },
      settle() { clearTimeout(undoTimer); before = null; $('undo').hidden = true; },
    };
    $('undo').onclick = () => { if (!before) return; kit.state = before; kit.settle(); kit.save(); kit.say('Taken back.'); Sound.key(); draw(true); };

    let quiet = false; try { quiet = localStorage.getItem(key + '.quiet') === '1'; } catch { /* storage is off */ }
    Sound.setOn(!quiet);
    const box = $('settings'), shut = () => box.close();
    const keep = () => { Sound.setOn($('sound').checked); try { localStorage.setItem(key + '.quiet', $('sound').checked ? '0' : '1'); } catch { /* storage is off */ } kept(); kit.save(); draw(true); };
    $('gear').onclick = () => { $('sound').checked = Sound.isOn(); $('labToggle').textContent = lab ? 'Leave' : 'Open'; opened(); box.showModal(); };
    box.querySelector('form').onsubmit = keep; for (const b of box.querySelectorAll('.shut, .cancel')) b.onclick = shut;
    // As in the sibling apps, a click outside keeps the changes
    box.addEventListener('pointerdown', (e) => { const r = box.getBoundingClientRect(); if (e.target === box && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) { e.preventDefault(); keep(); shut(); } });
    const setLab = (on) => { if (on) kit.save(); lab = on; kit.state = on ? sample() : load(); kit.settle(); $('lab').hidden = !on; draw(true); };
    $('labToggle').onclick = () => { keep(); shut(); setLab(!lab); }; $('labLeave').onclick = () => setLab(false);
    // Another tab of the same page changed something
    addEventListener('storage', (e) => { if (e.key === key && !lab) { kit.state = load(); draw(true); } });
    return kit;
  }
  root.Kit = { $, make, button, buzz, id, open };
})(window);
