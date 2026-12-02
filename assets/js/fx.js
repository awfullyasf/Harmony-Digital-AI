/* Harmony Digital v5.2: dua efek saja, judul hero muncul per kata dan navbar yang menyingkir saat scroll turun. */
(function () {
  'use strict';
  function init() {
    if (window.HD && HD.reduced()) return;
    const h1 = document.querySelector('.hero h1');
    if (h1) { let n = 0; Array.from(h1.childNodes).forEach(nd => { if (nd.nodeType === 3 && nd.textContent.trim()) { const fr = document.createDocumentFragment(); nd.textContent.split(/(\s+)/).forEach(w => { if (!w.trim()) { fr.appendChild(document.createTextNode(w)); return; } const s = document.createElement('span'); s.className = 'w'; s.style.animationDelay = (n++ * 110 + 150) + 'ms'; s.textContent = w; fr.appendChild(s); }); nd.replaceWith(fr); } }); }
    const nav = document.querySelector('.navbar'); let last = scrollY;
    addEventListener('scroll', () => { const y = scrollY; if (nav) nav.classList.toggle('nav-hide', y > last + 6 && y > 160 && y > 0); if (y < last - 6 || y < 80) nav && nav.classList.remove('nav-hide'); last = y; }, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
