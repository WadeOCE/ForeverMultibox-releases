/* Home page motion: hero scrub, the pinned "one key press, one window" story and the ember canvas.
   One passive scroll listener, at most one frame of work per animation frame, transforms only.
   With reduced motion (or no JS) the page is static and shows every step at once. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var root = document.documentElement;
  var hero = document.getElementById("hero");
  var copy = hero && hero.querySelector(".hero-copy");
  var keys = document.getElementById("keys");
  if (!hero || !keys) return;
  var steps = keys.querySelectorAll(".step");
  var bars = keys.querySelectorAll(".meter i");
  var screen = keys.querySelector(".screen");
  var spot = keys.querySelector(".spot");
  var label = spot.querySelector("b");
  // Window boxes in % of the five-window still: left, top, width, height, label, key cap shown
  var boxes = [
    [0, 0, 100, 100, "Five windows, one player", 0],
    [0, 0, 100, 66.9, "Window 1: your key press", 1],
    [0, 66.9, 24.9, 33.1, "Window 2: your key press", 1],
    [24.9, 66.9, 50.2, 33.1, "Windows 3 and 4: one press each", 1],
    [75.1, 66.9, 24.9, 33.1, "Window 5: your key press", 1],
    [0, 0, 100, 100, "Five windows, five presses", 0]
  ];
  var current = -1, ticking = false, on = false;

  function progress(r, vh) { // 0 when the top reaches the top of the screen, 1 when the bottom reaches the bottom
    var span = r.height - vh;
    return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  }
  function setStep(i) {
    if (i === current) return;
    current = i;
    for (var n = 0; n < steps.length; n++) steps[n].classList.toggle("on", n === i);
    for (var m = 0; m < bars.length; m++) bars[m].classList.toggle("on", m <= i);
    var b = boxes[i];
    spot.style.left = b[0] + "%"; spot.style.top = b[1] + "%";
    spot.style.width = b[2] + "%"; spot.style.height = b[3] + "%";
    spot.classList.toggle("all", !b[5]);
    spot.classList.toggle("right", b[0] > 50);
    spot.classList.toggle("low", b[1] > 0);
    label.textContent = b[4];
    spot.classList.toggle("key", !!b[5]);
    spot.classList.remove("pop");
    if (b[5]) { void spot.offsetWidth; spot.classList.add("pop"); }
  }
  function frame() {
    ticking = false;
    if (!on) return;
    var vh = window.innerHeight;
    var p = progress(hero.getBoundingClientRect(), vh);
    root.style.setProperty("--p", p.toFixed(4));
    copy.classList.toggle("gone", p > 0.6);
    var r = keys.getBoundingClientRect();
    var k = progress(r, vh);
    screen.style.setProperty("--k", Math.min(1, k * 4).toFixed(3));
    setStep(Math.min(steps.length - 1, Math.floor(k * steps.length)));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  function enable() {
    on = !reduce.matches;
    keys.classList.toggle("live", on);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    if (!on) {
      root.style.setProperty("--p", "0");
      copy.classList.remove("gone");
      for (var n = 0; n < steps.length; n++) steps[n].classList.add("on");
      return;
    }
    current = -1;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    frame();
  }

  /* ember particles: 42 on desktop, 16 on phones, DPR <= 1.5, paused when off screen, hidden tab or reduced motion */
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
    var n = W < 600 ? 16 : 42;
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

  function onReduce() { enable(); setRunning(); }
  if (reduce.addEventListener) reduce.addEventListener("change", onReduce);
  else if (reduce.addListener) reduce.addListener(onReduce);
  enable(); setRunning();
})();
