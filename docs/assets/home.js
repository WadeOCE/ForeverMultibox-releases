/* Forever Multibox home page: the hero plays like a slideshow by itself, the videos grid reads
   videos.json, and one muted gameplay loop plays only while it is on screen.
   No scroll handling: the page uses plain native scrolling. */
(function () {
  "use strict";
  var DUR = 6500;                       // ms per slide (matches --dur in style.css)
  var show = document.getElementById("show");
  if (!show) return;
  var slides = [].slice.call(show.querySelectorAll(".slide"));
  var caps = [].slice.call(show.querySelectorAll(".cap"));
  var segs = [].slice.call(show.querySelectorAll(".seg"));
  var fills = segs.map(function (s) { return s.querySelector("b"); });
  var capsBox = document.getElementById("caps");
  var playBtn = show.querySelector(".ctl.play");
  var N = slides.length;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var cur = 0, elapsed = 0, last = 0;
  var userPaused = reduce;              // reduced motion: never auto-advance unless the visitor presses Play
  var hover = false, focusIn = false, hidden = document.hidden, offscreen = false;
  // an explicit Play wins over the hover/focus pauses until the next pointer-enter or focus-in
  // (otherwise pressing Play while on the controls would flip the label but never advance)
  var playOverride = false;
  var offTimer = 0;

  /* ---- lazy image loading: first slide is eager, the rest load when they are next ---- */
  function load(i) {
    var s = slides[(i + N) % N];
    if (!s || s.dataset.loaded) return;
    s.dataset.loaded = "1";
    [].forEach.call(s.querySelectorAll("img[data-src]"), function (img) {
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      img.removeAttribute("data-src");
      img.decoding = "async";
    });
  }
  slides[0].dataset.loaded = "1";
  function ready(img) { img.classList.add("ok"); }
  [].forEach.call(show.querySelectorAll(".slide img"), function (img) {
    if (img.complete && img.naturalWidth) ready(img);
    else img.addEventListener("load", function () { ready(img); });
  });

  // "stopped" is what the Play/Pause button shows: paused by the visitor, or held by hover/focus
  function stopped() { return userPaused || ((hover || focusIn) && !playOverride); }
  function paused() { return stopped() || hidden || offscreen; }

  function syncPaused() {
    var p = paused();
    show.classList.toggle("paused", p);
    // announce slide changes only when the visitor is driving
    capsBox.setAttribute("aria-live", userPaused ? "polite" : "off");
    playBtn.setAttribute("aria-label", stopped() ? "Play slideshow" : "Pause slideshow");
    show.classList.toggle("user-paused", userPaused);
  }

  function go(n, fromUser) {
    n = (n + N) % N;
    if (n === cur) { elapsed = 0; return; }
    load(n);
    var prev = cur;
    var leaving = slides[prev];
    // freeze the leaving slide at whatever opacity it shows now (1 normally; less if
    // the visitor clicks again mid-fade) so it never jumps, then fade the new one over it
    var op = parseFloat(getComputedStyle(leaving).opacity) || 0;
    slides.forEach(function (s, i) { if (i !== prev && i !== n) { s.classList.remove("is-off"); s.style.opacity = ""; } });
    leaving.style.opacity = op.toFixed(3);
    leaving.classList.remove("is-on");
    leaving.classList.add("is-off");
    clearTimeout(offTimer);
    offTimer = setTimeout(function () { leaving.classList.remove("is-off"); leaving.style.opacity = ""; }, 1600);

    // restart the Ken Burns on the incoming slide
    var on = slides[n];
    on.classList.remove("is-off");
    on.style.opacity = "";
    void on.offsetWidth;
    on.classList.add("is-on");

    caps[prev].classList.remove("is-on");
    caps[prev].setAttribute("aria-hidden", "true");
    caps[n].classList.add("is-on");
    caps[n].removeAttribute("aria-hidden");

    segs.forEach(function (s, i) {
      s.classList.toggle("is-on", i === n);
      s.classList.toggle("done", i < n);
      if (i === n) s.setAttribute("aria-current", "true"); else s.removeAttribute("aria-current");
      fills[i].style.transform = i < n ? "scaleX(1)" : "scaleX(0)";
    });
    cur = n;
    elapsed = 0;
    load(n + 1);                         // warm the next one
    desk.reset();
  }

  /* ---- slide 3: light up one window at a time, like one key press each ---- */
  var desk = (function () {
    var wins = [].slice.call(show.querySelectorAll(".desk .win"));
    var lit = -1;
    return {
      tick: function (t) {
        if (cur !== 2 || !wins.length || reduce) return;
        var i = Math.min(wins.length - 1, Math.floor((t - 900) / 1000));
        if (i !== lit) {
          wins.forEach(function (w, k) { w.classList.toggle("hit", k === i); });
          lit = i;
        }
      },
      reset: function () { lit = -1; wins.forEach(function (w) { w.classList.remove("hit"); }); }
    };
  })();

  function frame(now) {
    var dt = last ? Math.min(now - last, 100) : 0;
    last = now;
    if (!paused()) {
      elapsed += dt;
      if (elapsed >= DUR) go(cur + 1);
    }
    fills[cur].style.transform = "scaleX(" + Math.min(1, elapsed / DUR).toFixed(4) + ")";
    desk.tick(elapsed);
    requestAnimationFrame(frame);
  }

  /* ---- controls ---- */
  segs.forEach(function (s, i) { s.addEventListener("click", function () { go(i, true); }); });
  show.querySelector(".ctl.prev").addEventListener("click", function () { go(cur - 1, true); });
  show.querySelector(".ctl.next").addEventListener("click", function () { go(cur + 1, true); });
  playBtn.addEventListener("click", function () {
    // the button always does what its icon shows: Play when the show is stopped (even if only
    // held by hover or focus on the controls), Pause when it is running
    if (stopped()) { userPaused = false; playOverride = true; if (elapsed >= DUR) elapsed = 0; }
    else { userPaused = true; playOverride = false; }
    syncPaused();
  });
  show.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest("a")) return;
    if (e.key === "ArrowRight") { go(cur + 1, true); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { go(cur - 1, true); e.preventDefault(); }
  });

  /* pause while the pointer rests on the words, buttons or controls (not the whole picture,
     or a resting mouse would stop the show), while anything inside has keyboard focus,
     while the tab is hidden, and while the hero is scrolled away */
  [show.querySelector(".hero-inner"), show.querySelector(".controls")].forEach(function (el) {
    el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hover = true; playOverride = false; syncPaused(); } });
    el.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { hover = false; syncPaused(); } });
  });
  show.addEventListener("focusin", function (e) {
    if (e.target.matches(":focus-visible")) { focusIn = true; playOverride = false; syncPaused(); }
  });
  show.addEventListener("focusout", function (e) {
    if (!show.contains(e.relatedTarget)) { focusIn = false; syncPaused(); }
  });
  document.addEventListener("visibilitychange", function () { hidden = document.hidden; last = 0; syncPaused(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { offscreen = !es[0].isIntersecting; syncPaused(); }, { threshold: 0.25 }).observe(show);
  }

  /* swipe on phones */
  var sx = 0, sy = 0, st = 0;
  show.addEventListener("touchstart", function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
  show.addEventListener("touchend", function (e) {
    var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - st < 800) go(cur + (dx < 0 ? 1 : -1), true);
  }, { passive: true });

  caps.forEach(function (c, i) { if (i) c.setAttribute("aria-hidden", "true"); });
  syncPaused();
  // load slide 2 after the first paint settles, the rest on demand
  if (document.readyState === "complete") load(1); else window.addEventListener("load", function () { load(1); });
  requestAnimationFrame(frame);

  /* ---- header turns solid after the first screen ---- */
  var top = document.getElementById("top");
  if (top && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { top.classList.toggle("solid", !es[0].isIntersecting); },
      { rootMargin: "-80px 0px 0px 0px", threshold: 0.12 }).observe(show);
  }
})();

