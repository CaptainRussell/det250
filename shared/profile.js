/* Storm HQ profiles (Captain Russell, 10 Dec 2026): sign in with your name and your own
   4 digit PIN on any device. The PIN is emailed to your ISU address the first time, and a
   new one with Forgot PIN.

   The back end is the Storm Spaces Apps Script (tools/storm-spaces/Accounts.gs), which
   holds the emails (private Emails.gs, never in this repo). After the right PIN it
   returns your profile, a 30 day session and the shared cadet password (plus the cadre
   password for cadre). The shared password goes through D250SignIn.signIn, so every
   locked page opens exactly as it did with the old password box.

   Needs data/roster.js and shared/signin.js loaded first, and D250Profile.root set like
   D250SignIn.root ("../" below the root).

     D250Profile.get()          the signed-in profile {key, name, cls, role, tier, session} or null
     D250Profile.mount(el, {onDone(profile)})   the pick-your-name, then enter-your-PIN form
     D250Profile.signOut()      forgets the profile and signs the tab out
     D250Profile.face(key, px)  the round org chart photo with its class ring
     D250Profile.gate(el, {need})   a locked page's sign-in: the name and PIN form in el, and once
                                the person is signed in at the level the page needs ("cadet" or
                                "cadre") the page reloads and opens from the sign-in. Any form
                                with data-pf-gate="cadet|cadre" gets one on load (the form is
                                hidden, not removed, so the page's own script still finds it).
     D250Profile.prompt({need, title})  the same in a pop-out; resolves once signed in
     D250Profile.badge()        the sign-in box at the right of the Det 250 bar; the face and name link to My Profile
                                (profile/, Captain Russell, 10 Dec 2026)
     D250Profile.shareKeys()    a cadre tab sends the two shared passwords to the script once,
                                so it can hand them to people who sign in (only kept when they
                                match the fingerprints the script already has)

   Storage: localStorage d250-profile-v1 (Keep me signed in) or sessionStorage of the same
   name. ?local=1 on the page uses a pretend back end: every PIN is 1234, and only
   names that asked for one this tab have a PIN.

   Since 10 Dec 2026 (Captain Russell) the name and PIN is the only way into the locked tools:
   the shared password boxes are gone from every page except the backup Cadre Admin editor
   (cadre recovery) and the Flight Staff Evaluation (its own evaluator password). */
