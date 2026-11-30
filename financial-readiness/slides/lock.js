/* Financial Readiness lock. Sealed with the CADET password since 30 Nov 2026 (Captain Russell: cadets can open the
   lesson after class; it was cadre-only before so cadets couldn't pre-watch it). The cadre password opens it too:
   it stands for the cadet password through D250SignIn.docsPass (locks.docs in admin/vault.json).
   deck.lock.json  : the deck and the chapter 1, 2 and 4 scenes, sealed with the cadet password.
   shots.lock.json : les-shot.js (the real LES picture and the TEB form strips, which are CUI), sealed with the
                     cadre (= admin) password, so only a cadre tab gets them; the deck runs without them.
   Both are written by tools/fr-lock.mjs (PBKDF2-SHA256 310k + AES-256-GCM). The passwords are never in the repo. */
(function () {
  'use strict';
  const ss = { get: (k) => { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  let pack = null, shots = null;
  async function open(pw, p) {
    if (!pw || !p) return null;
    try {
      const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(p.salt), iterations: p.iter || 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(p.iv) }, key, b64(p.data)));
    } catch (e) { return null; }
  }
  const getJson = (u) => fetch(u, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  // the cadet password a password stands for: itself, or (for the cadre password) the one saved in the admin vault
  async function cadetFor(pw) {
    if (!pw) return '';
    if (await open(pw, pack)) return pw;
    if (window.D250SignIn) { try { const c = await D250SignIn.docsPass(pw); if (c && await open(c, pack)) return c; } catch (e) {} }
    return '';
  }
  async function start(cadetPw, cadrePw) {
    const code = await open(cadetPw, pack); if (!code) return false;
    ss.set('d250-fr-pass', cadetPw);
    let extra = '';
    for (const pw of [cadrePw, ss.get('d250-admin-pass'), ss.get('d250-cadre-pass')]) { const t = await open(pw, shots); if (t) { extra = t + '\n'; break; } }
    const s = document.createElement('script');
    s.src = URL.createObjectURL(new Blob([extra + code], { type: 'text/javascript' }));
    document.body.appendChild(s);
    return true;
  }
  function box() {
    const solo = /[?&]solo=/.test(location.search);
    const d = document.createElement('div');
    d.id = 'lockbox';
    d.innerHTML = `<form class="panel" autocomplete="off">
        <img src="../../shared/card-art/financial-readiness.webp" alt="" width="72" height="72">
        <h2>Financial Readiness</h2>
        <p>${solo ? 'This slide opens on the presenter\'s screen. Use the phone view.' : 'Enter the cadet password to open this lesson.'}</p>
        ${solo ? '' : `<label for="lockpw">Password</label><input id="lockpw" type="password" autocomplete="current-password" required>
        <button type="submit">Unlock</button><p class="err" role="alert" hidden>That password doesn't open this lesson.</p>`}
        <a href="../../activities/">Back to Class Activities</a></form>`;
    document.body.appendChild(d);
    const f = d.querySelector('form'), inp = d.querySelector('#lockpw'), err = d.querySelector('.err');
    if (!inp) return;
    inp.focus();
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pw = inp.value, btn = f.querySelector('button[type=submit]');
      btn.disabled = true; btn.textContent = 'Checking...'; err.hidden = true;
      const c = await cadetFor(pw);
      btn.disabled = false; btn.textContent = 'Unlock';
      if (!c) { err.hidden = false; inp.select(); return; }
      if (window.D250SignIn) { try { await D250SignIn.adopt(pw); } catch (e2) {} }
      d.remove(); await start(c, pw);
    });
  }
  (async function () {
    if (window.D250SignIn) { D250SignIn.root = '../../'; try { await D250SignIn.resume(); } catch (e) {} }
    [pack, shots] = await Promise.all([getJson('deck.lock.json'), getJson('shots.lock.json')]);
    for (const k of ['d250-fr-pass', 'd250-docs-pass', 'd250-admin-pass', 'd250-cadre-pass']) { const c = await cadetFor(ss.get(k)); if (c && await start(c)) return; }
    box();
  })();
})();
