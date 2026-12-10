/* Documents and Policy: the one unlock box for the protected plans and OPORDs.
   Used by documents/index.html and documents/opords/. The password is checked
   against restricted/vault.json in the browser and kept in sessionStorage
   d250-docs-pass (shared with the ODT Tool and the hub sign-in), so one unlock
   opens every protected file in this tab.

   D250DocVault.mount(el, {root, what, onChange(unlocked, animate)}) renders the box
   into el and resolves with the vault file list (or null if it didn't load).
   D250DocVault.nudge() scrolls to the box and makes it glow.
*/
(function(){
  const KEY = "d250-docs-pass";
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let V = null, box = null, onChange = () => {}, what = "Plans and OPORDs";
  const api = {unlocked:false, vault:null};

  async function check(pass){
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({name:"PBKDF2", salt:b64(V.salt), iterations:V.iter, hash:"SHA-256"}, base, {name:"AES-GCM", length:256}, false, ["decrypt"]);
    const c = b64(V.check);
    await crypto.subtle.decrypt({name:"AES-GCM", iv:c.subarray(0, 12)}, key, c.subarray(12));
  }
  const LOCK = '<svg class="i-lk" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><svg class="i-un" style="overflow:visible" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V3.8a4 4 0 0 1 8 0v1.4"/></svg>';

  function set(on, animate){
    api.unlocked = on;
    onChange(on, animate);
  }
  // A locked row asks for the sign-in (the shared name and PIN pop-out), then opens what it can
  api.nudge = function(){
    if (!window.D250Profile) return;
    window.D250Profile.prompt({need:"cadet", title:what}).then(async () => {
      let saved = null; try { saved = sessionStorage.getItem(KEY); } catch(_){}
      if (saved && V){ try { await check(saved); set(true, true); return; } catch(_){} }
      location.reload();
    });
  };
  api.mount = async function(el, opts){
    opts = opts || {};
    onChange = opts.onChange || onChange;
    what = opts.what || what;
    box = el;
    // No box on the page (Captain Russell, 10 Dec 2026): the Sign in in the bar is the one way in,
    // and a locked row opens the same sign-in. el stays as a hidden marker.
    box.hidden = true; box.innerHTML = '<span class="vt"></span>';
    try {
      V = await fetch((opts.root || "") + "restricted/vault.json").then(r => { if(!r.ok) throw 0; return r.json(); });
    } catch(_){ return null; }
    api.vault = V;
    let saved = null; try { saved = sessionStorage.getItem(KEY); } catch(_){}
    if(saved){ try { await check(saved); set(true, false); } catch(_){ try { sessionStorage.removeItem(KEY); } catch(__){} } }
    return V;
  };
  window.D250DocVault = api;
})();