(function(){
"use strict";
const URL = "https://script.google.com/macros/s/AKfycbwkDrEohIm1xtL7oYONKSoN5p-LQaDz2IaD99OQkjFVof66edOZp4C-IJ6yvvKwKbAW5A/exec";
const KEY = "d250-profile-v1";
const ME = document.currentScript && document.currentScript.src;
const ROOT0 = ME ? ME.replace(/shared\/profile\.js(\?.*)?$/, "") : "";
const LOCAL = new URLSearchParams(location.search).get("local") === "1";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const PEOPLE = () => (window.D250_ROSTER && window.D250_ROSTER.people) || {};
const RANK = {CacicJohn:"Lt Col", MatthewsJordan:"Maj", RussellScott:"Capt", OrrTy:"Capt", CabralMatthew:"TSgt", MooreGabrielle:"SSgt"};
const ORDER = ["Cadre","AS400","Graybeard","AS300","AS500","AS250","AS200","AS100"];
const LABEL = {AS100:"AS 100", AS200:"AS 200", AS250:"AS 250", AS300:"AS 300", AS400:"AS 400", AS500:"AS 500", Graybeard:"Graybeard", Cadre:"Cadre"};
const RING = {AS100:"#7fb1ea", AS200:"#d68cc4", AS250:"#5cc8c8", AS300:"#74c77a", AS400:"#f0a35b", AS500:"#f0776b", Graybeard:"#c3cfe6", Cadre:"#9aa4b2"};
const WING = ["wgcc","wgcd","wgcos","wgig","gmca","a6"];
const store = {
  get(){ for (const s of [localStorage, sessionStorage]){ try{ const v = JSON.parse(s.getItem(KEY)); if (v) return v; }catch(_){} } return null; },
  set(v, keep){ try{ (keep ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(v)); (keep ? sessionStorage : localStorage).removeItem(KEY); }catch(_){} },
  del(){ try{ localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); }catch(_){} }
};
/* A cadet's rank: their seat's rank, else GMC by class (AS 100 = C/4C, AS 200/250/500 = C/3C; Captain Russell, 11 Dec 2026). */
function cadetRank(k){
  const p = PEOPLE()[k]; if (!p) return "";
  if (RANK[k]) return RANK[k];
  const s = ((window.D250_ROSTER && window.D250_ROSTER.seats) || []).find(x => !x.cadre && x.poc && x.poc[0] === k && x.poc[1]);
  if (s) return s.poc[1];
  return p[2] === "AS100" ? "C/4C" : /^AS(200|250|500)$/.test(p[2]) ? "C/3C" : "";
}
function pName(k){ const p = PEOPLE()[k]; if (!p) return ""; if (!p[1]) return "Ms. " + p[0]; const r = cadetRank(k); return (r ? r + " " : "") + p[1] + " " + p[0]; }

/* ---------- pretend back end (?local=1) ---------- */
function localProfile(k){
  const R = window.D250_ROSTER || {}, p = PEOPLE()[k]; if (!p) return null;
  const cadre = p[2] === "Cadre", wing = (R.seats || []).some(s => WING.includes(s.id) && s.poc && s.poc[0] === k);
  return {key:k, name:pName(k), cls:p[2], role:cadre ? "cadre" : "cadet",
    tier:cadre ? "cadre" : wing ? "high" : ["AS300","AS400","Graybeard"].includes(p[2]) ? "medium" : "low"};
}
const LOCAL_PINS = new Set();
function localApi(q){
  if (q.action === "status") return PEOPLE()[q.who] ? {ok:true, hasPin:LOCAL_PINS.has(q.who), email:true, to:"yo•••@iastate.edu"} : {ok:false, error:"Pick your name from the list."};
  if (q.action === "pin"){ if (!PEOPLE()[q.who]) return {ok:false, error:"Pick your name from the list."}; const reset = LOCAL_PINS.has(q.who); LOCAL_PINS.add(q.who); return {ok:true, to:"yo•••@iastate.edu (test: 1234)", reset}; }
  if (q.action === "verify"){
    if (!LOCAL_PINS.has(q.who)) return {ok:false, noPin:true, error:"You do not have a PIN yet. Tap Email me my PIN."};
    if (String(q.pin).replace(/\D/g, "") !== "1234") return {ok:false, error:"That PIN is not right. 4 tries left."};
    const p = localProfile(q.who); return {ok:true, profile:p, session:"local." + q.who, days:30, passes:{}};
  }
  if (q.action === "me"){ const k = String(q.session || "").split(".")[1]; const p = localProfile(k); return p ? {ok:true, profile:p, passes:{}} : {ok:false, expired:true, error:"Sign in again."}; }
  return {ok:true};
}
async function call(body){
  if (LOCAL){ await new Promise(r => setTimeout(r, 300)); return localApi(body); }
  const r = await fetch(URL, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(body)});
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}

