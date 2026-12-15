/* Research story, image mode: a detailed 3D cut-away of a granule (generated images) brought to life
 * with scroll-driven zooms, a magnifier lens that cross-fades between close-ups, and particle flows
 * (light, O₂, CO₂, N₂, recovered resources) drawn on a canvas.
 *
 * Expected files (see docs/codex-granule-prompts.md):
 *   img/granule/cutaway.png            master cut-away, granule centred, diameter ≈ 80 % of the frame
 *   img/granule/closeup-1-algae.png    outer algal shell
 *   img/granule/closeup-2-aerobic.png  aerobic bacterial layer
 *   img/granule/closeup-3-core.png     anoxic layer & core
 *   img/granule/closeup-4-recovery.png recovered resources
 * If cutaway.png is missing the page keeps the original SVG granule.
 */
(function () {
  const BASE = 'img/granule/';
  const CLOSE = ['closeup-1-algae', 'closeup-2-aerobic', 'closeup-3-core', 'closeup-4-recovery'];
  // where each step zooms to: centre of interest in the cut-away (fractions of the image) and zoom factor
  // ✎ tweak these once the real image is in, so each zoom lands on the right layer
  const FOCUS = [
    { x: .32, y: .34, z: 1.18 },    // 1 · outer algal shell (upper-left surface)
    { x: .60, y: .40, z: 1.28 },    // 2 · aerobic layer on the cut face
    { x: .55, y: .55, z: 1.34 },    // 3 · anoxic layer & core
    { x: .50, y: .50, z: 1.0 },    // 4 · whole granule
  ];
  const visual = document.querySelector('.story-visual');
  if (!visual) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // phones: smaller images, fewer particles, a low-res canvas at ~30 fps, nothing drawn while the page scrolls
  const LITE = matchMedia('(hover:none), (max-width:860px)').matches;
  const SUF = LITE ? '-m.webp' : '.jpg';

  const probe = new Image();
  probe.onload = build;
  probe.onerror = () => { if (!probe.src.endsWith('.png')) probe.src = BASE + 'cutaway.png'; };
  probe.decoding = 'async';
  probe.src = BASE + (LITE ? 'cutaway-m.webp' : 'cutaway.webp');
  let lastScroll = 0;
  addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });

  function build() {
    visual.classList.add('img-mode');
    const wrap = document.createElement('div'); wrap.className = 'gx';
    wrap.innerHTML = `<div class="gx-clip"><div class="gx-stage"><img class="gx-base" alt="Cut-away of an algal-bacterial granule" src="${probe.src}"><canvas class="gx-fx"></canvas></div></div>
      <div class="gx-lens">${CLOSE.map((n, i) => `<img data-i="${i}" alt="" decoding="async" src="${BASE + n + SUF}" onerror="this.remove()">`).join('')}<span class="gx-ring"></span></div>`;
    visual.insertBefore(wrap, visual.querySelector('.story-legend'));
    const stage = wrap.querySelector('.gx-stage'), cv = wrap.querySelector('.gx-fx'), g = cv.getContext('2d');
    const lensImgs = [...wrap.querySelectorAll('.gx-lens img')];
    let step = 0, t0 = performance.now(), mx = 0, my = 0, sx = 0, sy = 0;

    function setStep(i) {
      step = i; t0 = performance.now();
      const f = FOCUS[i];
      stage.style.setProperty('--tx', ((.5 - f.x) * 100 * f.z * .5).toFixed(2) + '%');
      stage.style.setProperty('--ty', ((.5 - f.y) * 100 * f.z * .5).toFixed(2) + '%');
      stage.style.setProperty('--z', f.z);
      lensImgs.forEach(im => im.classList.toggle('on', +im.dataset.i === i));
      wrap.dataset.step = i;
    }
    document.addEventListener('storystep', e => setStep(e.detail));
    setStep(+(document.querySelector('.step.on')?.dataset.step || 0));
    if (!LITE) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });

    // particles in granule space: centre (0,0), radius 1 = granule edge
    const P = Array.from({ length: LITE ? 60 : 140 }, () => ({ a: Math.random() * 6.283, r: Math.random(), s: Math.random(), k: Math.random() }));
    const DPR = LITE ? 1 : Math.min(2, devicePixelRatio);
    let rw = 0;
    function resize() { const b = cv.getBoundingClientRect(); if (LITE && Math.abs(b.width - rw) < 2) return; rw = b.width; cv.width = b.width * DPR; cv.height = b.height * DPR; }   // phones fire resize when the URL bar hides: ignore height-only changes
    addEventListener('resize', resize); resize();
    let visible = true, lastF = 0;
    new IntersectionObserver(es => visible = es[0].isIntersecting).observe(wrap);

    function frame(now) {
      requestAnimationFrame(frame);
      if (!visible) return;
      if (LITE && (now - lastF < 33 || now - lastScroll < 120)) return;
      lastF = now;
      if (!LITE) {
        sx += (mx - sx) * .05; sy += (my - sy) * .05;
        if (Math.abs(mx - sx) > .001 || Math.abs(my - sy) > .001) {
          stage.style.setProperty('--px', (sx * -14).toFixed(2) + 'px');
          stage.style.setProperty('--py', (sy * -14).toFixed(2) + 'px');
        }
      }
      const W = cv.width, H = cv.height, cx = W / 2, cy = H / 2, R = Math.min(W, H) * .4, t = now / 1000;
      const fade = Math.min(1, (now - t0) / 900);
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      const dot = (x, y, r, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); };
      if (step === 0) {                                   // light in, O₂ bubbles out of the algal shell
        // soft warm light falling on the algal shell from the upper left
        const lx = cx - R * .55, ly = cy - R * .55, gr = g.createRadialGradient(lx, ly, 0, lx, ly, R * .85);
        gr.addColorStop(0, 'rgba(255,232,160,.28)'); gr.addColorStop(1, 'rgba(255,232,160,0)');
        g.globalAlpha = fade * (.75 + .25 * Math.sin(t * 1.2)); g.fillStyle = gr; g.beginPath(); g.arc(lx, ly, R * .85, 0, 6.283); g.fill();
        P.forEach(p => { const u = (t * .12 * (.5 + p.s) + p.k) % 1, r = R * (.98 + u * .5); dot(cx + Math.cos(p.a) * r, cy + Math.sin(p.a) * r - u * R * .15, R * .012 * (1 + p.s), '#d9ffd0', fade * (1 - u) * .8); });
      } else if (step === 1) {                            // O₂ diffusing inward to the bacteria
        P.forEach(p => { const u = (t * .1 * (.5 + p.s) + p.k) % 1, r = R * (1 - u * .55); dot(cx + Math.cos(p.a) * r, cy + Math.sin(p.a) * r, R * .01 * (1 + p.s), '#f6e3a1', fade * Math.sin(u * 3.14) * .9); });
      } else if (step === 2) {                            // CO₂ back out to the algae, N₂ escaping
        P.forEach((p, i) => { const u = (t * .09 * (.5 + p.s) + p.k) % 1, r = R * (.25 + u * .8); dot(cx + Math.cos(p.a) * r, cy + Math.sin(p.a) * r, R * .011 * (1 + p.s), i % 3 ? '#ffd28a' : '#bfe8ff', fade * Math.sin(u * 3.14) * .85); });
      } else {                                            // resources streaming out: gold sparks
        P.forEach(p => { const u = (t * .08 * (.4 + p.s) + p.k) % 1, r = R * (1 + u * .9); dot(cx + Math.cos(p.a + u * .6) * r, cy + Math.sin(p.a + u * .6) * r, R * .013 * (1 + p.s), '#ffd76a', fade * (1 - u) * .9); });
      }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    if (!reduce) requestAnimationFrame(frame);
  }
})();
