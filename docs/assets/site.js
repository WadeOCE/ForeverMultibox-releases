/* Forever Multibox site: phone menu, and the top bar on inner pages. Shared by every page.
   No dependencies, no tracking, no scroll handling. */
(function () {
  "use strict";
  var top = document.querySelector(".top");

  /* inner pages: the top bar is see-through over the page picture, solid once you scroll past it
     (the home page does this in home.js, from the slideshow) */
  var head = document.querySelector(".pagehead");
  if (top && head && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { top.classList.toggle("solid", !es[0].isIntersecting); },
      { rootMargin: "-120px 0px 0px 0px", threshold: 0.5 }).observe(head);
  }

  /* phone menu (<details>): close on a link, a click outside or Escape */
  var menu = document.querySelector(".pmenu");
  if (menu) {
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) menu.open = false; });
    document.addEventListener("click", function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); }
    });
  }
})();