/* ---------- look ---------- */
function css(){
  if (document.getElementById("d250-profile-css")) return;
  const s = document.createElement("style"); s.id = "d250-profile-css";
  s.textContent = `
.pf{display:flex;flex-direction:column;gap:10px;text-align:left}
.pf .pf-l{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--d250-soft)}
.pf input{font:inherit;font-size:16px;min-height:46px;padding:10px 12px;border-radius:10px;border:1px solid var(--d250-line-strong);background:var(--d250-page);color:var(--d250-ink);width:100%;box-sizing:border-box}
.pf input:focus{outline:none;border-color:var(--d250-gold,#f1be48);box-shadow:0 0 0 3px color-mix(in srgb,var(--d250-gold,#f1be48) 30%,transparent)}
.pf input.pf-code{font-size:24px;letter-spacing:.3em;text-align:center;font-variant-numeric:tabular-nums}
.pf-list{max-height:248px;overflow:auto;border:1px solid var(--d250-line);border-radius:10px;background:var(--d250-page);padding:4px}
.pf-list:empty{display:none}
.pf-list button{display:flex;align-items:center;gap:10px;width:100%;border:0;background:transparent;border-radius:8px;padding:6px 8px;text-align:left;cursor:pointer;color:var(--d250-ink);font:inherit;font-weight:600}
.pf-list button:hover,.pf-list button:focus-visible{background:color-mix(in srgb,var(--d250-pick,#f1be48) 16%,transparent);outline:none}
.pf-list small,.pf-me small{color:var(--d250-soft);font-weight:500;font-size:12px}
.pf-list p{margin:6px 8px;color:var(--d250-soft);font-size:13px}
.pf-me{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--d250-line-strong);border-radius:12px;background:var(--d250-page)}
.pf-me>span:not(.pf-face){flex:1;min-width:0;display:flex;flex-direction:column}
.pf-face{position:relative;flex:none;display:inline-grid;place-items:center;border-radius:50%;overflow:hidden;background:var(--d250-surface-2);color:var(--d250-soft);box-shadow:0 0 0 1.5px var(--d250-surface),0 0 0 3px var(--ring,var(--d250-line-strong))}
.pf-face b{font-weight:800}
.pf-face img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pf-go{font:inherit;font-weight:800;min-height:46px;border:0;border-radius:10px;background:var(--d250-go);color:var(--d250-on-go,#fff);cursor:pointer}
.pf-go:hover{filter:brightness(1.08)}
.pf-go:disabled{opacity:.7;cursor:progress}
.pf-link{border:0;background:none;color:var(--d250-soft);font:inherit;font-size:13px;font-weight:700;cursor:pointer;text-decoration:underline;padding:2px}
.pf-row{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
.pf-note{margin:0;color:var(--d250-soft);font-size:13.5px}
.pf-err{min-height:20px;margin:0;color:var(--d250-cardinal-text,#ef4054);font-size:13px;font-weight:600}
.pf-keep{display:flex;align-items:center;gap:8px;font-size:13.5px;color:var(--d250-soft);cursor:pointer}
.pf-gate{margin-top:6px;text-align:left}
.pf-dlg{max-width:400px;width:calc(100% - 32px);border:1px solid var(--d250-line-strong);border-radius:16px;background:var(--d250-surface);color:var(--d250-ink);padding:22px}
.pf-dlg::backdrop{background:rgba(0,0,0,.6)}
.pf-dlg h2{margin:0 0 4px;font-size:20px}
.pf-dlg .pf-note{margin-bottom:12px}
.pf-dlg .pf-x{display:block;margin:12px auto 0}
.pf-who{position:fixed;top:0;right:12px;z-index:51;height:var(--d250-bar-h,42px);display:flex;align-items:center;gap:8px;color:#b2b3b8;font:500 13.5px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;white-space:nowrap}
.pf-who b{color:#ececee;font-weight:800}
.pf-who .dot{width:8px;height:8px;border-radius:50%;background:#6b6b75;flex:none}
.pf-who[data-role="cadet"] .dot{background:#3fb871}
.pf-who[data-role="cadre"] .dot{background:#f1be48}
.pf-who .pf-face{box-shadow:0 0 0 1.5px #16161a,0 0 0 3px var(--ring,#4a4a55)}
.pf-who .pf-me-link{display:flex;align-items:center;gap:8px;color:inherit;text-decoration:none;border-radius:8px;padding:2px 4px}
.pf-who .pf-me-link:hover b{text-decoration:underline;color:#f1be48}
.pf-who .pf-me-link:focus-visible{outline:3px solid #f1be48;outline-offset:2px}
.pf-who .pf-btn{all:unset;cursor:pointer;font-weight:700;color:#f1be48;border-radius:6px;padding:2px 4px}
.pf-who .pf-btn:hover{text-decoration:underline}
.pf-who .pf-btn:focus-visible{outline:3px solid #f1be48;outline-offset:2px}
html.pf-on .d250-bar{padding-right:330px}
@media (max-width:899px){.pf-who .pf-lbl{display:none} html.pf-on .d250-bar{padding-right:230px}}
@media (max-width:639px){.pf-who .pf-nm,.pf-who>span:empty{display:none} html.pf-on .d250-bar{padding-right:128px} html.pf-on .d250-bar .d250-sub{display:none} html.pf-on .d250-bar .d250-name{white-space:nowrap}}
@media print{.pf-who{display:none}}
.pf-sent{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border-radius:12px;border:2px solid #2f9e44;background:color-mix(in srgb,#2f9e44 18%,var(--d250-surface,#1f1f25));color:var(--d250-ink);animation:pfSent 1.2s ease-out}
.pf-sent svg{flex:none;color:#51cf66;margin-top:1px}
.pf-sent b{display:block;font-size:16px;margin-bottom:2px}
.pf-sent span span{font-size:13.5px;line-height:1.4}
@keyframes pfSent{0%{box-shadow:0 0 0 0 rgba(47,158,68,.7)}100%{box-shadow:0 0 0 14px rgba(47,158,68,0)}}
@media (prefers-reduced-motion:reduce){.pf-sent{animation:none}}
.pf-link:disabled{cursor:default;text-decoration:none;opacity:.75}
.pf-keep input{width:18px;height:18px;min-height:0;accent-color:var(--d250-go)}`;
  // pages without shared/det250.css (the slide decks) get the Storm HQ dark tokens
  if (!getComputedStyle(document.documentElement).getPropertyValue("--d250-go").trim())
    s.textContent += `:root{--d250-go:#2f9e44;--d250-on-go:#fff;--d250-soft:#b2b3b8;--d250-ink:#ececee;--d250-page:#16161a;--d250-surface:#1f1f25;--d250-surface-2:#2a2a32;--d250-line:#34343c;--d250-line-strong:#4a4a55;--d250-gold:#f1be48;--d250-pick:#f1be48}`;
  document.head.appendChild(s);
}
function face(k, px){
  css();
  const p = PEOPLE()[k], n = pName(k) || "?", sz = px || 32;
  const ini = n.split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).map(w => w[0]).slice(-2).join("").toUpperCase();
  return `<span class="pf-face" style="width:${sz}px;height:${sz}px;--ring:${p ? RING[p[2]] || "" : ""}" aria-hidden="true"><b style="font-size:${Math.round(sz * .36)}px">${esc(ini)}</b>${p ? `<img src="${api.root}org-chart/photos/${esc(k)}.jpg" alt="" loading="lazy" onerror="this.remove()">` : ""}</span>`;
}

