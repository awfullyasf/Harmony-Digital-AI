/* Harmony Digital — mesin inti: penyimpanan, XP, level, achievement, animasi, komponen bersama */
(function () {
  'use strict';
  const KEY = 'harmony_v4';
  const ROOT = document.body ? (document.body.dataset.root || '') : '';
  const LEVELS = [
    { n: 'Pemula', xp: 0 }, { n: 'Penjelajah', xp: 100 }, { n: 'Pejuang Harmoni', xp: 300 },
    { n: 'Duta Digital', xp: 600 }, { n: 'Master Harmoni', xp: 1000 }
  ];
  const BADGES = [
    { id: 'first_step', name: 'First Step', icon: 'fa-shoe-prints', desc: 'Selesaikan materi pertama.' },
    { id: 'smart_learner', name: 'Smart Learner', icon: 'fa-graduation-cap', desc: 'Selesaikan satu kuis.' },
    { id: 'fact_checker', name: 'Fact Checker', icon: 'fa-magnifying-glass-chart', desc: 'Selesaikan semua kasus Cek Fakta.' },
    { id: 'peace_maker', name: 'Peace Maker', icon: 'fa-dove', desc: 'Selesaikan seluruh Misi Harmoni.' },
    { id: 'digital_ambassador', name: 'Digital Ambassador', icon: 'fa-crown', desc: 'Selesaikan semua materi di seluruh kategori.' }
  ];
  const DEFAULT = () => ({ xp: 0, read: {}, done: {}, bookmarks: [], quizHistory: [], quizToday: {}, fact: {}, mission: {}, missionRun: false, sim: {}, daily: {}, badges: {}, activity: {}, reduce: false });

  let state;
  function load() {
    try { state = Object.assign(DEFAULT(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { state = DEFAULT(); }
    try { // migrasi data versi lama
      const qb = parseInt(localStorage.getItem('harmony_quiz_best') || 0, 10);
      if (qb > 0 && !state.badges.smart_learner) state.badges.smart_learner = { date: today(), silent: true };
    } catch (e) { /* abaikan */ }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* penyimpanan penuh/diblokir */ } }
  function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = () => state.reduce || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  function levelInfo(xp) {
    let i = 0; LEVELS.forEach((l, idx) => { if (xp >= l.xp) i = idx; });
    const cur = LEVELS[i], next = LEVELS[i + 1];
    const pct = next ? Math.round(((xp - cur.xp) / (next.xp - cur.xp)) * 100) : 100;
    return { index: i, level: i + 1, name: cur.n, next: next || null, pct, toNext: next ? next.xp - xp : 0 };
  }
  function log(xp) {
    const d = today(); const a = state.activity[d] || { xp: 0, n: 0 };
    a.xp += xp; a.n += 1; state.activity[d] = a;
  }

  /* ---------- Toast, popup, confetti ---------- */
  function toast(msg, icon) {
    let box = $('#toast-box');
    if (!box) { box = document.createElement('div'); box.id = 'toast-box'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const t = document.createElement('div'); t.className = 'toast';
    t.innerHTML = '<i class="fa-solid ' + (icon || 'fa-bolt') + '"></i> ' + esc(msg);
    box.appendChild(t);
    requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 400); }, 2600);
  }
  function popup(icon, title, sub) {
    const p = document.createElement('div'); p.className = 'ach-popup';
    p.setAttribute('role', 'status');
    p.innerHTML = '<div class="ach-ico"><i class="fa-solid ' + icon + '"></i></div><div><strong>' + esc(title) + '</strong><small>' + esc(sub) + '</small></div>';
    document.body.appendChild(p);
    requestAnimationFrame(() => p.classList.add('in'));
    setTimeout(() => { p.classList.remove('in'); setTimeout(() => p.remove(), 500); }, 4600);
  }
  function confetti() {
    if (reduced()) return;
    const c = document.createElement('canvas'); c.className = 'confetti';
    c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    const ctx = c.getContext('2d'); const cols = ['#ffffff', '#e4e4e7', '#a1a1aa', '#71717a', '#d4d4d8', '#3f3f46'];
    const n = innerWidth < 600 ? 60 : 110;
    const ps = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 12, vy: Math.random() * -11 - 3, s: Math.random() * 7 + 4, r: Math.random() * 6, vr: (Math.random() - .5) * .3, col: cols[(Math.random() * cols.length) | 0] }));
    const start = performance.now();
    (function frame(now) {
      const t = now - start; ctx.clearRect(0, 0, c.width, c.height);
      ps.forEach(p => { p.vy += .32; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col; ctx.globalAlpha = Math.max(0, 1 - t / 2600); ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s / 1.6); ctx.restore(); });
      if (t < 2600) requestAnimationFrame(frame); else c.remove();
    })(start);
  }

  /* ---------- XP, level, achievement ---------- */
  function addXP(n, reason) {
    if (!n || n <= 0) return;
    const before = levelInfo(state.xp).level; state.xp += n; log(n); save();
    toast('+' + n + ' XP' + (reason ? ' · ' + reason : ''));
    const after = levelInfo(state.xp);
    if (after.level > before) { popup('fa-arrow-up-right-dots', 'Naik level: ' + after.name, 'Level ' + after.level + ' tercapai'); confetti(); }
    updateHud();
  }
  function unlock(id) {
    if (state.badges[id] && !state.badges[id].silent) return false;
    const b = BADGES.find(x => x.id === id); if (!b) return false;
    state.badges[id] = { date: today() }; save();
    popup(b.icon, 'Achievement: ' + b.name, b.desc); confetti(); addXP(25, 'Achievement');
    return true;
  }
  function checkBadges() {
    const D = window.HD_DATA; const m = D ? D.materi : null;
    if (Object.keys(state.done).length > 0) unlock('first_step');
    if (state.quizHistory.length > 0) unlock('smart_learner');
    if (D && D.fakta.every(f => state.fact[f.id])) unlock('fact_checker');
    if (state.missionRun) unlock('peace_maker');
    if (m && m.every(x => state.done[x.id])) unlock('digital_ambassador');
    // lencana lama yang sudah diraih diam-diam tampil sebagai terbuka
  }
  function updateHud() {
    const el = $('#hud'); if (!el) return; const li = levelInfo(state.xp);
    el.innerHTML = '<span class="hud-lv">Lv ' + li.level + '</span><span class="hud-xp">' + state.xp + ' XP</span>';
    el.title = li.name;
  }

  /* ---------- Komponen visual ---------- */
  const reveal = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, sibs = Array.from(el.parentNode.children).filter(x => x.classList.contains('reveal'));
    el.style.transitionDelay = reduced() ? '0ms' : Math.min(sibs.indexOf(el), 6) * 70 + 'ms';
    el.classList.add('show-reveal'); reveal.unobserve(el);
  }), { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  function observe(scope) {
    $$('.reveal:not(.show-reveal)', scope).forEach(el => reveal.observe(el));
    $$('[data-count]', scope).forEach(el => { if (!el._c) { el._c = 1; counter.observe(el); } });
    bindTilt(scope);
  }
  const counter = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; counter.unobserve(e.target);
    const el = e.target, to = parseFloat(el.dataset.count) || 0, suf = el.dataset.suffix || '', dur = reduced() ? 1 : 1200, t0 = performance.now();
    (function f(now) { const p = Math.min(1, (now - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(f); })(t0);
  }), { threshold: 0.4 });

  function ringHTML(pct, label, sub, size) {
    const r = 46, C = +(2 * Math.PI * r).toFixed(1); size = size || 120;
    return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px"><svg viewBox="0 0 100 100"><circle class="ring-bg" cx="50" cy="50" r="' + r + '"/><circle class="ring-fg" cx="50" cy="50" r="' + r + '" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" data-p="' + pct + '" data-c="' + C + '"/></svg><div class="ring-txt"><strong>' + esc(label) + '</strong>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div></div>';
  }
  function animateRings(scope) {
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.ring-fg', scope).forEach(c => { c.style.strokeDashoffset = (+c.dataset.c * (1 - Math.min(100, +c.dataset.p) / 100)); })));
  }
  function skeleton(el, n, h) { el.innerHTML = Array.from({ length: n }, () => '<div class="skeleton" style="height:' + (h || 120) + 'px"></div>').join(''); }
  function openModal(m) { m.classList.add('show'); m.setAttribute('aria-hidden', 'false'); document.body.classList.add('no-scroll'); }
  function closeModal(m) { m.classList.remove('show'); m.setAttribute('aria-hidden', 'true'); document.body.classList.remove('no-scroll'); }

  let tiltOK = false;
  function bindTilt(scope) {
    if (!tiltOK) return;
    $$('.interactive-card', scope).forEach(el => {
      if (el._t) return; el._t = 1;
      el.addEventListener('pointermove', e => {
        if (reduced() || e.pointerType === 'touch') return;
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--mx', (x * 100) + '%'); el.style.setProperty('--my', (y * 100) + '%');
        el.classList.add('tilting'); el.style.transform = 'perspective(900px) rotateX(' + ((.5 - y) * 7).toFixed(2) + 'deg) rotateY(' + ((x - .5) * 9).toFixed(2) + 'deg) translateZ(0)';
      });
      el.addEventListener('pointerleave', () => { el.classList.remove('tilting'); el.style.transform = ''; });
    });
  }

  function particles() {
    if (reduced()) return;
    const c = document.createElement('canvas'); c.id = 'bg-particles'; document.body.prepend(c);
    const ctx = c.getContext('2d'); let w, h, ps = [], run = true;
    const size = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
    size(); addEventListener('resize', size);
    const n = innerWidth < 700 ? 22 : 42;
    ps = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.8 + .6, a: Math.random() * 6.28, sp: Math.random() * .25 + .08, ph: Math.random() * 6.28 }));
    document.addEventListener('visibilitychange', () => { run = !document.hidden; if (run) requestAnimationFrame(f); });
    function f(t) {
      if (!run) return; ctx.clearRect(0, 0, w, h);
      ps.forEach(p => { p.a += (Math.random() - .5) * .04; p.x += Math.cos(p.a) * p.sp; p.y += Math.sin(p.a) * p.sp - .08; if (p.y < -5) p.y = h + 5; if (p.x < -5) p.x = w + 5; if (p.x > w + 5) p.x = -5;
        ctx.globalAlpha = .25 + .25 * Math.sin(t / 1200 + p.ph); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill(); });
      requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }
  function mouseLight() {
    if (reduced() || !matchMedia('(hover: hover)').matches) return;
    const d = document.createElement('div'); d.className = 'mouse-light'; document.body.appendChild(d);
    let x = innerWidth / 2, y = innerHeight / 3, tx = x, ty = y, on = false;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; if (!on) { on = true; requestAnimationFrame(f); } });
    function f() { x += (tx - x) * .12; y += (ty - y) * .12; d.style.transform = 'translate3d(' + (x - 250) + 'px,' + (y - 250) + 'px,0)'; if (Math.abs(tx - x) + Math.abs(ty - y) > .5) requestAnimationFrame(f); else on = false; }
  }
  function navIndicator() {
    const ul = $('.nav-links'); if (!ul) return; const ind = document.createElement('span'); ind.className = 'nav-ind'; ul.appendChild(ind);
    const move = a => { if (!a) { ind.style.opacity = 0; return; } ind.style.opacity = 1; ind.style.width = a.offsetWidth + 'px'; ind.style.transform = 'translateX(' + a.offsetLeft + 'px)'; };
    const act = () => $('.nav-links a.active');
    $$('.nav-links a').forEach(a => { a.addEventListener('mouseenter', () => move(a)); a.addEventListener('focus', () => move(a)); });
    ul.addEventListener('mouseleave', () => move(act()));
    addEventListener('resize', () => move(act())); setTimeout(() => move(act()), 60);
  }
  function scrollBar() {
    const b = document.createElement('div'); b.className = 'scroll-bar'; document.body.appendChild(b);
    addEventListener('scroll', () => { const h = document.documentElement; b.style.transform = 'scaleX(' + (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + ')'; }, { passive: true });
  }
  function pageTransitions() {
    document.addEventListener('click', e => {
      const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      const h = a.getAttribute('href'); if (!h || h[0] === '#' || /^(mailto:|tel:|javascript:|https?:)/.test(h) || reduced()) return;
      e.preventDefault(); document.body.classList.add('page-out'); setTimeout(() => { location.href = a.href; }, 220);
    });
    addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('page-out'); });
  }
  function ripple() {
    document.addEventListener('pointerdown', e => {
      const b = e.target.closest('.btn, .option-btn'); if (!b || reduced() || b.disabled) return;
      const r = b.getBoundingClientRect(), s = document.createElement('span'), d = Math.max(r.width, r.height) * 2;
      s.className = 'ripple'; s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
      b.appendChild(s); setTimeout(() => s.remove(), 650);
    });
  }
  function navExtras() {
    const nav = $('.navbar'); if (!nav) return;
    const hud = document.createElement('a'); hud.id = 'hud'; hud.className = 'hud'; hud.href = ROOT + (ROOT ? '' : 'pages/') + 'dashboard.html'; hud.setAttribute('aria-label', 'Buka dashboard');
    const mo = document.createElement('button'); mo.className = 'motion-btn'; mo.type = 'button'; mo.setAttribute('aria-label', 'Kurangi animasi');
    const setMo = () => { mo.innerHTML = '<i class="fa-solid ' + (state.reduce ? 'fa-play' : 'fa-wand-magic-sparkles') + '"></i>'; mo.title = state.reduce ? 'Aktifkan animasi' : 'Kurangi animasi'; document.documentElement.classList.toggle('reduce-motion', reduced()); };
    mo.addEventListener('click', () => { state.reduce = !state.reduce; save(); setMo(); toast(state.reduce ? 'Animasi dikurangi' : 'Animasi aktif', 'fa-wand-magic-sparkles'); });
    const wrap = document.createElement('div'); wrap.className = 'nav-tools'; wrap.append(hud, mo);
    const ham = $('#hamburger'); nav.insertBefore(wrap, ham); setMo(); updateHud();
  }
  function hamburgerAndAccordion() {
    const hb = $('#hamburger'), nl = $('.nav-links');
    if (hb && nl) hb.addEventListener('click', () => {
      nl.classList.toggle('active'); const i = hb.querySelector('i'), open = nl.classList.contains('active');
      i.classList.toggle('fa-xmark', open); i.classList.toggle('fa-bars', !open); hb.setAttribute('aria-expanded', open);
    });
    const items = $$('.accordion-item');
    items.forEach(item => { const h = item.querySelector('.accordion-header'); if (!h) return;
      h.addEventListener('click', () => { const was = item.classList.contains('active');
        items.forEach(o => { o.classList.remove('active'); const c = o.querySelector('.accordion-content'); if (c) c.classList.add('hidden'); const ic = o.querySelector('.fa-chevron-down'); if (ic) ic.style.transform = ''; });
        if (!was) { item.classList.add('active'); item.querySelector('.accordion-content').classList.remove('hidden'); const ic = item.querySelector('.fa-chevron-down'); if (ic) ic.style.transform = 'rotate(180deg)'; } });
    });
  }
  function loader() {
    const l = $('#loader'); if (!l) return;
    const hide = () => { l.classList.add('done'); setTimeout(() => l.remove(), 600); };
    let seen = false; try { seen = sessionStorage.getItem('hd_seen'); sessionStorage.setItem('hd_seen', '1'); } catch (e) { /* abaikan */ }
    if (seen || reduced()) { hide(); return; }
    const t0 = performance.now(); let done = false;
    const fin = () => { if (done) return; done = true; setTimeout(hide, Math.max(0, 1900 - (performance.now() - t0))); };
    if (document.readyState === 'complete') fin(); else addEventListener('load', fin);
    setTimeout(fin, 3400);
  }

  /* ---------- Inisialisasi ---------- */
  load();
  function init() {
    tiltOK = matchMedia('(hover: hover)').matches;
    document.documentElement.classList.toggle('reduce-motion', reduced());
    loader(); navExtras(); navIndicator(); hamburgerAndAccordion(); scrollBar(); pageTransitions(); ripple(); particles(); mouseLight();
    observe(document); checkBadges(); save();
    requestAnimationFrame(() => document.body.classList.add('page-in'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.HD = {
    ROOT, LEVELS, BADGES, get state() { return state; }, save, today, esc, $, $$, reduced, levelInfo, addXP, unlock, checkBadges, toast, popup, confetti,
    observe, ringHTML, animateRings, skeleton, openModal, closeModal, updateHud
  };
})();
