/* Kuis: acak soal, timer, umpan balik instan, riwayat skor, XP */
(function () {
  'use strict';
  const BANK = HD_DATA.quiz, PER = 10, S = HD.state, $ = HD.$;
  let qs = [], ans = [], cur = 0, left = 300, tick;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const el = id => document.getElementById(id);

  function showBest() {
    const best = Math.max(parseInt(localStorage.getItem('harmony_quiz_best') || 0, 10), ...S.quizHistory.map(h => h.score), 0);
    el('best-score-display').innerHTML = '<i class="fa-solid fa-trophy text-warning"></i> Skor terbaik: <strong>' + (best || '-') + '</strong>';
    renderHistory(el('history-list'));
  }
  function renderHistory(box) {
    if (!box) return;
    const h = S.quizHistory.slice(-8).reverse();
    box.innerHTML = h.length ? h.map(x => '<div class="hist-row"><span>' + HD.esc(x.date) + '</span><span>' + x.correct + '/' + x.total + ' benar</span><strong>' + x.score + '</strong></div>').join('') : '<p class="text-muted text-sm">Belum ada riwayat. Mulai kuis pertamamu.</p>';
  }
  function start() {
    qs = shuffle(BANK).slice(0, PER).map(q => { const idx = shuffle(q.options.map((o, i) => i)); return { question: q.question, explanation: q.explanation, options: idx.map(i => q.options[i]), answer: idx.indexOf(q.answer) }; });
    ans = new Array(qs.length).fill(null); cur = 0; left = 300;
    el('quiz-intro').classList.add('hidden'); el('quiz-container').classList.remove('hidden');
    load(); tick = setInterval(() => { left--; el('timer').innerHTML = '<i class="fa-regular fa-clock"></i> ' + String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'); el('timer').classList.toggle('danger', left <= 30); if (left <= 0) finish(); }, 1000);
  }
  function load(dir) {
    const q = qs[cur], card = el('qa');
    card.classList.remove('slide-l', 'slide-r'); void card.offsetWidth; if (dir) card.classList.add(dir > 0 ? 'slide-r' : 'slide-l');
    el('question-tracker').innerText = 'Soal ' + (cur + 1) + ' dari ' + qs.length;
    el('progress').style.width = ((cur + 1) / qs.length * 100) + '%';
    el('question-text').innerText = q.question;
    const box = el('options-container'); box.innerHTML = '';
    q.options.forEach((o, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'option-btn';
      b.innerHTML = '<div class="flex-start align-center gap-2"><div class="opt-letter">' + String.fromCharCode(65 + i) + '</div><span>' + HD.esc(o) + '</span></div>';
      b.addEventListener('click', () => pick(i)); box.appendChild(b);
    });
    if (ans[cur] !== null) mark(); else el('quiz-feedback').classList.add('hidden');
    el('prev-btn').disabled = cur === 0;
    const last = cur === qs.length - 1; el('next-btn').classList.toggle('hidden', last); el('submit-btn').classList.toggle('hidden', !last);
    el('next-btn').disabled = ans[cur] === null; el('submit-btn').disabled = ans[cur] === null;
  }
  function pick(i) { if (ans[cur] !== null) return; ans[cur] = i; mark(); el('next-btn').disabled = false; el('submit-btn').disabled = false; }
  function mark() {
    const q = qs[cur], ok = ans[cur] === q.answer;
    Array.from(el('options-container').children).forEach((b, i) => { b.disabled = true; if (i === q.answer) b.classList.add('correct'); if (i === ans[cur] && !ok) b.classList.add('wrong'); });
    const f = el('quiz-feedback'); f.className = 'feedback ' + (ok ? 'ok' : 'no');
    f.innerHTML = '<strong><i class="fa-solid ' + (ok ? 'fa-circle-check' : 'fa-circle-xmark') + '"></i> ' + (ok ? 'Benar!' : 'Kurang tepat.') + '</strong><p>' + HD.esc(q.explanation) + '</p>';
  }
  function nav(d) { cur += d; load(d); }
  function finish() {
    clearInterval(tick); el('quiz-container').classList.add('hidden'); el('result-container').classList.remove('hidden');
    let correct = 0, html = '';
    qs.forEach((q, i) => { const ok = ans[i] === q.answer; if (ok) correct++;
      html += '<div class="mb-3 pb-3 border-bottom"><p class="mb-1"><strong>' + (i + 1) + '. ' + HD.esc(q.question) + '</strong></p><p class="text-sm ' + (ok ? 'text-success' : 'text-danger') + '"><i class="fa-solid ' + (ok ? 'fa-check' : 'fa-xmark') + '"></i> Jawabanmu: ' + (ans[i] !== null ? HD.esc(q.options[ans[i]]) : 'Tidak dijawab') + '</p>' + (ok ? '' : '<p class="text-sm text-accent"><i class="fa-solid fa-key"></i> Kunci: ' + HD.esc(q.options[q.answer]) + '</p>') + '<p class="text-sm text-muted mt-1"><i class="fa-solid fa-lightbulb text-warning"></i> ' + HD.esc(q.explanation) + '</p></div>'; });
    el('review-container').innerHTML = html;
    const score = Math.round(correct / qs.length * 100);
    el('score-ring').innerHTML = HD.ringHTML(score, String(score), 'skor', 150); HD.animateRings(el('score-ring'));
    el('score-summary').innerText = 'Menjawab ' + correct + ' benar dari ' + qs.length + ' soal.';
    const cat = score >= 80 ? 'Pelopor Harmoni Digital' : score >= 60 ? 'Warga Digital Bijak' : 'Perlu Belajar Lagi';
    el('score-category').innerText = cat;
    const best = parseInt(localStorage.getItem('harmony_quiz_best') || 0, 10); if (score > best) localStorage.setItem('harmony_quiz_best', score);
    S.quizHistory.push({ date: HD.today(), score, correct, total: qs.length }); if (S.quizHistory.length > 50) S.quizHistory.shift();
    const n = S.quizToday[HD.today()] || 0; S.quizToday[HD.today()] = n + 1; HD.save();
    const xp = n < 3 ? correct * 3 + (score >= 80 ? 15 : 0) : 0;
    el('xp-note').innerText = xp ? '+' + xp + ' XP diperoleh' : 'Batas XP kuis harian (3 percobaan) tercapai. Kamu tetap bisa berlatih.';
    HD.addXP(xp, 'Kuis'); HD.checkBadges(); if (score >= 80) HD.confetti();
    renderHistory(el('result-history'));
    const cb = el('download-cert-btn'); if (score >= 80) { cb.classList.remove('hidden'); cb.onclick = () => cert(score); }
  }
  function cert(score) {
    const c = el('cert-canvas'), x = c.getContext('2d');
    x.fillStyle = '#080808'; x.fillRect(0, 0, 800, 600); x.fillStyle = 'rgba(255,255,255,0.06)'; x.beginPath(); x.arc(0, 0, 300, 0, 6.29); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.04)'; x.beginPath(); x.arc(800, 600, 250, 0, 6.29); x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = 10; x.strokeRect(30, 30, 740, 540); x.strokeStyle = '#71717a'; x.lineWidth = 3; x.strokeRect(45, 45, 710, 510);
    x.textAlign = 'center'; x.fillStyle = '#FFFFFF'; x.font = 'bold 50px sans-serif'; x.fillText('SERTIFIKAT KELULUSAN', 400, 150);
    x.font = '20px sans-serif'; x.fillStyle = '#d4d4d8'; x.fillText('Diberikan secara terhormat kepada pengguna atas pencapaiannya dalam', 400, 230); x.fillText('Modul Evaluasi Etika & Moderasi Beragama Digital dengan nilai akhir:', 400, 260);
    x.font = 'bold 90px sans-serif'; x.fillStyle = '#ffffff'; x.fillText(String(score), 400, 380);
    x.font = 'bold 26px sans-serif'; x.fillStyle = '#e4e4e7'; x.fillText('PELOPOR HARMONI DIGITAL', 400, 470);
    x.font = 'italic 16px sans-serif'; x.fillStyle = '#a1a1aa'; x.fillText('Dibuat secara lokal oleh Harmony Digital • ' + new Date().toLocaleDateString('id-ID'), 400, 540);
    const a = document.createElement('a'); a.download = 'Sertifikat-Harmony-' + score + '.png'; a.href = c.toDataURL('image/png'); a.click();
  }
  el('start-btn').addEventListener('click', start);
  el('prev-btn').addEventListener('click', () => nav(-1)); el('next-btn').addEventListener('click', () => nav(1));
  el('submit-btn').addEventListener('click', finish); el('restart-btn').addEventListener('click', () => location.reload());
  showBest();
})();
