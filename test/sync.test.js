const test = require('node:test');
const assert = require('node:assert');
require('../logic.js');
require('../sync.js');
const L = globalThis.Logic, S = globalThis.Sync;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check) { for (let i = 0; i < 1500; i++) { if (check()) return; await wait(10); } assert.fail('Took too long'); }

// The relay in memory: the same rules as the real one, and it keeps what passes through.
function relay() {
  const rooms = {}, seen = [];
  const open = (url) => {
    const [, role, room] = /\/(pc|phone)\/([\w-]{22})$/.exec(url), r = rooms[room] = rooms[room] || {}, other = role === 'pc' ? 'phone' : 'pc';
    const ws = {
      readyState: 0,
      say(data) { setTimeout(() => ws.readyState === 1 && !ws.dead && ws.onmessage({ data })); },
      send(data) { if (ws.dead) return; if (data === 'ping') { ws.say('pong'); return; } seen.push(data); if (r[other]) r[other].say(data.buffer.slice(0)); },
      close(code) { if (ws.readyState === 3) return; ws.readyState = 3; if (r[role] === ws) { delete r[role]; if (r[other]) r[other].say('off'); } setTimeout(() => ws.onclose({ code })); },
    };
    setTimeout(() => {
      if (r[role]) r[role].close(4000);
      r[role] = ws; ws.readyState = 1;
      ws.say(r[other] ? 'on' : 'off');
      if (r[other]) r[other].say('on');
    });
    return ws;
  };
  return { open, seen, rooms };
}
function device(role, link, net, state) {
  const d = { state, on: false, dropped: false };
  d.sync = S.start({ link, role, open: net.open, get: () => d.state, put: (s) => { d.state = s; }, status: (on) => { d.on = on; }, dropped: () => { d.dropped = true; } });
  // The page changes its state in place, so this does too
  const did = () => d.sync.push();
  d.add = (id) => { L.bake(d.state, id, Date.now(), `Line ${id} is here`); did(); };
  d.has = (id) => L.live(d.state).some((x) => x.id === id);
  d.did = did;
  return d;
}
const newLink = () => ({ host: 'relay.test', secret: S.secret() });
const two = async () => {
  const net = relay(), link = newLink(), pc = device('pc', link, net, L.fresh()), phone = device('phone', link, net, L.fresh());
  await until(() => pc.on && phone.on);
  return { net, link, pc, phone };
};

test('two devices that were both used before they met end up equal', async () => {
  const net = relay(), link = newLink(), a = L.fresh(), b = L.fresh(); L.bake(a, 'one', 1e12, 'One line here.'); L.bake(b, 'two', 1e12, 'Two lines here.');
  const pc = device('pc', link, net, a), phone = device('phone', link, net, b); await until(() => pc.has('two') && phone.has('one')); await until(() => L.same(pc.state, phone.state));
  assert.ok(net.seen.every((x) => !Buffer.from(x).toString('latin1').includes('lines')), 'the relay cannot read it'); pc.sync.stop(); phone.sync.stop();
});

test('entries, an undo and the wardrobe arrive in both directions', async () => {
  const { pc, phone } = await two();
  for (const [from, to, id] of [[pc, phone, 'a'], [phone, pc, 'b']]) {
    from.add(id); await until(() => to.has(id)); const before = structuredClone(from.state); L.drop(from.state, id, Date.now()); const after = structuredClone(from.state); from.did(); await until(() => !to.has(id));
    L.undo(from.state, before, after, Date.now()); from.did(); await until(() => to.has(id)); await until(() => L.same(from.state, to.state));
    from.state.game.own[`hat-${id}`] = { price: 1, at: Date.now() }; from.did(); await until(() => to.state.game.own[`hat-${id}`]);
  }
  pc.sync.stop(); phone.sync.stop();
});

test('ten years of entries fit through the relay', async () => {
  const net = relay(), link = newLink(), a = L.fresh(); a.items = Array.from({ length: 20000 }, (_, i) => ({ id: `n${String(i).padStart(6, '0')}`, kind: 'own', text: `Line ${i}`, made: 1e12 + i * 1e6, at: 1e12 + i * 1e6 })); const pc = device('pc', link, net, a), phone = device('phone', link, net, L.fresh());
  await until(() => phone.state.items.length === 20000); assert.ok(net.seen.every((x) => x.byteLength < 1e6), 'no message is larger than a megabyte'); pc.sync.stop(); phone.sync.stop();
});

test('a device that was away catches up', async () => {
  const { net, link, pc, phone } = await two();
  phone.sync.stop();
  await until(() => !pc.on);
  pc.add('x');
  const back = device('phone', link, net, phone.state);
  await until(() => back.has('x'));
  pc.sync.stop(); back.sync.stop();
});

test('a phone whose connection died in its sleep gets the change once it wakes', async () => {
  const { net, pc, phone } = await two();
  Object.values(net.rooms)[0].phone.dead = true;
  pc.add('x');
  await wait(100);
  assert.equal(phone.has('x'), false, 'the dead connection swallowed it');
  phone.sync.hurry();
  await until(() => phone.has('x'));
  pc.sync.stop(); phone.sync.stop();
});

test('a scanned code pairs once and gives a new secret', async () => {
  const net = relay();
  let pc, phone, failed;
  const offer = S.offer('relay.test', (l) => { pc = l; }, net.open);
  S.accept(offer.code, (l) => { phone = l; }, (e) => { failed = e; }, net.open);
  await until(() => pc && phone);
  assert.deepEqual(pc, phone);
  assert.equal(offer.code.includes(pc.secret), false);
  S.accept('https://example.com', () => {}, (e) => { failed = e; }, net.open);
  assert.equal(failed, 'That is not a WiseSnack code.');
  offer.stop();
});

test('a message with the wrong key changes nothing, and unpairing reaches the other side', async () => {
  const net = relay(), link = newLink();
  const pc = device('pc', link, net, L.fresh()), phone = device('phone', link, net, L.fresh());
  await until(() => pc.on && phone.on && L.same(pc.state, phone.state)); await wait(50);
  const room = Object.values(net.rooms)[0], before = JSON.stringify(pc.state);
  room.pc.say(crypto.getRandomValues(new Uint8Array(200)).buffer);
  await wait(30);
  assert.equal(JSON.stringify(pc.state), before);
  phone.sync.forget();
  await until(() => pc.dropped);
  await wait(450);
  pc.sync.stop();
});

test('each device learns the name of the other', async () => {
  const net = relay(), link = newLink(), heard = {};
  const side = (role, name) => S.start({ link, role, name, open: net.open, get: () => L.fresh(), put() {}, status() {}, dropped() {}, named: (n) => { heard[role] = n; } });
  const pc = side('pc', 'MSI'), phone = side('phone', 'x'.repeat(60));
  await until(() => heard.pc && heard.phone);
  assert.deepEqual(heard, { phone: 'MSI', pc: 'x'.repeat(40) });
  pc.stop(); phone.stop();
});
