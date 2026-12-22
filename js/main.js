/* LEI Lab — main interactions (no build step, no dependencies) */
(() => {
  const S = window.SCHOLAR || { citations: 0, hindex: 0, i10: 0, citations5y: 0, perYear: [], publications: [], history: [] };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let LANG = localStorage.getItem('lang2') || 'en';   // English first; Chinese on request
  const fmt = n => Number(n || 0).toLocaleString('en-US');
  window.LAB_LANG = () => LANG;

  /* ---------------- i18n ---------------- */
  function applyLang() {
    document.documentElement.lang = LANG === 'zh' ? 'zh' : 'en';
    $$('[data-zh]').forEach(el => {
      if (!el.dataset.en) el.dataset.en = el.innerHTML;
      el.innerHTML = LANG === 'zh' ? el.dataset.zh : el.dataset.en;
    });
    $$('[data-zh-ph]').forEach(el => {
      if (!el.dataset.enPh) el.dataset.enPh = el.placeholder;
      el.placeholder = LANG === 'zh' ? el.dataset.zhPh : el.dataset.enPh;
    });
    $('#langBtn').textContent = LANG === 'zh' ? 'EN' : '中文';
    splitAll(); renderUpdated(); renderPubs(true); renderTimeline();
    document.dispatchEvent(new CustomEvent('langchange'));
  }
  $('#langBtn').onclick = () => { LANG = LANG === 'zh' ? 'en' : 'zh'; localStorage.setItem('lang2', LANG); applyLang(); skinLabel(); };

  /* ---------------- colour skin: Nobel gold (dark) / mint (light) ---------------- */
  const root = document.documentElement;
  function skinLabel() {
    const mint = root.dataset.skin === 'mint', s = $('#skinBtn span');
    if (s) s.textContent = mint ? (LANG === 'zh' ? '黑金' : 'Gold') : (LANG === 'zh' ? '清新绿' : 'Mint');
  }
  $('#skinBtn').onclick = () => {
    const next = root.dataset.skin === 'mint' ? 'gold' : 'mint';
    root.classList.add('skin-anim');
    if (next === 'mint') root.dataset.skin = 'mint'; else delete root.dataset.skin;
    localStorage.setItem('skin', next); skinLabel();
    document.dispatchEvent(new CustomEvent('skinchange', { detail: next }));
    setTimeout(() => root.classList.remove('skin-anim'), 700);
  };
  skinLabel();

  /* ---------------- counters ---------------- */
  function countUp(el, to, dur = 2000) {
    if (!el) return;
    if (reduce) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const tick = t => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(Math.round(to * e));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  document.addEventListener('loaderdone', () => setTimeout(() => {
    countUp($('#heroCites'), S.citations, 2800);
    countUp($('#heroH'), S.hindex, 1800);
    countUp($('#heroI10'), S.i10, 1800);
    countUp($('#heroPubs'), S.publications.length, 1800);
  }, 700), { once: true });

  function renderUpdated() {
    if (!S.updated) return;
    const d = new Date(S.updated);
    const ds = d.toLocaleDateString(LANG === 'zh' ? 'zh-CN' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
    $('#heroUpdated').textContent = (LANG === 'zh' ? '数据同步于 ' : 'Last synced from Google Scholar · ') + ds;
    $('#footUpdated').textContent = (LANG === 'zh' ? '引用数据每两天自动更新 · 最近一次：' : 'Citation data auto-updates every 2 days · last: ') + ds;
    $('#pubCount').textContent = LANG === 'zh'
      ? `共 ${S.publications.length} 篇，来自 Google Scholar，每日同步`
      : `${S.publications.length} items from Google Scholar, synced daily`;
  }

  /* ---------------- nav ---------------- */
  let lastY = 0;
  const nav = $('#nav');
  function onScroll() {
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 60);
    if (y > lastY + 2 && y > 500) nav.classList.add('hide');
    if (y < lastY - 2) nav.classList.remove('hide');
    lastY = y;
    const cur = $$('section[id]').filter(s => s.getBoundingClientRect().top < innerHeight / 3).pop();
    $$('.nav nav a').forEach(a => a.classList.toggle('on', !!cur && a.getAttribute('href') === '#' + cur.id));
  }
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------------- impact bento ---------------- */
  const statIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    statIO.disconnect();
    countUp($('#bTotal'), S.citations);
    countUp($('#b5y'), S.citations5y);
    countUp($('#bH'), S.hindex);
    countUp($('#bI10'), S.i10);
    $$('.bar i').forEach((i, k) => { i.style.transition = `height 1.6s cubic-bezier(.16,1,.3,1) ${k * 60}ms`; requestAnimationFrame(() => i.style.height = i.dataset.h); });
  }), { threshold: .25 });
  statIO.observe($('#bars'));

  (function bars() {
    const py = S.perYear || [];
    if (!py.length) return;
    const max = Math.max(...py.map(p => p.citations));
    const thisYear = new Date().getFullYear();
    $('#bars').innerHTML = py.map(p => `<div class="bar ${p.year === thisYear ? 'cur' : ''}">
        <b>${p.year}: ${fmt(p.citations)}</b><i data-h="${(p.citations / max * 100).toFixed(1)}%"></i>
        <span>${String(p.year).slice(2)}</span></div>`).join('');
    $('#chartRange').textContent = `${py[0].year}–${py[py.length - 1].year}`;
    const thisRow = py.find(p => p.year === thisYear);
    if (thisRow) { const el = $('#bDelta'); el.textContent = `+${fmt(thisRow.citations)} in ${thisYear}`; el.dataset.zh = `${thisYear} 年新增 +${fmt(thisRow.citations)}`; }
  })();

  (function topPaper() {
    const t = [...S.publications].sort((a, b) => b.citations - a.citations)[0];
    if (!t) return;
    const a = $('#topPaper');
    a.href = t.link || S.profileUrl;
    a.innerHTML = `${t.title}<small>${fmt(t.citations)} citations · ${t.venue.split(/\d/)[0].trim()} ${t.year || ''}</small>`;
  })();

  (function growth() {
    const h = S.history || [];
    const svg = $('#growth');
    if (h.length < 2) {
      // not enough daily points yet — draw cumulative citations from yearly data instead
      let acc = 0;
      const pts = (S.perYear || []).map(p => (acc += p.citations));
      drawLine(svg, pts);
      $('#growthNote').textContent = LANG === 'zh'
        ? '当前为按年累计曲线；每日记录积累后将自动显示逐日增长。'
        : 'Showing cumulative citations by year; the daily log fills in automatically.';
    } else {
      drawLine(svg, h.map(x => x.citations));
      $('#growthNote').textContent = `${h[0].date} → ${h[h.length - 1].date}: +${fmt(h[h.length - 1].citations - h[0].citations)}`;
    }
  })();
  function drawLine(svg, pts) {
    if (pts.length < 2) return;
    const mn = Math.min(...pts), mx = Math.max(...pts), W = 400, H = 120;
    const xy = pts.map((v, i) => [i / (pts.length - 1) * W, H - 8 - (v - mn) / ((mx - mn) || 1) * (H - 20)]);
    const d = xy.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    svg.innerHTML = `<defs><linearGradient id="gg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d4af37" stop-opacity=".35"/><stop offset="1" stop-color="#d4af37" stop-opacity="0"/></linearGradient></defs>
      <path d="${d} L${W} ${H} L0 ${H}Z" fill="url(#gg)"/><path d="${d}" fill="none" stroke="#f0d27a" stroke-width="2" vector-effect="non-scaling-stroke"/>
      <circle cx="${xy.at(-1)[0]}" cy="${xy.at(-1)[1]}" r="4" fill="#fff2c2"/>`;
  }

  /* ---------------- research scroll story ---------------- */
  (function story() {
    const svg = $('#granuleSvg');
    // light rays
    $('#rays').innerHTML = Array.from({ length: 16 }, (_, i) => {
      const a = i / 16 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      return `<line x1="${c * 132}" y1="${s * 132}" x2="${c * 152}" y2="${s * 152}"/>`;
    }).join('');
    // cells
    let cells = '';
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < 70; i++) { const a = rnd(0, 6.28), r = rnd(92, 116); cells += `<circle class="cell alg" cx="${Math.cos(a) * r}" cy="${Math.sin(a) * r}" r="${rnd(2.5, 5)}" fill="#e6ffc9" opacity=".75"/>`; }
    for (let i = 0; i < 60; i++) { const a = rnd(0, 6.28), r = rnd(52, 80); cells += `<rect class="cell bac" x="${Math.cos(a) * r}" y="${Math.sin(a) * r}" width="7" height="3" rx="1.5" transform="rotate(${rnd(0, 180)} ${Math.cos(a) * r} ${Math.sin(a) * r})" fill="#ffe2b0" opacity=".7"/>`; }
    for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), r = rnd(5, 40); cells += `<circle class="cell core" cx="${Math.cos(a) * r}" cy="${Math.sin(a) * r}" r="${rnd(1.5, 3)}" fill="#f0c9a0" opacity=".6"/>`; }
    $('#cells').innerHTML = cells;

    const flows = {
      0: '<text x="0" y="-136" text-anchor="middle" class="fl">hv + CO₂ → O₂</text>',
      1: '<text x="0" y="6" text-anchor="middle" class="fl">O₂ ↘ NH₄⁺ → NO₃⁻</text>',
      2: '<text x="0" y="6" text-anchor="middle" class="fl">NO₃⁻ → N₂ · CO₂ ↗</text>',
      3: '<text x="0" y="148" text-anchor="middle" class="fl">CH₄ · hydrochar · P · fertiliser</text>',
    };
    const legend = ['O₂ ↑   CO₂ ↓', 'O₂ → bacteria · NH₄⁺ → NO₃⁻', 'NO₃⁻ → N₂ · CO₂ → algae', 'biogas · hydrochar · phosphorus · fertiliser'];
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = '.fl{font:500 13px "JetBrains Mono",monospace;fill:#f6e3a1;paint-order:stroke;stroke:#0f0e0c;stroke-width:5px;letter-spacing:.05em}';
    svg.prepend(style);
    function set(i) {
      svg.setAttribute('class', 's' + i);
      $('#flows').innerHTML = flows[i];
      $('#storyLegend').textContent = legend[i];
      $$('.step').forEach(s => s.classList.toggle('on', +s.dataset.step === i));
      $$('#storyProg i').forEach((p, k) => p.classList.toggle('on', k === i));
      document.dispatchEvent(new CustomEvent('storystep', { detail: i }));
    }
    const sio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(+e.target.dataset.step); }),
      { rootMargin: '-45% 0px -45% 0px' });
    $$('.step').forEach(s => sio.observe(s));
    set(0);
    // gentle rotation
    if (!reduce) { let a = 0, on = false; const cl = $('#cells'); new IntersectionObserver(es => on = es[0].isIntersecting).observe(cl.closest('svg') || cl); (function rot() { if (on) { a += .04; cl.setAttribute('transform', `rotate(${a})`); } requestAnimationFrame(rot); })(); }
  })();

  /* ---------------- publications ---------------- */
  // research topics: used by the filters, the badges and the paper counts on the research cards
  const TOPICS = {
    abgs: t => /alga|cyano|photo/i.test(t) && /granul|consorti|symbio/i.test(t),
    ags: t => /aerobic granul|granular sludge|aerobic granule/i.test(t) && !TOPICS.abgs(t),
    htt: t => /hydrotherm|hydrochar|subcritical|carboni[sz]/i.test(t),
    algae: t => /microalga|chlorella|spirulina|scenedesmus|\balga(e|l)\b/i.test(t),
    ad: t => /anaerobic|methan|biogas|digest|hydrogen production/i.test(t),
    env: t => /heavy metal|chrom|cr\(vi\)|microplastic|antibiotic|resistance gene|phosph|nitrogen|n2o|nitrous|ammoni/i.test(t),
  };
  const BADGE = { abgs: 'ABGS', ags: 'AGS', htt: 'HTT' };
  (function topicStats() {
    $$('.theme[data-topic]').forEach(el => {
      const f = TOPICS[el.dataset.topic]; if (!f) return;
      const ps = S.publications.filter(p => p.title && f(p.title));
      const c = ps.reduce((a, p) => a + (+p.citations || 0), 0);
      const st = el.querySelector('.stat');
      st.dataset.en = `${ps.length} papers · ${fmt(c)} citations`;
      st.dataset.zh = `${ps.length} 篇论文 · ${fmt(c)} 次引用`;
      st.textContent = st.dataset.en;
    });
  })();
  let pubState = { q: '', f: 'all', s: 'year', n: 15 };
  function renderPubs(keepN) {
    if (!keepN) pubState.n = 15;
    let list = S.publications.filter(p => p.title);
    const q = pubState.q.toLowerCase();
    if (q) list = list.filter(p => (p.title + p.authors + p.venue).toLowerCase().includes(q));
    if (TOPICS[pubState.f]) list = list.filter(p => TOPICS[pubState.f](p.title));
    list.sort(pubState.s === 'cites' ? (a, b) => b.citations - a.citations : (a, b) => (b.year || 0) - (a.year || 0) || b.citations - a.citations);
    const shown = list.slice(0, pubState.n);
    $('#pubList').innerHTML = shown.map(p => {
      const au = p.authors.replace(/\bZ\.? ?Lei\b|\bZhongfang Lei\b/gi, m => `<b>${m}</b>`);
      const tags = Object.keys(BADGE).filter(k => TOPICS[k](p.title)).map(k => `<span class="badge">${BADGE[k]}</span>`).join('');
      return `<li class="pub"><span class="yr">${p.year || ''}</span>
        <div><h5><a href="${p.link || S.profileUrl}" target="_blank" rel="noopener">${p.title}</a>${tags}</h5>
        <div class="au">${au}</div><div class="ve">${p.venue}</div></div>
        <span class="ct">${fmt(p.citations)}<small>${LANG === 'zh' ? '引用' : 'cited'}</small></span></li>`;
    }).join('') || `<li class="pub"><span></span><div>${LANG === 'zh' ? '没有匹配的论文' : 'No matching papers'}</div></li>`;
    $('#pubMore').style.display = list.length > pubState.n ? '' : 'none';
  }
  $('#pubSearch').addEventListener('input', e => { pubState.q = e.target.value; renderPubs(); });
  $$('#pubFilter button').forEach(b => b.onclick = () => { $$('#pubFilter button').forEach(x => x.classList.remove('on')); b.classList.add('on'); pubState.f = b.dataset.f; renderPubs(); });
  $$('#pubSort button').forEach(b => b.onclick = () => { $$('#pubSort button').forEach(x => x.classList.remove('on')); b.classList.add('on'); pubState.s = b.dataset.s; renderPubs(); });
  $('#pubMore').onclick = () => { pubState.n += 20; renderPubs(true); };

  /* ---------------- projects timeline ---------------- */
  const PROJECTS = [
    { w: '2025 – 2028', pi: true, en: 'Sustainable Wastewater Treatment Using Algal-bacterial Consortia for Enhanced Resilience to Climate Change in Africa', zh: '利用藻菌共生体实现可持续污水处理，增强非洲应对气候变化的韧性', f: 'JST · Africa-Japan Collaborative Research (AJ-CORE)', a: '¥18.07M' },
    { w: '2025 – 2026', pi: true, en: 'N₂O Production and Intelligent Mitigation in Three Types of Biogranule-based Wastewater Systems', zh: '三类生物颗粒污水系统中 N₂O 的产生与智能减排', f: 'WUN Research Development Fund', a: '¥1.88M' },
    { w: '2024 – 2029', pi: true, en: 'Realizing Carbon Neutrality and Resource/Energy Self-sufficiency in WWTPs by Integrating Three Functional Granular Sludges', zh: '整合三种功能颗粒污泥，实现污水厂碳中和与资源/能源自给', f: 'JSPS Grant-in-Aid for Scientific Research (A)', a: '¥46.93M' },
    { w: '2022 – 2025', pi: true, en: 'Stable Granular Symbiosis of Microalgae and Bacteria with Separated Oxygenic Photosynthesis and N₂ Fixation in Its Layered Structure', zh: '构建分层结构中产氧光合与固氮分离的稳定藻菌颗粒共生体', f: 'JSPS Challenging Research (Exploratory)', a: '¥6.24M' },
    { w: '2018 – 2022', pi: true, en: 'A Sustainable, Recycling-oriented Wastewater Industry by Maximizing Resource and Energy Recovery', zh: '以资源与能源最大化回收为目标的可持续循环型污水产业', f: 'JSPS Grant-in-Aid for Scientific Research (B)', a: '¥15.86M' },
    { w: '2025 – 2029', pi: false, en: 'Sustainable Environmental Restoration via Resource-circulating Ecological Engineering Systems', zh: '基于资源循环型生态工程系统的可持续环境修复（分担）', f: 'JSPS Scientific Research (A) · PI: K. Shimizu', a: '' },
    { w: '2016 – 2021', pi: false, en: 'Environmental Interface Engineering Based on Dynamic Analysis of Colloidal Flocculation', zh: '基于胶体絮凝动态分析的环境界面工程（分担）', f: 'JSPS Kiban S · PI: Y. Adachi', a: '' },
  ];
  function renderTimeline() {
    $('#timeline').innerHTML = PROJECTS.map(p => `<div class="tl ${p.pi ? 'pi' : ''}">
      <span class="when">${p.w} · ${p.pi ? (LANG === 'zh' ? '主持' : 'PI') : (LANG === 'zh' ? '参与' : 'Co-I')}</span>
      <h4>${LANG === 'zh' ? p.zh : p.en}</h4><p>${p.f} ${p.a ? `· <span class="amt">${p.a}</span>` : ''}</p></div>`).join('');
  }


  /* ================= MOTION ================= */
  function splitAll() {
    $$('.split').forEach(el => {
      const txt = el.textContent;
      el.setAttribute('aria-label', txt);
      // keep words together so lines only break between words
      el.innerHTML = txt.split(' ').map(w => `<span class="w">${[...w].map(ch => `<span class="ch">${ch}</span>`).join('')}</span>`).join(' ');
    });
  }

  // marquee of journals (from the publication list)
  (function marquee() {
    const counts = {};
    S.publications.forEach(p => { const j = (p.venue || '').split(/\s\d|,/)[0].trim(); if (j.length > 6) counts[j] = (counts[j] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[0].replace(/\b\w/g, c => c.toUpperCase()));
    const html = top.map(j => `<span>${j}</span>`).join('');
    $('#marquee').innerHTML = html + html;
  })();

  // tile spotlight follows the mouse
  $$('.tile').forEach(t => t.addEventListener('pointermove', e => {
    const b = t.getBoundingClientRect();
    t.style.setProperty('--mx', (e.clientX - b.left) + 'px'); t.style.setProperty('--my', (e.clientY - b.top) + 'px');
  }));

  // custom cursor (lerped) + magnetic buttons
  (function cursor() {
    if (matchMedia('(hover: none)').matches) return;
    const c = $('#cursor'), d = $('#cursorDot');
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; d.style.transform = `translate(${x}px,${y}px)`; });
    (function loop() { cx += (x - cx) * .16; cy += (y - cy) * .16; c.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
    document.addEventListener('pointerover', e => c.classList.toggle('big', !!e.target.closest('a,button,.lab-label,.bar,input')));
    $$('.lang,.more,.chip,.brand').forEach(el => {
      el.addEventListener('pointermove', e => { const b = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - b.left - b.width / 2) * .25}px,${(e.clientY - b.top - b.height / 2) * .35}px)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  })();

  function loaderThen(cb) {
    const L = $('#loader');
    const finish = () => { L.classList.add('done'); setTimeout(() => { L.style.display = 'none'; }, 1300); document.dispatchEvent(new Event('loaderdone')); cb(); };
    if (reduce) { finish(); return; }
    const t0 = performance.now(), dur = 1500;
    (function tick(t) {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      $('#lnum').textContent = Math.round(e * 100);
      $('#lbar').style.transform = `scaleX(${e})`;
      if (p < 1) return requestAnimationFrame(tick);
      finish();
    })(t0);
  }

  function initMotion() {
    if (!window.gsap || !window.ScrollTrigger || reduce) { document.documentElement.classList.add('no-gsap'); return; }
    gsap.registerPlugin(ScrollTrigger);
    // buttery smooth scroll
    if (window.Lenis) {
      const lenis = new Lenis({ lerp: .11, wheelMultiplier: 1, smoothWheel: true, syncTouch: false });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const t = $(a.getAttribute('href')); if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -20, duration: 1.8 }); } }));
      window.__lenis = lenis;
      // let the 3D lab use the wheel for zoom
      $('#labStage').setAttribute('data-lenis-prevent', '');
    }
    // hero entrance (starts as the loader curtain lifts)
    const tl = gsap.timeline({ paused: true });
    tl.from('.hero .name', { yPercent: 110, opacity: 0, letterSpacing: '.12em', duration: 1.8, ease: 'expo.out' })
      .from('.hero .sub .ch', { yPercent: 110, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: .018 }, '-=1.0')
      .from('.hero .eyebrow', { x: -30, opacity: 0, duration: 1, ease: 'expo.out' }, '-=1.2')
      .from('.hero .lede', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out' }, '-=.8')
      .from('.cite-hero', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out' }, '-=.9');
    gsap.from('.nav', { opacity: 0, duration: 1.4, delay: .6, ease: 'power2.out', clearProps: 'opacity' });
    document.addEventListener('loaderdone', () => tl.play(), { once: true });
    // hero text drifts away with scroll
    gsap.to('.hero-inner', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    // section headings
    $$('.sec-head').forEach(h => {
      gsap.set(h, { opacity: 1, y: 0 });
      gsap.from(h.querySelector('h2'), { yPercent: 60, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
      gsap.from(h.querySelectorAll('.num,p'), { y: 20, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: h, start: 'top 85%' } });
    });
    // staggered reveal for everything else
    ScrollTrigger.batch('.reveal:not(.sec-head)', {
      start: 'top 88%',
      onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1.3, ease: 'expo.out', stagger: .09, overwrite: true }),
      onEnterBack: els => gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', overwrite: true }),
    });
    // recompute trigger positions once fonts / data have changed the layout
    const refresh = () => ScrollTrigger.refresh();
    addEventListener('load', refresh);
    document.fonts && document.fonts.ready.then(refresh);
    document.addEventListener('langchange', () => setTimeout(refresh, 50));
    // timeline progress line
    gsap.to('#tlProg', { height: '100%', ease: 'none', scrollTrigger: { trigger: '#timeline', start: 'top 70%', end: 'bottom 70%', scrub: true } });
    gsap.from('#timeline .tl', { x: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '#timeline', start: 'top 80%' } });
    // granule slowly rotates & scales with the story
    gsap.fromTo('#granuleSvg', { rotate: -20, scale: .85 }, { rotate: 20, scale: 1, ease: 'none', scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    // marquee skews with scroll velocity
    const track = $('#marquee');
    ScrollTrigger.create({ onUpdate: self => gsap.to(track, { skewX: gsap.utils.clamp(-8, 8, self.getVelocity() / -300), duration: .5, ease: 'power3.out', overwrite: true }) });
    // lab stage zooms in as it enters
    gsap.from('#labStage', { scale: .92, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '#labStage', start: 'top 85%' } });
    // footer mark
    gsap.from('.big-mark', { yPercent: 40, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.foot', start: 'top 90%' } });
  }

  applyLang();
  initMotion();
  loaderThen(() => {});
})();