/* ---------- the form ---------- */
const COOL_KEY = "d250-pf-cool";
function coolUntil(k){ try{ return +(JSON.parse(sessionStorage.getItem(COOL_KEY) || "{}")[k] || 0); }catch(_){ return 0; } }
function setCool(k){ try{ const m = JSON.parse(sessionStorage.getItem(COOL_KEY) || "{}"); m[k] = Date.now() + 60000; sessionStorage.setItem(COOL_KEY, JSON.stringify(m)); }catch(_){} }
function mount(el, opt){
  css(); opt = opt || {};
  const all = Object.keys(PEOPLE()).sort((a, b) => ORDER.indexOf(PEOPLE()[a][2]) - ORDER.indexOf(PEOPLE()[b][2]) || PEOPLE()[a][0].localeCompare(PEOPLE()[b][0]));
  // who: the picked roster key. st: null while asking, else {hasPin, to}. sent: the note after a PIN email.
  let who = "", st = null, sent = "";
  const pick = async k => {
    who = k; st = null; sent = ""; draw();
    try{ const r = await call({action:"status", who:k});
      if (who !== k) return;
      st = r.ok ? r : {hasPin:false, err:r.error}; draw();
    }catch(_){ if (who === k){ st = {hasPin:false, err:"Can't reach Storm HQ. Check your connection."}; draw(); } }
  };
  const draw = () => {
    if (!who){
      el.innerHTML = `<div class="pf"><label class="pf-l" for="pfQ">Find your name</label><input id="pfQ" type="search" autocomplete="off" placeholder="Type your last name" aria-controls="pfList"><div class="pf-list" id="pfList" role="listbox" aria-label="Roster"></div><p class="pf-note">Then type your 4 digit PIN. First time? We email you one.</p></div>`;
      const q = el.querySelector("#pfQ"), l = el.querySelector("#pfList");
      const list = () => { const t = q.value.trim().toLowerCase();
        if (!t){ l.innerHTML = ""; return; }
        const hit = all.filter(k => pName(k).toLowerCase().split(" ").some(w => w.startsWith(t)) || PEOPLE()[k][0].toLowerCase().startsWith(t)).slice(0, 12);
        l.innerHTML = hit.map(k => `<button type="button" role="option" data-k="${esc(k)}">${face(k, 30)}<span>${esc(pName(k))} <small>${esc(LABEL[PEOPLE()[k][2]] || "")}</small></span></button>`).join("") || "<p>No one on the roster matches. Check the spelling.</p>"; };
      q.addEventListener("input", list);
      q.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); const b = l.querySelector("button"); if (b) b.click(); } });
      l.addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (b) pick(b.dataset.k); });
      setTimeout(() => q.focus(), 30);
      return;
    }
    const p = PEOPLE()[who], hasPin = st && (st.hasPin || sent);
    el.innerHTML = `<form class="pf" novalidate>
      <div class="pf-me">${face(who, 44)}<span><b>${esc(pName(who))}</b><small>${esc(LABEL[p[2]] || "")}</small></span><button type="button" class="pf-link" data-x="back">Not you?</button></div>
      ${!st ? `<p class="pf-note">One moment…</p>` : hasPin ? `${sent ? `<div class="pf-sent" role="status"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><span><b>Check your email</b><span id="pfSent"></span></span></div>` : ""}<label class="pf-l" for="pfPin">Your PIN</label><input id="pfPin" class="pf-code" type="password" inputmode="numeric" autocomplete="current-password" maxlength="4" placeholder="••••" data-pw-keep>
      <label class="pf-keep"><input id="pfKeep" type="checkbox" checked> Keep me signed in on this device</label>`
      : `<p class="pf-note">You don't have a PIN yet. We'll email one to ${esc(st.to || "your ISU address")}. Use it on any device.</p>`}
      <p class="pf-err" role="alert"></p>
      ${st ? `<button class="pf-go" type="submit">${hasPin ? "Sign in" : "Email me my PIN"}</button>` : ""}
      ${hasPin ? `<div class="pf-row"><button type="button" class="pf-link" data-x="forgot">Forgot PIN?</button></div>` : ""}
    </form>`;
    const f = el.querySelector("form"), err = el.querySelector(".pf-err"), go = el.querySelector(".pf-go");
    if (st && st.err) err.textContent = st.err;
    if (sent) el.querySelector("#pfSent").textContent = sent;
    if (hasPin) setTimeout(() => el.querySelector("#pfPin").focus(), 30); else if (go) setTimeout(() => go.focus(), 30);
    // One PIN email a minute per name (the script allows the same), with the wait shown on the button
    const fg = el.querySelector("[data-x=forgot]");
    const tick = () => {
      const left = Math.ceil((coolUntil(who) - Date.now()) / 1000);
      if (fg && fg.isConnected){ fg.disabled = left > 0; fg.textContent = left > 0 ? `Send another PIN in ${left} s` : "Forgot PIN?"; }
      if (go && !hasPin && go.isConnected && !go.dataset.busy){ go.disabled = left > 0; go.textContent = left > 0 ? `Email me my PIN (${left} s)` : "Email me my PIN"; }
      if (left > 0 && el.contains(fg || go)) setTimeout(tick, 1000);
    };
    tick();
    const ask = async () => {
      if (coolUntil(who) > Date.now()) return tick();
      const btn = hasPin ? fg : go;
      err.textContent = ""; if (btn){ btn.disabled = true; btn.dataset.busy = "1"; btn.textContent = "Sending…"; }
      try{ const r = await call({action:"pin", who});
        if (!r.ok){ err.textContent = r.error || "That didn't work."; if (btn){ delete btn.dataset.busy; btn.disabled = false; } tick(); return; }
        setCool(who);
        sent = r.reset ? `We sent a new PIN to ${r.to}. It can take a minute to arrive (check Junk too). Your old PIN works until you use the new one.` : `We sent your PIN to ${r.to}. It can take a minute to arrive (check Junk too). Keep it: it works on any device.`;
        st = Object.assign({}, st, {hasPin:true, err:""}); draw();
      }catch(_){ err.textContent = "Can't reach Storm HQ. Check your connection."; if (btn){ delete btn.dataset.busy; btn.disabled = false; } tick(); }
    };
    f.addEventListener("click", e => { const x = e.target.closest("[data-x]"); if (!x) return;
      if (x.dataset.x === "back"){ who = ""; st = null; sent = ""; draw(); } else ask(); });
    if (hasPin) el.querySelector("#pfPin").addEventListener("input", e => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4); if (e.target.value.length === 4) f.requestSubmit(); });
    f.addEventListener("submit", async e => {
      e.preventDefault();
      if (!st) return;
      if (!hasPin) return ask();
      const inp = el.querySelector("#pfPin"), pin = inp.value, keep = el.querySelector("#pfKeep").checked;
      if (pin.length !== 4){ err.textContent = "Enter your 4 digit PIN."; return; }
      err.textContent = ""; go.disabled = true; go.textContent = "Checking…";
      try{
        const r = await call({action:"verify", who, pin});
        if (!r.ok){ err.textContent = r.error || "That didn't work."; go.disabled = false; go.textContent = "Sign in"; inp.value = "";
          if (r.noPin){ st = Object.assign({}, st, {hasPin:false}); sent = ""; setTimeout(draw, 1600); } else inp.focus(); return; }
        const prof = await finish(r, keep);
        go.textContent = "Signed in";
        if (opt.onDone) opt.onDone(prof);
      }catch(_){ err.textContent = "Can't reach Storm HQ. Check your connection."; go.disabled = false; go.textContent = "Sign in"; }
    });
  };
  draw();
}
async function finish(r, keep){
  const prof = Object.assign({}, r.profile, {session:r.session});
  store.set(prof, keep);
  const SI = window.D250SignIn, pw = r.passes && (r.passes.cadre || r.passes.cadet);
  if (SI && pw){ try{ await SI.signIn(pw, keep); }catch(_){} }
  return prof;
}