/* ---- videos grid from videos.json ---- */
(function () {
  var box = document.getElementById("videos");
  if (!box || !window.fetch) return;
  var count = parseInt(box.getAttribute("data-count"), 10) || 6;
  var LOCAL = ["jFae9Br3tr8", "WvV_FLe-AE0", "AHltU3bZoMY", "iYIs6LODwk0", "BLZE30ajLJQ"];
  function fallback() {
    box.textContent = "";
    var p = document.createElement("p");
    p.appendChild(document.createTextNode("Our videos are on "));
    var l = document.createElement("a");
    l.href = "https://www.youtube.com/@ForeverMultibox";
    l.textContent = "YouTube";
    p.appendChild(l);
    p.appendChild(document.createTextNode("."));
    box.appendChild(p);
  }
  fetch("videos.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then(function (data) {
      var shown = 0;
      // one row: the newest long video first (wide tile), then the newest shorts
      var all = (data.videos || []).filter(function (v) { return /^[A-Za-z0-9_-]{11}$/.test(v.id || ""); });
      var longOne = all.filter(function (v) { return v.kind === "long"; })[0];
      // hand-picked shorts from across the channel (different days, different footage),
      // then the newest others if a pick is missing
      var picks = (box.getAttribute("data-picks") || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
      var chosen = picks.map(function (id) { return all.filter(function (v) { return v.id === id && v !== longOne; })[0]; }).filter(Boolean);
      var rest = all.filter(function (v) { return v !== longOne && v.kind !== "long" && chosen.indexOf(v) < 0; });
      var list = (longOne ? [longOne] : []).concat(chosen, rest);
      // data-count = number of shorts; the wide long-video tile comes on top of that
      list.slice(0, count + (longOne ? 1 : 0)).forEach(function (v) {
        var a = document.createElement("a");
        a.className = v.kind === "long" ? "vid long" : "vid";
        a.setAttribute("aria-label", (v.title || "Video") + " (play video)");
        a.href = "https://www.youtube.com/watch?v=" + v.id;
        a.setAttribute("data-video-id", v.id);
        a.setAttribute("data-video-title", v.title || "Video");
        if (v.kind !== "long") a.setAttribute("data-short", "1");
        var th = document.createElement("span");
        th.className = "th";
        var img = document.createElement("img");
        // local poster when we have one (sharp, right shape); YouTube's picture otherwise
        var yt = "https://img.youtube.com/vi/" + v.id + "/hqdefault.jpg";
        if (LOCAL.indexOf(v.id) >= 0) {
          img.src = "assets/img/v/" + v.id + ".webp";
          img.onerror = function () { img.onerror = null; img.src = yt; a.classList.add("yt"); };
        } else { img.src = yt; a.classList.add("yt"); }
        img.alt = "";
        img.width = 480; img.height = 360;
        img.loading = "lazy"; img.decoding = "async";
        img.referrerPolicy = "no-referrer";
        var pl = document.createElement("span");
        pl.className = "pl"; pl.setAttribute("aria-hidden", "true");
        th.appendChild(img); th.appendChild(pl);
        var t = document.createElement("span");
        t.className = "t";
        t.textContent = v.title || "Watch on YouTube";
        var m = document.createElement("small");
        m.textContent = (v.kind === "long" ? "Video" : "Short") + (v.date ? " · " + v.date : "");
        a.appendChild(th); a.appendChild(t); a.appendChild(m);
        box.appendChild(a);
        shown++;
      });
      if (!shown) fallback();
    })
    .catch(fallback);
})();

