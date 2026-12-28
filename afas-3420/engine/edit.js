/* AFAS 3420 edit mode: Captain Russell changes any slide's text himself (the same way as the Storm Front brief and the
 * Financial Readiness deck). E or the pencil turns it on; click text, change it, Save. Changes are kept per slide in this
 * browser (localStorage d250-3420-edits-v1, by lesson) and put back every time a slide draws. Push to deck writes them to
 * the lesson's edits.json for every computer, in one commit, with the GitHub key from admin/vault.json (opened with the
 * cadre password from the tab's sign-in, or typed once and never saved). The file is public, plain JSON:
 * { "<slide id>": { "<original text>": "<new text>" } }. A null means "put the original back" until it is pushed.
 * Code organized with help from Claude (Anthropic), Dec 2026.
 */
(function (root) {
  'use strict';
  const KEY = 'd250-3420-edits-v1';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let D = null, ALL = {}, MINE = {}, SHARED = {}, on = false, target = null, busy = false, typed = '';
  try { ALL = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const save = () => { ALL[D.id] = MINE; if (!Object.keys(MINE).length) delete ALL[D.id]; try { localStorage.setItem(KEY, JSON.stringify(ALL)); } catch (e) {} };
  const count = () => Object.values(MINE).reduce((n, m) => n + Object.keys(m).length, 0);
  const forSlide = (k) => { const m = Object.assign({}, SHARED[k], MINE[k]); Object.keys(m).forEach((t) => { if (m[t] == null) delete m[t]; }); return m; };
  const merge = (base, add) => { const o = JSON.parse(JSON.stringify(base || {})); Object.entries(add).forEach(([k, m]) => { o[k] = o[k] || {}; Object.entries(m).forEach(([t, v]) => { if (v == null) delete o[k][t]; else o[k][t] = v; }); if (!Object.keys(o[k]).length) delete o[k]; }); return o; };
  const texts = () => { const L = D.stage.querySelector('.layer.on') || D.stage, w = document.createTreeWalker(L, NodeFilter.SHOW_TEXT), a = []; for (let n = w.nextNode(); n; n = w.nextNode()) if (n.data.trim()) a.push(n); return a; };
  const put = (n, v) => { n.data = n.data.match(/^\s*/)[0] + v + n.data.match(/\s*$/)[0]; };

  function apply(again) {
    if (!D || busy) return; busy = true;
    if (again) texts().forEach((n) => { if (n.__orig != null) { put(n, n.__orig); delete n.__orig; } });
    const m = forSlide(D.slideId());
    if (Object.keys(m).length) texts().forEach((n) => { const t = n.data.trim(); if (n.__orig == null && t in m) { n.__orig = t; put(n, m[t]); } });
    busy = false;
  }

  const css = document.createElement('style');
  css.textContent = `html.editing #stage { cursor: text; } html.editing #stage :is(h1,h2,h3,p,b,span,em,li,strong,small,text):hover { outline: 2px dashed #f1be48; outline-offset: 3px; }
    #afedit { position: fixed; left: 50%; bottom: 64px; transform: translateX(-50%); z-index: 90; width: min(760px, calc(100vw - 32px)); background: #12182a; color: #ececee; border: 2px solid #f1be48; border-radius: 16px; padding: 14px 16px; font: 600 15px/1.4 system-ui, sans-serif; box-shadow: 0 18px 50px rgba(0,0,0,.6); }
    #afedit .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; } #afedit .msg { flex: 1; min-width: 200px; color: #b2b3b8; } #afedit .msg b { color: #f1be48; }
    #afedit textarea, #afedit input { width: 100%; margin: 10px 0; padding: 10px 12px; border-radius: 10px; border: 1px solid #34343c; background: #0b0f1c; color: #fff; font: 600 18px/1.35 system-ui, sans-serif; } #afedit textarea { min-height: 74px; resize: vertical; }
    #afedit button { font: 700 14px system-ui, sans-serif; padding: 8px 14px; border-radius: 999px; border: 1px solid #34343c; background: #1f2538; } #afedit button.go { background: #1f7a52; border-color: #3fd69a; } #afedit button.gold { background: #f1be48; color: #16161a; }`;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'afedit'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Edit slide text');

  function idle(note) { target = null; const n = count();
    box.innerHTML = `<div class="row"><span class="msg"><b>Edit mode.</b> Click any text on the slide to change it. ${note || (n ? `${n} change${n === 1 ? '' : 's'} on this computer only.` : '')}</span>${n ? '<button type="button" class="go" data-e="push">Push to deck</button>' : ''}<button type="button" class="gold" data-e="done">Done</button></div>`; }
  function open(n) { const k = D.slideId(), orig = n.__orig != null ? n.__orig : n.data.trim(), now = forSlide(k)[orig]; target = { k, orig };
    box.innerHTML = `<div class="row"><span class="msg"><b>Slide ${D.num()}.</b> Change the text, then Save.</span></div><textarea aria-label="New text"></textarea><div class="row"><span class="msg">${now != null ? 'Original: ' + esc(orig) : ''}</span>${now != null ? '<button type="button" data-e="reset">Put the original back</button>' : ''}<button type="button" data-e="cancel">Cancel</button><button type="button" class="go" data-e="save">Save</button></div>`;
    const t = box.querySelector('textarea'); t.value = now != null ? now : orig; t.focus(); t.select(); }
  // the text under the pointer, or the nearest within 24 px; hidden parts are skipped
  function at(e) { const r = document.createRange(); let best = null, near = null, nd = 24;
    texts().forEach((n) => { const p = n.parentElement; if (p.checkVisibility && !p.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return; r.selectNodeContents(n);
      for (const b of r.getClientRects()) { const d = Math.hypot(Math.max(b.left - e.clientX, 0, e.clientX - b.right), Math.max(b.top - e.clientY, 0, e.clientY - b.bottom)); if (!d) best = n; else if (d < nd) { nd = d; near = n; } } });
    return best || near; }
  function set(k, orig, v) { const m = MINE[k] = MINE[k] || {}, shared = SHARED[k] && orig in SHARED[k]; if (!v || v === orig) { if (shared) m[orig] = null; else delete m[orig]; } else m[orig] = v; if (!Object.keys(m).length) delete MINE[k]; save(); apply(true); }

  const ub = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function unseal(pw, v) { const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: ub(v.salt), iterations: v.iter || 310000, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub(v.iv) }, k, ub(v.data)))); }
  async function push() {
    const pw = typed || sessionStorage.getItem('d250-admin-pass') || sessionStorage.getItem('d250-cadre-pass'); typed = '';
    if (!pw) return ask('It opens the GitHub key once and is never saved.');
    idle('Pushing…');
    let cfg; try { cfg = await unseal(pw, await (await fetch('../../admin/vault.json', { cache: 'no-store' })).json()); } catch (e) { return ask('That isn\'t the cadre password.'); }
    try {
      if (!root.D250GitHub) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../../admin/github.js'; s.onload = ok; s.onerror = () => no(new Error('Couldn\'t load the GitHub helper.')); document.head.appendChild(s); });
      const gh = root.D250GitHub(cfg), path = `afas-3420/${D.id}/edits.json`, f = await gh.readText(path), n = count();
      const next = merge(f ? JSON.parse(f.text) : {}, MINE);   // the latest shared edits, in case another computer pushed
      await gh.commit(`${D.name}: ${n} slide text edit${n === 1 ? '' : 's'} from the deck`, [{ path, text: JSON.stringify(next, null, 1) + '\n' }]);
      SHARED = next; MINE = {}; save(); apply(true); idle(`Pushed ${n} change${n === 1 ? '' : 's'}. Every computer gets them in about a minute.`);
    } catch (e) { idle('Not pushed: ' + esc(e.message)); }
  }
  function ask(msg) { box.innerHTML = `<div class="row"><span class="msg"><b>Cadre password.</b> ${esc(msg)}</span></div><input type="password" aria-label="Cadre password" autocomplete="current-password"><div class="row"><span class="msg"></span><button type="button" data-e="cancel">Cancel</button><button type="button" class="go" data-e="pw">Push</button></div>`; box.querySelector('input').focus(); }
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); if (!b) return; const a = b.dataset.e;
    if (a === 'done') toggle(); else if (a === 'cancel') idle(); else if (a === 'push') push(); else if (a === 'pw') { typed = box.querySelector('input').value; push(); }
    else if (a === 'save') { set(target.k, target.orig, box.querySelector('textarea').value.replace(/\s+/g, ' ').trim()); idle('Saved.'); } else if (a === 'reset') { set(target.k, target.orig, ''); idle('Put back.'); } });
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') idle(); else if (e.key === 'Enter' && !e.shiftKey) { const s = box.querySelector('[data-e=save],[data-e=pw]'); if (s) { e.preventDefault(); s.click(); } } });
  function toggle() { on = !on; document.documentElement.classList.toggle('editing', on); const p = document.querySelector('[data-act=edit]'); if (p) p.classList.toggle('on', on); box.hidden = !on; if (on) idle(); }
  function start(deck) {
    D = deck; MINE = ALL[D.id] || {}; document.body.appendChild(box);
    D.stage.addEventListener('click', (e) => { if (!on) return; e.preventDefault(); e.stopPropagation(); const n = at(e); if (n) open(n); }, true);
    new MutationObserver(() => apply()).observe(D.stage, { subtree: true, childList: true, characterData: true });
    fetch('edits.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).then((o) => { SHARED = o || {}; apply(true); }, () => {});
    apply();
  }
  root.AFASEdit = { start, apply, toggle };
})(this);
