/* Cyberwarfare lock (Captain Russell, 30 Nov 2026: locked behind the cadre password, like Financial Readiness).
   deck.lock.json holds the deck, sealed with the admin password (= cadre password) by
   tools/cyber-lock.mjs (PBKDF2-SHA256 310k + AES-256-GCM). This page opens it with a password this tab already
   has (the hub sign-in as cadre, or an earlier unlock), or asks for it, then runs the deck.
   The password is never in the repo. */
(function () {
  'use strict';
  const KEYS = ['d250-cy-pass', 'd250-admin-pass', 'd250-cadre-pass'];
  const ss = { get: (k) => { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  let pack = null;
  async function open(pw) {
    if (!pw || !pack) return null;
    try {
      const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(pack.salt), iterations: pack.iter || 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(pack.iv) }, key, b64(pack.data)));
    } catch (e) { return null; }
  }
  function run(code) {
    const s = document.createElement('script');
    s.src = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    document.body.appendChild(s);
  }
  function box() {
    const solo = /[?&]solo=/.test(location.search);
    const d = document.createElement('div');
    d.id = 'lockbox';
    d.innerHTML = `<div class="panel">
        <img src="../../shared/card-art/cyberwarfare.webp" alt="" width="72" height="72">
        <h2>Cyberwarfare</h2>
        <p>${solo ? 'This slide opens on the presenter\'s screen. Use the phone view.' : 'Cadre only. Sign in with your name and your 4 digit PIN to present it.'}</p>
        ${solo ? '' : '<div class="pfg"></div>'}
        <a href="../../activities/">Back to Class Activities</a></div>`;
    document.body.appendChild(d);
    const g = d.querySelector('.pfg');
    // Since 10 Dec 2026 (Captain Russell) the name and PIN sign-in opens it; the page reloads signed in
    if (g && window.D250Profile) D250Profile.gate(g, { need: 'cadre' });
  }
  (async function () {
    if (window.D250SignIn) { D250SignIn.root = '../../'; try { await D250SignIn.resume(); } catch (e) {} }
    try { pack = await fetch('deck.lock.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)); } catch (e) { pack = null; }
    for (const k of KEYS) { const code = await open(ss.get(k)); if (code) { if (k !== 'd250-cy-pass') ss.set('d250-cy-pass', ss.get(k)); run(code); return; } }
    box();
  })();
})();
