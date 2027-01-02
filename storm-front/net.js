/* Storm Front net.js: the live room between the White Cell laptop (host) and each seat's device, copied
 * from the Financial Readiness deck (financial-readiness/live/net.js, with its reliability fixes) with its own
 * PeerJS prefix. The White Cell laptop opens a PeerJS room; every seat connects straight to it over WebRTC.
 * No server of our own: the free PeerJS broker only introduces the two ends. Add ?local=1 to the host and
 * seat pages (same browser, separate tabs) to use a BroadcastChannel instead, for testing without internet.
 *
 * SFNet.host(code, {onMsg(cid, msg), onOpen(), onStatus(s)})  -> {send(cid, msg), all(msg), status}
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
  function post(c, head, m) {
    try {
      const s = JSON.stringify(m);
      if (enc.encode(s).length < MAX) return void c.send(Object.assign({}, head, { m }));
      const id = ++partId, n = Math.ceil(s.length / PART);
      for (let i = 0; i < n; i++) c.send(Object.assign({}, head, { p: { id, i, n, s: s.slice(i * PART, (i + 1) * PART) } }));
    } catch (e) {}
  }
  /* puts the parts of one link back together; returns the whole message once the last part is in */
  function joiner() {
    let id = null, got = [], left = 0;
    return (d) => {
      if (d.m) return d.m;
      const q = d.p; if (!q || !(q.n > 0 && q.n < 4000) || !(q.i >= 0 && q.i < q.n)) return null;
      if (id !== q.id) { id = q.id; got = []; left = q.n; }
      if (got[q.i] == null) { got[q.i] = q.s; left--; }
      if (left) return null;
      const txt = got.join(''); id = null; got = [];
      try { return JSON.parse(txt); } catch (e) { return null; }
    };
  }

  function host(code, h) {
    const api = { status: 'connecting', conns: {} };
    const st = (s) => { api.status = s; h.onStatus && h.onStatus(s); };
    if (local()) {
      const bc = new BroadcastChannel('sf-room-' + code);
      bc.onmessage = (e) => { const d = e.data; if (d && d.to === 'host' && d.cid) h.onMsg(d.cid, d.m); };
      api.send = (cid, m) => bc.postMessage({ to: cid, m });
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
        const whole = joiner();
        conn.on('data', (d) => { if (!d || !d.cid) return; api.conns[d.cid] = conn; const m = whole(d); if (m) h.onMsg(String(d.cid).slice(0, 40), m); });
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
    api.send = (cid, m) => { const c = api.conns[cid]; if (c && c.open) post(c, {}, m); };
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
      const whole = joiner();
      wait = setTimeout(() => { if (c === conn && !c.open) { fresh(); retry(500); } }, 12000);
      c.on('open', () => { if (c !== conn) return; clearTimeout(wait); lastRx = Date.now(); st('live'); h.onOpen && h.onOpen(); });
      c.on('data', (d) => {
        if (c !== conn) return; lastRx = Date.now(); if (!d) return;
        const m = whole(d); if (m) h.onMsg(m);
      });
      c.on('close', () => { if (c === conn) retry(2000); });
      c.on('error', () => { if (c === conn) { fresh(); retry(2000); } });
    };
    const ping = () => { if (conn && conn.open) try { conn.send({ cid, m: { t: 'hi' } }); } catch (e) {} };
    setInterval(() => { if (!conn || !conn.open) return; if (Date.now() - lastRx > 25000) { fresh(); retry(200); } else ping(); }, 10000);
    const back = () => { if (document.visibilityState === 'hidden') return; if (conn && conn.open) ping(); else { fresh(); retry(100); } };
    document.addEventListener('visibilitychange', back);
    root.addEventListener('online', back);
    root.addEventListener('pageshow', (e) => { if (e.persisted) back(); });
    connect();
    api.send = (m) => { if (conn && conn.open) post(conn, { cid }, m); };
    return api;
  }
  root.SFNet = { host, join, local };
})(this);
