/* Harmony Digital: Floating Expandable Navigation (khusus mobile/Android).
   Menu tidak dibuat manual: daftar tautan, label, dan penanda halaman aktif diambil dari navbar desktop
   (.navbar .nav-links), sehingga selalu sama dengan navbar yang sudah ada. Tampil/sembunyi diatur CSS. */
(function () {
  'use strict';
  if (window.__hdMobileNav) return; window.__hdMobileNav = true;

  var MQ = '(max-width: 768px), (max-width: 1180px) and (pointer: coarse)';
  var ICONS = {
    index: 'fa-house', edukasi: 'fa-book-open-reader', quiz: 'fa-clipboard-question',
    'cek-fakta': 'fa-magnifying-glass-chart', simulasi: 'fa-scale-unbalanced-flip', misi: 'fa-flag-checkered',
    tantangan: 'fa-fire', dashboard: 'fa-chart-line', aspirasi: 'fa-comments'
  };

  function slug(href) {
    var p = (href || '').split('#')[0].split('?')[0];
    var f = p.substring(p.lastIndexOf('/') + 1).replace(/\.html$/, '');
    return f || 'index';
  }

  function init() {
    var src = Array.prototype.slice.call(document.querySelectorAll('.navbar .nav-links a'));
    if (!src.length || document.getElementById('mnav')) return;

    var here = slug(location.pathname);
    var hasActive = src.some(function (a) { return a.classList.contains('active'); });

    var root = document.createElement('div');
    root.className = 'mnav'; root.id = 'mnav';

    var scrim = document.createElement('div'); scrim.className = 'mnav-scrim';

    var panel = document.createElement('nav');
    panel.className = 'mnav-panel'; panel.id = 'mnav-panel'; panel.setAttribute('aria-label', 'Menu navigasi mobile'); panel.setAttribute('aria-hidden', 'true');
    var ul = document.createElement('ul'); ul.className = 'mnav-grid';

    src.forEach(function (a, i) {
      var href = a.getAttribute('href'); if (!href) return;
      var isActive = hasActive ? a.classList.contains('active') : slug(href) === here;
      var li = document.createElement('li');
      var link = document.createElement('a');
      link.className = 'mnav-item' + (isActive ? ' active' : '');
      link.href = href; link.style.setProperty('--i', i);
      if (isActive) link.setAttribute('aria-current', 'page');
      var ic = document.createElement('i'); ic.className = 'fa-solid ' + (ICONS[slug(href)] || 'fa-circle-dot'); ic.setAttribute('aria-hidden', 'true');
      var tx = document.createElement('span'); tx.textContent = a.textContent.trim();
      link.append(ic, tx); li.appendChild(link); ul.appendChild(li);
    });
    panel.appendChild(ul);

    var fab = document.createElement('button');
    fab.className = 'mnav-fab'; fab.id = 'mnav-fab'; fab.type = 'button';
    fab.setAttribute('aria-label', 'Buka menu navigasi'); fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'mnav-panel');
    fab.innerHTML = '<i class="fa-solid fa-table-cells-large mnav-ic-open" aria-hidden="true"></i><i class="fa-solid fa-xmark mnav-ic-close" aria-hidden="true"></i>';

    root.append(scrim, panel, fab);
    document.body.appendChild(root);
    document.body.classList.add('has-mnav');

    var isOpen = false;
    function setOpen(o, viaKeyboard) {
      if (o === isOpen) return;
      isOpen = o;
      root.classList.toggle('open', o);
      fab.setAttribute('aria-expanded', o); panel.setAttribute('aria-hidden', !o);
      fab.setAttribute('aria-label', o ? 'Tutup menu navigasi' : 'Buka menu navigasi');
      if (o) {
        /* Tutup chatbot lewat tombol tutupnya sendiri agar dua panel tidak bertumpuk */
        var cw = document.getElementById('chat-win'), cx = document.getElementById('chat-x');
        if (cw && cx && cw.classList.contains('open')) cx.click();
        if (viaKeyboard) { var t = panel.querySelector('.mnav-item.active') || panel.querySelector('.mnav-item'); if (t) t.focus({ preventScroll: true }); }
      } else if (panel.contains(document.activeElement)) fab.focus({ preventScroll: true });
    }

    fab.addEventListener('click', function (e) { setOpen(!isOpen, e.detail === 0); });
    scrim.addEventListener('click', function () { setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen) setOpen(false); });

    panel.addEventListener('click', function (e) {
      var a = e.target.closest('.mnav-item'); if (!a) return;
      if (a.classList.contains('active')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      setOpen(false);
    });

    var mq = window.matchMedia(MQ), onChange = function () { if (!mq.matches) setOpen(false); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
    window.addEventListener('pageshow', function (e) { if (e.persisted) setOpen(false); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