/* ---- the one gameplay loop: poster first, loads and plays only while on screen,
   paused off-screen, never starts by itself with reduced motion or Save-Data ---- */
(function () {
  var box = document.getElementById("loop");
  if (!box) return;
  var v = box.querySelector("video"), btn = box.querySelector(".loopbtn");
  if (!v || !btn) return;
  var mq = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  var saveData = navigator.connection && navigator.connection.saveData;
  var auto = !(mq && mq.matches) && !saveData;
  var visible = false, userPaused = false;
  function state() {
    var playing = !v.paused;
    box.classList.toggle("is-paused", !playing);
    btn.setAttribute("aria-label", playing ? "Pause video" : "Play video");
  }
  function play() { var p = v.play(); if (p && p.catch) p.catch(function () { state(); }); }
  v.addEventListener("play", state);
  v.addEventListener("pause", state);
  btn.hidden = false;
  btn.addEventListener("click", function () {
    if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); }
  });
  if (mq && mq.addEventListener) mq.addEventListener("change", function () {
    auto = !mq.matches && !saveData;
    if (!auto && !v.paused) v.pause();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (!visible) { if (!v.paused) v.pause(); }
      else if (auto && !userPaused) play();
    }, { threshold: 0.35 }).observe(box);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { if (!v.paused) v.pause(); }
    else if (visible && auto && !userPaused) play();
  });
  state();
})();
