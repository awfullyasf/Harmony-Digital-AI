/* Tantangan Harian: berubah tiap tanggal, hadiah hanya bisa diklaim sekali per hari */
(function () {
  'use strict';
  const P = HD_DATA.harian, S = HD.state, el = id => document.getElementById(id), N = 5;
  const date = HD.today(), HOAX = ['Benar', 'Salah / Hoaks', 'Perlu diverifikasi'];
  function seeded(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h += 0x6D2B79F5; let t = Math.imul(h ^ h >>> 15, 1 | h); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function todays() { const r = seeded(date), idx = P.map((p, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } return idx.slice(0, N).map(i => P[i]); }
  const qs = todays();
  const d = S.daily[date] = S.daily[date] || { answers: [], done: false, score: 0 };
  function streak() { let n = 0, dt = new Date(); if (!(S.daily[HD.today()] || {}).done) dt.setDate(dt.getDate() - 1); for (;;) { const k = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'); if ((S.daily[k] || {}).done) { n++; dt.setDate(dt.getDate() - 1); } else break; } return n; }
  function render() {
    const answered = d.answers.length, cur = Math.min(answered, N - 1);
    el('daily-date').innerText = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    el('daily-streak').innerText = streak() + ' hari beruntun';
    el('daily-bar').style.width = (answered / N * 100) + '%'; el('daily-count').innerText = answered + ' / ' + N + ' terjawab';
    if (answered >= N) return result();
    const q = qs[cur], opts = q.t === 'pilihan' ? q.o : HOAX;
    el('daily-quiz').classList.remove('hidden'); el('daily-done').classList.add('hidden');
    el('daily-type').innerHTML = q.t === 'pilihan' ? '<i class="fa-solid fa-circle-question"></i> Pertanyaan ' + (cur + 1) : '<i class="fa-solid fa-magnifying-glass"></i> Fakta atau hoaks? ' + (cur + 1);
    el('daily-q').innerText = q.q; el('daily-fb').classList.add('hidden');
    const box = el('daily-opts'); box.innerHTML = '';
    opts.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'option-btn'; b.innerHTML = '<div class="flex-start align-center gap-2"><div class="opt-letter">' + String.fromCharCode(65 + i) + '</div><span>' + HD.esc(o) + '</span></div>'; b.addEventListener('click', () => pick(i, q, b)); box.appendChild(b); });
  }
  function pick(i, q, btn) {
    if (d.answers.length >= N) return; const ok = i === q.a;
    d.answers.push(i); if (ok) d.score += 10; HD.save();
    HD.$$('#daily-opts .option-btn').forEach((b, n) => { b.disabled = true; if (n === q.a) b.classList.add('correct'); });
    if (!ok) btn.classList.add('wrong');
    const f = el('daily-fb'); f.className = 'feedback ' + (ok ? 'ok' : 'no');
    f.innerHTML = '<strong>' + (ok ? 'Benar! +10 poin' : 'Belum tepat') + '</strong><p>' + HD.esc(q.why) + '</p><button class="btn btn-primary btn-small mt-1" id="daily-next">' + (d.answers.length >= N ? 'Lihat hasil' : 'Pertanyaan berikutnya') + '</button>';
    el('daily-bar').style.width = (d.answers.length / N * 100) + '%'; el('daily-count').innerText = d.answers.length + ' / ' + N + ' terjawab';
    el('daily-next').addEventListener('click', render);
  }
  function result() {
    el('daily-quiz').classList.add('hidden'); el('daily-done').classList.remove('hidden');
    const total = d.score, perfect = total === N * 10;
    if (!d.done) { d.done = true; HD.save(); const bonus = perfect ? 20 : 10; HD.addXP(total + bonus, 'Tantangan Harian'); if (perfect) HD.confetti(); el('daily-xp').innerText = '+' + (total + bonus) + ' XP diklaim hari ini (termasuk bonus ' + bonus + ')'; }
    else el('daily-xp').innerText = 'Hadiah hari ini sudah diklaim. Tantangan baru tersedia besok.';
    el('daily-ring').innerHTML = HD.ringHTML(Math.round(total / (N * 10) * 100), total + '', 'poin', 150); HD.animateRings(el('daily-ring'));
    el('daily-streak').innerText = streak() + ' hari beruntun';
  }
  render();
})();
