/* ==========================================================
   HAKKU LABO, K.K. — the service detail pages (services/<name>/), 2026-12-20
   The header (floating from the start, hidden while scrolling down), the scroll progress, the menu, the entrances
   (the heading and the inquiry rise in once), the magnetic buttons, and the table of contents: the part being
   read is marked (aria-current). Without script the pages read the same; nothing is hidden.
   ========================================================== */
(() => {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  document.body.classList.add("is-ready");

  /* ---------- Entrances ---------- */
  $$("[data-delay]").forEach((el) => el.style.setProperty("--d", `${el.dataset.delay}ms`));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      });
    },
    { threshold: 0, rootMargin: "0px 0px -8% 0px" }
  );
  $$("[data-anim]").forEach((el) => io.observe(el));

  /* ---------- Header: the floating islands from the start, hidden while scrolling down ---------- */
  const header = $("#header");
  const progress = $("#scrollProgress");
  header.classList.add("is-scrolled");
  let lastY = scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (!document.body.classList.contains("is-open")) {
      header.classList.toggle("is-hidden", y > lastY && y > 600);
    }
    lastY = y;
    ticking = false;
  };
  addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---------- Mobile menu ---------- */
  const toggle = $("#menuToggle");
  const setMenu = (open) => {
    document.body.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    document.body.style.overflow = open ? "hidden" : "";
  };
  toggle.addEventListener("click", () => setMenu(!document.body.classList.contains("is-open")));
  $$("#nav a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  /* ---------- Table of contents: mark the part being read ---------- */
  // A part counts as being read once its heading has passed a line 30 % down the window; the last part that has
  // is marked (so the mark moves on as each heading goes by, and stays on the last part at the end of the page).
  const tocLinks = $$(".svp-toc a[href^='#']");
  const parts = tocLinks.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
  if (parts.length) {
    let current = null;
    const mark = () => {
      const line = innerHeight * 0.3;
      let active = parts[0];
      for (const p of parts) {
        if (p.getBoundingClientRect().top <= line) active = p;
      }
      if (active === current) return;
      current = active;
      tocLinks.forEach((a) => {
        if (a.hash.slice(1) === active.id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };
    let queued = false;
    addEventListener("scroll", () => {
      if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; mark(); }); }
    }, { passive: true });
    addEventListener("resize", mark);
    mark();
  }

  if (reduceMotion || !finePointer) return;

  /* ---------- Magnetic buttons ---------- */
  $$(".magnetic").forEach((btn) => {
    btn.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      btn.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
    });
    btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
  });
})();
