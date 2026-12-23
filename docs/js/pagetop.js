/* ==========================================================
   HAKKU LABO, K.K. — the page top button (2026-12-21; its look and the rest: css/pagetop.css)
   As on 14fpc.com (its theme's script and its ring plugin, read there):
   - shown once the marker 100 px down the page (.pagetop-mark) is off the screen, hidden when it is back;
   - the ring's bar: the share of the page scrolled, scroll ÷ (page height − window height), as the length of a
     dash along the circle (r 27);
   - a click takes the page to the top: 500 ms, or 750 / 1000 / 1500 ms from more than 1,000 / 5,000 / 10,000 px
     away, easing out (cubic), one step a frame. Each step is placed at once: the page's own smooth scrolling
     (css/style.css) would otherwise ease every step again.
   Kept to the site's ways: with reduced motion the page goes to the top at once (the site moves nothing then);
   the bar is drawn once a frame, and not while the top page's opening keeps the page unlaid (js/main.js); on the
   top page the pass between the main visual and Why HackLab (js/hero-pass.js) does not start a move of its own
   while this one goes (html.pt-move, and the event pt:move stops one under way): the page passes through it as
   it does when the scroll bar is drawn.
   ========================================================== */
(() => {
  "use strict";

  const root = document.documentElement;
  const wrap = document.querySelector(".pagetop");
  const btn = wrap && wrap.querySelector(".pagetop__btn");
  const bar = btn && btn.querySelector(".pagetop__bar");
  if (!btn || !bar) return;

  /* ---------- the ring ---------- */
  const C = 2 * Math.PI * 27; // the circle's length
  bar.style.strokeDasharray = String(C);
  bar.style.strokeDashoffset = String(C);
  const held = () =>
    root.classList.contains("js") &&
    document.body.classList.contains("is-loading") &&
    !document.body.classList.contains("is-staged");
  let raf = 0;
  const draw = () => {
    raf = 0;
    if (held()) return;
    const max = root.scrollHeight - root.clientHeight;
    const y = window.pageYOffset || root.scrollTop || 0;
    const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    bar.style.strokeDashoffset = String(C * (1 - p));
  };
  const queue = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  if (held() && window.MutationObserver) {
    // drawn once the opening lets the page be laid out
    const mo = new MutationObserver(() => {
      if (held()) return;
      mo.disconnect();
      queue();
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
  queue();

  /* ---------- shown once the page has scrolled ---------- */
  const mark = document.querySelector(".pagetop-mark");
  if (mark && window.IntersectionObserver) {
    new IntersectionObserver((entries) => {
      entries.forEach((e) => wrap.classList.toggle("is-shown", !e.isIntersecting));
      queue();
    }).observe(mark);
  }

  /* ---------- to the top ---------- */
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let move = 0;
  const done = () => {
    move = 0;
    root.classList.remove("pt-move");
  };
  const toTop = () => {
    if (move) cancelAnimationFrame(move);
    const from = window.scrollY;
    if (reduce.matches) {
      done();
      scrollTo({ top: 0, left: 0, behavior: "instant" });
      return;
    }
    const d = Math.abs(from);
    const dur = d > 10000 ? 1500 : d > 5000 ? 1000 : d > 1000 ? 750 : 500;
    root.classList.add("pt-move");
    document.dispatchEvent(new Event("pt:move"));
    const t0 = performance.now();
    const step = (now) => {
      // (a frame's time can be a little before the click's: never below 0, or the first step would go down)
      const x = Math.min(1, Math.max(0, (now - t0) / dur));
      scrollTo({ top: from * Math.pow(1 - x, 3), left: 0, behavior: "instant" });
      if (x < 1) move = requestAnimationFrame(step);
      else done();
    };
    step(t0);
  };
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    toTop();
  });
})();
