/* ==========================================================
   HAKKU LABO, K.K. — motion details (2026-12-18)
   What needs script; the rest is in css/motion.css and css/company.css.
   - Company: the corporate number rolls into place, digit by digit, as the card comes in; a wave runs out from
     Tokyo every ten seconds, drawn on a small canvas added to the map (2026-12-20), resting while the map is out of
     sight.
   - The closing banner: the paper plane flies its orbit once, the trail growing behind it.
   They start when js/main.js marks their card as revealed (.is-in); the two entrances leave the markup as it was
   when they end. Nothing runs for visitors who prefer reduced motion.
   ========================================================== */
(() => {
  "use strict";

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const $ = (s, root = document) => root.querySelector(s);

  // fn runs once, as soon as js/main.js adds .is-in to el (or right away if it already has)
  const whenIn = (el, fn) => {
    if (el.classList.contains("is-in")) return void fn();
    const mo = new MutationObserver(() => {
      if (!el.classList.contains("is-in")) return;
      mo.disconnect();
      fn();
    });
    mo.observe(el, { attributes: true, attributeFilter: ["class"] });
  };

  /* ---------- Company: the corporate number rolls into place ---------- */
  // Each digit gets a short strip (0–9, then 0 up to the digit) in a one-line window; the strips roll up one after
  // another. The number stays readable for screen readers (.corp-sr), and the plain text is put back at the end.
  const card = $("#company .corp__card");
  const num = card && $("[data-roll]", card);
  if (num && /^\d+$/.test(num.textContent.trim())) {
    const text = num.textContent.trim();
    whenIn(card, () => {
      const sr = document.createElement("span");
      sr.className = "corp-sr";
      sr.textContent = text;
      const roll = document.createElement("span");
      roll.className = "corp-roll";
      roll.setAttribute("aria-hidden", "true");
      [...text].forEach((ch, k) => {
        const to = 10 + +ch;
        const win = document.createElement("span");
        win.className = "corp-roll__d";
        const strip = document.createElement("span");
        strip.className = "corp-roll__s";
        strip.style.setProperty("--to", to);
        strip.style.setProperty("--k", k);
        for (let i = 0; i <= to; i++) {
          const d = document.createElement("span");
          d.textContent = i % 10;
          strip.appendChild(d);
        }
        win.appendChild(strip);
        roll.appendChild(win);
      });
      // the line is still hidden here (css/company.css fades it in a moment later), so the swap does not show
      num.replaceChildren(sr, roll);
      setTimeout(() => {
        roll.classList.add("is-rolling");
        setTimeout(() => { num.textContent = text; }, 1100 + text.length * 30 + 150);
      }, 400);
    });
  }

  /* ---------- Company: the ripple round Tokyo ---------- */
  // Every ten seconds a drop falls on Tokyo (css/company.css dips its light and springs it back) and a wave runs
  // slowly out across the water from it: a few crests with troughs between them, the first the tallest, each lower
  // as it spreads. The water is lit from the upper left, so every crest is bright on the side that faces the light
  // and in shade on the other, as on real water; that is what makes it read as a wave rather than a line.
  // It is drawn here, on a small canvas centred on Tokyo, pixel by pixel from the water's height and slope, so the
  // shading is smooth without any blur. It keeps the drop animation's own time, so the two never drift apart; while
  // the map is out of sight .is-away pauses the drop and the drawing stops, and both carry on where they were when it
  // comes back (a little before it shows).
  const map = card && $(".corp__map", card);
  const tokyo = map && $(".corp__tokyo", map);
  const cv = tokyo && "IntersectionObserver" in window ? document.createElement("canvas") : null;
  const ctx = cv && cv.getContext("2d");
  if (ctx) {
    const HALF = 108; // the canvas reaches this far from Tokyo each way (map px, as in css/company.css)
    const SPEED = 11; // how fast the wave runs out (map px a second)
    const WAVE = 15; // from one crest to the next (map px)
    const LEAD = 0.3; // the first crest leaves Tokyo this long after the drop (s)
    const FRONT = 5; // how sharply the water is calm again in front of the first crest (map px)
    const BACK = 15; // how far the crests trail behind the first (map px) ...
    const SPREAD = 1.4; // ... and how that grows as the wave spreads (map px a second)
    const SHARP = 1.1; // how much narrower the crests are than the troughs, as on water
    const FADE0 = 56, FADE1 = 96; // the wave dies away between these distances, ending on the inner faint ring (r 92)
    const CALM = 7, LIFE = 10.4; // and calms down between these times, so the water is still for the next drop (s)
    // the light comes from the upper left, along the diagonal (which halves the work: see fit). The colours
    // (r, g, b, strength): the lit and shaded sides of the slopes, and the crests' and troughs' own tint
    const LIT = [255, 255, 255, 0.8], SHADE = [24, 92, 184, 0.62];
    const CREST = [79, 203, 248, 0.26], TROUGH = [36, 120, 212, 0.1];
    // canvas pixels per css pixel at most: the shading is smooth, so finer pixels would add work but no detail
    const RES = 1.5;
    const LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
    const smooth = (a, b, x) => (x <= a ? 0 : x >= b ? 1 : ((x - a) / (b - a)) ** 2 * (3 - (2 * (x - a)) / (b - a)));

    // the water's height at r (map px) on a wave whose drop fell tau seconds ago
    const rise = (r, tau) => {
      const u = r - SPEED * (tau - LEAD); // ahead of (+) or behind (−) the first crest
      const back = BACK + SPREAD * tau;
      const env = u > 0 ? Math.exp(-((u / FRONT) ** 2)) : Math.exp(-((u / back) ** 2));
      const fade = smooth(0, 10, r) * (1 - smooth(FADE0, FADE1, r)) * (1 - smooth(CALM, LIFE, tau));
      const amp = fade / Math.sqrt(1 + r / 18); // lower as it spreads
      return amp * env * (2 * Math.exp(SHARP * (Math.cos((2 * Math.PI * u) / WAVE) - 1)) - 1);
    };

    cv.className = "corp__ripple";
    map.insertBefore(cv, tokyo);

    let n = 0; // the canvas's size in its own pixels
    let k = 1; // canvas px per map px
    let img, px, nb, start, at, mirror, cosL, height, slope;
    let shown = false; // something is on the canvas
    let drawn = ""; // the times last drawn

    // size the canvas to the pixels it covers on screen (the map's scale and the page's zoom included, at most RES a
    // css pixel), and list the pixels the wave can reach by their distance from Tokyo, half a pixel a step, so each
    // frame goes through them ring by ring. With the light along the diagonal the picture is the same on both sides
    // of it, so only one half is listed, and each pixel worked out is written to its mirror image as well. Each
    // pixel's place (at, mirror) and how squarely it faces the light (cosL) are kept in the order they are visited.
    const fit = () => {
      const w = cv.getBoundingClientRect().width;
      const m = Math.max(2, Math.min(640, Math.round(w * Math.min(RES, window.devicePixelRatio || 1))));
      if (m === n) return;
      n = cv.width = cv.height = m;
      k = n / (2 * HALF);
      img = ctx.createImageData(n, n);
      px = new Uint32Array(img.data.buffer);
      nb = Math.min(Math.ceil(n * Math.SQRT2), Math.ceil(FADE1 * k * 2) + 2);
      const c = n / 2;
      const count = new Uint32Array(nb + 1);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x <= y; x++) {
          const b = Math.floor(Math.hypot(x + 0.5 - c, y + 0.5 - c) * 2);
          if (b < nb) count[b + 1]++;
        }
      }
      start = new Uint32Array(nb + 1);
      for (let b = 0; b < nb; b++) start[b + 1] = start[b] + count[b + 1];
      const fill = start.slice(0, nb);
      at = new Uint32Array(start[nb]);
      mirror = new Uint32Array(start[nb]);
      cosL = new Float32Array(start[nb]);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x <= y; x++) {
          const dx = x + 0.5 - c, dy = y + 0.5 - c, d = Math.hypot(dx, dy);
          const b = Math.floor(d * 2);
          if (b >= nb) continue;
          const j = fill[b]++;
          at[j] = y * n + x;
          mirror[j] = x * n + y;
          cosL[j] = d ? (-(dx + dy) * Math.SQRT1_2) / d : 0; // 1 facing the light (up and to the left), −1 away
        }
      }
      height = new Float32Array(nb + 1);
      slope = new Float32Array(nb + 1);
      shown = false;
      drawn = "";
    };

    // the drop's clock: how long ago each drop still making waves fell (s), newest first. The drop animation itself
    // is read about once a second (reading it brings the page's styles up to date, which is work), and the time is
    // carried on from the frame's own time in between (the two run on the same clock).
    let drop = null, base = 0, delay = 0, period = 0, synced = -Infinity;
    const clock = (now) => {
      if (now - synced > 1000) {
        synced = now;
        if (!drop || drop.playState === "idle") {
          drop = tokyo.getAnimations({ subtree: true }).find((a) => a.animationName === "corp-drop") || null;
        }
        const t = drop && drop.currentTime;
        if (t == null) {
          drop = null;
          synced = now - 800; // look again shortly
        } else {
          const timing = drop.effect.getTiming();
          delay = +timing.delay || 0;
          period = +timing.duration || 0;
          base = now - t;
        }
      }
      if (!drop || !(period > 0)) return [];
      const x = (now - base - delay) / 1000; // since the first drop (s)
      if (x < 0) return [];
      const p = period / 1000, j = Math.floor(x / p);
      const taus = [];
      for (let i = 0, tau = x - j * p; i <= j && tau < LIFE; i++, tau += p) taus.push(tau);
      return taus;
    };

    const paint = (now) => {
      const taus = clock(now);
      const key = taus.map((x) => x.toFixed(3)).join();
      if (key === drawn) return;
      drawn = key;
      px.fill(0);
      if (taus.length) {
        // the water's height along a radius, half a pixel a step, then its slope
        for (let b = 0; b < nb; b++) {
          const r = (b + 0.5) / (2 * k);
          let h = 0;
          for (const tau of taus) h += rise(r, tau);
          height[b] = h;
        }
        height[nb] = 0;
        const step = (WAVE / (2 * Math.PI)) * 2 * k; // slope as a share of the steepest a wave of height 1 has
        slope[0] = 0;
        for (let b = 1; b < nb; b++) slope[b] = ((height[b - 1] - height[b + 1]) / 2) * step;
        // then each pixel: the crest's or trough's own tint, under the light or shade its slope catches
        for (let b = 1; b < nb; b++) {
          const h = height[b], s0 = slope[b];
          if (Math.abs(h) < 0.004 && Math.abs(s0) < 0.004) continue;
          const tint = h > 0 ? CREST : TROUGH;
          const ta = Math.min(1, Math.abs(h) * tint[3]);
          for (let j = start[b], e = start[b + 1]; j < e; j++) {
            const s = s0 * cosL[j]; // > 0 where the slope faces the light
            const lit = s > 0 ? LIT : SHADE;
            const la = Math.min(1, Math.abs(s) * lit[3]);
            const m = ta * (1 - la), a = la + m;
            if (a < 0.004) continue;
            const R = ((lit[0] * la + tint[0] * m) / a) | 0;
            const G = ((lit[1] * la + tint[1] * m) / a) | 0;
            const B = ((lit[2] * la + tint[2] * m) / a) | 0;
            const A = (a * 255 + 0.5) | 0;
            const v = LE ? (A << 24) | (B << 16) | (G << 8) | R : (R << 24) | (G << 16) | (B << 8) | A;
            px[at[j]] = px[mirror[j]] = v;
          }
        }
      }
      if (!taus.length && !shown) return;
      ctx.putImageData(img, 0, 0);
      shown = taus.length > 0;
    };

    let raf = 0, near = false, live = false, last = 0, resized = true;
    const frame = (now) => {
      raf = 0;
      if (!near) return;
      raf = requestAnimationFrame(frame);
      if (now - last < 30) return; // thirty drawings a second are plenty for so slow a wave
      last = now;
      if (resized) { resized = false; fit(); }
      paint(now);
    };
    const run = () => { if (live && near && !raf) raf = requestAnimationFrame(frame); };
    addEventListener("resize", () => { resized = true; drawn = ""; }, { passive: true });
    new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      map.classList.toggle("is-away", !near);
      synced = -Infinity; // the drop pauses and resumes with this: read its clock afresh
      run();
    }, { rootMargin: "80px 0px" }).observe(map);
    whenIn(card, () => { live = true; run(); });
  }

  /* ---------- the closing banner: the paper plane flies its orbit ---------- */
  // The markup holds the end state (the plane on the top of the ellipse, the trail drawn up to it). Where the trail
  // is shown (from 768 px), the plane is moved to the trail's start (in the orbit's faded left end) shortly before
  // the banner comes into view, and flies along it once the banner is in.
  const band = $(".cta-band__card");
  const orbit = band && $(".cta-band__orbit", band);
  const trail = orbit && $(".cta-band__trail", orbit);
  const craft = orbit && $(".cta-band__craft", orbit);
  const plane = orbit && $(".cta-band__plane", orbit);
  if (trail && craft && plane) {
    let total = 0;
    let state = "idle"; // idle → ready → flying → done
    const place = (f) => {
      const s = total * f;
      const p = trail.getPointAtLength(s);
      const a0 = trail.getPointAtLength(Math.max(s - 1, 0));
      const a1 = trail.getPointAtLength(Math.min(s + 1, total));
      const deg = (Math.atan2(a1.y - a0.y, a1.x - a0.x) * 180) / Math.PI;
      craft.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      plane.setAttribute("transform", `rotate(${(deg + 45).toFixed(1)})`); // the icon's nose points up and right
      trail.style.strokeDasharray = `${s.toFixed(1)} ${(total + 1).toFixed(1)}`;
    };
    const prepare = () => {
      if (state !== "idle" || !trail.getClientRects().length) return false;
      try { total = trail.getTotalLength(); } catch (_) { total = 0; }
      if (!(total > 0)) return false;
      place(0);
      orbit.classList.add("is-flying"); // its own layer while it moves (css/motion.css)
      state = "ready";
      return true;
    };
    const fly = () => {
      if (state !== "ready") return;
      state = "flying";
      const dur = 2500;
      const ease = (x) => 1 - Math.pow(1 - x, 3);
      let t0 = 0;
      const step = (now) => {
        if (!t0) t0 = now;
        const x = Math.min((now - t0) / dur, 1);
        place(ease(x));
        if (x < 1) return void requestAnimationFrame(step);
        state = "done";
        orbit.classList.add("is-landed");
        setTimeout(() => orbit.classList.remove("is-flying"), 1400); // after the landing halo
      };
      requestAnimationFrame(step);
    };
    // get ready a little before the banner scrolls into view
    const early = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      early.disconnect();
      if (!band.classList.contains("is-in")) prepare();
    }, { rootMargin: "0px 0px 35% 0px" });
    early.observe(band);
    whenIn(band, () => {
      if (state === "idle" && !prepare()) return;
      setTimeout(fly, 350);
    });
  }
})();
