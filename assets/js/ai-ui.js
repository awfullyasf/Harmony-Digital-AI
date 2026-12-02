/* Panel "Analisis Hoaks AI" di halaman Cek Fakta. Memakai Gemini AI melalui backend Flask, dengan penilaian lokal sebagai cadangan. */
(function () {
  'use strict';
  function build() {
    const main = document.querySelector('main'); if (!main || !window.HD_AI) return;
    const p = document.createElement('section'); p.className = 'glass card ai-panel reveal';
    p.innerHTML = '<span class="ai-badge"><i class="fa-solid fa-wand-magic-sparkles"></i> Analisis AI</span>' +
      '<h3 class="mt-2">Tempel pesan atau berita yang mencurigakan</h3><p class="text-muted text-sm">AI menilai pola bahasa dengan metode R-U-L-E dan memberi langkah verifikasi. Hasilnya bantuan belajar, bukan putusan akhir.</p>' +
      '<textarea id="ai-text" maxlength="1500" placeholder="Contoh: VIRAL!!! Pemerintah akan menutup semua rumah ibadah, SEBARKAN sebelum dihapus!"></textarea>' +
      '<div class="flex-start align-center" style="gap:1rem;flex-wrap:wrap"><button class="btn btn-primary" id="ai-go" type="button"><i class="fa-solid fa-magnifying-glass-chart"></i> Analisis</button><span class="ai-load" id="ai-load"><i></i><i></i><i></i></span><small class="text-muted" id="ai-mode"></small></div>' +
      '<div class="ai-result" id="ai-res" aria-live="polite"></div>';
    main.appendChild(p);
    const $ = s => p.querySelector(s), esc = s => HD.esc(String(s == null ? '' : s));
    $('#ai-mode').textContent = 'Memeriksa konfigurasi Gemini...';
    HD_AI.refreshStatus().then(ok => {
      $('#ai-mode').textContent = ok
        ? 'Gemini API terkonfigurasi melalui server website.'
        : 'Gemini belum dikonfigurasi; analisis lokal hanya sebagai cadangan.';
    });
    $('#ai-go').addEventListener('click', async () => {
      const t = $('#ai-text').value.trim(); if (t.length < 10) { HD.toast('Tulis minimal 10 karakter', 'fa-circle-info'); return; }
      const res = $('#ai-res'), ld = $('#ai-load'); res.classList.remove('show'); ld.classList.add('show');
      let d, note = '';
      try { d = await HD_AI.analyzeHoax(t); }
      catch (e) { d = HD_AI.localHoax(t); note = '<p class="text-sm text-muted">' + esc(HD_AI.errText(e)) + ' Memakai penilaian lokal.</p>'; }
      ld.classList.remove('show');
      const sc = Math.max(0, Math.min(100, +d.score || 0)), col = sc >= 60 ? '#ffffff' : sc >= 35 ? '#d4d4d8' : '#a1a1aa';
      res.innerHTML = note + '<h4>Penilaian: <span style="color:' + col + '">' + esc(d.verdict) + '</span> · risiko ' + sc + '%</h4><div class="ai-meter"><i style="background:' + col + '"></i></div>' +
        '<p class="text-sm mb-2">' + esc(d.summary) + '</p><strong class="text-sm">Tanda bahaya</strong><div>' + (d.flags || []).map(f => '<span class="ai-chip">' + esc(f) + '</span>').join('') + '</div>' +
        '<strong class="text-sm" style="display:block;margin-top:.8rem">Langkah verifikasi</strong><ul class="text-sm text-muted" style="padding-left:1.1rem;margin-top:.3rem">' + (d.tips || []).map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>';
      res.classList.add('show'); requestAnimationFrame(() => requestAnimationFrame(() => { const b = res.querySelector('.ai-meter i'); if (b) b.style.width = sc + '%'; }));
      if (!HD.state.aiUsed) { HD.state.aiUsed = true; HD.save(); HD.addXP(10, 'Analisis AI'); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
