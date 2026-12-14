/* Interaction layer: hero portrait (ink draws in, gold leaf settles, tilt + light), card tilt & spotlight,
 * tap ripples, scroll progress, gold dust trail. No dependencies. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* pause hero-only animations once the hero is off screen */
  const heroEl = document.querySelector('.hero');
  if (heroEl) new IntersectionObserver(es => document.documentElement.classList.toggle('past-hero', !es[0].isIntersecting)).observe(heroEl);

  /* ---------- hero portrait ---------- */
  const hp = document.getElementById('heroPortrait');
  if (hp) {
    const card = hp.querySelector('.hp-card');
    const imgs = [...hp.querySelectorAll('img')];
    Promise.all(imgs.map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => {
      requestAnimationFrame(() => hp.classList.add('in'));
    });
    let tx = 0, ty = 0, cx = 0, cy = 0, lx = 30, ly = 20, raf = null;
    const loop = () => {
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      card.style.setProperty('--rx', (cy * -9).toFixed(2) + 'deg');
      card.style.setProperty('--ry', (cx * 11).toFixed(2) + 'deg');
      card.style.setProperty('--lx', lx.toFixed(1) + '%');
      card.style.setProperty('--ly', ly.toFixed(1) + '%');
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > .001 ? requestAnimationFrame(loop) : null;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    if (fine && !reduce) {
      document.querySelector('.hero').addEventListener('pointermove', e => {
        const b = card.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, (e.clientX - (b.left + b.width / 2)) / (b.width)));
        ty = Math.max(-1, Math.min(1, (e.clientY - (b.top + b.height / 2)) / (b.height)));
        lx = (e.clientX - b.left) / b.width * 100; ly = (e.clientY - b.top) / b.height * 100;
        card.classList.add('lit'); kick();
      });
      document.querySelector('.hero').addEventListener('pointerleave', () => { tx = ty = 0; card.classList.remove('lit'); kick(); });
    }
    // tap / click: gold burst + the leaf catches the light again
    card.addEventListener('click', e => {
      const b = card.getBoundingClientRect();
      burst(card, e.clientX - b.left, e.clientY - b.top, 26);
      hp.classList.remove('shine'); void hp.offsetWidth; hp.classList.add('shine');
    });
    // gentle scroll parallax
    if (!reduce) addEventListener('scroll', () => {
      const y = Math.min(scrollY, innerHeight);
      hp.style.setProperty('--sy', (y * .18).toFixed(1) + 'px');
      hp.style.setProperty('--so', (1 - y / innerHeight * .6).toFixed(3));
    }, { passive: true });
  }

  /* ---------- gold burst particles (shared) ---------- */
  function burst(host, x, y, n = 14) {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = 'fx-spark';
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 90;
      p.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--s:${.5 + Math.random()}`;
      host.appendChild(p); setTimeout(() => p.remove(), 1000);
    }
  }
  window.__burst = burst;

  /* ---------- cards: 3D tilt + cursor spotlight (desktop), press feedback (touch) ---------- */
  const CARDS = '.theme, .tile, .pillars li, .career, .inv-row, .step';
  if (fine && !reduce) {
    document.addEventListener('pointermove', e => {
      const el = e.target.closest && e.target.closest(CARDS);
      document.querySelectorAll('.fx-hot').forEach(c => { if (c !== el) { c.classList.remove('fx-hot'); c.style.removeProperty('--tilt'); } });
      if (!el) return;
      const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      el.classList.add('fx-card', 'fx-hot');
      el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      if (!el.matches('.inv-row, .step')) el.style.setProperty('--tilt', `perspective(900px) rotateX(${((.5 - y) * 6).toFixed(2)}deg) rotateY(${((x - .5) * 8).toFixed(2)}deg) translateY(-4px)`);
    }, { passive: true });
  }
  // ripple on tap/click for buttons and cards
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest('button, .chip, .theme, .tile, .pillars li, a.btn, .inv-row');
    if (!el || reduce) return;
    const b = el.getBoundingClientRect(), r = document.createElement('span');
    r.className = 'fx-ripple'; const d = Math.max(b.width, b.height) * 2.2;
    r.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - b.left - d / 2}px;top:${e.clientY - b.top - d / 2}px`;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.classList.add('fx-clip'); el.appendChild(r); setTimeout(() => r.remove(), 750);
  }, { passive: true });

  /* ---------- scroll progress ---------- */
  const bar = document.createElement('div'); bar.className = 'fx-progress'; document.body.appendChild(bar);
  const onScroll = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- gold dust trailing the cursor (desktop) ---------- */
  if (fine && !reduce) {
    const cv = document.createElement('canvas'); cv.className = 'fx-dust'; document.body.appendChild(cv);
    const g = cv.getContext('2d'); let W, H; const dpr = Math.min(2, devicePixelRatio);
    const size = () => { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; };
    size(); addEventListener('resize', size);
    const P = []; let last = 0, lx = 0, ly = 0, running = false;
    addEventListener('pointermove', e => {
      const now = performance.now(), d = Math.hypot(e.clientX - lx, e.clientY - ly);
      if (now - last > 16 && d > 4) {
        last = now; lx = e.clientX; ly = e.clientY;
        P.push({ x: e.clientX * dpr, y: e.clientY * dpr, vx: (Math.random() - .5) * .6, vy: -.2 - Math.random() * .6, l: 1, r: (.6 + Math.random() * 1.4) * dpr });
        if (P.length > 70) P.shift();
        if (!running) { running = true; requestAnimationFrame(tick); }
      }
    }, { passive: true });
    function tick() {
      g.clearRect(0, 0, W, H);
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.x += p.vx * dpr; p.y += p.vy * dpr; p.l -= .022;
        if (p.l <= 0) { P.splice(i, 1); continue; }
        g.globalAlpha = p.l * .8; g.fillStyle = '#f2d27a'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill();
      }
      if (P.length) requestAnimationFrame(tick); else { running = false; g.clearRect(0, 0, W, H); }
    }
  }
})();
