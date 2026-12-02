/* Storm HQ (Det 250): password boxes start hidden (dots) with a Show button that reveals
   what was typed (Captain Russell, 2 Dec 2026; from 22 Nov 2026 they started shown). Every
   password input on a page goes inside .d250-pw-wrap with a Show/Hide toggle, in high-contrast
   colors from shared/det250.css. The button keeps one width, so toggling never moves anything.
   Add data-pw-keep to an input that should get no toggle at all (the GitHub key).
   Load with <script src="../shared/pw.js" defer></script>; boxes added later are caught too. */
(function () {
  function wire(inp) {
    inp.setAttribute("data-pw", "");
    inp.spellcheck = false;
    inp.setAttribute("autocapitalize", "off");
    inp.setAttribute("autocorrect", "off");
    inp.classList.add("d250-pw");
    var wrap = document.createElement("span");
    wrap.className = "d250-pw-wrap";
    inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(inp);
    var b = document.createElement("button");
    b.type = "button";
    b.className = "d250-pw-eye";
    b.textContent = "Show";
    b.setAttribute("aria-label", "Show password");
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () {
      var hide = inp.type === "text";
      inp.type = hide ? "password" : "text";
      b.textContent = hide ? "Show" : "Hide";
      b.setAttribute("aria-label", hide ? "Show password" : "Hide password");
      b.setAttribute("aria-pressed", hide ? "false" : "true");
      inp.focus();
    });
    wrap.appendChild(b);
  }
  function scan() {
    var list = document.querySelectorAll("input[type=password]:not([data-pw]):not([data-pw-keep])");
    for (var i = 0; i < list.length; i++) wire(list[i]);
  }
  scan();
  if (window.MutationObserver) new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
})();
