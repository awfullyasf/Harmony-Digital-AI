/* Dashboard pengguna */
(function () {
  'use strict';
  const D = HD_DATA, S = HD.state, el = id => document.getElementById(id);
  function render() {
    const li = HD.levelInfo(S.xp), nDone = D.materi.filter(m => S.done[m.id]).length, pM = Math.round(nDone / D.materi.length * 100);
    const nMis = D.misi.filter(m => S.mission[m.id]).length, nFact = D.fakta.filter(f => S.fact[f.id]).length, nSim = D.sim.filter(s => S.sim[s.id]).length;
    const avg = S.quizHistory.length ? Math.round(S.quizHistory.reduce((a, b) => a + b.score, 0) / S.quizHistory.length) : 0;
    el('dash-top').innerHTML =
      '<div class="glass card hero-stat"><div class="flex-center gap-4 flex-wrap">' + HD.ringHTML(li.pct, 'Lv ' + li.level, li.name, 140) + '<div><h2 class="text-accent">' + S.xp + ' XP</h2><p class="text-muted">' + (li.next ? li.toNext + ' XP lagi menuju ' + li.next.n : 'Level tertinggi tercapai') + '</p></div></div></div>' +
      '<div class="glass card text-center">' + HD.ringHTML(pM, pM + '%', 'materi', 110) + '<h4 class="mt-2">Progres Belajar</h4><p class="text-muted text-sm">' + nDone + ' dari ' + D.materi.length + ' materi selesai</p></div>' +
      '<div class="glass card text-center">' + HD.ringHTML(Math.round(nMis / D.misi.length * 100), nMis + '/' + D.misi.length, 'misi', 110) + '<h4 class="mt-2">Misi Harmoni</h4><p class="text-muted text-sm">' + nFact + '/' + D.fakta.length + ' cek fakta • ' + nSim + '/' + D.sim.length + ' simulasi</p></div>' +
      '<div class="glass card text-center">' + HD.ringHTML(avg, avg + '', 'rata-rata', 110) + '<h4 class="mt-2">Kuis</h4><p class="text-muted text-sm">' + S.quizHistory.length + ' percobaan</p></div>';
    el('dash-badges').innerHTML = HD.BADGES.map(b => { const on = S.badges[b.id]; return '<div class="card glass badge-card ' + (on ? 'on' : '') + '"><div class="b-ico"><i class="fa-solid ' + (on ? b.icon : 'fa-lock') + '"></i></div><h4>' + HD.esc(b.name) + '</h4><p class="text-sm text-muted">' + HD.esc(b.desc) + '</p>' + (on ? '<small class="text-success">Diraih ' + HD.esc(on.date) + '</small>' : '') + '</div>'; }).join('');
    const h = S.quizHistory.slice(-10).reverse();
    el('dash-history').innerHTML = h.length ? '<div class="scroll-x">' + h.map(x => '<div class="hist-row"><span>' + HD.esc(x.date) + '</span><span>' + x.correct + '/' + x.total + ' benar</span><strong>' + x.score + '</strong></div>').join('') + '</div>' : '<p class="text-muted text-sm">Belum ada kuis. <a class="text-accent" href="quiz.html">Mulai kuis</a></p>';
    const days = [], names = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); days.push({ n: names[d.getDay()], xp: (S.activity[k] || {}).xp || 0 }); }
    const mx = Math.max(10, ...days.map(d => d.xp));
    el('dash-activity').innerHTML = '<div class="bars">' + days.map(d => '<div class="bar-col"><span>' + d.xp + '</span><i style="height:' + Math.max(4, d.xp / mx * 100) + '%"></i><small>' + d.n + '</small></div>').join('') + '</div>';
    const bm = D.materi.filter(m => S.bookmarks.includes(m.id));
    el('dash-bookmarks').innerHTML = bm.length ? bm.map(m => '<a class="hist-row" href="edukasi.html"><span>' + HD.esc(m.title) + '</span><span>' + HD.esc(m.cat) + '</span></a>').join('') : '<p class="text-muted text-sm">Belum ada materi tersimpan.</p>';
    HD.observe(document); HD.animateRings(document);
  }
  el('dash-top').innerHTML = ''; HD.skeleton(el('dash-top'), 4, 190);
  setTimeout(render, HD.reduced() ? 0 : 450);
  el('dash-reset').addEventListener('click', () => {
    if (!confirm('Hapus seluruh progres, XP, dan riwayat di browser ini?')) return;
    ['harmony_v4', 'harmony_quiz_best', 'harmony_sim_score'].forEach(k => localStorage.removeItem(k)); location.reload();
  });
})();