/* ---------- locked pages ---------- */
const RANKS = {skip:0, cadet:1, cadre:2};
function roster(){
  if (window.D250_ROSTER) return Promise.resolve();
  return new Promise(res => { const t = document.createElement("script"); t.src = (api.root || ROOT0) + "data/roster.js"; t.onload = t.onerror = () => res(); document.head.appendChild(t); });
}
function siRoot(){ const SI = window.D250SignIn; if (SI && !SI.root && ROOT0) SI.root = ROOT0; }
const enough = need => { const SI = window.D250SignIn; return !!SI && (RANKS[SI.role()] || 0) >= (RANKS[need] || 1); };
function reloadOnce(){
  // a page that still locks after a reload (its file was re-sealed, say) must not loop
  let last = 0; try{ last = +sessionStorage.getItem("d250-pf-reload") || 0; sessionStorage.setItem("d250-pf-reload", String(Date.now())); }catch(_){}
  if (Date.now() - last > 8000){ location.reload(); return true; }
  return false;
}
async function gate(el, opt){
  opt = opt || {}; const need = opt.need === "cadre" ? "cadre" : "cadet";
  css(); await roster(); siRoot();
  const box = document.createElement("div"); box.className = "pf-gate";
  if (el.tagName === "FORM"){ el.hidden = true; el.insertAdjacentElement("afterend", box); } else { el.innerHTML = ""; el.appendChild(box); }
  const done = () => { if (opt.onDone) return opt.onDone(); if (!reloadOnce()) blocked("Signed in, but this page still won't open. Try again in a minute, or tell the cadre."); };
  const blocked = msg => {
    const p = api.get();
    box.innerHTML = `<div class="pf">${p ? `<div class="pf-me">${face(p.key, 44)}<span><b>${esc(p.name || pName(p.key))}</b><small>${esc(LABEL[p.cls] || "")}</small></span></div>` : ""}
      <p class="pf-err" role="alert"></p><button class="pf-go" type="button" data-x="other">Sign in as someone else</button></div>`;
    box.querySelector(".pf-err").textContent = msg;
    box.querySelector("[data-x=other]").addEventListener("click", () => { api.signOut(); ask(); });
  };
  const after = prof => {
    if (enough(need)) return done();
    if (prof && prof.role !== "cadre" && need === "cadre") return blocked("This page is for cadre only.");
    if (prof && prof.role === "cadre") return setup();
    blocked("Signed in, but Storm HQ can't open the locked tools for you yet. Ask the cadre to finish the one-time setup, then try again.");
  };
  // A cadre profile when the script has no role keys yet (first time, or right after the shared
  // passwords change): type the cadre password once; it is handed to the script for everyone.
  const setup = () => {
    const p = api.get();
    box.innerHTML = `<form class="pf" novalidate>${p ? `<div class="pf-me">${face(p.key, 44)}<span><b>${esc(p.name || pName(p.key))}</b><small>Cadre</small></span></div>` : ""}
      <p class="pf-note">One-time setup: type the cadre password once. Storm HQ keeps it in its private script, so every cadet and cadre sign-in opens the locked tools from then on.</p>
      <label class="pf-l" for="pfCadre">Cadre password</label><input id="pfCadre" type="password" autocomplete="current-password" data-pw-keep>
      <p class="pf-err" role="alert"></p><button class="pf-go" type="submit">Finish setup</button></form>`;
    const f = box.querySelector("form"), err = box.querySelector(".pf-err"), go = box.querySelector(".pf-go");
    setTimeout(() => box.querySelector("#pfCadre").focus(), 30);
    f.addEventListener("submit", async e => {
      e.preventDefault(); err.textContent = ""; go.disabled = true; go.textContent = "Checking…";
      try{
        const role = await window.D250SignIn.signIn(box.querySelector("#pfCadre").value, !!localStorage.getItem(KEY));
        if (role !== "cadre") throw 0;
        try{ sessionStorage.removeItem("d250-profile-keys"); }catch(_){}
        await api.shareKeys();
        after(api.get());
      }catch(_){ err.textContent = "That isn't the cadre password."; go.disabled = false; go.textContent = "Finish setup"; }
    });
  };
  const ask = () => mount(box, {onDone: prof => setTimeout(() => after(prof), 300)});
  if (!api.get()) return ask();
  // Signed in already, but this page is still locked: once the lock is really on screen (a page
  // that opened hides it), bring the sign-in's keys into this tab and open the page.
  box.innerHTML = `<p class="pf-note">Checking your sign-in…</p>`;
  const run = async () => {
    if (window.D250SignIn){ try{ await window.D250SignIn.resume(); }catch(_){} }
    const prof = enough(need) ? api.get() : await api.check();
    if (prof) after(prof); else ask();
  };
  if (!("IntersectionObserver" in window)) return run();
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)){ io.disconnect(); run(); } });
  io.observe(box);
}
function prompt(opt){
  opt = opt || {}; css();
  return new Promise(res => {
    const d = document.createElement("dialog"); d.className = "pf-dlg";
    d.innerHTML = `<h2>${esc(opt.title || "Sign in")}</h2><p class="pf-note">${opt.need === "cadre" ? "Cadre only." : "Cadets and cadre."} Sign in with your name and your 4 digit PIN.</p><div></div><button class="pf-link pf-x" type="button">Cancel</button>`;
    document.body.appendChild(d);
    d.querySelector(".pf-x").addEventListener("click", () => d.close());
    d.addEventListener("close", () => d.remove());
    gate(d.querySelector("div"), {need:opt.need, onDone(){ d.close(); res(); }});
    d.showModal();
  });
}

