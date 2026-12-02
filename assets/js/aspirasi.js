/* Aspirasi: papan cerita lokal */
(function () {
  'use strict';
  const form = document.getElementById('aspirasi-form'), list = document.getElementById('aspirasi-list'), badge = document.getElementById('count-badge');
  let data = []; try { data = JSON.parse(localStorage.getItem('harmony_aspirasi')) || []; } catch (e) { data = []; }
  function render() {
    list.innerHTML = ''; badge.innerText = data.length + ' Cerita';
    if (!data.length) { list.innerHTML = '<div class="text-center p-4 text-muted"><i class="fa-regular fa-comment-dots mb-2" style="font-size:2rem;"></i><br>Belum ada cerita di memori lokal.</div>'; return; }
    data.slice().reverse().forEach(i => {
      const d = document.createElement('div'); d.className = 'aspirasi-item mb-3 glass-dark';
      const icon = i.kategori.includes('Toleransi') ? 'fa-handshake-angle text-success' : i.kategori.includes('Hoaks') ? 'fa-shield text-danger' : 'fa-lightbulb text-warning';
      d.innerHTML = '<div class="flex-between align-center border-bottom pb-2 mb-2"><strong class="text-accent"><i class="fa-solid fa-user-circle"></i> ' + HD.esc(i.nama) + '</strong><span class="text-muted" style="font-size:.75rem;"><i class="fa-solid ' + icon + '"></i> ' + HD.esc(i.kategori.replace(/[^a-zA-Z -]/g, '')) + '</span></div><p class="text-sm text-light mt-1" style="line-height:1.5;">' + HD.esc(i.pesan) + '</p>';
      list.appendChild(d);
    });
  }
  form.addEventListener('submit', e => {
    e.preventDefault(); const btn = form.querySelector('button[type=submit]'), old = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyimpan...'; btn.disabled = true;
    setTimeout(() => {
      data.push({ nama: document.getElementById('nama').value.trim() || 'Warga Anonim', kategori: document.getElementById('kategori').value, pesan: document.getElementById('pesan').value });
      try { localStorage.setItem('harmony_aspirasi', JSON.stringify(data)); } catch (er) { /* abaikan */ }
      form.reset(); render(); btn.innerHTML = '<i class="fa-solid fa-check"></i> Berhasil Disimpan!'; btn.classList.add('btn-success'); HD.toast('Cerita tersimpan', 'fa-comments');
      setTimeout(() => { btn.innerHTML = old; btn.classList.remove('btn-success'); btn.disabled = false; }, 1800);
    }, 500);
  });
  document.getElementById('clear-data-btn').addEventListener('click', () => { if (confirm('Hapus semua cerita dari browser ini?')) { localStorage.removeItem('harmony_aspirasi'); data = []; render(); } });
  render();
})();
