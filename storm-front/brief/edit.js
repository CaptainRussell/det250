/* Storm Front intro brief: edit mode (Captain Russell, 18 Dec 2026: edit the slides in line, then push, like the
   Financial Readiness deck). E or the pencil turns it on; click any text on a slide, change it, Save. Changes are kept
   per slide id in this browser (localStorage d250-sf-brief-edits-v1) and put back every time a slide draws. Push to
   deck puts them in storm-front/brief/edits.json for every computer, in one commit with the GitHub key from
   admin/vault.json (opened with the cadre password, from the tab's sign-in or typed once). The brief is public, so
   edits.json is plain JSON: { "<slide id>": { "<original text>": "<new text>" } }. A local null means "put the
   original back". Copy changes / Paste changes move unpushed edits by hand. */
(function () {
  "use strict";
  var B = window.SFBrief; if (!B) return;
  var EKEY = "d250-sf-brief-edits-v1", EPATH = "storm-front/brief/edits.json";
  var stage = B.stage, EDITS = {}, SHARED = {};
  try { EDITS = JSON.parse(localStorage.getItem(EKEY) || "{}") || {}; } catch (e) { EDITS = {}; }
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var saveEdits = function () { try { localStorage.setItem(EKEY, JSON.stringify(EDITS)); } catch (e) {} };
  var count = function () { return Object.keys(EDITS).reduce(function (a, k) { return a + Object.keys(EDITS[k]).length; }, 0); };
  function editsFor(k) {
    var m = Object.assign({}, SHARED[k] || {}, EDITS[k] || {});
    Object.keys(m).forEach(function (t) { if (m[t] == null) delete m[t]; });
    return m;
  }
  function merge(base, add) {
    var o = JSON.parse(JSON.stringify(base || {}));
    Object.keys(add || {}).forEach(function (k) {
      o[k] = o[k] || {};
      Object.keys(add[k] || {}).forEach(function (t) { if (add[k][t] == null) delete o[k][t]; else o[k][t] = add[k][t]; });
      if (!Object.keys(o[k]).length) delete o[k];
    });
    return o;
  }

  /* put the edits on the slide on screen (each slide is drawn fresh, so no need to put the originals back) */
  function apply() {
    var map = editsFor(B.id());
    if (!Object.keys(map).length) return;
    var w = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
    for (var n = w.nextNode(); n; n = w.nextNode()) {
      var t = n.data.trim(); if (!t || n.__orig != null || !(t in map)) continue;
      var lead = n.data.match(/^\s*/)[0], tail = n.data.match(/\s*$/)[0];
      n.__orig = t; n.data = lead + map[t] + tail;
    }
  }
  function redo() { var w = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
    for (var n = w.nextNode(); n; n = w.nextNode()) if (n.__orig != null) { var lead = n.data.match(/^\s*/)[0], tail = n.data.match(/\s*$/)[0]; n.data = lead + n.__orig + tail; delete n.__orig; }
    apply(); }
  B.onShow(apply);
  fetch("edits.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (o) { SHARED = o || {}; redo(); }, function () {});

  /* the panel and the pencil */
  var st = document.createElement("style");
  st.textContent = "html.editing #stage{cursor:text}" +
    "html.editing #stage :is(h1,h2,b,span,div:not(.clip,.clip *),em,mark,i,li):hover{outline:2px dashed #f1be48;outline-offset:3px}" +
    "#sfedit{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:90;width:min(760px,calc(100vw - 32px));background:#12182a;color:#ececee;border:2px solid #f1be48;border-radius:16px;padding:14px 16px;font:600 15px/1.4 system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.6)}" +
    "#sfedit[hidden]{display:none}#sfedit .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}" +
    "#sfedit .msg{flex:1;min-width:200px;color:#b2b3b8}#sfedit .msg b{color:#f1be48}" +
    "#sfedit textarea,#sfedit input{width:100%;box-sizing:border-box;margin:10px 0;padding:10px 12px;border-radius:10px;border:1px solid #34343c;background:#0b0f1c;color:#fff;font:600 18px/1.35 system-ui,sans-serif}" +
    "#sfedit textarea{min-height:74px;resize:vertical}" +
    "#sfedit button{font:700 14px system-ui,sans-serif;padding:8px 14px;border-radius:999px;border:1px solid #34343c;background:#1f2538;color:#ececee;cursor:pointer}" +
    "#sfedit button.go{background:var(--d250-go,#16a34a);border-color:transparent;color:#fff}" +
    "#sfedit button.gold{background:#f1be48;border-color:#f1be48;color:#16161a}" +
    "#sfedit .orig{color:#8d93a6;font-weight:500;font-size:13px}" +
    ".ctl .nb.pen{padding:8px 12px}.ctl .nb.pen svg{width:16px;height:16px;vertical-align:-3px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}" +
    ".ctl .nb.pen.on{background:#f1be48;color:#16161a;border-color:#f1be48}";
  document.head.appendChild(st);
  var ep = document.createElement("div"); ep.id = "sfedit"; ep.hidden = true; ep.setAttribute("role", "dialog"); ep.setAttribute("aria-label", "Edit slide text");
  document.body.appendChild(ep);
  var pen = document.createElement("button"); pen.type = "button"; pen.className = "nb pen"; pen.title = "Edit text (E)"; pen.setAttribute("aria-label", "Edit text");
  pen.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/></svg> Edit';
  var fs = document.getElementById("fsBtn"); fs.parentNode.insertBefore(pen, fs);

  var editing = false, target = null;
  function idle(note) {
    target = null; var n = count();
    ep.innerHTML = '<div class="row"><span class="msg"><b>Edit mode.</b> Click any text on the slide to change it. ' +
      (note || (n ? n + " change" + (n === 1 ? "" : "s") + " on this computer only." : "Everything here is in the shared brief.")) + "</span>" +
      (n ? '<button type="button" class="go" data-e="push">Push to brief</button>' : "") +
      '<button type="button" data-e="copy">Copy changes</button><button type="button" data-e="paste">Paste changes</button><button type="button" class="gold" data-e="done">Done</button></div>';
  }
  function setEditing(on) {
    editing = on; document.documentElement.classList.toggle("editing", on); pen.classList.toggle("on", on);
    ep.hidden = !on; if (on) idle();
  }
  function openEditor(node) {
    var k = B.id(), orig = node.__orig != null ? node.__orig : node.data.trim(), now = editsFor(k)[orig];
    target = { k: k, orig: orig };
    ep.innerHTML = '<div class="row"><span class="msg"><b>Slide ' + B.num() + ".</b> Change the text, then Save.</span></div>" +
      '<textarea aria-label="New text"></textarea>' + (now != null ? '<div class="orig">Original: ' + esc(orig) + "</div>" : "") +
      '<div class="row" style="margin-top:8px"><span class="msg"></span>' + (now != null ? '<button type="button" data-e="reset">Put the original back</button>' : "") +
      '<button type="button" data-e="cancel">Cancel</button><button type="button" class="go" data-e="save">Save</button></div>';
    var ta = ep.querySelector("textarea"); ta.value = now != null ? now : orig; ta.focus(); ta.select();
  }
  /* the text under the pointer, or the nearest within 24 px */
  function textAt(e) {
    var x = e.clientX, y = e.clientY, r = document.createRange(), best = null, near = null, nd = 1e9;
    var w = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
    for (var t = w.nextNode(); t; t = w.nextNode()) {
      if (!t.data.trim()) continue;
      r.selectNodeContents(t);
      var rs = r.getClientRects();
      for (var i = 0; i < rs.length; i++) {
        var b = rs[i]; if (!b.width || !b.height) continue;
        if (x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2) best = t;
        var d = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
        if (d < nd) { nd = d; near = t; }
      }
    }
    return best || (nd < 24 ? near : null);
  }
  stage.addEventListener("click", function (e) {
    if (!editing || e.target.closest(".clip")) return;
    e.preventDefault(); e.stopPropagation();
    var n = textAt(e); if (n) openEditor(n);
  }, true);

  /* pushing: the cadre password opens admin/vault.json, which holds the GitHub key */
  var ss = function (k) { try { return sessionStorage.getItem(k) || ""; } catch (e) { return ""; } };
  var ub64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  function openJson(pw, v) {
    return crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]).then(function (base) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", salt: ub64(v.salt), iterations: v.iter || 310000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    }).then(function (k) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: ub64(v.iv) }, k, ub64(v.data)); })
      .then(function (b) { return JSON.parse(new TextDecoder().decode(b)); });
  }
  function loadGH() {
    if (window.D250GitHub) return Promise.resolve();
    return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "../../admin/github.js"; s.onload = ok; s.onerror = function () { no(new Error("Couldn't load the GitHub helper. Check the connection.")); }; document.head.appendChild(s); });
  }
  var typedPw = "";
  async function push() {
    var pw = typedPw || ss("d250-admin-pass") || ss("d250-cadre-pass");
    if (!pw) { var err = new Error("need"); err.need = true; throw err; }
    await loadGH();
    var cfg;
    try { cfg = await openJson(pw, await (await fetch("../../admin/vault.json", { cache: "no-store" })).json()); }
    catch (e) { typedPw = ""; var e2 = new Error("That isn't the cadre password."); e2.need = true; throw e2; }
    var gh = window.D250GitHub(cfg), cur = {};
    var f = await gh.readText(EPATH); if (f) { try { cur = JSON.parse(f.text); } catch (e) {} }   // the latest shared edits, in case another computer pushed
    var next = merge(cur, EDITS), n = count();
    await gh.commit("Storm Front brief: " + n + " slide text edit" + (n === 1 ? "" : "s") + " from the brief", [{ path: EPATH, text: JSON.stringify(next, null, 1) + "\n" }]);
    SHARED = next; EDITS = {}; saveEdits(); redo();
    return n;
  }
  function askPw(msg) {
    ep.innerHTML = '<div class="row"><span class="msg"><b>Cadre password</b> ' + esc(msg || "to push to the brief. It's used once and never saved.") + "</span></div>" +
      '<input type="password" aria-label="Cadre password" autocomplete="current-password">' +
      '<div class="row"><span class="msg"></span><button type="button" data-e="cancel">Cancel</button><button type="button" class="go" data-e="pwgo">Push</button></div>';
    ep.querySelector("input").focus();
  }
  function doPush(b) {
    if (b) { b.disabled = true; b.textContent = "Pushing..."; }
    push().then(function (n) { idle("Pushed " + n + " change" + (n === 1 ? "" : "s") + " to the brief. Every computer gets " + (n === 1 ? "it" : "them") + " in about a minute."); },
      function (err) { if (err.need) askPw(err.message !== "need" ? err.message : ""); else idle("Not pushed: " + esc(err.message || String(err))); });
  }

  ep.addEventListener("click", function (e) {
    var b = e.target.closest("[data-e]"); if (!b) return;
    var a = b.dataset.e;
    if (a === "done") setEditing(false);
    else if (a === "cancel") idle();
    else if (a === "save" && target) {
      var v = ep.querySelector("textarea").value.replace(/\s+/g, " ").trim();
      var m = EDITS[target.k] = EDITS[target.k] || {}, inShared = SHARED[target.k] && target.orig in SHARED[target.k];
      if (!v || v === target.orig) { if (inShared) m[target.orig] = null; else delete m[target.orig]; } else m[target.orig] = v;
      if (!Object.keys(m).length) delete EDITS[target.k];
      saveEdits(); redo(); idle("Saved.");
    } else if (a === "reset" && target) {
      if (SHARED[target.k] && target.orig in SHARED[target.k]) (EDITS[target.k] = EDITS[target.k] || {})[target.orig] = null;
      else if (EDITS[target.k]) { delete EDITS[target.k][target.orig]; if (!Object.keys(EDITS[target.k]).length) delete EDITS[target.k]; }
      saveEdits(); redo(); idle("Put back.");
    } else if (a === "push") doPush(b);
    else if (a === "pwgo") { typedPw = ep.querySelector("input").value; doPush(b); }
    else if (a === "copy") {
      var txt = "SF-BRIEF-EDITS " + JSON.stringify(EDITS);
      var done = function () { idle("Copied. Paste it on another computer."); };
      try { navigator.clipboard.writeText(txt).then(done, function () { showText(txt); }); } catch (err) { showText(txt); }
    } else if (a === "paste") {
      ep.innerHTML = '<div class="row"><span class="msg"><b>Paste changes</b> copied from another computer. They\'re added to what\'s here.</span></div><textarea aria-label="Changes"></textarea>' +
        '<div class="row"><span class="msg"></span><button type="button" data-e="cancel">Cancel</button><button type="button" class="go" data-e="load">Add them</button></div>';
      ep.querySelector("textarea").focus();
    } else if (a === "load") {
      try {
        var o = JSON.parse(ep.querySelector("textarea").value.trim().replace(/^SF-BRIEF-EDITS\s*/, ""));
        Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === "object") EDITS[k] = Object.assign(EDITS[k] || {}, o[k]); });
        saveEdits(); redo(); idle("Added.");
      } catch (err) { ep.querySelector(".msg").textContent = "That didn't look like copied changes. Try copying again."; }
    }
  });
  function showText(txt) {
    ep.innerHTML = '<div class="row"><span class="msg"><b>Copy this</b> (select all, then copy).</span></div><textarea aria-label="Your changes" readonly></textarea><div class="row"><span class="msg"></span><button type="button" data-e="cancel">Back</button></div>';
    var ta = ep.querySelector("textarea"); ta.value = txt; ta.focus(); ta.select();
  }
  pen.addEventListener("click", function (e) { e.stopPropagation(); pen.blur(); setEditing(!editing); });
  window.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest("#sfedit")) {
      if (e.key === "Escape") idle();
      else if (e.key === "Enter" && !e.shiftKey) {
        var s = ep.querySelector("[data-e=save],[data-e=pwgo]"); if (s) { e.preventDefault(); s.click(); }
      }
      return;
    }
    if ((e.key === "e" || e.key === "E") && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setEditing(!editing); }
    else if (e.key === "Escape" && editing) setEditing(false);
  }, true);
  apply();
})();