const api = {
  root:ROOT0,
  url:URL, local:LOCAL,   // the Storm Spaces script (profiles, Storm Spaces, Attendance) and the ?local=1 test mode
  gate, prompt,
  get(){ const p = store.get(); return p && p.key && p.session ? p : null; },
  face, mount, pName, cadetRank,
  // Checks the session with the script and refreshes the profile (a new seat changes the color). Resolves the profile or null.
  async check(){
    const p = store.get(); if (!p || !p.session) return null;
    try{ const r = await call({action:"me", session:p.session});
      if (!r.ok){ if (r.expired) api.signOut(); return null; }
      const keep = !!localStorage.getItem(KEY), prof = Object.assign({}, r.profile, {session:p.session}); store.set(prof, keep);
      const SI = window.D250SignIn, pw = r.passes && (r.passes.cadre || r.passes.cadet);
      if (SI && pw && SI.role() !== (r.passes.cadre ? "cadre" : "cadet") && SI.role() !== "cadre"){ try{ await SI.signIn(pw, keep); }catch(_){} }
      return prof;
    }catch(_){ return p; }
  },
  signOut(){ store.del(); const SI = window.D250SignIn; if (SI) SI.clear(); },
  async shareKeys(){
    const SI = window.D250SignIn; if (LOCAL || !SI || SI.role() !== "cadre") return;
    let ss; try{ ss = sessionStorage; if (ss.getItem("d250-profile-keys")) return; }catch(_){ return; }
    const cadre = ss.getItem("d250-admin-pass") || ss.getItem("d250-cadre-pass"), cadet = ss.getItem("d250-docs-pass");
    if (!cadre) return;
    try{ const r = await call({action:"keys", cadre, cadet}); if (r.ok) ss.setItem("d250-profile-keys", "1"); }catch(_){}
  }
};
window.D250Profile = api;
function needSI(){
  if (window.D250SignIn) return Promise.resolve();
  return new Promise(res => { const t = document.createElement("script"); t.src = ROOT0 + "shared/signin.js"; t.onload = t.onerror = () => { siRoot(); res(); }; document.head.appendChild(t); });
}
/* The one sign-in box, at the right of the Det 250 bar on every page, the hub included (Captain Russell,
   10 Dec 2026: the same "Not signed in / Sign in" and "Signed in as / Sign out" everywhere). Sign in opens the
   name and PIN pop-out, then the page reloads so every locked part opens. */
