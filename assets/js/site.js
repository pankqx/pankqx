/* KSP · Drafting Table (Rev B) — interactions.
   No framework. Without JS the page is still complete and readable. */
(() => {
  const doc = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    sget: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    sset: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  };

  /* ---------- ASCII boot loader ---------- */
  let isReady = false;
  const ready = () => {
    if (isReady) return;
    isReady = true;
    doc.classList.add('ready');
  };
  const boot = $('.boot');
  if (!boot || reduce || doc.classList.contains('wipe-in')) {
    if (boot) boot.remove();
    requestAnimationFrame(ready);
  } else {
    const pre = $('.boot-art', boot);
    const target = pre.textContent;
    const rows = target.split('\n');
    const W = Math.max(...rows.map((r) => r.length));
    const noise = '.:-=+*#%@';
    // every character gets its own moment to settle: a left-to-right wave with a little jitter
    const when = rows.map((r) => Array.from(r, (ch, c) => (ch === ' ' ? -1 : (c / W) * 0.72 + Math.random() * 0.26)));
    const esc = (ch) => (ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '&' ? '&amp;' : ch);
    const logs = $$('.boot-log p', boot);
    const track = $('.boot-bar .track', boot), pc = $('.boot-bar .pc', boot);
    const BAR = 28, ART = 1700, TOTAL = 3000;
    const t0 = performance.now();
    let done = false, raf = 0;
    const paint = (p) => {
      let html = '';
      rows.forEach((r, ri) => {
        let line = '', open = false;
        for (let c = 0; c < r.length; c++) {
          const ch = r[c], at = when[ri][c];
          if (at < 0) { if (open) { line += '</span>'; open = false; } line += ' '; continue; }
          if (p >= at) { if (open) { line += '</span>'; open = false; } line += esc(ch); }
          else { if (!open) { line += '<span class="x">'; open = true; } line += esc(noise[(Math.random() * noise.length) | 0]); }
        }
        if (open) line += '</span>';
        html += line + (ri < rows.length - 1 ? '\n' : '');
      });
      pre.innerHTML = html;
    };
    const finish = () => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      pre.textContent = target;
      logs.forEach((l) => l.classList.add('on'));
      track.innerHTML = '[<b>' + '#'.repeat(BAR) + '</b>]';
      pc.textContent = '100%';
      setTimeout(() => { boot.classList.add('is-done'); ready(); }, 260);
      setTimeout(() => boot.remove(), 1200);
    };
    const tick = (now) => {
      const t = Math.max(0, now - t0);
      paint(Math.min(1, t / ART));
      logs.forEach((l, i) => { if (t > 200 + i * 760) l.classList.add('on'); });
      const n = Math.round(Math.min(1, t / TOTAL) * BAR);
      track.innerHTML = '[<b>' + '#'.repeat(n) + '</b>' + '.'.repeat(BAR - n) + ']';
      pc.textContent = Math.round(Math.min(1, t / TOTAL) * 100) + '%';
      if (t >= TOTAL) finish(); else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    boot.addEventListener('click', finish);
    addEventListener('keydown', finish, { once: true });
  }

  /* ---------- theme: vellum / blueprint ---------- */
  const modeBtn = $('.mode');
  const meta = $('meta[name="theme-color"]');
  const syncTheme = () => {
    const bp = doc.getAttribute('data-theme') === 'blueprint';
    if (modeBtn) modeBtn.setAttribute('aria-pressed', String(bp));
    if (meta) meta.setAttribute('content', bp ? '#0f2a4a' : '#ece8df');
  };
  syncTheme();
  if (modeBtn) modeBtn.addEventListener('click', () => {
    const next = doc.getAttribute('data-theme') === 'blueprint' ? 'vellum' : 'blueprint';
    const apply = () => { doc.setAttribute('data-theme', next); sessionStorage.setItem('ksp-theme-visit', next); syncTheme(); };
    if (!document.startViewTransition || reduce) { apply(); return; }
    const r = modeBtn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = document.startViewTransition(apply);
    t.ready.then(() => {
      doc.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
  });

  /* ---------- name: letters widen under the cursor ---------- */
  const wave = $('[data-wave]');
  if (wave && fine && !reduce && wave.firstChild && wave.firstChild.nodeType === 3) {
    const dotEl = $('.dot', wave);
    const text = wave.firstChild.textContent;
    wave.firstChild.remove();
    const frag = document.createDocumentFragment();
    text.split('').forEach((ch) => { const s = document.createElement('span'); s.setAttribute('data-l', ''); s.textContent = ch; frag.appendChild(s); });
    wave.insertBefore(frag, dotEl);
    const letters = $$('[data-l]', wave);
    wave.addEventListener('pointermove', (e) => {
      letters.forEach((l) => {
        const r = l.getBoundingClientRect();
        const k = Math.max(0, 1 - Math.abs(e.clientX - (r.left + r.width / 2)) / r.width / 2.2);
        l.style.fontStretch = `${112 + 13 * k}%`;
        l.style.color = k > 0.75 ? 'var(--signal)' : '';
      });
    });
    wave.addEventListener('pointerleave', () => letters.forEach((l) => { l.style.fontStretch = ''; l.style.color = ''; }));
  }

  /* ---------- reveal on view + counters ---------- */
  const counted = new WeakSet();
  const countUp = (el) => {
    if (counted.has(el)) return;
    counted.add(el);
    const to = parseFloat(el.getAttribute('data-count'));
    if (reduce || !isFinite(to)) return;
    const t0 = performance.now(), dur = 1300;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add('in');
      $$('.pj-body.is-on .dw, .flag .dw, .build-art .dw', el).forEach((d) => d.classList.add('in'));
      if (el.matches('.dw')) el.classList.add('in');
      $$('[data-count]', el).forEach(countUp);
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  $$('.rv, .sh, .circuit, .flag .dw, .build-art .dw').forEach((el) => io.observe(el));

  /* ---------- SMIL: pause off-screen, never run with reduced motion ---------- */
  const arts = $$('svg.art');
  if (reduce) arts.forEach((s) => s.pauseAnimations && s.pauseAnimations());
  else {
    const vio = new IntersectionObserver((entries) => entries.forEach((en) => {
      const s = en.target;
      if (!s.pauseAnimations) return;
      if (en.isIntersecting) s.unpauseAnimations(); else s.pauseAnimations();
    }));
    arts.forEach((s) => vio.observe(s));
  }

  /* ---------- work: the drawing viewer ---------- */
  const desk = matchMedia('(min-width: 1000px)');
  const heads = $$('.pj-head');
  const replot = (body) => {
    const art = $('.dw', body);
    if (!art) return;
    art.classList.add('reset');
    art.classList.remove('in');
    void art.getBoundingClientRect();
    art.classList.remove('reset');
    requestAnimationFrame(() => requestAnimationFrame(() => art.classList.add('in')));
    if (art.unpauseAnimations && !reduce) art.unpauseAnimations();
  };
  const openPj = (head, focusScroll) => {
    const body = document.getElementById(head.getAttribute('aria-controls'));
    const isOpen = head.getAttribute('aria-expanded') === 'true';
    if (isOpen && desk.matches) return;
    heads.forEach((h) => {
      const on = h === head && !isOpen;
      h.setAttribute('aria-expanded', String(on));
      const b = document.getElementById(h.getAttribute('aria-controls'));
      if (b) b.classList.toggle('is-on', on);
    });
    if (!isOpen && body) {
      replot(body);
      if (focusScroll && !desk.matches) setTimeout(() => head.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }), 60);
    }
  };
  heads.forEach((h, i) => {
    h.addEventListener('click', () => openPj(h, true));
    h.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const n = heads[(i + (e.key === 'ArrowDown' ? 1 : heads.length - 1)) % heads.length];
      n.focus();
      if (desk.matches) openPj(n, false);
    });
  });

  /* ---------- bar, nav highlight, PCB trace ---------- */
  const bar = $('#bar');
  const sheets = $$('[data-sheet]');
  const navLinks = $$('.nav a');
  const hFill = $('.trace-h .tfill');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY;
    if (bar) bar.classList.toggle('is-scrolled', y > 24);
    const max = Math.max(1, doc.scrollHeight - innerHeight);
    const p = Math.min(1, Math.max(0, y / max));
    if (hFill) hFill.style.width = (p * 100) + '%';
    let active = '';
    sheets.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) active = '#' + s.id; });
    navLinks.forEach((a) => a.classList.toggle('is-active', !!active && (a.dataset.sec || '').split(' ').includes(active.slice(1))));
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- phones: bottom tab bar, built from the top menu so they never differ ---------- */
  const topNav = $('.nav');
  if (topNav && !$('.tabbar')) {
    const tb = document.createElement('nav');
    tb.className = 'tabbar mono'; tb.setAttribute('aria-label', 'Pages');
    $$('a', topNav).forEach((a) => {
      if ((a.dataset.sec || '') === 'resume') return;     // phones already have the Resume button up top
      const c = a.cloneNode(true);
      const num = $('span', c); if (num) num.remove();
      if (a.classList.contains('is-here')) c.setAttribute('aria-current', 'page');
      tb.appendChild(c);
    });
    document.body.appendChild(tb);
    navLinks.push(...$$('a', tb));
  }

  /* ---------- index menu (phones) ---------- */
  const menu = $('#sheet-menu'), menuBtn = $('.menu-btn');
  const setMenu = (open) => {
    if (!menu) return;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    if (menuBtn) menuBtn.setAttribute('aria-expanded', String(open));
    doc.style.overflow = open ? 'hidden' : '';
    if (open) { const f = $('ol a', menu); if (f) f.focus({ preventScroll: true }); }
    else if (menuBtn) menuBtn.focus({ preventScroll: true });
  };
  if (menuBtn) menuBtn.addEventListener('click', () => setMenu(true));
  if (menu) {
    $('.menu-close', menu).addEventListener('click', () => setMenu(false));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  }

  /* ---------- resume: panel + full-page viewer ---------- */
  const CV = window.KSP_CV || {};
  let cvKey = Object.keys(CV)[0];
  const tabs = $$('[data-cvtab]');
  const stageImg = $('.cv-stage img'), panelDl = $('.cv-dl');
  const pick = (key) => {
    const c = CV[key];
    if (!c || !stageImg) return;
    cvKey = key;
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.getAttribute('data-cvtab') === key)));
    panelDl.href = `assets/resume/${c.file}.pdf`;
    panelDl.target = '_blank'; panelDl.rel = 'noopener';   // opening (not downloading) works in every browser, even in-app ones
    stageImg.classList.add('swap');
    setTimeout(() => {
      stageImg.src = `assets/resume/${c.file}.webp`;
      stageImg.alt = `Preview of the ${c.role} resume`;
      stageImg.onload = () => stageImg.classList.remove('swap');
      if (stageImg.complete) stageImg.classList.remove('swap');
    }, 200);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t.getAttribute('data-cvtab')));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const n = tabs[(i + (e.key === 'ArrowDown' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); pick(n.getAttribute('data-cvtab'));
    });
  });

  const viewer = $('#viewer');
  if (viewer) {
    const img = $('#viewer-img'), role = $('#viewer-role'), dl = $('.viewer-dl', viewer);
    const page = $('.page', viewer), stamp = $('.stamp', viewer), zoom = $('.viewer-zoom', viewer);
    const stage = $('.viewer-stage', viewer);
    const vtabs = $$('[data-tab]', viewer);
    let lastFocus = null;
    const show = (key) => {
      const c = CV[key];
      if (!c) return;
      img.src = `assets/resume/${c.file}.webp`;
      img.alt = `Resume of K S Pankaj, ${c.role}`;
      role.textContent = c.role;
      dl.href = `assets/resume/${c.file}.pdf`;
      dl.target = '_blank'; dl.rel = 'noopener';
      vtabs.forEach((t) => t.setAttribute('aria-selected', String(t.getAttribute('data-tab') === key)));
      stamp.classList.remove('go');
      stage.scrollTop = 0;
    };
    const open = (key) => {
      lastFocus = document.activeElement;
      show(key);
      viewer.classList.add('is-open');
      viewer.setAttribute('aria-hidden', 'false');
      doc.style.overflow = 'hidden';
      setTimeout(() => $('.viewer-close', viewer).focus({ preventScroll: true }), 50);
    };
    const close = () => {
      viewer.classList.remove('is-open');
      viewer.setAttribute('aria-hidden', 'true');
      doc.style.overflow = '';
      page.classList.remove('zoom');
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    };
    $$('.cv-read, .cv-stage').forEach((b) => b.addEventListener('click', () => open(cvKey)));
    vtabs.forEach((t) => t.addEventListener('click', () => { show(t.getAttribute('data-tab')); pick(t.getAttribute('data-tab')); }));
    $('.viewer-close', viewer).addEventListener('click', close);
    zoom.addEventListener('click', () => page.classList.toggle('zoom'));
    dl.addEventListener('click', () => { stamp.classList.remove('go'); void stamp.offsetWidth; stamp.classList.add('go'); });
    viewer.addEventListener('click', (e) => { if (e.target === viewer || e.target === stage) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (viewer.classList.contains('is-open')) close();
      else if (menu && menu.classList.contains('is-open')) setMenu(false);
    });
    const m = location.hash.match(/^#cv-(\w+)/);
    if (m && CV[m[1]]) setTimeout(() => open(m[1]), 400);
  }


  /* =====================================================================
     ASCII: page wipe, decoding headings, typing, sprites, 3D chip
     ===================================================================== */
  const GLYPHS = '!<>-_\\/[]{}=+*^?#%&';
  const NOISE = '.:-=+*#%@/\\|<>[]{}01';
  const pickCh = (set) => set[(Math.random() * set.length) | 0];

  /* ---------- page wipe between pages (Home, About, Play, Contact, Blog) ---------- */
  const wipe = $('.wipe');
  const wipeGrid = () => {
    const lh = 15, cw = 13 * 0.6;
    const cols = Math.ceil(innerWidth / cw) + 2, rows = Math.ceil(innerHeight / lh) + 1;
    wipe.style.setProperty('--lh', lh + 'px');
    wipe.innerHTML = '';
    const els = [];
    for (let r = 0; r < rows; r++) { const d = document.createElement('div'); d.className = 'wr'; wipe.appendChild(d); els.push(d); }
    const jitter = els.map(() => Math.random() * 0.22);
    return { els, cols, rows, jitter };
  };
  const noiseLine = (cols, thin) => { let o = ''; for (let i = 0; i < cols; i++) o += Math.random() < thin ? ' ' : pickCh(NOISE); return o; };
  const wipeIn = () => {
    if (!wipe || !doc.classList.contains('wipe-in')) return;
    if (reduce) { doc.classList.remove('wipe-in'); return; }
    const { els, cols, rows, jitter } = wipeGrid();
    const t0 = performance.now(), dur = 620;
    const step = (now) => {
      const p = Math.min(1, Math.max(0, now - t0) / dur);
      els.forEach((el, i) => {
        const at = (i / rows) * 0.72 + jitter[i];
        const local = (p - at + 0.25) / 0.25;
        if (p >= at) { el.classList.add('off'); return; }
        el.classList.toggle('edge', local > 0.55);
        el.textContent = noiseLine(cols, Math.max(0.15, Math.min(0.95, local)));
      });
      if (p < 1) requestAnimationFrame(step);
      else { wipe.innerHTML = ''; doc.classList.remove('wipe-in'); }
    };
    requestAnimationFrame(step);
  };
  const wipeOut = (go) => {
    if (!wipe || reduce) { go(); return; }
    const { els, cols, rows, jitter } = wipeGrid();
    els.forEach((el) => el.classList.add('off'));
    wipe.classList.add('on');
    const t0 = performance.now(), dur = 420;
    const step = (now) => {
      const p = Math.min(1, Math.max(0, now - t0) / dur);
      els.forEach((el, i) => {
        const at = (i / rows) * 0.75 + jitter[i] * 0.6;
        if (p < at) return;
        el.classList.remove('off');
        el.classList.toggle('edge', p - at < 0.12);
        el.textContent = noiseLine(cols, 0.15);
      });
      if (p < 1) requestAnimationFrame(step); else setTimeout(go, 40);
    };
    requestAnimationFrame(step);
  };
  // Pages work with or without .html (GitHub serves /about for about.html)
  const isSheet = (u) => /\/([\w-]+(\.html)?)?$/.test(u.pathname);
  const norm = (pth) => pth.replace(/index(\.html)?$/, '').replace(/\.html$/, '');
  // Section links (#work) scroll without leaving a # in the address bar
  const goTo = (id) => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); return !!el; };
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    let url;
    try { url = new URL(a.href); } catch (err) { return; }   // a.href respects <base>, so blog links work
    if (url.origin !== location.origin) return;
    const samePage = norm(url.pathname) === norm(location.pathname);
    if (url.hash && samePage) { e.preventDefault(); if (!goTo(url.hash.slice(1))) scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (!isSheet(url) || samePage) return;
    e.preventDefault();
    const goto = url.hash.slice(1); url.hash = '';
    wipeOut(() => { store.sset('ksp-wipe', '1'); if (goto) store.sset('ksp-goto', goto); location.href = url.href.replace(/#$/, ''); });
  });
  addEventListener('pageshow', (e) => { if (e.persisted && wipe) { wipe.innerHTML = ''; wipe.classList.remove('on'); doc.classList.remove('wipe-in'); } });
  wipeIn();
  // arrived with a section to show (from another page, or a shared link with #): scroll there, keep the address clean
  {
    const want = store.sget('ksp-goto') || location.hash.slice(1);
    if (want) {
      store.sset('ksp-goto', '');
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      setTimeout(() => goTo(want), 60);
    }
  }

  /* ---------- headings decode from random characters ---------- */
  const decodeEl = (el, dur = 800) => {
    if (reduce || el.dataset.decoded) return;
    el.dataset.decoded = '1';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = []; let nd;
    while ((nd = walker.nextNode())) if (nd.nodeValue.trim()) nodes.push({ n: nd, text: nd.nodeValue });
    const total = nodes.reduce((acc, o) => acc + o.text.length, 0) || 1;
    let k = 0;
    nodes.forEach((o) => { o.at = Array.from(o.text, () => (k++ / total) * 0.55 + Math.random() * 0.45); });
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, Math.max(0, now - t0) / dur);
      nodes.forEach((o) => {
        let out = '';
        for (let i = 0; i < o.text.length; i++) { const ch = o.text[i]; out += (ch === ' ' || p >= o.at[i]) ? ch : pickCh(GLYPHS); }
        o.n.nodeValue = out;
      });
      if (p < 1) requestAnimationFrame(step); else nodes.forEach((o) => { o.n.nodeValue = o.text; });
    };
    requestAnimationFrame(step);
  };
  const dio = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { dio.unobserve(en.target); setTimeout(() => decodeEl(en.target), 120); }
  }), { threshold: 0.5 });
  $$('[data-decode]').forEach((el) => dio.observe(el));

  /* ---------- terminal typing (about.txt) ---------- */
  const typeEl = (el) => {
    if (reduce || el.dataset.typed) return;
    el.dataset.typed = '1';
    const ps = $$('p:not(.term-cursor)', el);
    const texts = ps.map((p) => p.textContent);
    el.style.minHeight = el.offsetHeight + 'px';
    ps.forEach((p) => { p.textContent = ''; });
    let pi = 0, ci = 0;
    const tick = () => {
      for (let n = 0; n < 3 && pi < ps.length; n++) {
        ci++;
        ps[pi].textContent = texts[pi].slice(0, ci);
        if (ci >= texts[pi].length) { pi++; ci = 0; }
      }
      if (pi < ps.length) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const tio = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { tio.unobserve(en.target); setTimeout(() => typeEl(en.target), 300); }
  }), { threshold: 0.3 });
  $$('[data-type]').forEach((el) => tio.observe(el));

  /* ---------- letter sprites ---------- */
  const scramble = (target, p) => Array.from(target, (ch) => (ch === ' ' || ch === '\n' || Math.random() < p) ? ch : pickCh(NOISE)).join('');
  const SPRITES = {
    arrow: () => { let i = 0; return { ms: 90, next: () => { i = (i + 1) % 8; return (' '.repeat(i) + '--->').padEnd(11, ' '); } }; },
    cup: (el) => {
      const base = el.textContent.split('\n');
      const a = ['    ( (     ', '     ) )    '], b = ['     ) )    ', '    ( (     '];
      let f = 0;
      return { ms: 480, next: () => { f ^= 1; const s = f ? b : a; return [s[0], s[1], ...base.slice(2)].join('\n'); } };
    },
    fast: () => {
      const topics = ['kotlin', 'arduino c', 'angular', 'next.js', 'your stack'];
      let t = 0, n = 0, hold = 0;
      return { ms: 70, next: () => {
        if (hold > 0) { hold--; } else if (n < 14) { n++; } else { hold = 12; n = 15; }
        if (n === 15 && hold === 0) { n = 0; t = (t + 1) % topics.length; }
        const k = Math.min(n, 14);
        const tail = k < 14 ? `${Math.round((k / 14) * 100)}%` : (topics[t] === 'your stack' ? 'ready :)' : 'ok');
        return `learning ${topics[t]}\n[${'#'.repeat(k)}${'.'.repeat(14 - k)}] ${tail}`;
      } };
    },
    adapt: () => {
      const shapes = [
        ['+----------+', '| o o o    |', '|----------|', '|          |', '+----------+', '  same me · web'],
        ['  .------.  ', '  |      |  ', '  |      |  ', '  |  ()  |  ', "  '------'  ", '  same me · android'],
        ['+----------+', '|          |', '+----++----+', '     ||     ', '   ======   ', '  same me · desktop'],
        ['  | | | |   ', ' +-------+  ', '-|  ESP  |- ', ' +-------+  ', '  | | | |   ', '  same me · hardware'],
      ].map((l) => l.join('\n'));
      let i = 0, f = 0;
      return { ms: 60, next: () => {
        f++;
        if (f > 26) { f = 0; i = (i + 1) % shapes.length; }
        return f < 6 ? scramble(shapes[i], f / 6) : shapes[i];
      } };
    },
    team: () => {
      const F = [
        ['  o       o  ', ' /|\\     /|\\ ', ' / \\     / \\ ', '             '],
        ['  o/     \\o  ', ' /|       |\\ ', ' / \\     / \\ ', '             '],
        ['    o/ \\o    ', '   /|   |\\   ', '   / \\ / \\   ', '             '],
        ['    o/*\\o    ', '   /|   |\\   ', '   / \\ / \\   ', '  high five! '],
      ].map((l) => l.join('\n'));
      const seq = [0, 0, 0, 1, 2, 3, 3, 3, 3, 2, 1, 0];
      let i = 0;
      return { ms: 260, next: () => { i = (i + 1) % seq.length; return F[seq[i]]; } };
    },
    create: () => {
      const art = ['    \\ | /     ', '  -- (o) --   ', '    / | \\     ', '   /\\     /\\  ', '__/  \\/\\_/  \\_'].join('\n');
      const idx = []; for (let i = 0; i < art.length; i++) if (art[i] !== ' ' && art[i] !== '\n') idx.push(i);
      const order = idx.sort(() => Math.random() - 0.5);
      let n = 0, dir = 1, hold = 0;
      return { ms: 45, next: () => {
        if (hold > 0) hold--;
        else { n += dir * 2; if (n >= order.length) { n = order.length; dir = -1; hold = 40; } else if (n <= 0) { n = 0; dir = 1; hold = 8; } }
        const on = new Set(order.slice(0, n));
        return Array.from(art, (ch, i) => (ch === '\n' || on.has(i)) ? ch : ' ').join('');
      } };
    },
    /* Freelance service cards (About → Freelance) */
    shop: () => {                       // a browser window typing a shop's address
      const sites = ['your-shop.in', 'bakery.in', 'clinic.in', 'studio.in'];
      let s = 0, n = 0, hold = 0;
      return { ms: 110, next: () => {
        const w = sites[s];
        if (hold > 0) hold--; else if (n < w.length) n++; else { hold = 14; n = 0; s = (s + 1) % sites.length; }
        const typed = (w.slice(0, n) + (n < w.length ? '_' : '')).padEnd(12, ' ');
        const btn = n === w.length ? '  [ ORDER ]   ' : '  [ order ]   ';
        return ['+--------------+', '| o o o        |', `| ${typed} |`, `|${btn}|`, '+--------------+'].join('\n');
      } };
    },
    scan: () => {                       // a scan line sweeping a barcode, the box count going up
      const code = '  || ||| | ||| ||';
      let x = 0, boxes = 347;
      return { ms: 90, next: () => {
        x = (x + 1) % 18;
        if (x === 0) boxes++;
        const line = Array.from(code, (ch, i) => (i === x ? '#' : ch)).join('');
        return [line, line, '  ' + '='.repeat(Math.min(x, 15)).padEnd(15, '-'), `  boxes: ${String(boxes).padStart(4, '0')}  ok`].join('\n');
      } };
    },
    bot: () => {                        // a little robot blinking through jobs
      const jobs = ['summarise', 'sort leads', 'draft email', 'tag notes', 'daily report'];
      let f = 0, j = 0;
      return { ms: 220, next: () => {
        f++;
        if (f % 14 === 0) j = (j + 1) % jobs.length;
        const eyes = f % 9 === 0 ? '[-_-]' : '[o_o]';
        const dots = '.'.repeat(f % 4);
        return [`    ${eyes}`, '   /|___|\\', '    d   b', `  > ${jobs[j]}${dots}`].join('\n');
      } };
    },
    grow: () => {                       // three bars growing, then starting again
      let t = 0;
      return { ms: 140, next: () => {
        t = (t + 1) % 22;
        const h = [Math.min(t, 1), Math.min(Math.max(t - 3, 0), 2), Math.min(Math.max(t - 7, 0), 3)];
        const rows = [];
        for (let r = 3; r >= 1; r--) rows.push('   ' + h.map((v) => (v >= r ? '##' : '  ')).join('  ') + '  ');
        return [...rows, ' __' + h.map((v) => (v ? '##' : '__')).join('__') + '__', '   sales  ' + (t > 10 ? '^' : ' ')].join('\n');
      } };
    },
  };
  $$('[data-sprite]').forEach((el) => {
    const make = SPRITES[el.getAttribute('data-sprite')];
    if (!make || reduce) return;
    const sp = make(el);
    let timer = 0;
    const run = (on) => {
      clearInterval(timer);
      if (on) timer = setInterval(() => { el.textContent = sp.next(); }, sp.ms);
    };
    new IntersectionObserver((en) => run(en[0].isIntersecting)).observe(el);
    el._sprite = sp;
  });

  /* ---------- coffee refills ---------- */
  const cup = $('.cup');
  if (cup) {
    let cups = 3;
    const label = $('[data-coffee]', cup), hint = $('.cup-txt > span', cup);
    cup.addEventListener('click', () => {
      cups++;
      label.textContent = '#' + cups;
      hint.textContent = cups < 6 ? 'Tap for a refill' : cups < 9 ? 'Okay, that is a lot of coffee' : 'Shipping a feature. Please hold.';
      cup.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(0)' }], { duration: 420 });
    });
  }

  /* =====================================================================
     HERO REEL + THE 30-SECOND LANE
     The reel borrows the project drawings already on the page and shows
     them one after another. The lane is a full-screen shortcut for
     visitors in a hurry: three projects and the resume.
     ===================================================================== */
  const reel = $('[data-reel]');
  const pjs = $$('.pj');
  const chipArt = $('.flag-art svg');
  const copyArt = (svg) => { const c = svg.cloneNode(true); c.classList.remove('in'); c.removeAttribute('role'); c.setAttribute('aria-hidden', 'true'); return c; };
  const redraw = (svg) => { svg.classList.remove('in'); void svg.getBoundingClientRect(); svg.classList.add('in'); };   // plays the draw-in again
  if (reel) {
    const slides = [];
    if (chipArt) slides.push({ svg: chipArt, name: 'ProntoPy', line: 'I kept forgetting DSA, so I built an entire school for it.', go: () => $('#prontopy').scrollIntoView() });
    pjs.forEach((pj) => {
      const head = $('.pj-head', pj), svg = $('.pj-art svg', pj), t = $('.t', pj), q = $('.pj-quip', pj);
      if (head && svg && t) slides.push({ svg, name: t.textContent.trim(), line: q ? q.textContent.trim() : '', go: () => { head.click(); head.scrollIntoView({ block: 'center' }); } });
    });
    if (slides.length) {
      const REEL_MS = 3800;
      const stage = document.createElement('div'); stage.className = 'reel-stage';
      const bar = document.createElement('i'); bar.className = 'reel-bar';
      const cap = document.createElement('figcaption'); cap.className = 'reel-cap';
      cap.innerHTML = '<div><small class="reel-kick mono">Now showing · tap to open</small><b></b><span></span></div><button type="button">Open project →</button>';
      const dots = document.createElement('div'); dots.className = 'reel-dots';
      let at = -1, timer = 0, hold = false, visible = false;
      const plan = () => { clearTimeout(timer); if (!reduce && visible && !hold && !document.hidden) timer = setTimeout(() => show(at + 1), REEL_MS); };
      const show = (i, byHand) => {
        at = (i + slides.length) % slides.length;
        slides.forEach((sl, k) => { sl.item.classList.toggle('on', k === at); sl.dot.classList.toggle('on', k === at); });
        redraw(slides[at].copy);
        $('b', cap).textContent = slides[at].name;
        $('span', cap).textContent = slides[at].line;
        bar.classList.remove('run'); void bar.offsetWidth;
        if (byHand) hold = true;
        if (!reduce && !hold) bar.classList.add('run');
        plan();
      };
      slides.forEach((sl, i) => {
        const item = document.createElement('div'); item.className = 'reel-item';
        sl.copy = copyArt(sl.svg); item.appendChild(sl.copy); sl.item = item; stage.appendChild(item);
        const d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', 'Show ' + sl.name);
        d.addEventListener('click', () => show(i, true)); sl.dot = d; dots.appendChild(d);
      });
      stage.appendChild(bar);
      reel.append(stage, cap, dots);
      reel.style.setProperty('--reel-ms', REEL_MS + 'ms');
      reel.hidden = false;
      const openProject = () => slides[Math.max(0, at)].go();
      stage.addEventListener('click', openProject);
      $('button', cap).addEventListener('click', openProject);
      if (fine) {
        reel.addEventListener('pointerenter', () => { hold = true; clearTimeout(timer); bar.classList.remove('run'); });
        reel.addEventListener('pointerleave', () => { hold = false; show(at); });
      }
      new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible && at < 0) show(0); else plan(); }, { threshold: 0.25 }).observe(reel);
      document.addEventListener('visibilitychange', plan);
    }
  }

  /* the hop button appears once you scroll past the first screen */
  const hop = $('.hop');
  if (hop) {
    const showHop = () => hop.classList.toggle('on', scrollY > innerHeight * 0.6);
    addEventListener('scroll', showHop, { passive: true }); showHop();
  }

  const lane = $('[data-lane]');
  if (lane) {
    const nEl = $('[data-lane-n]', lane), endEl = $('[data-lane-end]', lane);
    let tick = 0, lastFocus = null;
    $$('[data-lane-art]', lane).forEach((slot) => {
      const key = slot.getAttribute('data-lane-art');
      const src = key === 'chip' ? chipArt : pjs[+key] && $('.pj-art svg', pjs[+key]);
      if (src) slot.appendChild(copyArt(src));
    });
    const closeLane = () => {
      lane.classList.remove('is-open'); lane.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = ''; clearInterval(tick);
      if (lastFocus) lastFocus.focus();
    };
    const openLane = (e) => {
      lastFocus = e.currentTarget;
      lane.classList.add('is-open'); lane.setAttribute('aria-hidden', 'false'); lane.scrollTop = 0;
      document.body.style.overflow = 'hidden';
      $$('.lane-art svg', lane).forEach((svg, i) => setTimeout(() => redraw(svg), 150 + i * 180));
      let left = 30; nEl.textContent = '30'; endEl.textContent = 'The clock is only for fun. Take your time.';
      clearInterval(tick);
      tick = setInterval(() => {
        left--; nEl.textContent = String(Math.max(0, left)).padStart(2, '0');
        if (left <= 0) { clearInterval(tick); endEl.textContent = 'Thirty seconds are up. Still here? Good sign.'; }
      }, 1000);
      $('[data-lane-close]', lane).focus();
    };
    $$('[data-lane-open]').forEach((b) => b.addEventListener('click', openLane));
    $$('[data-lane-close]', lane).forEach((b) => b.addEventListener('click', closeLane));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && lane.classList.contains('is-open')) closeLane(); });
  }

  /* =====================================================================
     PORTRAIT
     ASCII portrait that assembles out of noise when it scrolls into view.
     The tabs swap between the ASCII version and two black-and-white photos.
     ===================================================================== */
  const portrait = $('[data-portrait]');
  if (portrait) {
    const screen = $('[data-pt-screen]', portrait), img = $('.pt-img', portrait), cv = $('.pt-plasma', portrait), hint = $('[data-pt-hint]', portrait);
    const ctx = cv.getContext('2d');
    const W = 120, H = Math.round(120 * img.height / img.width);   // low-res on purpose: the pixels are part of the look
    cv.width = W; cv.height = H;
    let mask = null, dissolve = null, revealed = false, raf = 0, seen = false, t0 = performance.now();
    const pal = [[13, 14, 15], [60, 22, 8], [180, 60, 10], [254, 128, 25], [250, 189, 47], [235, 219, 178], [142, 192, 124]];
    const colour = (v) => {                        // v 0..1 -> a colour along the palette
      const x = Math.max(0, Math.min(0.999, v)) * (pal.length - 1), i = x | 0, f = x - i, a = pal[i], b = pal[i + 1];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    };
    const buildMask = () => {                      // where the drawing has ink, the plasma glows
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      const o = off.getContext('2d'); o.fillStyle = '#fff'; o.fillRect(0, 0, W, H); o.drawImage(img, 0, 0, W, H);
      const d = o.getImageData(0, 0, W, H).data;
      mask = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) mask[i] = Math.min(1, Math.pow(1 - d[i * 4] / 255, 0.7) * 1.6);
      dissolve = new Float32Array(W * H).map(() => Math.random());
    };
    const frame = new ImageData(W, H);
    let burn = -1;                                 // -1 = plasma showing, 0..1 = burning away
    const draw = (now) => {
      const t = (now - t0) / 1000, px = frame.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, k = i * 4;
        const v = Math.sin(x * 0.09 + t * 1.3) + Math.sin(y * 0.07 - t * 1.1) + Math.sin((x + y) * 0.05 + t * 0.7) + Math.sin(Math.hypot(x - W / 2, y - H / 2) * 0.11 - t * 2.1);
        const m = mask[i] * (0.88 + 0.12 * Math.sin(t * 2.2 + y * 0.04));
        const [r, g, b] = colour((v + 4) / 8 * 0.85 + m * 0.25);
        let a = 255;
        if (burn >= 0) { const edge = burn * 1.25 - dissolve[i]; if (edge > 0.12) a = 0; else if (edge > 0) a = 255 * (1 - edge / 0.12); }
        const glow = burn >= 0 && a > 0 && a < 255;
        px[k] = glow ? 254 : r * (0.18 + m * 0.82); px[k + 1] = glow ? 160 : g * (0.18 + m * 0.82); px[k + 2] = glow ? 40 : b * (0.18 + m * 0.82); px[k + 3] = a;
      }
      ctx.putImageData(frame, 0, 0);
    };
    const loop = (now) => {
      raf = 0;
      if (!seen || document.hidden || revealed && burn < 0) return;
      if (burn >= 0) { burn = Math.min(1, burn + 0.022); if (burn >= 1) { revealed = true; burn = -1; cv.style.opacity = '0'; return; } }
      draw(now); raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && seen) raf = requestAnimationFrame(loop); };
    const reveal = () => {
      portrait.classList.remove('is-shaking'); void portrait.offsetWidth; portrait.classList.add('is-shaking');
      if (!revealed) {
        burn = 0; hint.textContent = 'there he is';
        try { if (navigator.vibrate) navigator.vibrate([20, 40, 20]); } catch (e) { /* no haptics */ }
      } else {                                     // double-tap again: back under the plasma
        revealed = false; cv.style.opacity = '1'; hint.textContent = 'double-tap to reveal';
      }
      kick();
    };
    const start = () => { buildMask(); draw(performance.now()); new IntersectionObserver((en) => { seen = en[0].isIntersecting; kick(); }, { threshold: 0.15 }).observe(screen); document.addEventListener('visibilitychange', kick); };
    if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start, { once: true });
    // double-tap on phones and double-click on laptops, counted by hand so both behave the same
    let lastTap = 0;
    screen.addEventListener('pointerup', (e) => { if (e.button) return; const now = performance.now(); if (now - lastTap < 380) { lastTap = 0; reveal(); } else lastTap = now; });
    screen.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(); } });
    screen.addEventListener('animationend', () => portrait.classList.remove('is-shaking'));
    portrait.addEventListener('animationend', () => portrait.classList.remove('is-shaking'));
    if (reduce) { revealed = true; cv.style.opacity = '0'; hint.textContent = 'portrait'; }
  }

  /* =====================================================================
     BREATHE
     One minute of box breathing: in 4, hold 4, out 4, hold 4, four rounds.
     The square grows and shrinks, a dot walks its edge.
     ===================================================================== */
  const br = $('[data-breathe]');
  if (br) {
    const stage = $('[data-br-start]', br), word = $('[data-br-word]', br), sec = $('[data-br-sec]', br), round = $('[data-br-round]', br);
    const STEPS = [['Breathe in', 'in'], ['Hold', 'hold-in'], ['Breathe out', 'out'], ['Hold', 'hold-out']];
    const SIDE = 4, ROUNDS = 4;
    let timer = 0, running = false;
    const stop = (msg) => {
      clearInterval(timer); running = false; br.removeAttribute('data-phase'); br.classList.remove('is-on');
      word.textContent = msg || 'Tap to start'; sec.textContent = msg ? 'tap to go again' : 'one minute';
      round.textContent = 'box breathing · 4-4-4-4';
    };
    const start = () => {
      running = true; br.classList.add('is-on');
      let tick = 0;
      const show = () => {
        const total = SIDE * 4 * ROUNDS;
        if (tick >= total) { stop('Nice. Back to work?'); return; }
        const step = Math.floor(tick / SIDE) % 4, left = SIDE - (tick % SIDE);
        br.setAttribute('data-phase', STEPS[step][1]);
        word.textContent = STEPS[step][0];
        sec.textContent = String(left);
        round.textContent = 'round ' + (Math.floor(tick / (SIDE * 4)) + 1) + ' of ' + ROUNDS;
        tick++;
      };
      show(); timer = setInterval(show, 1000);
    };
    stage.addEventListener('click', () => (running ? stop() : start()));
    new IntersectionObserver((en) => { if (!en[0].isIntersecting && running) stop(); }).observe(br);
  }

  /* =====================================================================
     GAMES
     Two small games on the About page: HTTP Dino is drawn on a <canvas>,
     Memory is plain buttons.
     ===================================================================== */
  const pad2 = (n) => String(Math.max(0, n)).padStart(2, '0');
  const pad4 = (n) => String(Math.max(0, n)).padStart(4, '0');
  const oneOf = (a) => a[(Math.random() * a.length) | 0];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* no haptics */ } };

  /* A screen made of letters, painted on a canvas.
     You place text by column and row (decimals allowed, which is what makes movement smooth). */
  const asciiScreen = (canvas, rows) => {
    const ctx = canvas.getContext('2d');
    const s = { cols: 40, rows, cw: 8, ch: 16, color: {} };
    let font = '';
    s.colors = () => {
      const cs = getComputedStyle(canvas);
      const v = (name) => cs.getPropertyValue(name).trim();
      s.color = { '': v('--ink'), dim: v('--ink-3'), hot: v('--signal'), warm: v('--signal-ink') };
    };
    s.fit = () => {
      const w = canvas.clientWidth || 300;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const fs = w < 380 ? 12 : w < 640 ? 13 : 15;
      font = `${fs}px "Plex Mono", ui-monospace, Menlo, monospace`;
      ctx.font = font;
      s.cw = ctx.measureText('M').width;
      s.ch = Math.round(fs * 1.3);
      s.cols = Math.max(24, Math.floor(w / s.cw));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(rows * s.ch * dpr);
      canvas.style.height = rows * s.ch + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = font;
      ctx.textBaseline = 'top';
      s.colors();
    };
    s.clear = () => { ctx.globalAlpha = 1; ctx.clearRect(0, 0, canvas.width, canvas.height); };
    s.shake = (px) => { ctx.translate((Math.random() - 0.5) * px, (Math.random() - 0.5) * px); };
    s.unshake = () => { const dpr = canvas.width / (canvas.clientWidth || 1); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    s.put = (col, row, str, kind, alpha) => {
      ctx.fillStyle = s.color[kind || ''] || s.color[''];
      ctx.globalAlpha = alpha == null ? 1 : Math.max(0, Math.min(1, alpha));
      for (let i = 0; i < str.length; i++) if (str[i] !== ' ') ctx.fillText(str[i], (col + i) * s.cw, row * s.ch);
    };
    s.center = (row, str, kind, alpha) => s.put(Math.max(0, (s.cols - str.length) / 2), row, str, kind, alpha);
    s.colAt = (clientX) => { const r = canvas.getBoundingClientRect(); return ((clientX - r.left) / r.width) * s.cols; };
    s.fit();
    return s;
  };
  /* run fn every frame, but only while the game is on screen and the tab is visible */
  const gameLoop = (box, step) => {
    let raf = 0, last = 0, visible = false, running = false;
    const frame = (now) => {
      raf = 0;
      if (!running || !visible || document.hidden) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
      step(dt, now);
      if (running) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && running && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; kick(); }, { threshold: 0.2 }).observe(box);
    document.addEventListener('visibilitychange', kick);
    return { start: () => { running = true; kick(); }, stop: () => { running = false; } };
  };
  const onTheme = (fn) => new MutationObserver(fn).observe(doc, { attributes: true, attributeFilter: ['data-theme'] });
  /* a little burst of letters when you win */
  const celebrate = (box) => {
    if (reduce) return;
    const bits = ['*', '+', '·', '{ }', '</>', 'c[_]', ':)', '++', 'ok'];
    for (let i = 0; i < 16; i++) {
      const el = document.createElement('span');
      el.className = 'confetti';
      el.textContent = oneOf(bits);
      el.style.left = 6 + Math.random() * 88 + '%';
      box.appendChild(el);
      const rise = 60 + Math.random() * 120, drift = (Math.random() - 0.5) * 60;
      el.animate(
        [{ transform: 'translate(0, 0) rotate(0)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${drift}px, -${rise}px) rotate(${(Math.random() - 0.5) * 40}deg)`, opacity: 0 }],
        { duration: 900 + Math.random() * 700, delay: Math.random() * 250, easing: 'cubic-bezier(.2,.7,.1,1)' }
      ).onfinish = () => el.remove();
    }
    buzz([12, 40, 12]);
  };
  /* the end-of-game card used by the three button games */
  const winCard = (box, title, line, again) => {
    const old = $('.game-win', box); if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'game-win';
    el.innerHTML = '<p class="gw-t serif"></p><p class="gw-l"></p><button type="button" class="btn btn-sm">Play again</button>';
    $('.gw-t', el).textContent = title;
    $('.gw-l', el).textContent = line;
    $('button', el).addEventListener('click', () => { el.remove(); again(); });
    box.appendChild(el);
    celebrate(box);
  };

  /* ---------- 1 · HTTP Dino: jump the bugs, grab the coffee ---------- */
  const dinoBox = $('[data-game="dino"]');
  if (dinoBox) {
    const canvas = $('canvas', dinoBox), scoreEl = $('[data-score]', dinoBox), bestEl = $('[data-best]', dinoBox);
    const ROWS = 14, GROUND = 12;            // the ground line sits on row 12
    const GRAVITY = 62, JUMP = 27;           // rows per second: higher JUMP = higher jump
    const DINO = [
      ['           __ ', '          / _)', '   .-^^^-/ /  ', '__/       /   ', '<__.|_|-|_|   '],
      ['           __ ', '          / _)', '   .-^^^-/ /  ', '__/       /   ', '<__./_/-\\_\\   '],
    ];
    const BUGS = [
      { art: ['404'], w: 3, h: 1 },
      { art: ['\\_/', '(o)'], w: 3, h: 2 },
      { art: ['}{', '}{'], w: 2, h: 2 },
      { art: ['\\|/', '(o)', '/|\\'], w: 3, h: 3, late: true },
    ];
    const RANKS = [[0, 'intern'], [60, 'junior dev'], [150, 'developer'], [300, 'senior dev'], [500, 'tech lead'], [800, 'staff engineer'], [1200, 'CTO']];
    const QUIPS = ['Even I ship bugs sometimes.', 'That one is in production now.', 'Classic Friday deploy.', 'Needs more coffee.', 'The bug says hi.'];
    const scr = asciiScreen(canvas, ROWS);
    const X = 1;                             // dino's left edge, in columns
    let state = 'ready', y = 0, vy = 0, air = 0, wantJump = -1, speed = 17, dist = 0, bonus = 0, score = 0, gap = 0;
    let items = [], dust = [], clouds = [], flash = '', flashT = 0, quip = '', overAt = 0, shakeT = 0, rankI = 0, t = 0;
    let best = parseInt(store.get('ksp-dino-best') || '0', 10) || 0;
    bestEl.textContent = pad4(best);
    const rankOf = (sc) => { let r = 0; RANKS.forEach((k, i) => { if (sc >= k[0]) r = i; }); return r; };
    const puff = (n, col, row) => { for (let i = 0; i < n; i++) dust.push({ x: col + Math.random() * 6, y: row, vx: -4 - Math.random() * 6, vy: -1 - Math.random() * 3, life: 0.45, ch: oneOf(['.', '·', "'"]) }); };
    const reset = () => {
      y = 0; vy = 0; air = 0; wantJump = -1; speed = 17; dist = 0; bonus = 0; score = 0; rankI = 0;
      items = []; dust = []; flash = ''; flashT = 0; shakeT = 0; gap = scr.cols * 0.9;
      clouds = [{ x: scr.cols * 0.2, row: 1 }, { x: scr.cols * 0.7, row: 0 }];
      scoreEl.textContent = pad4(0);
    };
    const spawn = () => {
      if (Math.random() < 0.24) items.push({ art: ['c[_]'], w: 4, h: 1, x: scr.cols + 1, lift: 4 + ((Math.random() * 2) | 0), coffee: true });
      else {
        const pool = BUGS.filter((b) => !b.late || score > 150);
        items.push({ ...oneOf(pool), x: scr.cols + 1, lift: 0 });
      }
      // always leave room to land and breathe before the next one
      gap = Math.max(22, speed * (1.15 + Math.random() * 0.9));
    };
    const draw = () => {
      scr.clear();
      if (shakeT > 0) scr.shake(6 * shakeT / 0.3);
      clouds.forEach((c) => scr.put(c.x, c.row, '.-~~~-.', 'dim', 0.7));
      const off = dist % 7;
      for (let c = -1; c < scr.cols + 7; c += 7) scr.put(c - off, GROUND, '.______', 'dim');
      items.forEach((it) => it.art.forEach((line, i) => scr.put(it.x, GROUND - it.h - it.lift + i, line, it.coffee ? 'warm' : 'hot')));
      dust.forEach((d) => scr.put(d.x, d.y, d.ch, 'dim', d.life / 0.45));
      const legs = state === 'run' && y < 0.05 ? Math.floor(dist / 2.2) % 2 : 0;
      DINO[legs].forEach((line, i) => scr.put(X, GROUND - 5 - y + i, line, ''));
      const blink = 0.55 + 0.45 * Math.sin(t * 4);
      if (state === 'ready') {
        scr.center(3, 'HTTP DINO', 'hot');
        scr.center(5, fine ? '[ click or press space ]' : '[ tap to play ]', '', blink);
        scr.center(6, 'tap twice for a double jump', 'dim');
      } else if (state === 'over') {
        scr.center(3, `score ${score} · ${RANKS[rankOf(score)][1]}`, 'hot');
        scr.center(4, quip);
        if (performance.now() - overAt > 500) scr.center(6, fine ? '[ click to try again ]' : '[ tap to try again ]', '', blink);
      } else if (flashT > 0) scr.center(3, flash, 'warm', flashT / 0.5);
      scr.unshake();
    };
    const loop = gameLoop(dinoBox, (dt, now) => {
      t += dt;
      if (state === 'run') {
        speed = Math.min(34, speed + dt * 0.45);
        const dx = speed * dt;
        dist += dx; gap -= dx;
        if (gap <= 0) spawn();
        // jump: a tap a moment before landing still counts, and one extra jump is allowed in the air
        if (wantJump > 0 && now - wantJump < 160) {
          if (y < 0.05) { vy = JUMP; air = 0; wantJump = -1; puff(3, X + 2, GROUND - 1); }
          else if (air < 1) { vy = JUMP * 0.85; air++; wantJump = -1; puff(2, X + 4, GROUND - 1 - y); }
        }
        const wasUp = y > 0.05;
        vy -= GRAVITY * dt; y += vy * dt;
        if (y <= 0) { y = 0; vy = 0; if (wasUp) puff(3, X + 2, GROUND - 1); }
        if (y > 6.6) { y = 6.6; vy = Math.min(vy, 0); }   // a ceiling, so a double jump never leaves the screen
        clouds.forEach((c) => { c.x -= dx * 0.2; if (c.x < -8) { c.x = scr.cols + Math.random() * 10; c.row = (Math.random() * 2) | 0; } });
        const feet = GROUND - y, bx0 = X + 5, bx1 = X + 11, by0 = feet - 3.3;
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.x -= dx;
          if (it.x < -6) { items.splice(i, 1); continue; }
          const top = GROUND - it.h - it.lift, bottom = GROUND - it.lift;
          const touch = bx0 < it.x + it.w - 0.4 && bx1 > it.x + 0.4 && by0 < bottom - 0.3 && feet > top + 0.35;
          if (!touch) continue;
          if (it.coffee) { items.splice(i, 1); bonus += 10; flash = '+10 · caffeinated'; flashT = 0.9; buzz(8); continue; }
          state = 'over'; overAt = now; shakeT = 0.3; quip = oneOf(QUIPS); buzz(60);
          dinoBox.classList.remove('is-playing');
          if (score > best) { best = score; quip = 'New best. ' + quip; bestEl.textContent = pad4(best); store.set('ksp-dino-best', String(best)); }
          break;
        }
        if (state === 'run') {
          score = Math.floor(dist / 4) + bonus;
          scoreEl.textContent = pad4(score);
          const r = rankOf(score);
          if (r > rankI) { rankI = r; flash = 'promoted: ' + RANKS[r][1]; flashT = 1.4; }
        }
      }
      for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i]; d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.life <= 0) dust.splice(i, 1); }
      if (flashT > 0) flashT -= dt;
      if (shakeT > 0) shakeT -= dt;
      draw();
    });
    const press = () => {
      const now = performance.now();
      if (state === 'run') { wantJump = now; return; }
      if (state === 'over' && now - overAt < 500) return;   // so a late tap does not restart by accident
      reset(); state = 'run'; wantJump = now;
      dinoBox.classList.add('is-playing');
    };
    dinoBox.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); if (e.pointerType === 'mouse') dinoBox.focus({ preventScroll: true }); press(); });
    dinoBox.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } });
    const refit = () => { scr.fit(); draw(); };
    addEventListener('resize', refit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    onTheme(() => { scr.colors(); draw(); });
    reset(); draw();
    loop.start();   // the loop keeps running so the "tap to play" line can pulse
  }

  /* ---------- 2 · Memory: match the tools ---------- */
  const gMem = $('[data-game="memory"]');
  if (gMem) {
    const box = $('.game-box', gMem), cardsEl = $('[data-cards]', gMem), msg = $('[data-msg]', gMem), movesEl = $('[data-score]', gMem), bestEl = $('[data-best]', gMem);
    const PAIRS = [['coffee', 'c[_]'], ['python', '>>>'], ['react', '<o>'], ['git', 'o-o'], ['chess', '♞'], ['cricket', '/o'], ['music', '♪♫'], ['sun', '\\o/']];
    let open = [], moves = 0, found = 0, lock = false, best = parseInt(store.get('ksp-mem-best') || '0', 10) || 0;
    if (best) bestEl.textContent = pad2(best);
    const setup = () => {
      cardsEl.innerHTML = ''; open = []; moves = 0; found = 0; lock = false; movesEl.textContent = '00';
      msg.textContent = 'Flip two cards at a time. Find all eight pairs.';
      shuffle(PAIRS.flatMap((p) => [p, p])).forEach(([name, icon]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'card'; b.dataset.name = name;
        b.setAttribute('aria-label', 'Hidden card');
        const back = document.createElement('span'); back.className = 'card-back'; back.textContent = '?';
        const face = document.createElement('span'); face.className = 'card-face';
        const ic = document.createElement('b'); ic.textContent = icon;
        face.append(ic, name);
        b.append(back, face);
        b.addEventListener('click', () => flip(b));
        cardsEl.appendChild(b);
      });
    };
    const flip = (b) => {
      if (lock || b.classList.contains('up') || b.classList.contains('matched')) return;
      b.classList.add('up'); b.setAttribute('aria-label', b.dataset.name); buzz(6);
      open.push(b);
      if (open.length < 2) return;
      moves++; movesEl.textContent = pad2(moves);
      const [a, c] = open; open = [];
      if (a.dataset.name === c.dataset.name) {
        a.classList.add('matched'); c.classList.add('matched'); found++;
        msg.textContent = found < PAIRS.length ? `${a.dataset.name}, matched.` : '';
        if (found === PAIRS.length) {
          const rec = !best || moves < best;
          if (rec) { best = moves; store.set('ksp-mem-best', String(moves)); bestEl.textContent = pad2(moves); }
          winCard(box, `All matched in ${moves} moves`, (moves <= 8 ? 'Sharp memory.' : 'Nice and calm.') + (rec ? ' New best!' : ''), setup);
        }
      } else {
        lock = true;
        setTimeout(() => { a.classList.remove('up'); c.classList.remove('up'); a.setAttribute('aria-label', 'Hidden card'); c.setAttribute('aria-label', 'Hidden card'); lock = false; }, 700);
      }
    };
    setup();
  }


  /* ---------- Play page: sound switch (off by default) ---------- */
  let soundOn = store.get('ksp-sound') === '1';
  let actx = null;
  const tone = (freq, ms, type = 'sine', vol = 0.08) => {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + ms / 1000);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + ms / 1000);
    } catch (e) { /* no audio */ }
  };
  const sBtn = $('[data-sound]');
  if (sBtn) {
    const paint = () => { sBtn.textContent = 'Sound: ' + (soundOn ? 'on' : 'off'); sBtn.setAttribute('aria-pressed', String(soundOn)); };
    paint();
    sBtn.addEventListener('click', () => { soundOn = !soundOn; store.set('ksp-sound', soundOn ? '1' : '0'); paint(); tone(660, 120); });
  }

  /* ---------- 3 · Bubble wrap: tap to pop ---------- */
  const gBub = $('[data-game="bubbles"]');
  if (gBub) {
    const grid = $('[data-bubbles]', gBub), out = $('[data-score]', gBub);
    let total = parseInt(store.get('ksp-pops') || '0', 10) || 0;
    out.textContent = pad4(total);
    const sheet = () => {
      grid.innerHTML = '';
      for (let k = 0; k < 35; k++) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'bub'; b.setAttribute('aria-label', 'Bubble');
        grid.appendChild(b);
      }
    };
    grid.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.bub');
      if (!b || b.classList.contains('pop')) return;
      b.classList.add('pop'); b.setAttribute('aria-label', 'Popped');
      buzz(8); tone(380 + Math.random() * 260, 90, 'triangle', 0.12);
      total++; out.textContent = pad4(total); store.set('ksp-pops', String(total));
      if (!$('.bub:not(.pop)', grid)) setTimeout(() => { grid.classList.add('fresh'); sheet(); setTimeout(() => grid.classList.remove('fresh'), 500); }, 450);
    });
    sheet();
  }

  /* ---------- 4 · 2048: swipe or arrow keys ---------- */
  const g48 = $('[data-game="g2048"]');
  if (g48) {
    const box = $('.game-box', g48), board = $('[data-board]', g48), sc = $('[data-score]', g48), bs = $('[data-best]', g48);
    let cells, score, best = parseInt(store.get('ksp-2048-best') || '0', 10) || 0, won;
    bs.textContent = pad4(best);
    const empty = () => cells.map((v, k) => (v ? -1 : k)).filter((k) => k >= 0);
    const add = () => { const e = empty(); if (e.length) cells[e[(Math.random() * e.length) | 0]] = Math.random() < 0.9 ? 2 : 4; };
    const draw = (fresh = -1) => {
      board.innerHTML = '';
      cells.forEach((v, k) => {
        const t = document.createElement('div');
        t.className = 'g-cell' + (v ? ' v' + Math.min(v, 4096) : '') + (k === fresh ? ' new' : '');
        t.textContent = v || '';
        board.appendChild(t);
      });
      sc.textContent = pad4(score);
    };
    const start = () => { cells = Array(16).fill(0); score = 0; won = false; add(); add(); draw(); };
    const line = (row) => {
      const v = row.filter(Boolean), outL = [];
      for (let k = 0; k < v.length; k++) {
        if (v[k] === v[k + 1]) { outL.push(v[k] * 2); score += v[k] * 2; if (v[k] * 2 === 2048) won = true; k++; } else outL.push(v[k]);
      }
      while (outL.length < 4) outL.push(0);
      return outL;
    };
    const move = (dir) => {
      const before = cells.join();
      for (let a = 0; a < 4; a++) {
        const idx = [0, 1, 2, 3].map((b) => (dir === 'L' ? a * 4 + b : dir === 'R' ? a * 4 + 3 - b : dir === 'U' ? b * 4 + a : (3 - b) * 4 + a));
        const res = line(idx.map((k) => cells[k]));
        idx.forEach((k, n) => { cells[k] = res[n]; });
      }
      if (cells.join() === before) return;
      const e0 = empty(); add();
      const fresh = e0.find((k) => cells[k]) ?? -1;
      draw(fresh); buzz(5); tone(520, 60, 'sine', 0.05);
      if (score > best) { best = score; store.set('ksp-2048-best', String(best)); bs.textContent = pad4(best); }
      if (won) { won = false; play(false); winCard(box, 'You made 2048', 'Keep going or start fresh.', start); return; }
      const stuck = !empty().length && !cells.some((v, k) => (k % 4 < 3 && v === cells[k + 1]) || (k < 12 && v === cells[k + 4]));
      if (stuck) { play(false); winCard(box, `Score ${score}`, 'No moves left. Nice try.', start); }
      if (box.classList.contains('is-playing')) play(true);   // still swiping: keep play mode alive
    };
    box.addEventListener('keydown', (e) => {
      const m = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' }[e.key];
      if (m) { e.preventDefault(); move(m); }
    });
    // Phones: the board only grabs swipes while you're playing, so the page still scrolls.
    // Tap the board to play. Tap outside, finish a game or rest 8 s and scrolling comes back.
    let idle = 0;
    const play = (on) => {
      box.classList.toggle('is-playing', on); clearTimeout(idle);
      if (on) idle = setTimeout(() => play(false), 8000);
    };
    document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) play(false); });
    let sx = 0, sy = 0;
    board.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; play(true); box.focus({ preventScroll: true }); });
    board.addEventListener('pointerup', (e) => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
    });
    start();
  }


  /* ---------- Blog: filters, reading bar, copy link, tap a photo to see it big ---------- */
  const filt = $('.filters');
  if (filt) {
    filt.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', filt).forEach((x) => x.classList.toggle('on', x === b));
      $$('.feat, .post').forEach((c) => { c.hidden = !!b.dataset.f && c.dataset.tag !== b.dataset.f; });
    });
  }
  const rb = $('.readbar'), art = $('.essay');
  if (rb && art) {
    const upd = () => {
      const r = art.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight * 0.6)));
      rb.style.width = (p * 100) + '%';
    };
    addEventListener('scroll', upd, { passive: true }); upd();
  }
  $$('[data-copy]').forEach((b) => b.addEventListener('click', () => {
    const done = () => { const t = b.textContent; b.textContent = 'Copied'; setTimeout(() => { b.textContent = t; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, done); else done();
  }));
  if (art) {
    art.addEventListener('click', (e) => {
      const img = e.target.closest('img'); if (!img || img.closest('a')) return;
      const lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Photo, tap to close');
      const big = document.createElement('img'); big.src = img.currentSrc || img.src; big.alt = img.alt;
      lb.appendChild(big); document.body.appendChild(lb);
      const close = () => { lb.remove(); removeEventListener('keydown', esc); };
      const esc = (ev) => { if (ev.key === 'Escape') close(); };
      lb.addEventListener('click', close); addEventListener('keydown', esc);
    });
  }


  /* =====================================================================
     FEEDBACK FORM (inside the Contact page)
     Sends anonymous feedback to Supabase. The public key can only ADD rows;
     the table rules (set in Supabase) let nobody but Pankaj read them.
     Read them at inbox.html.
     ===================================================================== */
  const FB = { url: 'https://oclkdkonnuggeinbnkyn.supabase.co', key: 'sb_publishable_xky8jLFeXFjK6QKcldbi5g_6avxE51n' };
  const fbHost = $('[data-feedback]');
  if (fbHost) {
    const faces = (name) => ['😐', '🙂', '😍'].map((f, k) => `<button type="button" class="fb-face" data-q="${name}" data-v="${k + 1}" aria-pressed="false" aria-label="${['Okay', 'Good', 'Loved it'][k]}">${f}</button>`).join('');
    fbHost.innerHTML = `
<form class="fb-panel" novalidate>
  <div class="fb-top"><b>Tell me what you think</b><span class="mono fb-anon">anonymous</span></div>
  <p class="fb-note">Takes 20 seconds. I read every single one.</p>
  <div class="fb-q"><span>How were the projects?</span><div class="fb-faces">${faces('projects')}</div></div>
  <div class="fb-q"><span>And the site itself?</span><div class="fb-faces">${faces('site')}</div></div>
  <div class="fb-q"><span>Did you try the Play page?</span><div class="fb-faces"><button type="button" class="fb-chip" data-q="played" data-v="true" aria-pressed="false">Yes</button><button type="button" class="fb-chip" data-q="played" data-v="false" aria-pressed="false">Not yet</button></div></div>
  <label class="fb-l">What could I improve?<textarea name="message" rows="3" maxlength="1500" placeholder="Anything. Big or small."></textarea></label>
  <label class="fb-l">Name or contact <i>(optional)</i><input name="contact" maxlength="120" autocomplete="off" placeholder="Only if you want a reply"></label>
  <input class="fb-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  <button class="btn fb-send" type="submit">Send feedback <svg class="arr" aria-hidden="true"><use href="#i-arr"/></svg></button>
  <p class="fb-msg" role="status" aria-live="polite"></p>
</form>`;
    const panel = $('form', fbHost), msg = $('.fb-msg', fbHost), send = $('.fb-send', fbHost);
    const ans = {};
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-q]'); if (!b) return;
      $$(`[data-q="${b.dataset.q}"]`, panel).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      ans[b.dataset.q] = b.dataset.q === 'played' ? b.dataset.v === 'true' : Number(b.dataset.v);
      buzz(5);
    });
    panel.addEventListener('submit', (e) => {
      e.preventDefault();
      const message = panel.message.value.trim(), contact = panel.contact.value.trim();
      if (panel.website.value) return;                                   // a bot filled the hidden box
      if (!message && ans.projects == null && ans.site == null) { msg.textContent = 'Pick a face or write a line first.'; return; }
      const last = Number(store.get('ksp-fb-at') || 0);
      if (Date.now() - last < 30000) { msg.textContent = 'Got it already, thank you! Try again in a minute.'; return; }
      send.disabled = true; msg.textContent = 'Sending…';
      fetch(FB.url + '/rest/v1/feedback', {
        method: 'POST',
        headers: { apikey: FB.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ projects: ans.projects ?? null, site: ans.site ?? null, played: ans.played ?? null,
          message: message || null, contact: contact || null, page: location.pathname.replace(/^\/pankqx/, '').slice(0, 80) || '/' }),
      }).then((r) => {
        if (!r.ok) throw new Error('send');
        store.set('ksp-fb-at', String(Date.now()));
        panel.reset(); $$('[aria-pressed="true"]', panel).forEach((x) => x.setAttribute('aria-pressed', 'false'));
        Object.keys(ans).forEach((k) => delete ans[k]);
        msg.textContent = 'Thank you! That really helps. 🙏';
        fbHost.classList.add('sent'); setTimeout(() => fbHost.classList.remove('sent'), 1600);
      }).catch(() => { msg.textContent = 'Could not send. Check your internet, or email pankqx@gmail.com.'; })
        .finally(() => { send.disabled = false; });
    });
  }

  /* =====================================================================
     FREELANCE: "Start a project" and "Leave a review" (About → Freelance)
     Both forms reuse the feedback table above, so nothing new is needed in
     Supabase. They land in inbox.html with the page set to /about#hire or
     /about#review and the message starting with [HIRE] or [REVIEW].
     A review only goes on the site after Pankaj pastes it into about.html.
     ===================================================================== */
  const flBox = $('.fl-hire-r');
  if (flBox) {
    const tabs = $$('[data-fl-tab]', flBox);
    const forms = $$('[data-fl-form]', flBox);
    const show = (mode) => {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.flTab === mode)));
      forms.forEach((f) => { f.hidden = f.dataset.flForm !== mode; });
    };
    tabs.forEach((t) => t.addEventListener('click', () => { show(t.dataset.flTab); buzz(5); }));
    $$('[data-fl-mode]').forEach((a) => a.addEventListener('click', () => show(a.dataset.flMode)));

    forms.forEach((form) => {
      const mode = form.dataset.flForm, msg = $('.fb-msg', form), send = $('.fb-send', form);
      const picks = {};
      form.addEventListener('click', (e) => {
        const b = e.target.closest('[data-q]'); if (!b) return;
        $$(`[data-q="${b.dataset.q}"]`, form).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        picks[b.dataset.q] = b.dataset.v; buzz(5);
      });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (form.website.value) return;                                  // a bot filled the hidden box
        const v = (n) => (form[n] ? form[n].value.trim() : '');
        const need = mode === 'hire' ? ['name', 'email', 'message'] : ['name', 'message'];
        const missing = need.filter((n) => !v(n));
        need.forEach((n) => form[n].setAttribute('aria-invalid', String(!v(n))));
        if (missing.length) { msg.textContent = 'Please fill in your name' + (mode === 'hire' ? ', email' : '') + ' and a few words.'; form[missing[0]].focus(); return; }
        if (mode === 'hire' && !/^\S+@\S+\.\S+$/.test(v('email'))) { form.email.setAttribute('aria-invalid', 'true'); msg.textContent = 'That email looks off. Check it once?'; form.email.focus(); return; }
        const last = Number(store.get('ksp-fl-at') || 0);
        if (Date.now() - last < 30000) { msg.textContent = 'Got it already, thank you! Try again in a minute.'; return; }
        const text = mode === 'hire'
          ? `[HIRE] Need: ${picks.need || '-'} | When: ${picks.when || '-'} | Budget: ${v('budget') || '-'}\n\n${v('message')}`
          : `[REVIEW] Project: ${v('project') || '-'} | OK to publish: ${form.ok.checked ? 'yes' : 'no'}\n\n${v('message')}`;
        const contact = mode === 'hire' ? `${v('name')} · ${v('email')}` : `${v('name')}${v('role') ? ' · ' + v('role') : ''}`;
        send.disabled = true; msg.textContent = 'Sending…';
        fetch(FB.url + '/rest/v1/feedback', {
          method: 'POST',
          headers: { apikey: FB.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
          body: JSON.stringify({ projects: null, site: null, played: null, message: text.slice(0, 1500), contact: contact.slice(0, 120), page: '/about#' + mode }),
        }).then((r) => {
          if (!r.ok) throw new Error('send');
          store.set('ksp-fl-at', String(Date.now()));
          form.reset(); $$('[aria-pressed="true"]', form).forEach((x) => x.setAttribute('aria-pressed', 'false'));
          Object.keys(picks).forEach((k) => delete picks[k]);
          msg.textContent = mode === 'hire' ? 'Thanks! I will reply to your email within a day.' : 'Thank you! I will read it and put it up soon. 🙏';
          flBox.classList.add('sent'); setTimeout(() => flBox.classList.remove('sent'), 1600);
        }).catch(() => { msg.textContent = 'Could not send. Check your internet, or email pankqx@gmail.com.'; })
          .finally(() => { send.disabled = false; });
      });
    });
  }

  /* =====================================================================
     VISITOR COUNTER
     The site has no server, so a free counting service keeps the number.
     One visit = one browser session. If the service is down, the line stays hidden.
     ===================================================================== */
  const visits = $('[data-visits]');
  if (visits) {
    const COUNTER = 'https://abacus.jasoncameron.dev';
    const KEY = 'pankqx.github.io/visits';
    const live = location.hostname === 'pankqx.github.io';        // never count local testing
    const counted = store.sget('ksp-counted');
    fetch(`${COUNTER}/${live && !counted ? 'hit' : 'get'}/${KEY}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('counter'))))
      .then((d) => {
        const n = Number(d.value);
        if (!n) return;
        if (live) store.sset('ksp-counted', '1');
        const out = $('[data-visits-n]', visits);
        visits.hidden = false;
        if (reduce) { out.textContent = '#' + pad4(n); return; }
        const t0 = performance.now(), from = Math.max(0, n - 40);
        const roll = (now) => {
          const p = Math.min(1, (now - t0) / 900);
          out.textContent = '#' + pad4(Math.round(from + (n - from) * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(roll);
        };
        requestAnimationFrame(roll);
      })
      .catch(() => { /* counter is offline: the page works fine without it */ });
  }

  /* ---------- for the curious ones with DevTools open ---------- */
  try {
    console.log('%cK S Pankaj%c\nYou opened DevTools on a portfolio. We would get along.\npankqx@gmail.com · github.com/pankqx',
      'font: 900 28px Archivo, sans-serif; color: #ff4e1b', 'font: 12px monospace; color: inherit');
  } catch (e) { /* no console, no problem */ }
})();
