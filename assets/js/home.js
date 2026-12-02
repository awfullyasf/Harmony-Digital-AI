/* Beranda: objek 3D (Three.js), statistik, pencapaian */
(function () {
  'use strict';
  const D = window.HD_DATA, S = HD.state;
  function stats() {
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.dataset.count = v; };
    set('st-materi', D.materi.length); set('st-kuis', D.quiz.length); set('st-misi', D.misi.length + D.sim.length); set('st-fakta', D.fakta.length);
  }
  function badges() {
    const box = document.getElementById('home-badges'); if (!box) return;
    const li = HD.levelInfo(S.xp);
    box.innerHTML = '<div class="home-lv"><strong>Level ' + li.level + ': ' + li.name + '</strong><small>' + S.xp + ' XP</small></div>' +
      HD.BADGES.map(b => { const on = S.badges[b.id]; return '<div class="badge ' + (on ? 'unlocked' : 'locked') + '" title="' + HD.esc(b.desc) + '"><i class="fa-solid ' + (on ? b.icon : 'fa-lock') + '"></i> ' + HD.esc(b.name) + '</div>'; }).join('');
  }
  function fallback(c) { c.innerHTML = '<div class="orb-fallback"><span></span><span></span><span></span></div>'; }
  function globe() {
    const c = document.getElementById('3d-container'); if (!c) return;
    if (typeof THREE === 'undefined') { fallback(c); return; }
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch (e) { fallback(c); return; }
    const w = () => c.clientWidth || 300, h = () => c.clientHeight || 300;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setSize(w(), h()); c.appendChild(renderer.domElement);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, w() / h(), .1, 100); cam.position.z = 22;
    scene.add(new THREE.AmbientLight(0x888888, .9));
    const l1 = new THREE.PointLight(0xffffff, 1.6, 80); l1.position.set(12, 10, 14); scene.add(l1);
    const l2 = new THREE.PointLight(0xd4d4d8, 1.3, 80); l2.position.set(-14, -8, 8); scene.add(l2);
    const group = new THREE.Group(); scene.add(group);
    const core = new THREE.Mesh(new THREE.SphereGeometry(4.2, 48, 48), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x222222, roughness: .25, metalness: .9 }));
    const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(7.2, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .28 }));
    group.add(core, wire);
    const rings = [0, 1].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(9 + i * 1.6, .06, 8, 120), new THREE.MeshBasicMaterial({ color: i ? 0xd4d4d8 : 0xffffff, transparent: true, opacity: .55 })); r.rotation.x = 1.1 + i * .6; r.rotation.y = i * .8; group.add(r); return r; });
    const cols = [0xffffff, 0xd4d4d8, 0xffffff, 0xa1a1aa, 0xe4e4e7];
    const sats = cols.map((col, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.55, 16, 16), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .35 })); m.userData = { a: i * 1.256, r: 9.5 + (i % 2) * 1.4, sp: .004 + i * .0007, tilt: i * .5 }; group.add(m); return m; });
    let mx = 0, my = 0, pulse = 0;
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width) * 2 - 1; my = ((e.clientY - r.top) / r.height) * 2 - 1; });
    c.addEventListener('pointerleave', () => { mx = 0; my = 0; });
    c.addEventListener('click', () => { pulse = 1; });
    addEventListener('resize', () => { renderer.setSize(w(), h()); cam.aspect = w() / h(); cam.updateProjectionMatrix(); });
    let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) requestAnimationFrame(loop); }).observe(c);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(loop); });
    function loop() {
      if (!visible || document.hidden) return;
      const still = HD.reduced();
      if (!still) { wire.rotation.y += .003; wire.rotation.x += .0015; core.rotation.y -= .002; rings[0].rotation.z += .002; rings[1].rotation.z -= .0016;
        sats.forEach(s => { const u = s.userData; u.a += u.sp * 2; s.position.set(Math.cos(u.a) * u.r, Math.sin(u.a * .8 + u.tilt) * 3.2, Math.sin(u.a) * u.r * .6); }); }
      group.rotation.y += ((mx * .6) - group.rotation.y) * .05; group.rotation.x += ((my * .4) - group.rotation.x) * .05;
      pulse *= .92; const sc = 1 + pulse * .12; group.scale.set(sc, sc, sc);
      renderer.render(scene, cam);
      if (!still) requestAnimationFrame(loop);
    }
    loop();
  }
  document.addEventListener('DOMContentLoaded', () => { stats(); badges(); HD.observe(document); globe(); });
})();
