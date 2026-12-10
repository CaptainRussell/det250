/* Storm HQ profiles (Captain Russell, 10 Dec 2026): sign in with your name and your own
   6 digit PIN on any device. The PIN is emailed to your ISU address the first time, and a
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
     D250Profile.shareKeys()    a cadre tab sends the two shared passwords to the script once,
                                so it can hand them to people who sign in (only kept when they
                                match the fingerprints the script already has)

   Storage: localStorage d250-profile-v1 (Keep me signed in) or sessionStorage of the same
   name. ?local=1 on the page uses a pretend back end: every PIN is 123456, and only
   names that asked for one this tab have a PIN. */
(function(){
"use strict";
const URL = "https://script.google.com/macros/s/AKfycbwkDrEohIm1xtL7oYONKSoN5p-LQaDz2IaD99OQkjFVof66edOZp4C-IJ6yvvKwKbAW5A/exec";
const KEY = "d250-profile-v1";
const LOCAL = new URLSearchParams(location.search).get("local") === "1";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const PEOPLE = () => (window.D250_ROSTER && window.D250_ROSTER.people) || {};
const RANK = {CacicJohn:"Lt Col", MatthewsJordan:"Maj", RussellScott:"Capt", OrrTy:"Capt", CabralMatthew:"TSgt", MooreGabrielle:"SSgt"};
const ORDER = ["Cadre","AS400","Graybeard","AS300","AS500","AS250","AS200","AS100"];
const LABEL = {AS100:"AS 100", AS200:"AS 200", AS250:"AS 250", AS300:"AS 300", AS400:"AS 400", AS500:"AS 500", Graybeard:"Graybeard", Cadre:"Cadre"};
const RING = {AS100:"#7fb1ea", AS200:"#d68cc4", AS250:"#5cc8c8", AS300:"#74c77a", AS400:"#f0a35b", AS500:"#f0776b", Graybeard:"#c3cfe6", Cadre:"#9aa4b2"};
const WING = ["wgcc","wgcd","wgcos","wgig","gmca","a1","a2","a3","a4","a5","a6","a7","a8","a9"];
const store = {
  get(){ for (const s of [localStorage, sessionStorage]){ try{ const v = JSON.parse(s.getItem(KEY)); if (v) return v; }catch(_){} } return null; },
  set(v, keep){ try{ (keep ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(v)); (keep ? sessionStorage : localStorage).removeItem(KEY); }catch(_){} },
  del(){ try{ localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); }catch(_){} }
};
function pName(k){ const p = PEOPLE()[k]; if (!p) return ""; if (!p[1]) return "Ms. " + p[0]; return (RANK[k] ? RANK[k] + " " : "") + p[1] + " " + p[0]; }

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
  if (q.action === "pin"){ if (!PEOPLE()[q.who]) return {ok:false, error:"Pick your name from the list."}; const reset = LOCAL_PINS.has(q.who); LOCAL_PINS.add(q.who); return {ok:true, to:"yo•••@iastate.edu (test: 123456)", reset}; }
  if (q.action === "verify"){
    if (!LOCAL_PINS.has(q.who)) return {ok:false, noPin:true, error:"You do not have a PIN yet. Tap Email me my PIN."};
    if (String(q.pin).replace(/\D/g, "") !== "123456") return {ok:false, error:"That PIN is not right. 4 tries left."};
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
.pf-keep input{width:18px;height:18px;min-height:0;accent-color:var(--d250-go)}`;
  document.head.appendChild(s);
}
function face(k, px){
  css();
  const p = PEOPLE()[k], n = pName(k) || "?", sz = px || 32;
  const ini = n.split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).map(w => w[0]).slice(-2).join("").toUpperCase();
  return `<span class="pf-face" style="width:${sz}px;height:${sz}px;--ring:${p ? RING[p[2]] || "" : ""}" aria-hidden="true"><b style="font-size:${Math.round(sz * .36)}px">${esc(ini)}</b>${p ? `<img src="${api.root}org-chart/photos/${esc(k)}.jpg" alt="" loading="lazy" onerror="this.remove()">` : ""}</span>`;
}

/* ---------- the form ---------- */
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
      el.innerHTML = `<div class="pf"><label class="pf-l" for="pfQ">Find your name</label><input id="pfQ" type="search" autocomplete="off" placeholder="Type your last name" aria-controls="pfList"><div class="pf-list" id="pfList" role="listbox" aria-label="Roster"></div><p class="pf-note">Then type your 6 digit PIN. First time? We email you one.</p></div>`;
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
      ${!st ? `<p class="pf-note">One moment…</p>` : hasPin ? `${sent ? `<p class="pf-note" id="pfSent"></p>` : ""}<label class="pf-l" for="pfPin">Your PIN</label><input id="pfPin" class="pf-code" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6" placeholder="••••••" data-pw-keep>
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
    const ask = async () => {
      err.textContent = ""; if (go){ go.disabled = true; go.textContent = "Sending…"; }
      try{ const r = await call({action:"pin", who});
        if (!r.ok){ err.textContent = r.error || "That didn't work."; if (go){ go.disabled = false; go.textContent = hasPin ? "Sign in" : "Email me my PIN"; } return; }
        sent = r.reset ? `We emailed a new PIN to ${r.to}. Your old PIN works until you use the new one.` : `We emailed your PIN to ${r.to}. Keep it: it works on any device.`;
        st = Object.assign({}, st, {hasPin:true, err:""}); draw();
      }catch(_){ err.textContent = "Can't reach Storm HQ. Check your connection."; if (go){ go.disabled = false; go.textContent = hasPin ? "Sign in" : "Email me my PIN"; } }
    };
    f.addEventListener("click", e => { const x = e.target.closest("[data-x]"); if (!x) return;
      if (x.dataset.x === "back"){ who = ""; st = null; sent = ""; draw(); } else ask(); });
    if (hasPin) el.querySelector("#pfPin").addEventListener("input", e => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 6); if (e.target.value.length === 6) f.requestSubmit(); });
    f.addEventListener("submit", async e => {
      e.preventDefault();
      if (!st) return;
      if (!hasPin) return ask();
      const inp = el.querySelector("#pfPin"), pin = inp.value, keep = el.querySelector("#pfKeep").checked;
      if (pin.length !== 6){ err.textContent = "Enter your 6 digit PIN."; return; }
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

const api = {
  root:"",
  get(){ const p = store.get(); return p && p.key && p.session ? p : null; },
  face, mount, pName,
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
})();
