/* The one-file version: each tool is a whole page kept in this file. It opens in its own frame the first
   time its tab is picked and stays there, so nothing typed is lost when switching tools. */
(function () {
  var box = document.getElementById("frames"), home = document.querySelector("main"), made = {}, title = document.title;
  function go() {
    var id = location.hash.slice(1), src = document.getElementById("p-" + id);
    if (!src || src.type !== "application/json") id = "";
    if (id && !made[id]) {
      var f = made[id] = document.createElement("iframe");
      f.title = document.querySelector('[data-tool="' + id + '"]').getAttribute("aria-label");
      f.allow = "clipboard-write; autoplay";
      f.srcdoc = JSON.parse(src.textContent);
      box.appendChild(f);
    }
    for (var k in made) made[k].hidden = k !== id;
    home.hidden = !!id; box.hidden = !id;
    document.documentElement.classList.toggle("intool", !!id);
    document.title = id ? made[id].title + " · " + title : title;
    document.querySelectorAll(".ctk-bar a").forEach(function (a) {
      if ((a.dataset.tool || "") === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (id) made[id].focus();
  }
  addEventListener("hashchange", go); go();
})();
