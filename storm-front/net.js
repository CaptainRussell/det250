/* Storm Front net.js: the live room between the White Cell laptop (host) and each seat's device, copied
 * from the Financial Readiness deck (financial-readiness/live/net.js, with its reliability fixes) with its own
 * PeerJS prefix. The White Cell laptop opens a PeerJS room; every seat connects straight to it over WebRTC.
 * No server of our own: the free PeerJS broker only introduces the two ends. Add ?local=1 to the host and
 * seat pages (same browser, separate tabs) to use a BroadcastChannel instead, for testing without internet.
 *
 * SFNet.host(code, {onMsg(cid, msg), onOpen(), onStatus(s)})  -> {send(cid, msg, more), all(msg), status}
 *   more: the part several seats get the same copy of; the seat gets msg and more as one message
 * SFNet.join(code, cid, {onMsg(msg), onOpen(), onStatus(s)})   -> {send(msg)}
 * status: 'connecting', 'live', 'error', 'reconnecting', and on a host 'taken' (another laptop has this room open)
 */
(function (root) {
  'use strict';
  const PREFIX = 'd250-stormfront-';
  const local = () => /[?&]local=1/.test(location.search) || !root.Peer;

  /* PeerJS's JSON channel refuses any message of 16,300 bytes or more: it drops it with only an error event, so the
     big states (a late day, the after action review, a White Cell screen's whole match) never arrived (Captain
     Russell, 24 Dec 2026: a seat stuck on day 10 after the match ended). So a message over 12,000 bytes goes in
     parts of 5,000 characters, which stay under the limit even when every quote is escaped or every letter takes 3 bytes. */
  const MAX = 12000, PART = 5000, enc = new TextEncoder();
  let partId = 0;
  function parts(c, head, s, size, x) {
    const id = ++partId, n = Math.ceil(s.length / size);
    for (let i = 0; i < n; i++) c.send(Object.assign({}, head, { p: Object.assign({ id, i, n, s: s.slice(i * size, (i + 1) * size) }, x) }));
  }

  /* One laptop may feed 60 seats over the same Wi-Fi (desk/), so a big message goes zipped, about a quarter of the size
     (2 Jan 2027). The part a side's six seats share is zipped once for all of them, and each seat's own part goes beside it.
     Zipping and unzipping take a moment, so both ends keep a link's messages in line behind one that isn't ready yet.
     Each page tries it on itself first (`can`), and a seat says it's able with z on what it sends; any other browser gets
     plain parts, as before. */
  let can = false;
  const ZPART = 10000, links = new WeakMap(), shared = new WeakMap();
  const through = (t, data) => { const w = t.writable.getWriter(); w.write(data).catch(() => {}); w.close().catch(() => {}); return new Response(t.readable); };
  async function zip(s) {
    const u = new Uint8Array(await through(new CompressionStream('deflate'), enc.encode(s)).arrayBuffer());
    let b = ''; for (let i = 0; i < u.length; i += 8192) b += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return btoa(b);
  }
  const unzip = async (b) => JSON.parse(await through(new DecompressionStream('deflate'), Uint8Array.from(atob(b), (x) => x.charCodeAt(0))).text());
  if (root.CompressionStream && root.DecompressionStream) zip('{"ok":1}').then(unzip).then((x) => { can = x.ok === 1; }).catch(() => {});
  function link(c) { if (!links.has(c)) links.set(c, { z: false, n: 0, line: Promise.resolve() }); return links.get(c); }
  /* the text is taken now: the match may have moved on by the time it goes out */
  function textOf(more) { if (!shared.has(more)) shared.set(more, { s: JSON.stringify(more) }); return shared.get(more); }
  function post(c, head, m, more) {
    const L = link(c), all = more && textOf(more), own = JSON.stringify(m), s = all ? own.slice(0, -1) + ',' + all.s.slice(1) : own;
    const big = enc.encode(s).length >= MAX, zips = big && L.z && can;
    const plain = () => { if (big) parts(c, head, s, PART); else c.send(Object.assign({}, head, { m: JSON.parse(s) })); };
    if (!zips && !L.n) { try { plain(); } catch (e) {} return; }
    const ready = !zips ? null : !all ? zip(s).catch(() => null) : all.z || (all.z = zip(all.s).catch(() => null)); L.n++;
    L.line = L.line.then(() => ready).then((b) => { if (b) parts(c, head, b, ZPART, all ? { z: 1, own } : { z: 1 }); else plain(); }).catch(() => {}).then(() => { L.n--; });
  }
  /* puts the parts of one link back together and hands on each whole message, in the order they came; bad() if one won't unzip */
  function joiner(give, bad) {
    let id = null, got = [], left = 0, n = 0, line = Promise.resolve();
    const pass = (m, d) => {   /* m is the message, or the promise of one still being unzipped */
      if (!m) return;
      if (!m.then && !n) return give(m, d);
      const ready = Promise.resolve(m).catch(() => null); n++;
      line = line.then(() => ready).then((x) => { if (x) give(x, d); }).catch((e) => { setTimeout(() => { throw e; }); }).then(() => { n--; });
    };
    return (d) => {
      if (d.m) return pass(d.m, d);
      const q = d.p; if (!q || !(q.n > 0 && q.n < 4000) || !(q.i >= 0 && q.i < q.n)) return;
      if (id !== q.id) { id = q.id; got = []; left = q.n; }
      if (got[q.i] == null) { got[q.i] = q.s; left--; }
      if (left) return;
      const txt = got.join(''); id = null; got = [];
      if (q.z) return pass(unzip(txt).then((x) => (q.own ? Object.assign(JSON.parse(q.own), x) : x)).catch(() => { if (bad) bad(); return null; }), d);
      let m = null; try { m = JSON.parse(txt); } catch (e) {}
      pass(m, d);
    };
  }

  function host(code, h) {
    const api = { status: 'connecting', conns: {} };
    const st = (s) => { api.status = s; h.onStatus && h.onStatus(s); };
    if (local()) {
      const bc = new BroadcastChannel('sf-room-' + code);
      bc.onmessage = (e) => { const d = e.data; if (d && d.to === 'host' && d.cid) h.onMsg(d.cid, d.m); };
      api.send = (cid, m, more) => bc.postMessage({ to: cid, m: more ? Object.assign({}, m, more) : m });
      api.all = (m) => bc.postMessage({ to: '*', m });
      setTimeout(() => st('live'), 0);
      return api;
    }
    /* The room server only introduces a seat to this laptop; after that they talk directly. So when the server drops out in the
       middle of a match (2 Jan 2027: every seat used to lose the game until it came back) the links stay up and only new people
       have to wait. The same peer goes back to the server, which keeps the room code; one that never got through starts over. */
    let peer, timer = 0, opened = false, tries = 0, why = '';
    const linked = () => Object.keys(api.conns).some((k) => api.conns[k] && api.conns[k].open);
    const again = (s) => {
      st(s); clearTimeout(timer);
      timer = setTimeout(() => {
        if (opened && !peer.destroyed && (linked() || tries++ < 3)) { try { peer.reconnect(); } catch (e) {} }
        else { const old = peer; peer = null; try { old.destroy(); } catch (e) {} start(); }
      }, 3000);
    };
    const start = () => {
      st('connecting'); opened = false; tries = 0;
      const p = peer = new root.Peer(PREFIX + code.toLowerCase(), { debug: 0 });
      p.on('open', () => { if (p !== peer) return; clearTimeout(timer); opened = true; tries = 0; why = ''; st('live'); h.onOpen && h.onOpen(); });
      p.on('connection', (conn) => {
        const whole = joiner((m, d) => h.onMsg(String(d.cid).slice(0, 40), m));
        conn.on('data', (d) => { if (!d || !d.cid) return; api.conns[d.cid] = conn; if (d.z != null) link(conn).z = !!d.z; whole(d); });
        conn.on('close', () => { for (const k in api.conns) if (api.conns[k] === conn) delete api.conns[k]; });
      });
      p.on('disconnected', () => { if (p === peer) again(why || 'reconnecting'); });
      p.on('error', (e) => {
        if (p !== peer) return;
        why = e.type === 'unavailable-id' ? 'taken' : '';
        if (why) again(why);
        else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) again('error');
      });
    };
    start();
    api.send = (cid, m, more) => { const c = api.conns[cid]; if (c && c.open) post(c, {}, m, more); };
    api.all = (m) => { for (const k in api.conns) api.send(k, m); };
    return api;
  }

  function join(code, cid, h) {
    const api = {};
    const st = (s) => h.onStatus && h.onStatus(s);
    if (local()) {
      const bc = new BroadcastChannel('sf-room-' + code);
      /* local test mode (21 Dec 2026): 'live' only once the host answers, and a host that goes quiet for 25 s
         reads as lost, the same as over PeerJS */
      let heard = 0;
      bc.onmessage = (e) => { const d = e.data; if (d && (d.to === cid || d.to === '*') && d.m) { if (!heard || Date.now() - heard > 25000) st('live'); heard = Date.now(); h.onMsg(d.m); } };
      api.send = (m) => bc.postMessage({ to: 'host', cid, m });
      setTimeout(() => h.onOpen && h.onOpen(), 0);
      setInterval(() => { api.send({ t: 'hi' }); if (heard && Date.now() - heard > 25000) st('reconnecting'); }, 10000);
      return api;
    }
    // Reliability (Captain Russell, 29 Nov 2026): a connect that never opens is retried after 12 s,
    // a silent link (no reply for 25 s) is rebuilt, and a phone coming back from sleep, a locked screen
    // or a network switch reconnects at once. The host answers every message, so pings get replies.
    let peer = null, conn = null, timer = 0, wait = 0, lastRx = 0;
    const fresh = () => { try { if (conn) conn.close(); } catch (e) {} conn = null; try { if (peer) peer.destroy(); } catch (e) {} peer = null; };
    const retry = (ms) => { clearTimeout(timer); clearTimeout(wait); st('reconnecting'); timer = setTimeout(connect, ms); };
    const connect = () => {
      clearTimeout(timer); clearTimeout(wait);
      st('connecting');
      if (!peer || peer.destroyed) {
        peer = new root.Peer({ debug: 0 });
        peer.on('open', open);
        /* losing the room server doesn't matter while the link to the host is up (2 Jan 2027) */
        peer.on('error', (e) => { if (conn && conn.open) return; st('error'); if (!e || e.type !== 'peer-unavailable') fresh(); retry(3000); });
        peer.on('disconnected', () => { if (conn && conn.open) return; try { peer.reconnect(); } catch (e) {} });
      } else if (peer.open) open();
      else { fresh(); connect(); }
    };
    const open = () => {
      try { if (conn) conn.close(); } catch (e) {}
      const c = conn = peer.connect(PREFIX + code.toLowerCase(), { reliable: true, serialization: 'json' });
      const whole = joiner((m) => { if (c === conn) h.onMsg(m); }, () => { can = false; ping(); });
      wait = setTimeout(() => { if (c === conn && !c.open) { fresh(); retry(500); } }, 12000);
      c.on('open', () => { if (c !== conn) return; clearTimeout(wait); lastRx = Date.now(); st('live'); h.onOpen && h.onOpen(); });
      c.on('data', (d) => {
        if (c !== conn) return; lastRx = Date.now(); if (d) whole(d);
      });
      c.on('close', () => { if (c === conn) retry(2000); });
      c.on('error', () => { if (c === conn) { fresh(); retry(2000); } });
    };
    const ping = () => { if (conn && conn.open) try { conn.send({ cid, z: can ? 1 : 0, m: { t: 'hi' } }); } catch (e) {} };
    setInterval(() => { if (!conn || !conn.open) return; if (Date.now() - lastRx > 25000) { fresh(); retry(200); } else ping(); }, 10000);
    const back = () => { if (document.visibilityState === 'hidden') return; if (conn && conn.open) ping(); else { fresh(); retry(100); } };
    document.addEventListener('visibilitychange', back);
    root.addEventListener('online', back);
    root.addEventListener('pageshow', (e) => { if (e.persisted) back(); });
    connect();
    api.send = (m) => { if (conn && conn.open) post(conn, { cid, z: can ? 1 : 0 }, m); };
    return api;
  }
  root.SFNet = { host, join, local };
})(this);
