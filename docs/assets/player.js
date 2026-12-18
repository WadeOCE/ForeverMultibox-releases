/* Forever Multibox in-page video player (shared by every design; same file in each folder).
   Click-to-load: nothing from YouTube is framed until a tile is clicked, then a
   youtube-nocookie iframe opens in a lightbox. Tiles stay real <a href> links to YouTube,
   so no-JS, middle-click and ctrl/cmd/shift-click still open YouTube as before.
   A tile opts in with data-video-id="<11-char id>" (and data-short="1" for a Short);
   data-video-title gives the player's title (falls back to the link text).
   Look comes from player.css; each design tunes it with the --fmbp-* custom properties. */
(function () {
  "use strict";
  var ID = /^[A-Za-z0-9_-]{11}$/;
  var doc = document, root = doc.documentElement;
  var box, frame, titleEl, ytLink, closeBtn, lastTile = null, openNow = false, savedPad = "";

  function build() {
    box = doc.createElement("div");
    box.className = "fmbp";
    box.hidden = true;
    box.innerHTML =
      '<div class="fmbp-back" data-fmbp-close></div>' +
      '<span class="fmbp-trap" tabindex="0" data-trap="start"></span>' +
      '<div class="fmbp-dlg" role="dialog" aria-modal="true" aria-labelledby="fmbp-title">' +
        '<div class="fmbp-bar">' +
          '<p class="fmbp-title" id="fmbp-title"></p>' +
          '<a class="fmbp-yt" target="_blank" rel="noopener">Watch on YouTube</a>' +
          '<button type="button" class="fmbp-x" aria-label="Close video" data-fmbp-close>' +
            '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">' +
            '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
          '</button>' +
        '</div>' +
        '<div class="fmbp-frame"></div>' +
      '</div>' +
      '<span class="fmbp-trap" tabindex="0" data-trap="end"></span>';
    doc.body.appendChild(box);
    frame = box.querySelector(".fmbp-frame");
    titleEl = box.querySelector(".fmbp-title");
    ytLink = box.querySelector(".fmbp-yt");
    closeBtn = box.querySelector(".fmbp-x");
    box.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("[data-fmbp-close]")) close();
    });
    /* focus trap: tabbing off either end (even out of the iframe) wraps round */
    box.addEventListener("focusin", function (e) {
      var w = e.target.getAttribute && e.target.getAttribute("data-trap");
      if (w === "end") ytLink.focus();
      else if (w === "start") (frame.querySelector("iframe") || closeBtn).focus();
    });
  }

  function titleOf(a) {
    var t = a.getAttribute("data-video-title");
    if (t) return t;
    return (a.textContent || "").replace(/\s+/g, " ").trim() || "Video";
  }

  function open(a) {
    var id = a.getAttribute("data-video-id");
    if (!ID.test(id || "")) return false;
    if (!box) build();
    var isShort = a.getAttribute("data-short") === "1";
    var title = titleOf(a);
    lastTile = a;
    box.classList.toggle("is-short", isShort);
    titleEl.textContent = title;
    ytLink.href = isShort ? "https://www.youtube.com/shorts/" + id : "https://www.youtube.com/watch?v=" + id;
    var f = doc.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&modestbranding=1&playsinline=1";
    f.title = title + " (YouTube video player)";
    f.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
    f.setAttribute("allowfullscreen", "");
    f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    frame.textContent = "";
    frame.appendChild(f);
    if (!openNow) {
      var sb = window.innerWidth - root.clientWidth; /* keep the page from shifting when the scrollbar goes */
      savedPad = doc.body.style.paddingRight;
      if (sb > 0) doc.body.style.paddingRight = sb + "px";
      root.classList.add("fmbp-lock");
    }
    openNow = true;
    box.hidden = false;
    closeBtn.focus({ preventScroll: true });
    return true;
  }

  function close() {
    if (!openNow) return;
    openNow = false;
    frame.textContent = ""; /* drop the iframe so sound stops */
    box.hidden = true;
    root.classList.remove("fmbp-lock");
    doc.body.style.paddingRight = savedPad;
    if (lastTile && doc.contains(lastTile)) lastTile.focus({ preventScroll: true });
  }

  /* Esc closes (capture phase, so a design's own Esc handlers don't also fire) */
  doc.addEventListener("keydown", function (e) {
    if (openNow && (e.key === "Escape" || e.key === "Esc")) { e.preventDefault(); e.stopPropagation(); close(); }
  }, true);

  doc.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[data-video-id]");
    if (a && open(a)) e.preventDefault();
  });

  /* Space on a focused tile plays it too (Enter already fires click on links) */
  doc.addEventListener("keydown", function (e) {
    if (e.key !== " " && e.key !== "Spacebar") return;
    var a = e.target.closest && e.target.closest("a[data-video-id]");
    if (a && a === e.target && open(a)) e.preventDefault();
  });
})();
