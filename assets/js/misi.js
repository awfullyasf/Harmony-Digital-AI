/* Misi Harmoni: game skenario kehidupan digital */
(function () {
  'use strict';
  const M = HD_DATA.misi, S = HD.state, el = id => document.getElementById(id);
  const TONE = { good: ['Pilihan Bijak', 'fa-circle-check'], ok: ['Cukup Baik', 'fa-circle-minus'], bad: ['Kurang Tepat', 'fa-circle-xmark'] };
  let i = 0, got = [], locked = false;
  const maxAll = M.reduce((a, m) => a + m.max, 0);

  function intro() {
    const done = M.filter(m => S.mission[m.id]).length;
    el('misi-intro-list').innerHTML = M.map((m, n) => { const b = S.mission[m.id]; return '<div class="mission-chip ' + (b ? 'done' : '') + '"><i class="fa-solid ' + m.icon + '"></i><div><strong>' + (n + 1) + '. ' + HD.esc(m.title) + '</strong><small>' + m.level + (b ? ' • terbaik ' + b.best + '/' + m.max : '') + '</small></div></div>'; }).join('');
    el('misi-done').innerText = done + ' / ' + M.length + ' misi pernah diselesaikan';
  }
  function start() { i = 0; got = []; el('misi-intro').classList.add('hidden'); el('misi-result').classList.add('hidden'); el('misi-game').classList.remove('hidden'); show(); }
  function show() {
    const m = M[i]; locked = false;
    const card = el('misi-card'); card.classList.remove('slide-r'); void card.offsetWidth; card.classList.add('slide-r'); card.classList.remove('flash-good', 'flash-bad', 'flash-ok');
    el('misi-progress').style.width = (i / M.length * 100) + '%'; el('misi-count').innerText = 'Misi ' + (i + 1) + ' dari ' + M.length;
    el('misi-level').innerText = m.level; el('misi-level').className = 'lvl-pill ' + m.level.toLowerCase();
    el('misi-title').innerHTML = '<i class="fa-solid ' + m.icon + ' text-accent"></i> ' + HD.esc(m.title); el('misi-setting').innerText = m.setting;
    el('misi-feedback').classList.add('hidden');
    const box = el('misi-choices'); box.innerHTML = '';
    m.choices.forEach((c, n) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'option-btn';
      b.innerHTML = '<div class="flex-start align-center gap-2"><div class="opt-letter">' + String.fromCharCode(65 + n) + '</div><span>' + HD.esc(c.t) + '</span></div>'; b.addEventListener('click', () => pick(c, b)); box.appendChild(b); });
  }
  function pick(c, btn) {
    if (locked) return; locked = true; got.push(c.xp);
    HD.$$('#misi-choices .option-btn').forEach(b => { b.disabled = true; }); btn.classList.add(c.tone === 'bad' ? 'wrong' : 'correct');
    el('misi-card').classList.add('flash-' + c.tone);
    const f = el('misi-feedback'); f.className = 'feedback ' + (c.tone === 'bad' ? 'no' : 'ok');
    f.innerHTML = '<strong><i class="fa-solid ' + TONE[c.tone][1] + '"></i> ' + TONE[c.tone][0] + ' · ' + c.xp + ' / ' + M[i].max + ' poin</strong><p><b>Konsekuensi:</b> ' + HD.esc(c.result) + '</p><p><b>Pelajaran:</b> ' + HD.esc(c.lesson) + '</p><button class="btn btn-primary btn-small mt-1" id="misi-next">' + (i === M.length - 1 ? 'Lihat hasil akhir' : 'Misi berikutnya') + ' <i class="fa-solid fa-arrow-right"></i></button>';
    el('misi-next').addEventListener('click', () => { if (i === M.length - 1) end(); else { i++; show(); } });
  }
  function end() {
    el('misi-game').classList.add('hidden'); el('misi-result').classList.remove('hidden');
    const sum = got.reduce((a, b) => a + b, 0), pct = Math.round(sum / maxAll * 100);
    el('misi-ring').innerHTML = HD.ringHTML(pct, pct + '%', sum + '/' + maxAll, 150); HD.animateRings(el('misi-ring'));
    const grade = pct >= 80 ? ['Duta Perdamaian', 'Keputusanmu konsisten menjaga harmoni.'] : pct >= 50 ? ['Warga Digital Bijak', 'Sebagian besar keputusanmu tepat. Pelajari lagi pilihan yang kurang pas.'] : ['Terus Berlatih', 'Ulangi misi untuk mencoba pendekatan yang lebih menenangkan.'];
    el('misi-grade').innerText = grade[0]; el('misi-grade-text').innerText = grade[1];
    el('misi-recap').innerHTML = M.map((m, n) => '<div class="hist-row"><span>' + HD.esc(m.title) + '</span><span>' + m.level + '</span><strong>' + got[n] + '/' + m.max + '</strong></div>').join('');
    let gain = 0; M.forEach((m, n) => { const prev = S.mission[m.id] ? S.mission[m.id].best : 0; if (got[n] > prev) { gain += got[n] - prev; S.mission[m.id] = { best: got[n] }; } });
    S.missionRun = true; HD.save(); el('misi-xp').innerText = gain ? '+' + gain + ' XP baru dari peningkatan skor' : 'Tidak ada XP baru. Ulangi untuk mengalahkan skor terbaikmu.';
    HD.addXP(gain, 'Misi Harmoni'); HD.checkBadges(); if (pct >= 50) HD.confetti();
  }
  el('misi-start').addEventListener('click', start); el('misi-again').addEventListener('click', start);
  el('misi-home').addEventListener('click', () => { el('misi-result').classList.add('hidden'); el('misi-intro').classList.remove('hidden'); intro(); });
  intro();
})();
