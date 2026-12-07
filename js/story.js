/* House of Kalapalika : DEH — template 2 scroll story
   11 clips (A→B ... K→L), each with its own scroll length from config.js.
   Placeholder mode animates the illustrated artisan scene.
   Frames mode scrubs real image sequences, blending clip ends together. */
(() => {
  "use strict";
  const story = document.getElementById("story");
  if (!story) return;

  const CFG = window.DEH_STORY;
  const CLIPS = CFG.clips;
  const LAST = CLIPS.length; // keyframe index of L
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const L = (n) => story.querySelector(`[data-l="${n}"]`);
  const isMobile = () => window.innerWidth < 768;
  const narrowMQ = window.matchMedia("(max-width: 899px)"); // matches the card layout breakpoint in styles.css
  const narrow = () => narrowMQ.matches;
  const rad = (d) => (d * Math.PI) / 180;
  const fade = (k, a, b, f = 0.1) => Math.min(clamp((k - (a - f)) / f), clamp((b + f - k) / f));

  /* ---------- Scroll length per clip ---------- */
  const totalVh = CLIPS.reduce((s, c) => s + c.vh, 0) + (CFG.endHoldVh || 0);
  const vhScale = () => (isMobile() ? 0.8 : 1);
  const setHeight = () => { story.style.height = `calc(${(totalVh * vhScale()).toFixed(1)}vh + 100vh)`; };
  setHeight();

  // scroll progress → keyframe position k (0 = A ... 11 = L), plus clip and local t
  const locate = () => {
    const dist = story.offsetHeight - window.innerHeight;
    const p = clamp(-story.getBoundingClientRect().top / dist);
    let s = p * totalVh;
    for (let i = 0; i < CLIPS.length; i++) {
      if (s < CLIPS[i].vh) return { p, k: i + s / CLIPS[i].vh, clip: i, t: s / CLIPS[i].vh };
      s -= CLIPS[i].vh;
    }
    return { p, k: LAST, clip: CLIPS.length - 1, t: 1 };
  };

  /* ---------- Pose tracks: [[k, value], ...] with eased blending ---------- */
  const track = (stops, k) => {
    if (k <= stops[0][0]) return stops[0][1];
    for (let i = 0; i < stops.length - 1; i++) {
      const [k0, v0] = stops[i], [k1, v1] = stops[i + 1];
      if (k <= k1) {
        const t = smooth(clamp((k - k0) / (k1 - k0)));
        return Array.isArray(v0) ? v0.map((v, j) => v + (v1[j] - v) * t) : v0 + (v1 - v0) * t;
      }
    }
    return stops[stops.length - 1][1];
  };

  // Front view
  const S = 0.95, HIP_Y = 690;
  const ART_X = [[0, -260], [0.95, 800], [9.5, 800], [10, 1300], [11, 1300]];
  const ARM_L = [[0, 6], [1, 4], [1.3, 40], [1.55, -40], [1.85, -118], [2.5, -118], [8.85, -100], [9.45, -100], [9.6, 6], [11, 6]];
  const ARM_R = [[0, -6], [8.5, -6], [8.85, 100], [9.45, 100], [9.6, -6], [11, -6]];
  // High angle view
  const HAND_L = [[2.5, [650, 270]], [3, [650, 270]], [3.3, [440, 330]], [3.5, [470, 300]], [3.95, [760, 430]], [4.3, [760, 430]],
    [4.6, [480, 320]], [4.85, [640, 280]], [5.4, [640, 280]], [5.65, [470, 720]], [5.8, [480, 700]], [6.05, [800, 470]],
    [6.3, [800, 470]], [6.6, [640, 280]], [9, [640, 280]]];
  const HAND_R = [[2.5, [960, 270]], [4.3, [960, 270]], [4.55, [1190, 490]], [4.7, [1180, 480]], [4.95, [860, 440]], [5.25, [860, 440]],
    [5.5, [1190, 480]], [5.75, [960, 270]], [6.3, [960, 270]], [6.55, [875, 520]]];
  const STIR_FROM = 6.55, STIR_TO = 7.95, CENTER = [800, 520];

  const KEYS = "ABCDEFGHIJKL";

  /* ---------- Elements ---------- */
  const scene = $(".story-scene", story);
  const el = {};
  ["front", "top", "artisan", "legL", "legR", "armL", "armR", "fOlives", "fCruet", "fHoney", "fOats", "fComb", "fBowl", "fOil",
    "fStream", "fCruetHeld", "fCruetBody", "fMolds", "fFillRect", "fFillOval", "fPour", "fBars", "fBand", "wash", "tDipperRest", "tSpoonRest", "tWaxRest",
    "tOil", "tStir", "tSwirl", "tOatsIn", "tWaxIn", "tBatter", "tDrip", "tOatsFall", "tArmL", "tArmR", "tDipperHeld",
    "tSpoonHeld", "tWaxHeld", "tPaddle", "tPaddleLine", "tHandL", "tHandR"].forEach((n) => { el[n] = L(n); });
  const bars = $$('[data-l="fBars"] .bar', story);
  const cards = $$(".story-card", story);
  const chapters = $$(".chapter", story);
  const caption = $("[data-story-caption]", story);
  const progressBar = $(".story-progress", story);
  const cureDay = $("[data-cure-day]", story);
  const cureBar = $("[data-cure-bar]", story);
  const band = $(".story-band", story);

  const op = (node, v) => { node.style.opacity = v.toFixed(3); };
  const tf = (node, v) => node.setAttribute("transform", v);

  let lastMobile = null;
  const fitScene = () => {
    const m = isMobile();
    if (m === lastMobile) return;
    lastMobile = m;
    scene.setAttribute("viewBox", m ? "320 120 960 780" : "0 0 1600 900");
    setHeight();
  };

  /* ---------- Placeholder scene ---------- */
  const renderScene = (k) => {
    const kk = reduce ? Math.round(k * 4) / 4 : k; // reduced motion: positions step instead of glide

    // camera: front (A to C, J to L) ↔ high angle (D to I)
    const rise = clamp((k - 2.35) / 0.6), sweep = clamp((k - 8.35) / 0.6);
    const frontO = k < 5.5 ? 1 - rise : sweep;
    op(el.front, frontO);
    op(el.top, 1 - frontO);
    if (!reduce) {
      // camera rises (C to D), comes back down (I to J), then moves in on the bars (J to K)
      const fs = (1 + 0.12 * (1 - frontO)) * (1 + 0.45 * smooth(clamp((k - 9.6) / 0.4)));
      tf(el.front, `translate(780 560) scale(${fs.toFixed(3)}) translate(-780 -560)`);
      const ts = 0.9 + 0.1 * (1 - frontO);
      tf(el.top, `translate(800 520) scale(${ts.toFixed(3)}) translate(-800 -520)`);
    }
    band.style.opacity = (k < 5.5 ? 1 : 0) + "";

    /* front view */
    if (frontO > 0.01) {
      const x = track(ART_X, kk);
      tf(el.artisan, `translate(${x.toFixed(1)} ${HIP_Y}) scale(${S})`);
      const walking = (k > 0 && k < 0.95) || (k > 9.5 && k < 10);
      const leg = walking && !reduce ? Math.sin(x / 34) * 22 : 0;
      tf(el.legL, `translate(-26 0) rotate(${leg.toFixed(1)})`);
      tf(el.legR, `translate(26 0) rotate(${(-leg).toFixed(1)})`);
      const aL = track(ARM_L, kk) + leg * 0.6;
      const aR = track(ARM_R, kk) - leg * 0.6;
      tf(el.armL, `translate(-70 -228) rotate(${aL.toFixed(1)})`);
      tf(el.armR, `translate(70 -228) rotate(${aR.toFixed(1)})`);

      // hand of his right arm (viewer's left) in scene units
      const hx = x + S * (-70 - 160 * Math.sin(rad(aL)));
      const hy = HIP_Y + S * (-228 + 160 * Math.cos(rad(aL)));

      // olive oil: picked up from the olive station, tilted over the bowl
      const holding = k > 1.45 && k < 2.6;
      op(el.fCruet, k < 1.45 ? 1 : 0);
      op(el.fCruetHeld, holding ? 1 : 0);
      const tilt = -125 * clamp((-aL - 40) / 78);
      tf(el.fCruetHeld, `translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${tilt.toFixed(1)})`);
      const pouring = clamp((k - 1.8) / 0.15) * (k < 2.55 ? 1 : 0);
      if (pouring > 0) {
        const c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt));
        const sx = hx + (0 * c - -56 * s), sy = hy + (0 * s + -56 * c);
        el.fStream.setAttribute("d", `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${(sx - 6).toFixed(1)} ${((sy + 540) / 2).toFixed(1)} 800 538`);
      }
      op(el.fStream, pouring);
      op(el.fOil, clamp((k - 1.9) / 0.4));

      const stations = k < 5.5 ? 1 : 0;
      op(el.fOlives, stations); op(el.fHoney, stations); op(el.fOats, stations);
      op(el.fBowl, k < 5.5 ? 1 : 0);
      op(el.fPour, fade(k, 8.95, 9.4));
      // the bowl pours over the oval cavities first, then slides left over the rectangular ones
      if (!reduce) tf(el.fPour, `translate(${(200 * (1 - smooth(clamp((k - 9.12) / 0.12)))).toFixed(1)} 0)`);
      op(el.fMolds, fade(k, 8.95, 9.62));
      op(el.fFillOval, clamp((k - 9.0) / 0.12));
      op(el.fFillRect, clamp((k - 9.24) / 0.14));
      op(el.fBars, k > 9.55 ? 1 : 0);
      // unmoulded bars are stacked one at a time
      bars.forEach((b) => {
        const t0 = 9.62 + +b.dataset.d + +b.dataset.i * 0.06;
        const t = reduce ? (k > t0 ? 1 : 0) : smooth(clamp((k - t0) / 0.1));
        b.style.opacity = clamp(t * 3).toFixed(3);
        b.setAttribute("transform", `translate(0 ${(-26 * (1 - t)).toFixed(1)})`);
      });
      op(el.fBand, clamp((k - 10.35) / 0.5));
      if (!reduce) tf(el.fBand, `translate(0 ${(-30 * (1 - clamp((k - 10.35) / 0.5))).toFixed(1)})`);
    }

    /* high angle view */
    if (frontO < 0.99) {
      let hL = track(HAND_L, kk), hR = track(HAND_R, kk);
      let stirA = 0;
      if (k >= STIR_FROM) {
        if (k <= STIR_TO) {
          stirA = reduce ? 0 : (k - STIR_FROM) / (STIR_TO - STIR_FROM) * 3 * 360;
          hR = [CENTER[0] + 75 * Math.cos(rad(stirA)), CENTER[1] + 75 * Math.sin(rad(stirA))];
        } else {
          const t = smooth(clamp((k - STIR_TO) / 0.3));
          hR = [875 + (990 - 875) * t, 520];
          stirA = 3 * 360;
        }
      }
      el.tArmL.setAttribute("x2", hL[0].toFixed(1)); el.tArmL.setAttribute("y2", hL[1].toFixed(1));
      el.tArmR.setAttribute("x2", hR[0].toFixed(1)); el.tArmR.setAttribute("y2", hR[1].toFixed(1));
      tf(el.tHandL, `translate(${hL[0].toFixed(1)} ${hL[1].toFixed(1)})`);
      tf(el.tHandR, `translate(${hR[0].toFixed(1)} ${hR[1].toFixed(1)})`);

      // honey dipper (E)
      const dip = k > 3.45 && k < 4.6;
      op(el.tDipperRest, dip ? 0 : 1);
      op(el.tDipperHeld, dip ? 1 : 0);
      tf(el.tDipperHeld, `translate(${hL[0].toFixed(1)} ${hL[1].toFixed(1)})`);
      const drip = fade(k, 3.95, 4.3, 0.08);
      if (drip > 0) el.tDrip.setAttribute("d", `M${(hL[0] + 10).toFixed(1)} ${(hL[1] + 36).toFixed(1)} Q${(hL[0] + 30).toFixed(1)} ${(hL[1] + 70).toFixed(1)} 800 520`);
      op(el.tDrip, drip);
      op(el.tSwirl, clamp((k - 4.0) / 0.3));

      // rolled oats from the wooden spoon (F)
      const spoon = k > 4.6 && k < 5.5;
      op(el.tSpoonRest, spoon ? 0 : 1);
      op(el.tSpoonHeld, spoon ? 1 : 0);
      tf(el.tSpoonHeld, `translate(${hR[0].toFixed(1)} ${hR[1].toFixed(1)})`);
      const fall = fade(k, 4.98, 5.25, 0.05);
      op(el.tOatsFall, fall);
      if (fall > 0) {
        const d = reduce ? 40 : ((k - 4.93) * 260) % 70;
        tf(el.tOatsFall, `translate(${(hR[0] - 40).toFixed(1)} ${(hR[1] + 20 + d).toFixed(1)})`);
      }
      op(el.tOatsIn, clamp((k - 5.0) / 0.3));

      // honey wash and beeswax (G)
      const wash = smooth(clamp((k - 5.3) / 0.7));
      tf(el.wash, `translate(0 ${(-780 * (1 - wash)).toFixed(1)})`);
      const wax = k > 5.72 && k < 6.25;
      op(el.tWaxRest, k < 5.72 ? 1 : 0);
      op(el.tWaxHeld, wax ? 1 : 0);
      tf(el.tWaxHeld, `translate(${hL[0].toFixed(1)} ${(hL[1] - 26).toFixed(1)})`);
      op(el.tWaxIn, Math.min(clamp((k - 6.2) / 0.1), 1 - clamp((k - 7.0) / 0.6)));

      // stirring into batter (H, I)
      tf(el.tStir, `rotate(${(stirA * 0.35).toFixed(1)} 800 520)`);
      op(el.tStir, 1 - clamp((k - 7.5) / 0.5));
      op(el.tBatter, clamp((k - 7.3) / 0.6));
      const paddle = fade(k, 6.45, 8.6);
      op(el.tPaddle, paddle);
      if (paddle > 0) {
        const end = k <= STIR_TO
          ? [CENTER[0] + 0.35 * (hR[0] - CENTER[0]), CENTER[1] + 0.35 * (hR[1] - CENTER[1])]
          : [860, 530];
        el.tPaddleLine.setAttribute("d", `M${hR[0].toFixed(1)} ${hR[1].toFixed(1)} L${end[0].toFixed(1)} ${end[1].toFixed(1)}`);
      }
    }

    const ci = Math.min(CLIPS.length - 1, Math.floor(k));
    const c = CLIPS[ci];
    caption.textContent = `Video placeholder · Clip ${ci + 1} (${c.from} to ${c.to}): ${c.label}`;
  };

  /* ---------- Frames mode ---------- */
  const canvas = $(".story-canvas", story);
  const ctx = canvas.getContext("2d");
  let frames = null;
  if (CFG.enabled) {
    story.classList.add("has-frames");
    canvas.classList.add("is-loading");
    const base = isMobile() ? "assets/frames/mobile/" : "assets/frames/desktop/";
    frames = CLIPS.map((c) => new Array(c.count));
    const load = (ci, fi) => new Promise((res) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => { frames[ci][fi] = img; canvas.classList.remove("is-loading"); requestTick(); res(); };
      img.onerror = res;
      img.src = `${base}${CLIPS[ci].id}/${String(fi + 1).padStart(CFG.digits, "0")}.${CFG.ext}`;
    });
    // load the clip in view first, then the rest in order
    (async () => {
      const order = CLIPS.map((_, i) => i).sort((a, b) => Math.abs(a - locate().clip) - Math.abs(b - locate().clip));
      for (const ci of order) {
        for (let fi = 0; fi < CLIPS[ci].count; fi += 6) {
          await Promise.all(Array.from({ length: Math.min(6, CLIPS[ci].count - fi) }, (_, j) => load(ci, fi + j)));
        }
      }
    })();
  }
  const nearest = (list, i) => {
    if (!list) return null;
    for (let d = 0; d < list.length; d++) { if (list[i - d]) return list[i - d]; if (list[i + d]) return list[i + d]; }
    return null;
  };
  const cover = (img, alpha) => {
    const s = Math.max(canvas.width / img.width, canvas.height / img.height);
    const w = img.width * s, h = img.height * s;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    ctx.globalAlpha = 1;
  };
  const renderFrames = ({ clip, t }) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    const count = CLIPS[clip].count;
    const f = t * (count - 1);
    const img = nearest(frames[clip], Math.round(f));
    if (!img) return;
    cover(img, 1);
    // blend into the next clip over the last `overlap` frames so motion never snaps
    const ov = CFG.overlap || 0;
    if (ov && clip < CLIPS.length - 1 && f > count - 1 - ov) {
      const a = (f - (count - 1 - ov)) / ov;
      const next = nearest(frames[clip + 1], Math.round(a * ov));
      if (next) cover(next, smooth(clamp(a)));
    }
  };

  /* ---------- Overlay cards, chapters, counter ---------- */
  const renderOverlay = (k) => {
    cards.forEach((c) => {
      const o = Math.min(clamp((k - (+c.dataset.at - 0.3)) / 0.3), clamp((+c.dataset.until + 0.3 - k) / 0.3));
      c.style.opacity = o.toFixed(3);
      const shift = reduce ? 0 : (1 - o) * 24;
      const intro = c.classList.contains("side-intro");
      const base = intro || narrow() ? "translateX(-50%) " : "translateY(-50%) ";
      c.style.transform = `${base}translateY(${shift.toFixed(1)}px)`;
      c.classList.toggle("is-active", o > 0.6);
      if (o > 0.6) c.removeAttribute("inert"); else c.setAttribute("inert", "");
    });
    const chapter = k < 2.5 ? 0 : k < 5.5 ? 1 : k < 8.5 ? 2 : 3;
    chapters.forEach((c, i) => c.classList.toggle("is-current", i === chapter));
    const cure = clamp((k - 9.2) / 0.9);
    cureDay.textContent = "Day " + Math.round(cure * 14);
    cureBar.style.transform = `scaleX(${cure.toFixed(3)})`;
  };

  /* ---------- Loop (rAF throttled, only while the story is on screen) ---------- */
  let active = false, ticking = false;
  const render = () => {
    ticking = false;
    if (!active) return;
    fitScene();
    const pos = locate();
    progressBar.style.transform = `scaleX(${pos.p.toFixed(4)})`;
    if (frames) renderFrames(pos); else renderScene(pos.k);
    renderOverlay(pos.k);
  };
  function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(render); } }
  new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active) requestTick(); }).observe(story);
  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", () => { setHeight(); requestTick(); });

  // expose for quick testing in the console: DEH_storyGo(5.2) jumps to keyframe position 5.2
  window.DEH_storyGo = (k) => {
    let s = 0;
    for (let i = 0; i < Math.floor(k) && i < CLIPS.length; i++) s += CLIPS[i].vh;
    if (k < CLIPS.length) s += (k % 1) * CLIPS[Math.floor(k)].vh; else s = totalVh - (CFG.endHoldVh || 0) / 2;
    const dist = story.offsetHeight - window.innerHeight;
    window.scrollTo({ top: story.offsetTop + (s / totalVh) * dist, behavior: "instant" });
  };
})();
