/* Storm HQ live class games: the phone's "who are you?" step (Captain Russell, 10 Dec 2026).
   Signed in to Storm HQ: the phone joins as you right away (your face and name, nothing to tap).
   Not signed in: the name and PIN sign-in comes first, and Continue as guest opens the arcade
   picker (Practicum Adventure's 20 character icons, shared/arcade.js) with a box for your name.

   Used by financial-readiness/join, cyberwarfare/join and afas-3420/join. Needs shared/profile.js (D250Profile),
   shared/arcade.js and the game's chars.js (FRChars, CYChars or AFASChars).

     const who = D250Join.make({chars, send, title})
     who.render(app, S)   draws or updates the step in app for the room state S (S.taken = ids in use).
                          Safe to call on every state update: the sign-in form and the name box are
                          never rebuilt while they are on screen. */
(function (root) {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function css() {
    if (document.getElementById('d250-join-css')) return;
    const s = document.createElement('style'); s.id = 'd250-join-css';
    s.textContent = `
:root{--d250-go:#2f9e44;--d250-on-go:#fff;--d250-soft:var(--soft,#b3bfd4);--d250-ink:var(--ink,#f4efe3);--d250-page:var(--bg,#0a1428);--d250-surface:var(--panel,#0f1e3a);--d250-surface-2:var(--panel2,#152a4d);--d250-line:var(--line,#2b4370);--d250-line-strong:#3d5a8f;--d250-gold:#f1be48;--d250-pick:#f1be48}
.jw .jcard{background:var(--panel,#0f1e3a);border:2px solid var(--line,#2b4370);border-radius:18px;padding:16px}
.jw .jor{display:flex;align-items:center;gap:12px;margin:18px 0 12px;color:var(--faint,#7083a6);font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}
.jw .jor::before,.jw .jor::after{content:"";flex:1;height:1px;background:var(--line,#2b4370)}
.jw .jguest{width:100%;border:2px solid var(--line,#2b4370);background:transparent;color:var(--ink,#f4efe3);border-radius:14px;padding:13px;font-weight:800;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px}
.jw .jguest:hover{border-color:var(--gold,#c9a24a)}
.jw .jguest img{width:28px;height:28px;border-radius:6px;image-rendering:pixelated}
.jw .jme{display:flex;align-items:center;gap:14px}
.jw .jme img{width:72px;height:72px;border-radius:12px;object-fit:cover;background:var(--panel2,#152a4d)}
.jw .jme b{display:block;font-size:19px}
.jw .jme span{color:var(--soft,#b3bfd4);font-weight:600}
.jw .jlinks{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:14px}
.jw .jlink{background:none;border:0;padding:4px 2px;color:var(--soft,#b3bfd4);font-weight:700;font-size:14px;text-decoration:underline;cursor:pointer}
.jw .arc-h{font:800 13px/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.22em;color:var(--gold,#c9a24a);text-align:center;margin:4px 0 12px;text-shadow:0 0 12px rgba(241,190,72,.35)}
.jw .arc{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:12px}
.jw .arc button{position:relative;aspect-ratio:1;border:2px solid var(--line,#2b4370);background:var(--panel,#0f1e3a);border-radius:12px;padding:5px;cursor:pointer}
.jw .arc button img{width:100%;height:100%;display:block;border-radius:6px;image-rendering:pixelated;image-rendering:crisp-edges}
.jw .arc button.on{border-color:var(--gold,#c9a24a);box-shadow:0 0 0 3px rgba(241,190,72,.35)}
.jw .arc button:disabled{opacity:.28;cursor:default}
.jw .arc button i{position:absolute;left:4px;top:3px;font:800 10px ui-monospace,Menlo,monospace;font-style:normal;color:#fff;text-shadow:0 1px 2px #000}
@media (min-width:560px){.jw .arc{grid-template-columns:repeat(10,1fr)}}
.jw .jwait{text-align:center;color:var(--soft,#b3bfd4);margin:10px 0 0}`;
    document.head.appendChild(s);
  }
  function make(opt) {
    const C = opt.chars, P = () => root.D250Profile;
    // mode: '' (signed in: join as yourself; not signed in: the sign-in form), 'guest'
    let mode = '', guest = null, gname = '', sentFor = '', sentAt = 0, drawn = '';
    const prof = () => { const p = P() && P().get(); return p && C.get(p.key) ? p : null; };
    function render(app, S) {
      css();
      const taken = new Set(S.taken || []), p = prof();
      if (p && mode !== 'guest') return asMe(app, p, taken);
      if (mode === 'guest') return asGuest(app, taken);
      return signIn(app);
    }
    function wrap(app, key, html) {
      if (drawn === key && app.querySelector('.jw')) return false;
      app.innerHTML = `<div class="jw">${html}</div>`; drawn = key; return true;
    }
    function asMe(app, p, taken) {
      const c = C.get(p.key), busy = taken.has(p.key);
      if (!busy && sentFor !== p.key) { sentFor = p.key; sentAt = Date.now(); opt.send({ t: 'pick', team: [p.key], names: [''] }); setTimeout(() => { if (drawn.startsWith('me')) { drawn = ''; opt.redraw(); } }, 5000); }
      const stuck = !busy && Date.now() - sentAt > 4800;
      wrap(app, 'me:' + p.key + ':' + busy + ':' + stuck, `<h1>${busy ? 'You\'re already playing' : 'Joining as you'}</h1>
        <div class="jcard"><div class="jme"><img src="${esc(C.src(p.key))}" alt=""><div><b>${esc(c.name)}</b><span>${busy ? 'This room already has you on another phone or tab. Play there, or join here as a guest.' : stuck ? 'The room hasn\'t answered yet.' : 'Signed in to Storm HQ, so you\'re in. Watch the screen.'}</span></div></div>
        ${stuck ? '<button class="big-btn" type="button" data-x="again" style="margin-top:14px">Try again</button>' : ''}</div>
        <div class="jlinks"><button class="jlink" type="button" data-x="out">Not you? Sign out</button><button class="jlink" type="button" data-x="guest">Play as a guest</button></div>`);
      app.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => {
        const x = b.dataset.x;
        if (x === 'again') { sentFor = ''; drawn = ''; opt.redraw(); }
        if (x === 'out') { P().signOut(); sentFor = ''; mode = ''; drawn = ''; opt.redraw(); }
        if (x === 'guest') { mode = 'guest'; drawn = ''; opt.redraw(); }
      }; });
    }
    function signIn(app) {
      if (!P()) { mode = 'guest'; return opt.redraw(); }
      if (!wrap(app, 'in', `<h1>Who are you?</h1><p>Sign in to Storm HQ and you play as yourself, with your own face and name.</p>
        <div class="jcard" id="jSign"></div><div class="jor">or</div>
        <button class="jguest" type="button" data-x="guest"><img src="${esc(root.D250Arcade ? root.D250Arcade.draw(13) : '')}" alt="">Continue as guest</button>`)) return;
      P().mount(app.querySelector('#jSign'), { onDone() { drawn = ''; setTimeout(opt.redraw, 250); } });
      app.querySelector('[data-x=guest]').onclick = () => { mode = 'guest'; drawn = ''; opt.redraw(); };
    }
    function asGuest(app, taken) {
      const list = C.list.filter((c) => c.kind === 'guest' && !c.old);
      if (guest && taken.has(guest)) guest = null;
      const fresh = wrap(app, 'guest', `<div class="arc-h">PLAYER SELECT</div><h1>Pick your character</h1><p>Then type your name, so the class knows who you are.</p>
        <div class="arc">${list.map((c, i) => `<button type="button" data-id="${c.id}" aria-label="Character ${i + 1}"><img src="${esc(C.src(c.id))}" alt=""><i>${i + 1}</i></button>`).join('')}</div>
        <input class="name" id="jName" maxlength="24" autocomplete="given-name" placeholder="Your name">
        <button class="big-btn" id="jGo" type="button"></button>
        ${P() ? '<div class="jlinks"><button class="jlink" type="button" data-x="back">Back to sign in</button></div>' : ''}`);
      const go = app.querySelector('#jGo'), nm = app.querySelector('#jName');
      const label = () => { const n = gname.trim(); go.disabled = !guest || !n; go.textContent = !guest ? 'Pick a character' : !n ? 'Type your name' : 'I\'m ' + n + ', go'; };
      app.querySelectorAll('.arc button').forEach((b) => { const id = b.dataset.id; b.disabled = taken.has(id); b.classList.toggle('on', id === guest); b.setAttribute('aria-pressed', id === guest); });
      label();
      if (!fresh) return;
      nm.value = gname;
      app.querySelectorAll('.arc button').forEach((b) => { b.onclick = () => {
        guest = guest === b.dataset.id ? null : b.dataset.id;
        app.querySelectorAll('.arc button').forEach((x) => { x.classList.toggle('on', x.dataset.id === guest); x.setAttribute('aria-pressed', x.dataset.id === guest); });
        label(); if (guest && !gname.trim()) nm.focus({ preventScroll: true });
      }; });
      nm.oninput = () => { gname = nm.value; label(); };
      nm.onkeydown = (e) => { if (e.key === 'Enter') go.click(); };
      go.onclick = () => { if (!guest || !gname.trim()) return; opt.send({ t: 'pick', team: [guest], names: [gname.trim()] }); go.disabled = true; go.textContent = 'Joining…'; };
      const back = app.querySelector('[data-x=back]'); if (back) back.onclick = () => { mode = ''; drawn = ''; opt.redraw(); };
    }
    return { render, reset() { drawn = ''; } };
  }
  root.D250Join = { make };
})(this);
