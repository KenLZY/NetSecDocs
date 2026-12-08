/* "On this page" pane with scrollspy.
   Builds a list of the page's h2/h3 headings in a pane on the right and
   highlights the section currently being read. Shown on wide screens only (CSS). */
(function () {
  "use strict";

  function build() {
    var content = document.querySelector(".main-content main") || document.querySelector(".main-content");
    var wrap = document.querySelector(".main-content-wrap");
    if (!content || !wrap) return;

    var heads = Array.prototype.filter.call(content.querySelectorAll("h2[id], h3[id]"), function (h) {
      return !h.closest(".fc-widget, details, .no_toc") && !h.classList.contains("no_toc") && h.textContent.trim();
    });
    if (heads.length < 2) return;

    var aside = document.createElement("aside");
    aside.className = "otp";
    aside.setAttribute("aria-label", "On this page");
    var title = document.createElement("div");
    title.className = "otp-title";
    title.textContent = "On this page";
    aside.appendChild(title);

    var list = document.createElement("ul");
    list.className = "otp-list";
    var links = [];
    var lastH2Index = -1;
    heads.forEach(function (h, i) {
      var li = document.createElement("li");
      li.className = "otp-item otp-" + h.tagName.toLowerCase();
      var a = document.createElement("a");
      a.href = "#" + h.id;
      // heading text without the anchor-link icon text
      var clone = h.cloneNode(true);
      clone.querySelectorAll(".anchor-heading").forEach(function (n) { n.remove(); });
      a.textContent = clone.textContent.trim();
      li.appendChild(a);
      list.appendChild(li);
      if (h.tagName === "H2") lastH2Index = i;
      links.push({ head: h, li: li, a: a, parent: h.tagName === "H3" ? lastH2Index : -1 });
    });
    aside.appendChild(list);

    var top = document.createElement("a");
    top.className = "otp-top";
    top.href = "#top";
    top.textContent = "↑ Back to top";
    aside.appendChild(top);

    wrap.appendChild(aside);
    document.body.classList.add("has-otp");

    var current = -1;
    function update() {
      var offset = 110; // px below the top of the viewport that counts as "reading"
      var idx = -1;
      for (var i = 0; i < links.length; i++) {
        if (links[i].head.getBoundingClientRect().top - offset <= 0) idx = i; else break;
      }
      // at the very bottom of the page, highlight the last section
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = links.length - 1;
      if (idx === current) return;
      current = idx;
      links.forEach(function (l, i) {
        l.li.classList.toggle("is-active", i === idx);
        l.li.classList.remove("is-parent");
      });
      if (idx >= 0) {
        var p = links[idx].parent;
        if (p >= 0) links[p].li.classList.add("is-parent");
        // keep the active entry visible inside the pane
        var li = links[idx].li, box = list.getBoundingClientRect(), r = li.getBoundingClientRect();
        if (r.top < box.top || r.bottom > box.bottom) {
          list.scrollTop += r.top - box.top - list.clientHeight / 3;
        }
      }
    }

    var ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; update(); }); }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
