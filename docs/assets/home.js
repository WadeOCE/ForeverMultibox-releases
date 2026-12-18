/* Home page motion: hero tilt, the "one player, five windows" story and the ember canvas.
   One passive scroll listener, at most one frame of work per animation frame, transforms only.
   No timed or automatic scrolling: the page only moves when the visitor scrolls.
   Desktop (wide and tall enough): the story pins for a short track and each step needs a small scroll.
   Phones: the story stays stacked, and each step's window lights up as its card scrolls in.
   With reduced motion (or no JS) the page is static and every step is shown at once. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var wide = window.matchMedia("(min-width: 801px) and (min-height: 560px)");
  var hero = document.getElementById("hero");
  var story = document.getElementById("story");
  if (!hero || !story) return;
  var screen = document.getElementById("screen");
  var steps = story.querySelectorAll(".step");
  var bars = story.querySelectorAll(".meter i");
  var wins = story.querySelectorAll(".desk .win");
  var current = -1, ticking = false, mode = "", io = null;

  // which desk windows are lit (already pressed) and active (this press), per step
  function plan(i) {
    var w = (steps[i].getAttribute("data-w") || "").split(" ");
    var act = [], lit = [];
    if (w[0] === "all" || w[0] === "") { for (var a = 0; a < 5; a++) lit.push(a); }
    else if (w[0] !== "") {
      for (var b = 0; b < w.length; b++) act.push(+w[b]);
      for (var c = 0; c < act[0]; c++) lit.push(c);
    }
    return { act: act, lit: lit };
  }
  function setStep(i) {
    if (i === current) return;
    current = i;
    story.setAttribute("data-s", String(i));
    var p = plan(i);
    for (var n = 0; n < steps.length; n++) steps[n].classList.toggle("on", n === i);
    for (var m = 0; m < bars.length; m++) bars[m].classList.toggle("on", m <= i);
    for (var k = 0; k < wins.length; k++) {
      wins[k].classList.toggle("active", p.act.indexOf(k) !== -1);
      wins[k].classList.toggle("lit", p.lit.indexOf(k) !== -1);
    }
  }
  function frame() {
    ticking = false;
    var vh = window.innerHeight;
    if (screen) screen.style.setProperty("--hp", Math.min(1, Math.max(0, window.scrollY / (vh * 0.8))).toFixed(3));
    if (mode !== "pin") return;
    var r = story.getBoundingClientRect();
    var span = r.height - vh;
    var k = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
    setStep(Math.min(steps.length - 1, Math.floor(k * steps.length)));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  function enable() {
    var next = reduce.matches ? "off" : (wide.matches ? "pin" : "io");
    if (next === mode) return;
    mode = next;
    story.classList.toggle("live", mode === "pin");
    story.classList.toggle("io", mode === "io");
    if (io) { io.disconnect(); io = null; }
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    current = -1;
    if (mode === "off") {
      if (screen) screen.style.removeProperty("--hp");
      story.removeAttribute("data-s");
      for (var n = 0; n < steps.length; n++) { steps[n].classList.add("on"); steps[n].classList.add("in"); }
      for (var k = 0; k < wins.length; k++) { wins[k].classList.remove("active"); wins[k].classList.add("lit"); }
      return;
    }
    for (var s = 0; s < steps.length; s++) steps[s].classList.remove("in");
    if (mode === "io") {
      story.removeAttribute("data-s");
      for (var q = 0; q < steps.length; q++) steps[q].classList.add("on");
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add("in"); io.unobserve(e.target); } });
        }, { rootMargin: "0px 0px -30% 0px", threshold: 0.2 });
        for (var t = 0; t < steps.length; t++) io.observe(steps[t]);
      } else {
        for (var u = 0; u < steps.length; u++) steps[u].classList.add("in");
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    frame();
  }

  /* forward glide (replaces CSS scroll-snap, which pulled small scrolls back): when a wheel or touch
     scroll stops a little short of the next section start, or of the next story step on desktop,
     glide on to it. Only in the direction the visitor scrolled, never backwards, never by itself,
     never after keyboard, find-in-page or link jumps, and never with reduced motion. */
  var sections = document.querySelectorAll(".snap");
  var dir = 0, lastInput = 0, gliding = false, endTimer = 0, touchY = null;
  function targets() {
    var y = window.scrollY, bar = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    var list = [];
    for (var i = 0; i < sections.length; i++) {
      var top = sections[i].getBoundingClientRect().top + y;
      list.push(sections[i] === story && mode === "pin" ? top : Math.max(0, top - bar));
    }
    if (mode === "pin") {
      var r = story.getBoundingClientRect(), span = r.height - window.innerHeight, st = r.top + y;
      for (var j = 1; j < steps.length; j++) list.push(Math.ceil(st + span * j / steps.length) + 1);
    }
    return list;
  }
  function settle() {
    endTimer = 0;
    if (gliding) { gliding = false; return; }
    if (reduce.matches || !dir || Date.now() - lastInput > 1200) return;
    var y = window.scrollY, reach = window.innerHeight * 0.35, best = null, t = targets();
    var max = document.documentElement.scrollHeight - window.innerHeight;
    for (var i = 0; i < t.length; i++) {
      var d = (t[i] - y) * dir;
      if (d > 2 && d <= reach && t[i] <= max && (best === null || d < (best - y) * dir)) best = t[i];
    }
    dir = 0;
    if (best !== null) { gliding = true; window.scrollTo({ top: best, behavior: "smooth" }); }
  }
  function input(d) { if (d) { dir = d > 0 ? 1 : -1; lastInput = Date.now(); gliding = false; } }
  window.addEventListener("wheel", function (e) { input(e.deltaY); }, { passive: true });
  window.addEventListener("touchstart", function (e) { touchY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (touchY === null) return;
    input(touchY - e.touches[0].clientY); touchY = e.touches[0].clientY;
  }, { passive: true });
  window.addEventListener("keydown", function () { dir = 0; });
  document.addEventListener("click", function () { dir = 0; });
  window.addEventListener("hashchange", function () { dir = 0; });
  if ("onscrollend" in window) window.addEventListener("scrollend", settle);
  else window.addEventListener("scroll", function () { clearTimeout(endTimer); endTimer = setTimeout(settle, 180); }, { passive: true });

  /* ember particles: 36 on desktop, 14 on phones, DPR <= 1.5, paused when off screen, hidden tab or reduced motion */
  var cv = document.getElementById("embers");
  var ctx = cv && cv.getContext && cv.getContext("2d");
  var parts = [], running = false, visible = true, raf = 0, W = 0, H = 0, lastW = -1;
  function spawn(any) {
    return { x: Math.random() * W, y: any ? Math.random() * H : H + 10, r: 0.6 + Math.random() * 1.9,
      vy: 0.25 + Math.random() * 0.75, vx: (Math.random() - 0.5) * 0.3, a: 0.35 + Math.random() * 0.6, ph: Math.random() * 6.28 };
  }
  function size() {
    if (!ctx) return;
    var w = cv.clientWidth;
    if (w === lastW || !w) return; // phones fire resize while the address bar moves: only rebuild when the width changes
    lastW = w;
    var dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = w; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = W < 600 ? 14 : 36;
    parts = [];
    for (var i = 0; i < n; i++) parts.push(spawn(true));
  }
  function draw() {
    raf = 0;
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i];
      q.y -= q.vy; q.ph += 0.02; q.x += q.vx + Math.sin(q.ph) * 0.25;
      if (q.y < -10) parts[i] = q = spawn(false);
      var fade = Math.min(1, q.y / (H * 0.5));
      ctx.fillStyle = "rgba(255," + (106 + (q.r * 30 | 0)) + ",26," + (q.a * fade).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.283); ctx.fill();
    }
    raf = requestAnimationFrame(draw);
  }
  function setRunning() {
    if (!ctx) return;
    var go = visible && !document.hidden && !reduce.matches;
    if (go) size();
    if (go && !running) { running = true; if (!raf) raf = requestAnimationFrame(draw); }
    else if (!go && running) { running = false; ctx.clearRect(0, 0, W, H); }
  }
  if (ctx) {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; setRunning(); }).observe(cv);
    }
    document.addEventListener("visibilitychange", setRunning);
    window.addEventListener("resize", size, { passive: true });
  }

  function listen(mq, fn) { if (mq.addEventListener) mq.addEventListener("change", fn); else if (mq.addListener) mq.addListener(fn); }
  listen(reduce, function () { enable(); setRunning(); });
  listen(wide, enable);
  enable(); setRunning();
})();
