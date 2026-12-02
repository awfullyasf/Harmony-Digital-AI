/* Cek Fakta: beberapa kasus informasi digital */
(function () {
  'use strict';
  const F = HD_DATA.fakta, S = HD.state, el = id => document.getElementById(id);
  let idx = 0;
  const VERDICT = { fakta: 'Fakta Terpercaya', hoaks: 'Hoaks / Salah', meragukan: 'Perlu Diverifikasi' };
  function tabs() {
    el('case-tabs').innerHTML = F.map((f, i) => { const d = S.fact[f.id]; return '<button type="button" class="case-tab ' + (i === idx ? 'active' : '') + (d ? (d.ok ? ' ok' : ' no') : '') + '" data-i="' + i + '">' + (i + 1) + '</button>'; }).join('');
    HD.$$('.case-tab', el('case-tabs')).forEach(b => b.addEventListener('click', () => { idx = +b.dataset.i; render(); }));
    const n = F.filter(f => S.fact[f.id]).length; el('fact-progress').innerText = n + ' / ' + F.length + ' kasus selesai';
    el('fact-bar').style.width = (n / F.length * 100) + '%';
  }
  function render() {
    const f = F[idx], card = el('case-card'); card.classList.remove('slide-r'); void card.offsetWidth; card.classList.add('slide-r');
    el('case-title').innerText = 'Kasus ' + (idx + 1) + ': ' + f.title;
    el('post-user').innerText = f.user; el('post-time').innerText = f.time + ' • Publik'; el('post-avatar').innerHTML = '<i class="fa-solid ' + f.icon + '"></i>';
    el('post-text').innerHTML = f.text;
    const photoBox = el('post-img');
    if (f.photo) {
      photoBox.className = 'case-photo-wrap mt-3';
      photoBox.innerHTML = '<img class="case-photo" src="' + HD.esc(f.photo.src) + '" alt="' + HD.esc(f.photo.alt) + '" loading="lazy">' +
        '<div class="case-photo-meta"><p>' + HD.esc(f.photo.caption) + '</p><a href="' + HD.esc(f.photo.source) + '" target="_blank" rel="noopener noreferrer">Sumber foto: ' + HD.esc(f.photo.credit) + ' <i class="fa-solid fa-arrow-up-right-from-square"></i></a></div>';
    } else {
      photoBox.className = 'mock-image mt-3 flex-center text-muted text-center p-2';
      photoBox.innerText = f.img || 'Tidak ada foto';
    }
    el('post-stats').innerHTML = '<span><i class="fa-regular fa-heart"></i> ' + f.stats[0] + '</span><span><i class="fa-regular fa-comment"></i> ' + f.stats[1] + '</span><span><i class="fa-solid fa-share"></i> ' + f.stats[2] + '</span>';
    const done = S.fact[f.id]; el('eval-result').classList.add('hidden');
    HD.$$('.eval-buttons .btn').forEach(b => { b.disabled = !!done; b.classList.remove('picked'); });
    if (done) show(f, done.pick, false);
    tabs();
  }
  window.evaluateFact = function (pick) {
    const f = F[idx]; if (S.fact[f.id]) return;
    const ok = pick === f.answer; S.fact[f.id] = { pick, ok }; HD.save();
    HD.$$('.eval-buttons .btn').forEach(b => { b.disabled = true; });
    show(f, pick, true);
    if (ok) HD.addXP(10, 'Cek Fakta'); else HD.addXP(3, 'Cek Fakta');
    const all = F.every(x => S.fact[x.id]);
    if (all) { HD.addXP(30, 'Semua kasus selesai'); }
    HD.checkBadges(); tabs();
  };
  function show(f, pick, anim) {
    const ok = pick === f.answer, r = el('eval-result');
    r.classList.remove('hidden'); r.style.borderLeftColor = ok ? 'var(--success)' : 'var(--danger)';
    el('eval-title').innerHTML = (ok ? '<span class="text-success"><i class="fa-solid fa-circle-check"></i> Tepat!</span>' : '<span class="text-danger"><i class="fa-solid fa-circle-xmark"></i> Belum tepat</span>') + ' <small class="text-muted">Jawaban benar: ' + VERDICT[f.answer] + '</small>';
    el('eval-desc').innerHTML = HD.esc(f.why) + '<h5 class="mt-2 text-accent">Cara memeriksa</h5><ul class="tips">' + f.how.map(h => '<li>' + HD.esc(h) + '</li>').join('') + '</ul>';
  }
  el('next-case').addEventListener('click', () => { idx = (idx + 1) % F.length; render(); });
  el('prev-case').addEventListener('click', () => { idx = (idx - 1 + F.length) % F.length; render(); });
  render();
})();
