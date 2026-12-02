/* Simulasi bercabang: dialog animasi, konsekuensi, evaluasi keputusan */
(function () {
  'use strict';
  const SC = HD_DATA.sim, S = HD.state, el = id => document.getElementById(id);
  const TONE = { good: ['Bijak', 'fa-circle-check'], ok: ['Cukup', 'fa-circle-minus'], bad: ['Berbahaya', 'fa-circle-xmark'] };
  const ENDXP = { good: 30, ok: 15, bad: 5 };
  let sc, node, steps, run, timers = [];
  let total = parseInt(localStorage.getItem('harmony_sim_score') || 0, 10);

  function setScore(v, tone) {
    total = v; localStorage.setItem('harmony_sim_score', total);
    const s = el('sim-score'); s.innerText = total; s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump');
    s.style.color = tone === 'bad' ? 'var(--danger)' : tone === 'good' ? 'var(--success)' : 'var(--white)';
  }
  function list() {
    el('sim-score').innerText = total;
    el('sim-list').innerHTML = SC.map(s => { const b = S.sim[s.id]; return '<div class="card glass interactive-card reveal"><div class="card-icon"><i class="fa-solid ' + s.icon + ' text-accent"></i></div><h3>' + HD.esc(s.title) + '</h3><p class="text-muted text-sm mt-1">' + HD.esc(s.desc) + '</p><p class="text-sm mt-2 ' + (b ? 'text-success' : 'text-muted') + '">' + (b ? '<i class="fa-solid fa-check"></i> Selesai, hasil terbaik: ' + HD.esc(b.title) : 'Belum dimainkan') + '</p><button class="btn btn-primary btn-small mt-2" data-id="' + s.id + '"><i class="fa-solid fa-play"></i> ' + (b ? 'Main lagi' : 'Mulai') + '</button></div>'; }).join('');
    HD.$$('#sim-list button').forEach(b => b.addEventListener('click', () => begin(b.dataset.id)));
    HD.observe(el('sim-list'));
  }
  function begin(id) {
    sc = SC.find(s => s.id === id); steps = []; run = 0;
    el('sim-list-wrap').classList.add('hidden'); el('sim-end').classList.add('hidden'); el('sim-play').classList.remove('hidden');
    el('sim-title').innerText = sc.title; goto(sc.start);
  }
  function path() { el('sim-path').innerHTML = steps.map(s => '<span class="dot ' + s.tone + '" title="' + TONE[s.tone][0] + '"></span>').join('') + '<span class="dot now"></span>'; }
  function goto(id) {
    node = sc.nodes[id]; timers.forEach(clearTimeout); timers = [];
    el('sim-dialog').innerHTML = ''; el('sim-choices').innerHTML = ''; el('sim-feedback').classList.add('hidden'); path();
    node.lines.forEach((l, i) => timers.push(setTimeout(() => {
      const d = document.createElement('div'); d.className = 'bubble ' + (l[0] === 'narator' ? 'narr' : 'user');
      d.innerHTML = (l[0] === 'narator' ? '' : '<b>@' + HD.esc(l[0]) + '</b>') + HD.esc(l[1]); el('sim-dialog').appendChild(d);
      requestAnimationFrame(() => d.classList.add('in'));
    }, HD.reduced() ? 0 : i * 650)));
    timers.push(setTimeout(choices, HD.reduced() ? 0 : node.lines.length * 650 + 150));
  }
  function choices() {
    const box = el('sim-choices'); box.innerHTML = '<p class="text-sm text-muted mb-1">Pilih tindakanmu:</p>';
    node.choices.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-outline full-width mb-2 text-left';
      b.innerHTML = '<span class="opt-letter">' + String.fromCharCode(65 + i) + '</span><span>' + HD.esc(c.t) + '</span>'; b.addEventListener('click', () => choose(c)); box.appendChild(b);
    });
  }
  function choose(c) {
    run += c.pts; steps.push({ text: c.t, tone: c.tone, pts: c.pts, fb: c.fb });
    setScore(total + c.pts, c.tone);
    el('sim-choices').innerHTML = '';
    const f = el('sim-feedback'); f.className = 'feedback ' + (c.tone === 'bad' ? 'no' : 'ok');
    f.innerHTML = '<strong><i class="fa-solid ' + TONE[c.tone][1] + '"></i> ' + TONE[c.tone][0] + ' (' + (c.pts > 0 ? '+' : '') + c.pts + ' poin)</strong><p>' + HD.esc(c.fb) + '</p><button class="btn btn-primary btn-small mt-1" id="sim-next">Lanjutkan <i class="fa-solid fa-arrow-right"></i></button>';
    el('sim-next').addEventListener('click', () => c.end ? finish(c.end) : goto(c.next)); path();
  }
  function finish(key) {
    el('sim-play').classList.add('hidden'); el('sim-end').classList.remove('hidden');
    const e = sc.endings[key], prev = S.sim[sc.id], better = !prev || ENDXP[key] > prev.xp;
    el('end-title').innerText = e[0]; el('end-text').innerText = e[1];
    el('end-icon').className = 'fa-solid ' + (key === 'good' ? 'fa-dove text-success' : key === 'ok' ? 'fa-scale-balanced text-warning' : 'fa-triangle-exclamation text-danger');
    el('end-eval').innerHTML = steps.map((s, i) => '<div class="eval-row ' + s.tone + '"><span>' + (i + 1) + '</span><div><strong>' + HD.esc(s.text) + '</strong><small>' + TONE[s.tone][0] + ': ' + HD.esc(s.fb) + '</small></div></div>').join('');
    el('end-score').innerText = (run > 0 ? '+' : '') + run + ' poin kebijaksanaan';
    if (better) { const gain = ENDXP[key] - (prev ? prev.xp : 0); S.sim[sc.id] = { title: e[0], xp: ENDXP[key], key }; HD.save(); HD.addXP(gain, 'Simulasi'); if (key === 'good') HD.confetti(); }
    HD.checkBadges();
  }
  el('sim-back').addEventListener('click', () => { timers.forEach(clearTimeout); el('sim-play').classList.add('hidden'); el('sim-end').classList.add('hidden'); el('sim-list-wrap').classList.remove('hidden'); list(); });
  el('end-back').addEventListener('click', () => el('sim-back').click());
  el('end-again').addEventListener('click', () => begin(sc.id));
  el('sim-reset').addEventListener('click', () => { if (confirm('Atur ulang skor kebijaksanaan ke 0?')) { setScore(0); } });
  list();
})();
