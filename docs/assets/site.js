/* Forever Multibox site: top bar and scroll reveals. Shared by every page. No dependencies, no tracking. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var top = document.querySelector(".top");
  var solidAt = top ? parseFloat(top.getAttribute("data-solid") || "0.1") : 0;

  /* top bar: see-through over the picture at the top, solid after */
  var ticking = false;
  function bar() {
    ticking = false;
    if (top) top.classList.toggle("solid", window.scrollY > window.innerHeight * solidAt);
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(bar); }
  }, { passive: true });
  bar();

  /* phone menu (<details>): close on a link, a click outside or Escape */
  var menu = document.querySelector(".pmenu");
  if (menu) {
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) menu.open = false; });
    document.addEventListener("click", function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); }
    });
  }

  /* inner pages: section heads and blocks fade in as they arrive */
  var main = document.querySelector("main.page");
  if (main) {
    var kids = main.children;
    for (var i = 0; i < kids.length; i++) {
      var t = kids[i].tagName;
      if (t === "H2") kids[i].classList.add("inkh");
      if (/^(H2|H3|TABLE|UL|OL|BLOCKQUOTE|DIV|FIGURE)$/.test(t) && !kids[i].classList.contains("noreveal")) kids[i].classList.add("reveal");
    }
  }

  /* Native scroll-driven animations need nothing more. Otherwise mark things read when they come into view.
     Anything already on screen (or above it) is shown at once, so nothing on screen ever blinks out. */
  var native = window.CSS && CSS.supports && CSS.supports("animation-timeline: view()");
  var items = document.querySelectorAll(".reveal, .ink, .inkh");
  function showAll() { for (var j = 0; j < items.length; j++) items[j].classList.add("is-read"); }
  if (native) return;
  if (reduce.matches || !("IntersectionObserver" in window)) { showAll(); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add("is-read"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0 });
  for (var k = 0; k < items.length; k++) {
    if (items[k].getBoundingClientRect().top < window.innerHeight * 0.88) items[k].classList.add("is-read");
    else io.observe(items[k]);
  }
  if (reduce.addEventListener) reduce.addEventListener("change", function () { if (reduce.matches) showAll(); });
})();
