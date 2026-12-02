/* Harmony Digital: Floating Table of Contents.
   Daftar isi dibangun otomatis dari section yang benar-benar ada di halaman (tanpa menu buatan).
   Tidak mengubah DOM milik fitur lain: hanya menambah satu elemen .hd-toc di akhir <body>. */
(function () {
  'use strict';
  if (window.__hdToc) return; window.__hdToc = true;

  var SKIP = /^(SCRIPT|STYLE|NOSCRIPT|NAV|FOOTER|CANVAS|TEMPLATE|LINK)$/;
  var HEAD = 'h1,h2,h3';
  var items = [];          // [{el, label, btn}]
  var sig = '';            // penanda daftar saat ini, supaya tidak dibangun ulang tanpa perubahan
  var active = -1, inBand = new Set(), io = null, root, btn, panel, list, isOpen = false, lastFocus = null;

  function clean(t) { return (t || '').replace(/\s+/g, ' ').trim(); }
  function visible(el) { return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; }
  function reduced() { try { return !!(window.HD && HD.reduced && HD.reduced()); } catch (e) { return false; } }
  function isWrapper(el) { return el.tagName === 'DIV' && !el.className; }      // div polos tanpa class
  function isGrid(el) { return /(^|\s)grid-container(\s|$)/.test(el.className || ''); }
  function isCollection(el) { return /(^|\s)(grid-container|dash-grid)(\s|$)/.test(el.className || ''); }   // kumpulan kartu, bukan section

  function labelOf(el) {
    if (isCollection(el)) return '';
    var a = clean(el.getAttribute('aria-label'));
    if (a && /^(SECTION|HEADER)$/.test(el.tagName)) return a;
    var h = el.matches(HEAD) ? el : null;
    if (!h) {
      var hs = el.querySelectorAll(HEAD);
      for (var i = 0; i < hs.length; i++) { if (!hs[i].closest('.accordion')) { h = hs[i]; break; } }
    }
    return h ? clean(h.textContent) : '';
  }

  function gather(parent, out, depth, flat) {
    Array.prototype.forEach.call(parent.children, function (el) {
      if (SKIP.test(el.tagName) || el.closest('.hd-toc') || !visible(el)) return;
      if (depth < 2 && (isWrapper(el) || (flat && isGrid(el)))) { gather(el, out, depth + 1, flat); return; }
      var label = labelOf(el);
      if (label) out.push({ el: el, label: label });
    });
  }

  function collect() {
    var out = [], main = document.querySelector('main');
    if (main) {
      gather(main, out, 0, false);
      // Halaman dengan sedikit section (dashboard, aspirasi): kartu bertajuk di dalam grid ikut didaftar
      if (out.length < 4) { out = []; gather(main, out, 0, true); }
    } else document.querySelectorAll('body > header, body > section').forEach(function (el) {
      if (!visible(el)) return; var l = labelOf(el); if (l) out.push({ el: el, label: l });
    });
    return out;
  }

  /* ---------- UI ---------- */
  function mount() {
    root = document.createElement('div'); root.className = 'hd-toc'; root.hidden = true;
    root.innerHTML =
      '<button type="button" class="hd-toc-btn" aria-label="Buka daftar isi" aria-expanded="false" aria-controls="hd-toc-panel"><svg class="hd-toc-ico hd-toc-ico-list" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg><svg class="hd-toc-ico hd-toc-ico-x" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<nav class="hd-toc-panel" id="hd-toc-panel" aria-label="Daftar isi halaman">' +
        '<div class="hd-toc-head"><span class="hd-toc-title">Daftar Isi</span><button type="button" class="hd-toc-close" aria-label="Tutup daftar isi"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
        '<ul class="hd-toc-list"></ul>' +
      '</nav>';
    document.body.appendChild(root);
    btn = root.querySelector('.hd-toc-btn'); panel = root.querySelector('.hd-toc-panel'); list = root.querySelector('.hd-toc-list');

    btn.addEventListener('click', function () { isOpen ? close(true) : open(); });
    root.querySelector('.hd-toc-close').addEventListener('click', function () { close(true); });
    list.addEventListener('click', function (e) {
      var b = e.target.closest('.hd-toc-item'); if (!b) return;
      var it = items[+b.dataset.i]; if (!it) return;
      close(false); go(it.el);
    });
    list.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var all = Array.prototype.slice.call(list.querySelectorAll('.hd-toc-item')), i = all.indexOf(document.activeElement);
      if (i < 0) return; e.preventDefault();
      all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus();
    });
    document.addEventListener('pointerdown', function (e) { if (isOpen && !root.contains(e.target)) close(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen) close(true); });
  }

  function open() {
    refresh();
    if (!items.length) return;
    isOpen = true; root.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-label', 'Tutup daftar isi');
    var cur = list.querySelector('.hd-toc-item.active') || list.querySelector('.hd-toc-item');
    if (cur) setTimeout(function () { if (isOpen) cur.focus({ preventScroll: true }); }, reduced() ? 0 : 120);
  }
  function close(returnFocus) {
    if (!isOpen) return;
    isOpen = false; root.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Buka daftar isi');
    if (returnFocus) btn.focus({ preventScroll: true });
  }
  function go(el) { el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); }

  /* ---------- Daftar + penanda section aktif ---------- */
  function refresh() {
    var next = collect(), s = next.map(function (n) { return n.label; }).join('|');
    var same = s === sig && next.length === items.length && next.every(function (n, i) { return n.el === items[i].el; });
    if (same) return;
    sig = s; items = next; active = -1; inBand.clear();
    root.hidden = items.length < 2;                       // satu section saja: tidak perlu daftar isi
    if (root.hidden && isOpen) close(false);
    list.innerHTML = '';
    items.forEach(function (it, i) {
      var li = document.createElement('li'), b = document.createElement('button'), sp = document.createElement('span');
      b.type = 'button'; b.className = 'hd-toc-item'; b.dataset.i = i; b.style.setProperty('--i', i); sp.textContent = it.label; b.appendChild(sp);
      li.appendChild(b); list.appendChild(li); it.btn = b;
    });
    observe();
  }

  function observe() {
    if (io) io.disconnect();
    if (!('IntersectionObserver' in window)) { setActive(0); return; }
    // Garis pantau tipis di sekitar sepertiga atas layar: section yang melewatinya jadi aktif
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { var k = items.findIndex(function (it) { return it.el === e.target; }); if (k < 0) return; e.isIntersecting ? inBand.add(k) : inBand.delete(k); });
      pick();
    }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });
    items.forEach(function (it) { io.observe(it.el); });
  }

  function pick() {
    if (!items.length) return;
    var y = window.scrollY, doc = document.documentElement;
    if (y < 40) return setActive(0);
    if (y + window.innerHeight >= doc.scrollHeight - 4) return setActive(items.length - 1);
    if (inBand.size) setActive(Math.max.apply(null, Array.from(inBand)));   // jika kosong, pertahankan yang terakhir
  }
  function setActive(k) {
    if (k === active) return; active = k;
    items.forEach(function (it, i) { if (!it.btn) return; var on = i === k; it.btn.classList.toggle('active', on); if (on) it.btn.setAttribute('aria-current', 'location'); else it.btn.removeAttribute('aria-current'); });
  }

  var raf = 0;
  function onScroll() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; pick(); }); }

  // Konten halaman bisa berubah (kuis dimulai, materi dirender). Dicek berkala (throttle) dan daftar hanya dibangun ulang jika berubah.
  function watch() {
    var target = document.querySelector('main') || document.body, t = 0;
    if (!window.MutationObserver) return;
    new MutationObserver(function () { if (t) return; t = setTimeout(function () { t = 0; refresh(); }, 400); })
      .observe(target, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  }

  function init() {
    mount(); refresh(); watch();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { clearTimeout(init.rt); init.rt = setTimeout(refresh, 200); }, { passive: true });
    window.addEventListener('load', function () { setTimeout(refresh, 400); });
    pick();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
