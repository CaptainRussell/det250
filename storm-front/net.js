/* Storm Front net.js: the live room between the White Cell laptop (host) and each seat's device, copied
 * from the Financial Readiness deck (financial-readiness/live/net.js, with its reliability fixes) with its own
 * PeerJS prefix. The White Cell laptop opens a PeerJS room; every seat connects straight to it over WebRTC.
 * No server of our own: the free PeerJS broker only introduces the two ends. Add ?local=1 to the host and
 * seat pages (same browser, separate tabs) to use a BroadcastChannel instead, for testing without internet.
 *
 * SFNet.host(code, {onMsg(cid, msg), onOpen(), onStatus(s)})  -> {send(cid, msg), all(msg), status}
 * SFNet.join(code, cid, {onMsg(msg), onOpen(), onStatus(s)})   -> {send(msg)}
 * status: 'connecting', 'live', 'error', 'reconnecting'
 */
(function (root) {
  'use strict';
  const PREFIX = 'd250-stormfront-';
  const local = () => /[?&]local=1/.test(location.search) || !root.Peer;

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
    let peer;
    const start = () => {
      st('connecting');
      peer = new root.Peer(PREFIX + code.toLowerCase(), { debug: 0 });
      peer.on('open', () => { st('live'); h.onOpen && h.onOpen(); });
      peer.on('connection', (conn) => {
        conn.on('data', (d) => { if (d && d.cid) { api.conns[d.cid] = conn; h.onMsg(String(d.cid).slice(0, 40), d.m); } });
        conn.on('close', () => { for (const k in api.conns) if (api.conns[k] === conn) delete api.conns[k]; });
      });
      peer.on('disconnected', () => { st('reconnecting'); try { peer.reconnect(); } catch (e) {} });
      peer.on('error', (e) => {
        if (e.type === 'unavailable-id') { st('reconnecting'); try { peer.destroy(); } catch (x) {} setTimeout(start, 4000); }
        else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { st('error'); try { peer.destroy(); } catch (x) {} setTimeout(start, 4000); }
      });
    };
    start();
    /* a big message (a White Cell screen's whole match, an after action review) goes in 48 KB parts, since a
       WebRTC data channel message tops out near 256 KB (21 Dec 2026) */
    let partId = 0;
    api.send = (cid, m) => {
      const c = api.conns[cid]; if (!c || !c.open) return;
      try {
        const s = JSON.stringify(m);
        if (s.length < 48000) return c.send({ m });
        const id = ++partId, n = Math.ceil(s.length / 48000);
        for (let i = 0; i < n; i++) c.send({ p: { id, i, n, s: s.slice(i * 48000, (i + 1) * 48000) } });
      } catch (e) {}
    };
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
    let peer = null, conn = null, timer = 0, wait = 0, lastRx = 0, parts = {};
    const fresh = () => { try { if (conn) conn.close(); } catch (e) {} conn = null; try { if (peer) peer.destroy(); } catch (e) {} peer = null; };
    const retry = (ms) => { clearTimeout(timer); clearTimeout(wait); st('reconnecting'); timer = setTimeout(connect, ms); };
    const connect = () => {
      clearTimeout(timer); clearTimeout(wait);
      st('connecting');
      if (!peer || peer.destroyed) {
        peer = new root.Peer({ debug: 0 });
        peer.on('open', open);
        peer.on('error', (e) => { st('error'); if (!e || e.type !== 'peer-unavailable') fresh(); retry(3000); });
        peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      } else if (peer.open) open();
      else { fresh(); connect(); }
    };
    const open = () => {
      try { if (conn) conn.close(); } catch (e) {}
      const c = conn = peer.connect(PREFIX + code.toLowerCase(), { reliable: true, serialization: 'json' });
      wait = setTimeout(() => { if (c === conn && !c.open) { fresh(); retry(500); } }, 12000);
      c.on('open', () => { if (c !== conn) return; clearTimeout(wait); lastRx = Date.now(); st('live'); h.onOpen && h.onOpen(); });
      c.on('data', (d) => {
        if (c !== conn) return; lastRx = Date.now(); if (!d) return;
        if (d.m) return h.onMsg(d.m);
        if (d.p && d.p.n > 0 && d.p.n < 400) { const q = d.p; if (!parts[q.id]) parts = { [q.id]: [] }; parts[q.id][q.i] = q.s;
          if (parts[q.id].filter((x) => x != null).length === q.n) { const txt = parts[q.id].join(''); parts = {}; try { h.onMsg(JSON.parse(txt)); } catch (e) {} } }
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
    api.send = (m) => { if (conn && conn.open) try { conn.send({ cid, m }); } catch (e) {} };
    return api;
  }
  root.SFNet = { host, join, local };
})(this);