function badge(){
  const p = api.get(), bar = document.querySelector(".d250-bar"), SI = window.D250SignIn;
  document.querySelectorAll(".pf-who").forEach(x => x.remove()); document.documentElement.classList.remove("pf-on");
  if (!bar) return;
  css();
  const role = SI && SI.role ? SI.role() : "";
  const w = document.createElement("div"); w.className = "pf-who"; w.setAttribute("aria-live", "polite");
  w.dataset.role = p ? p.role : role === "cadet" || role === "cadre" ? role : "none";
  w.innerHTML = p
    ? `<a class="pf-me-link" href="${esc(api.root)}profile/" title="My Profile">${face(p.key, 26)}<span><span class="pf-lbl">Signed in as </span><b class="pf-nm">${esc(p.name || pName(p.key))}</b></span></a><button class="pf-btn" type="button" data-x="out">Sign out</button>`
    : role === "cadet" || role === "cadre"
    ? `<span class="dot" aria-hidden="true"></span><span><span class="pf-lbl">Signed in as </span><b class="pf-nm">${role === "cadre" ? "Cadre" : "Cadet"}</b></span><button class="pf-btn" type="button" data-x="out">Sign out</button>`
    : `<span class="dot" aria-hidden="true"></span><span class="pf-lbl">Not signed in</span><button class="pf-btn" type="button" data-x="in">Sign in</button>`;
  bar.insertAdjacentElement("afterend", w); document.documentElement.classList.add("pf-on");
  const out = w.querySelector("[data-x=out]"), inn = w.querySelector("[data-x=in]");
  if (out) out.addEventListener("click", () => { api.signOut(); if (SI && SI.skip) SI.skip(); location.reload(); });
  if (inn) inn.addEventListener("click", () => api.prompt({need:"cadet", title:"Sign in"}).then(() => location.reload()));
}
api.badge = badge;
async function auto(){
  await needSI(); siRoot();
  const SI = window.D250SignIn;
  await roster(); badge();
  if (api.get()){
    // a new tab: bring the sign-in's keys in (Keep me signed in), or ask the script for them
    if (SI){ try{ await SI.resume(); }catch(_){} }
    if (SI && (!SI.role() || SI.role() === "skip")) await api.check();
    badge();
  }
  document.querySelectorAll("[data-pf-gate]").forEach(f => gate(f, {need:f.dataset.pfGate}));
  if (SI && SI.role() === "cadre") api.shareKeys();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto); else setTimeout(auto);
})();
