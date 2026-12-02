/* Edukasi: pembaca materi, bookmark, progres, pencarian, kategori, rekomendasi + Text-to-Speech */
(function () {
  'use strict';
  const D = HD_DATA, S = HD.state, el = id => document.getElementById(id);
  let cat = 'Semua', q = '', openId = null, onlyBm = false;

  function rec() {
    const open = D.materi.filter(m => !S.done[m.id]), box = el('lib-rec');
    if (!open.length) { box.innerHTML = '<i class="fa-solid fa-circle-check text-success"></i> Semua materi sudah selesai. Coba <a href="quiz.html" class="text-accent">kuis</a> atau <a href="misi.html" class="text-accent">Misi Harmoni</a>.'; return; }
    const last = D.materi.filter(m => S.done[m.id]).pop(), next = (last && open.find(m => m.cat === last.cat)) || open[0];
    box.innerHTML = '<i class="fa-solid fa-lightbulb text-warning"></i> Rekomendasi berikutnya: <a href="#" id="rec-open" class="text-accent"><strong>' + HD.esc(next.title) + '</strong></a> (' + HD.esc(next.cat) + ')';
    el('rec-open').addEventListener('click', e => { e.preventDefault(); openReader(next.id); });
  }
  function progress() {
    const n = Object.keys(S.done).filter(id => D.materi.some(m => m.id === id)).length, p = Math.round(n / D.materi.length * 100);
    el('lib-count').innerText = n + ' / ' + D.materi.length + ' materi selesai'; el('lib-bar').style.width = p + '%';
  }
  function cats() {
    const all = ['Semua'].concat(D.categories);
    el('lib-cats').innerHTML = all.map(c => '<button type="button" class="chip ' + (c === cat ? 'active' : '') + '" data-c="' + HD.esc(c) + '">' + HD.esc(c) + '</button>').join('') + '<button type="button" class="chip ' + (onlyBm ? 'active' : '') + '" id="bm-filter"><i class="fa-solid fa-bookmark"></i> Tersimpan</button>';
    HD.$$('#lib-cats [data-c]').forEach(b => b.addEventListener('click', () => { cat = b.dataset.c; list(); cats(); }));
    el('bm-filter').addEventListener('click', () => { onlyBm = !onlyBm; list(); cats(); });
  }
  function list() {
    const items = D.materi.filter(m => (cat === 'Semua' || m.cat === cat) && (!onlyBm || S.bookmarks.includes(m.id)) && (m.title + ' ' + m.sum + ' ' + m.cat).toLowerCase().includes(q));
    const box = el('lib-list');
    box.innerHTML = items.length ? items.map(m => { const dn = S.done[m.id], pr = dn ? 100 : (S.read[m.id] || 0), bm = S.bookmarks.includes(m.id);
      return '<article class="card glass interactive-card reveal lib-card ' + (dn ? 'is-done' : '') + '"><div class="flex-between"><span class="cat-pill">' + HD.esc(m.cat) + '</span><button class="bm-btn ' + (bm ? 'on' : '') + '" data-bm="' + m.id + '" aria-label="Bookmark ' + HD.esc(m.title) + '"><i class="fa-' + (bm ? 'solid' : 'regular') + ' fa-bookmark"></i></button></div><h3 class="mt-1">' + HD.esc(m.title) + '</h3><p class="text-muted text-sm mt-1">' + HD.esc(m.sum) + '</p><div class="mini-bar mt-2"><i style="width:' + pr + '%"></i></div><div class="flex-between mt-1"><small class="text-muted"><i class="fa-regular fa-clock"></i> ' + m.min + ' menit' + (dn ? ' • selesai' : pr ? ' • ' + pr + '% dibaca' : '') + '</small><button class="btn btn-small btn-outline" data-open="' + m.id + '">' + (dn ? 'Baca lagi' : 'Baca') + '</button></div></article>'; }).join('') : '<p class="text-muted">Tidak ada materi yang cocok.</p>';
    HD.$$('[data-open]', box).forEach(b => b.addEventListener('click', () => openReader(b.dataset.open)));
    HD.$$('[data-bm]', box).forEach(b => b.addEventListener('click', () => { const id = b.dataset.bm, i = S.bookmarks.indexOf(id); if (i >= 0) S.bookmarks.splice(i, 1); else S.bookmarks.push(id); HD.save(); list(); HD.toast(i >= 0 ? 'Bookmark dihapus' : 'Materi disimpan', 'fa-bookmark'); }));
    HD.observe(box); progress(); rec();
  }
  function openReader(id) {
    const m = D.materi.find(x => x.id === id); openId = id; const r = el('reader');
    el('rd-cat').innerText = m.cat; el('rd-title').innerText = m.title; el('rd-body').innerHTML = m.body; el('rd-bar').style.width = '0%';
    el('rd-done').disabled = !!S.done[id]; el('rd-done').innerHTML = S.done[id] ? '<i class="fa-solid fa-check"></i> Sudah selesai' : '<i class="fa-solid fa-flag-checkered"></i> Tandai selesai (+20 XP)';
    HD.openModal(r); const sc = el('rd-scroll'); sc.scrollTop = 0; setTimeout(upd, 50);
  }
  function upd() { const s = el('rd-scroll'), p = Math.min(100, Math.round((s.scrollTop + s.clientHeight) / Math.max(1, s.scrollHeight) * 100)); el('rd-bar').style.width = p + '%'; if (openId && p > (S.read[openId] || 0) && !S.done[openId]) { S.read[openId] = p; } }
  function closeReader() { HD.save(); HD.closeModal(el('reader')); openId = null; list(); }
  el('rd-scroll').addEventListener('scroll', upd, { passive: true });
  el('rd-close').addEventListener('click', closeReader);
  el('reader').addEventListener('click', e => { if (e.target === el('reader')) closeReader(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && openId) closeReader(); });
  el('rd-done').addEventListener('click', () => {
    if (!openId || S.done[openId]) return; S.done[openId] = { date: HD.today() }; S.read[openId] = 100; HD.save();
    el('rd-done').disabled = true; el('rd-done').innerHTML = '<i class="fa-solid fa-check"></i> Sudah selesai';
    const box = el('rd-ok'); box.classList.add('show'); setTimeout(() => box.classList.remove('show'), 1400);
    HD.addXP(20, 'Materi selesai'); HD.checkBadges();
  });
  el('lib-search').addEventListener('input', e => { q = e.target.value.toLowerCase().trim(); list(); });
  HD.skeleton(el('lib-list'), 6, 170); setTimeout(() => { cats(); list(); }, HD.reduced() ? 0 : 450);

  /* Text-to-Speech (fitur lama) untuk bagian materi statis */
  const btn = el('btn-speak');
  if (!btn || !('speechSynthesis' in window)) { if (btn) btn.style.display = 'none'; return; }
  let speaking = false; const label = '<i class="fa-solid fa-volume-high"></i> Bacakan Materi';
  btn.addEventListener('click', () => {
    if (speaking) { speechSynthesis.cancel(); btn.innerHTML = label; speaking = false; return; }
    const u = new SpeechSynthesisUtterance(el('materi-statis').innerText); u.lang = 'id-ID'; u.rate = .95;
    u.onend = () => { btn.innerHTML = label; speaking = false; }; speechSynthesis.speak(u);
    btn.innerHTML = '<i class="fa-solid fa-volume-xmark"></i> Hentikan Suara'; speaking = true;
  });
  addEventListener('beforeunload', () => speechSynthesis.cancel());
})();
