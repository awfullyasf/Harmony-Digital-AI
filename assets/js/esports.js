/* Harmony Digital x Esports: lapisan visual saja. Tidak menyentuh API, backend, atau data. */
(function () {
  'use strict';
  const R = () => (window.HD && HD.reduced) ? HD.reduced() : matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c) => (c || document).querySelector(s), $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const rnd = (a, b) => a + Math.random() * (b - a);

  function loaderBar() {
    const l = $('#loader'), bar = l && $('.l-bar i', l); if (!bar) return;
    const p = document.createElement('b'); p.className = 'l-pct'; p.textContent = '0%'; l.appendChild(p);
    const t0 = performance.now();
    (function f(n) { const k = Math.min(1, (n - t0) / 1700), e = 1 - Math.pow(1 - k, 3); bar.style.width = e * 100 + '%'; p.textContent = Math.round(e * 100) + '%'; if (k < 1 && document.body.contains(l)) requestAnimationFrame(f); })(t0);
  }

  function layer(d, cls, n) { let s = '<div class="sk ' + cls + '" style="--d:' + d + '">'; for (let i = 0; i < n; i++) s += '<i style="width:' + rnd(4, 9).toFixed(1) + '%;height:' + rnd(35, 100).toFixed(0) + '%;animation-delay:-' + rnd(0, 9).toFixed(1) + 's"></i>'; return s + '</div>'; }

  function hero() {
    const h = $('.hero'); if (!h) return;
    const bg = document.createElement('div'); bg.className = 'hero-bg'; bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML = '<div class="beam b1"></div><div class="beam b2"></div>' + layer(14, 'far', 16) + layer(30, 'near', 10) + '<div class="hero-glow"></div><canvas class="embers"></canvas>';
    h.prepend(bg);
    const k = document.createElement('span'); k.className = 'kicker'; k.textContent = 'Harmony Digital / Arena 2026';
    const hc = $('.hero-content', h); if (hc) hc.prepend(k);
    h.addEventListener('pointermove', e => { if (R()) return; const r = h.getBoundingClientRect(); h.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); h.style.setProperty('--my', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); });
    h.addEventListener('pointerleave', () => { h.style.setProperty('--mx', 0); h.style.setProperty('--my', 0); });
    let t = 0; addEventListener('scroll', () => { if (t) return; t = requestAnimationFrame(() => { t = 0; if (!R() && scrollY < innerHeight * 1.2) h.style.setProperty('--sy', scrollY); }); }, { passive: true });
    // partikel ember
    const c = $('canvas', bg), x = c.getContext('2d'), N = innerWidth < 700 ? 22 : 44; let W, H, P = [], vis = true, on = false;
    const size = () => { W = c.width = h.clientWidth; H = c.height = h.clientHeight; };
    const mk = i => ({ x: rnd(0, W), y: i ? rnd(0, H) : H + 10, r: rnd(.6, 2), v: rnd(.15, .6), dx: rnd(-.15, .25), a: rnd(.25, .8), w: Math.random() < .2 });
    size(); P = Array.from({ length: N }, () => mk(1)); addEventListener('resize', size);
    function loop() {
      if (!vis || document.hidden || R()) { on = false; return; }
      x.clearRect(0, 0, W, H);
      P.forEach((p, i) => { p.y -= p.v; p.x += p.dx + Math.sin(p.y / 40) * .15; if (p.y < -10) P[i] = mk(0); x.globalAlpha = p.a; x.fillStyle = p.w ? '#ffffff' : '#a1a1aa'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.3); x.fill(); });
      requestAnimationFrame(loop);
    }
    const start = () => { if (!on) { on = true; requestAnimationFrame(loop); } };
    new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) start(); }).observe(h);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    start();
  }

  function magnetic() {
    if (!fine || R()) return;
    $$('.btn,.logo,.hamburger').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .22).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * .3).toFixed(1) + 'px)'; b.style.setProperty('--gx', (e.clientX - r.left) + 'px'); b.style.setProperty('--gy', (e.clientY - r.top) + 'px'); });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  function tilt() {
    if (!fine || R()) return;
    $$('.interactive-card,.stat,.benefit,.match-card').forEach(c => {
      c.classList.add('tilt');
      c.addEventListener('pointerenter', () => { c.style.transitionDelay = '0s'; });
      c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; c.style.transform = 'perspective(800px) rotateX(' + ((.5 - py) * 9).toFixed(2) + 'deg) rotateY(' + ((px - .5) * 11).toFixed(2) + 'deg)'; c.style.setProperty('--gx', px * 100 + '%'); c.style.setProperty('--gy', py * 100 + '%'); });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
  }

  // Live standings: dari progres nyata pengguna (HD.state), diperbarui otomatis.
  function standings() {
    const box = $('#st-rows'); if (!box || !window.HD) return;
    const D = window.HD_DATA || {}, n = o => Object.keys(o || {}).length, len = a => (a || []).length, pc = (a, b) => b ? Math.round(Math.min(100, a / b * 100)) : 0, H = 56, map = {};
    function rows() {
      const S = HD.state, li = HD.levelInfo(S.xp);
      return [
        { k: 'xp', t: 'Level ' + li.level + ' · ' + li.name + ' (' + S.xp + ' XP)', p: li.pct },
        { k: 'mat', t: 'Materi dibaca ' + n(S.read) + '/' + len(D.materi), p: pc(n(S.read), len(D.materi)) },
        { k: 'fak', t: 'Cek fakta ' + n(S.fact) + '/' + len(D.fakta), p: pc(n(S.fact), len(D.fakta)) },
        { k: 'mis', t: 'Misi ' + n(S.mission) + '/' + len(D.misi), p: pc(n(S.mission), len(D.misi)) },
        { k: 'sim', t: 'Simulasi ' + n(S.sim) + '/' + len(D.sim), p: pc(n(S.sim), len(D.sim)) }
      ];
    }
    function tween(li, to) {
      const el = $('.pc', li), from = li._p || 0, id = li._id = (li._id || 0) + 1; li._p = to;
      if (R() || from === to) { el.textContent = to + '%'; return; }
      const t0 = performance.now();
      (function f(t) { if (li._id !== id) return; const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e) + '%'; if (k < 1) requestAnimationFrame(f); })(t0);
    }
    function upd() {
      const list = rows().sort((a, b) => b.p - a.p); box.style.height = list.length * H + 'px';
      list.forEach((r, i) => {
        let li = map[r.k];
        if (!li) { li = map[r.k] = document.createElement('li'); li.innerHTML = '<b class="rk"></b><span class="nm"></span><span class="bar"><i></i></span><em class="pc">0%</em>'; box.appendChild(li); }
        li.style.transform = 'translateY(' + i * H + 'px)'; $('.rk', li).textContent = String(i + 1).padStart(2, '0'); $('.nm', li).textContent = r.t;
        $('.bar i', li).style.width = r.p + '%'; li.classList.toggle('lead', i === 0); tween(li, r.p);
      });
      const ld = $('#pl-lead'), la = $('#pl-last');
      if (ld) ld.textContent = '01 · ' + list[0].t.replace(/ \d+\/\d+$/, '') + ' · ' + list[0].p + '%';
      if (la) { const a = HD.state.activity || {}, ks = Object.keys(a).sort(), k = ks[ks.length - 1]; la.textContent = k ? k + ' · +' + a[k].xp + ' XP · ' + a[k].n + ' aksi' : 'Belum ada aktivitas'; }
    }
    let sig = ''; const check = () => { if (document.hidden) return; const s = JSON.stringify(rows()); if (s !== sig) { sig = s; upd(); } };
    check(); setInterval(check, 1500); addEventListener('storage', check);
  }

  // Signal Relay: transisi antarhalaman
  function relay() {
    if (R()) return;
    const el = document.createElement('div'); el.className = 'relay'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="rp rp1"></div><div class="rp rp2"></div><div class="rl"><small>HARMONY DIGITAL / SIGNAL RELAY</small><b class="rn">01</b><small>NEXT DESTINATION</small><h2 class="rd"></h2><p>FROM <em class="rf"></em> TO <em class="rt"></em></p><p>SYNCING SEASON BOARD · DATA / ASSET / MOTION</p><i class="rb"></i></div>';
    document.body.appendChild(el);
    const set = (c, v) => { $(c, el).textContent = v; };
    let n = 0; try { n = +sessionStorage.getItem('hd_rn') || 0; } catch (e) { /* abaikan */ }
    let go = null; try { go = JSON.parse(sessionStorage.getItem('hd_relay') || 'null'); sessionStorage.removeItem('hd_relay'); } catch (e) { /* abaikan */ }
    if (go) { set('.rd', go.t); set('.rf', go.f); set('.rt', go.t); set('.rn', String(n).padStart(2, '0')); el.classList.add('in', 'nt'); void el.offsetWidth; setTimeout(() => { el.classList.remove('nt'); el.classList.remove('in'); }, 350); }
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      const h = a.getAttribute('href'); if (!h || h[0] === '#' || /^(mailto:|tel:|javascript:|https?:)/.test(h)) return;
      e.preventDefault(); e.stopPropagation();
      const to = (a.textContent || '').replace(/\s+/g, ' ').trim().toUpperCase() || h.split('/').pop().replace('.html', '').toUpperCase() || 'BERANDA', from = document.title.split('|')[0].trim().toUpperCase();
      n++; try { sessionStorage.setItem('hd_rn', n); sessionStorage.setItem('hd_relay', JSON.stringify({ t: to, f: from })); } catch (x) { /* abaikan */ }
      set('.rd', to); set('.rf', from); set('.rt', to); set('.rn', String(n).padStart(2, '0')); el.classList.add('in');
      setTimeout(() => { location.href = a.href; }, 800);
    }, true);
    addEventListener('pageshow', e => { if (e.persisted) el.classList.remove('in'); });
  }

  // Match experience: langkah berganti mengikuti scroll
  function steps() {
    const sec = $('#exp'); if (!sec || R()) return;
    const ss = $$('.mx-s', sec), bar = $('.mx-bar i', sec), num = $('.mx-num', sec); let t = 0, cur = -1;
    function upd() { t = 0; const r = sec.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))), i = Math.min(ss.length - 1, Math.floor(p * ss.length)); bar.style.width = p * 100 + '%'; if (i !== cur) { cur = i; ss.forEach((x, k) => x.classList.toggle('on', k === i)); num.textContent = String(i + 1).padStart(2, '0'); } }
    addEventListener('scroll', () => { if (!t) t = requestAnimationFrame(upd); }, { passive: true }); addEventListener('resize', upd); upd();
  }

  function init() { loaderBar(); hero(); magnetic(); tilt(); standings(); relay(); steps(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
