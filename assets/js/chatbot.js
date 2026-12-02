/* Asisten Harmoni: Gemini AI melalui backend Flask. */
(function () {
  'use strict';
  const KB = [
    { k: ['moderasi beragama', 'apa itu moderasi', 'moderasi'], a: 'Moderasi beragama adalah cara pandang dan sikap beragama yang seimbang: teguh pada keyakinan sendiri, sekaligus menghormati pemeluk agama lain. Yang dimoderasi adalah cara beragama, bukan ajaran agamanya.' },
    { k: ['wasathiyah', 'jalan tengah'], a: 'Wasathiyah berarti jalan tengah: adil, seimbang, dan tidak ekstrem. Bukan berarti tidak punya pendirian. Orang moderat tetap teguh pada prinsipnya, tetapi tidak memaksakannya kepada orang lain.' },
    { k: ['toleransi'], a: 'Toleransi adalah menghormati perbedaan dan memberi ruang bagi orang lain untuk berkeyakinan dan beribadah. Toleransi tidak berarti mencampur ritual ibadah. Contoh di dunia maya: tidak mengolok simbol agama siapa pun.' },
    { k: ['keberagaman', 'bhinneka', 'perbedaan', 'beragam'], a: 'Indonesia terdiri dari banyak suku, budaya, dan agama. Bhinneka Tunggal Ika berarti berbeda-beda tetapi tetap satu. Keberagaman adalah kekayaan yang dijaga lewat saling menghormati.' },
    { k: ['indikator', 'pilar', 'empat'], a: 'Ada empat indikator moderasi beragama: komitmen kebangsaan, toleransi, anti-kekerasan, dan akomodatif terhadap budaya lokal. Semuanya dibahas di halaman Edukasi.' },
    { k: ['komitmen kebangsaan', 'pancasila', 'nkri'], a: 'Komitmen kebangsaan adalah menerima Pancasila, UUD 1945, dan NKRI sebagai kesepakatan bersama. Di dunia digital, wujudnya membuat konten yang memperkuat persatuan dan menolak narasi pemecah belah.' },
    { k: ['kekerasan', 'bully', 'perundungan', 'doxing', 'ancam'], a: 'Anti-kekerasan mencakup kekerasan verbal dan digital seperti perundungan, ancaman, dan doxing (menyebar data pribadi). Jika menemui, simpan bukti, laporkan ke platform, dan ke pihak berwenang bila ada ancaman.' },
    { k: ['budaya', 'akomodatif', 'tradisi', 'kearifan'], a: 'Akomodatif terhadap budaya berarti ramah pada tradisi dan kearifan lokal selama tidak bertentangan dengan pokok ajaran agama. Contoh: mempromosikan budaya daerah lewat konten kreatif.' },
    { k: ['hoaks', 'hoax', 'berita palsu', 'cek fakta', 'fakta'], a: 'Untuk mengenali hoaks gunakan R-U-L-E: Reputasi sumber, URL dan tanggal, Lacak gambar, dan Emosi (waspadai judul yang memancing marah atau panik). Bandingkan dengan kanal cek fakta seperti turnbackhoax.id atau cekfakta.com. Coba juga halaman Cek Fakta.' },
    { k: ['ujaran kebencian', 'kebencian', 'sara', 'hate'], a: 'Ujaran kebencian menyerang orang atau kelompok karena identitasnya, misalnya agama, suku, atau ras. Jangan dibalas dengan kebencian. Gunakan fitur laporkan dan tanggapi dengan santun bila aman.' },
    { k: ['echo chamber', 'filter bubble', 'algoritma', 'gema'], a: 'Echo chamber dan filter bubble terjadi saat algoritma terus menampilkan konten yang sependapat dengan kita. Cara mengurangi: ikuti beberapa sumber kredibel yang beragam dan tanyakan apa yang tidak ditampilkan kepadamu.' },
    { k: ['contoh sikap', 'sikap moderat', 'contoh moderat', 'bagaimana bersikap'], a: 'Contoh sikap moderat: memeriksa informasi sebelum berbagi, menegur teman dengan santun, tidak ikut perang komentar, melaporkan ujaran kebencian, dan menghormati hari raya agama lain.' },
    { k: ['sinkretisme', 'campur', 'semua agama sama'], a: 'Toleransi tidak sama dengan mencampuradukkan ritual (sinkretisme). Toleransi menjaga batas keyakinan masing-masing sambil tetap saling menghormati.' },
    { k: ['gen z', 'anak muda', 'pemuda', 'generasi'], a: 'Sebagai digital native, anak muda bisa menjadi agen perubahan: membuat konten positif, melakukan cek fakta, dan menciptakan tren yang merangkul keberagaman.' },
    { k: ['xp', 'level', 'poin', 'naik level'], a: 'XP didapat dari menyelesaikan materi, kuis, cek fakta, misi, simulasi, dan tantangan harian. Ada 5 level: Pemula, Penjelajah, Pejuang Harmoni, Duta Digital, Master Harmoni. Lihat progresmu di Dashboard.' },
    { k: ['kuis', 'quiz'], a: 'Halaman Kuis mengacak 10 soal dari bank soal, dengan timer 5 menit, pembahasan tiap jawaban, dan riwayat skor. Skor 80 ke atas membuka sertifikat.' },
    { k: ['misi', 'game'], a: 'Misi Harmoni adalah game skenario kehidupan digital dengan 5 misi bertingkat. Setiap pilihan punya konsekuensi, penjelasan, dan XP berbeda.' },
    { k: ['tantangan', 'harian', 'daily'], a: 'Tantangan Harian berganti setiap tanggal dan berisi 5 pertanyaan, termasuk pembeda fakta dan hoaks. Hadiah XP hanya bisa diklaim sekali per hari.' },
    { k: ['achievement', 'badge', 'lencana', 'pencapaian'], a: 'Ada lima achievement: First Step, Smart Learner, Fact Checker, Peace Maker, dan Digital Ambassador. Lihat syaratnya di Dashboard.' },
    { k: ['halo', 'hai', 'hi', 'selamat'], a: 'Halo! Saya Asisten Harmoni. Tanyakan seputar moderasi beragama, toleransi, hoaks, atau cara memakai website ini.' },
    { k: ['terima kasih', 'makasih', 'thanks'], a: 'Sama-sama! Kalau ada yang ingin ditanyakan lagi, silakan.' }
  ];
  const SUGGEST = ['Apa itu moderasi beragama?', 'Contoh sikap moderat', 'Cara mengenali hoaks', 'Bagaimana dapat XP?'];
  const FALLBACK = 'Maaf, saya belum punya jawaban untuk itu. Saya hanya menjawab berdasarkan daftar topik lokal. Coba tanyakan tentang moderasi beragama, toleransi, empat indikator, hoaks, atau fitur website.';
  const norm = s => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  function answer(q) {
    const t = ' ' + norm(q) + ' '; let best = null, score = 0;
    KB.forEach(e => { let s = 0; e.k.forEach(k => { if (t.includes(' ' + k + ' ') || t.includes(k)) s += k.split(' ').length + 1; }); if (s > score) { score = s; best = e; } });
    return best ? best.a : FALLBACK;
  }
  function build() {
    const w = document.createElement('div'); w.className = 'chat';
    w.innerHTML = '<button class="chat-fab" id="chat-fab" aria-label="Buka Asisten Harmoni" aria-expanded="false"><i class="fa-solid fa-comment-dots"></i></button>' +
      '<section class="chat-win" id="chat-win" aria-label="Asisten Harmoni" aria-hidden="true"><header><div><strong>Asisten Harmoni</strong><small id="chat-mode"></small></div><button id="chat-key" aria-label="Pengaturan AI" title="Pengaturan AI"><i class="fa-solid fa-gear"></i></button><button id="chat-x" aria-label="Tutup"><i class="fa-solid fa-xmark"></i></button></header>' +
      '<div class="chat-body" id="chat-body" aria-live="polite"></div><div class="chat-sug" id="chat-sug"></div>' +
      '<div class="chat-in"><input id="chat-input" type="text" maxlength="200" placeholder="Tulis pertanyaan..." autocomplete="off"><button id="chat-send" aria-label="Kirim"><i class="fa-solid fa-paper-plane"></i></button></div></section>';
    document.body.appendChild(w);
    const win = w.querySelector('#chat-win'), body = w.querySelector('#chat-body'), inp = w.querySelector('#chat-input'), sug = w.querySelector('#chat-sug'), fab = w.querySelector('#chat-fab');
    function msg(txt, me) { const d = document.createElement('div'); d.className = 'bub ' + (me ? 'me' : 'bot'); d.textContent = txt; body.appendChild(d); body.scrollTop = body.scrollHeight; return d; }
    function ask(q) {
      q = q.trim(); if (!q) return; msg(q, true); inp.value = '';
      const ty = document.createElement('div'); ty.className = 'bub bot typing'; ty.innerHTML = '<i></i><i></i><i></i>'; body.appendChild(ty); body.scrollTop = body.scrollHeight;
      const done = t => { ty.remove(); typeOut(msg('', false), t); };
      if (window.HD_AI) {
        HD_AI.chat(q).then(done).catch(e => { ty.remove(); msg(HD_AI.errText(e) + ' Jawaban lokal: ' + answer(q)); });
      } else setTimeout(() => done(answer(q)), HD.reduced() ? 100 : 500);
    }
    function typeOut(el, t) {
      if (HD.reduced()) { el.textContent = t; body.scrollTop = body.scrollHeight; return; }
      let i = 0; (function f() { i = Math.min(t.length, i + 2); el.textContent = t.slice(0, i); body.scrollTop = body.scrollHeight; if (i < t.length) setTimeout(f, 14); })();
    }
    async function mode() {
      const ok = window.HD_AI && await HD_AI.refreshStatus();
      w.querySelector('#chat-mode').textContent = ok ? 'Gemini API terkonfigurasi' : 'Gemini belum dikonfigurasi';
    }
    function setKey() {
      msg('Asisten Harmoni menggunakan Gemini AI melalui server website. API key dikelola di server dan tidak dimasukkan melalui browser.');
      mode();
    }
    function open(o) {
      win.classList.toggle('open', o); win.setAttribute('aria-hidden', !o); fab.setAttribute('aria-expanded', o);
      if (o) { if (!body.children.length) msg('Halo! Saya Asisten Harmoni. Saya menggunakan Gemini AI untuk membantu pertanyaan seputar moderasi beragama, toleransi, literasi digital, dan fitur website.'); setTimeout(() => inp.focus(), 250); }
    }
    SUGGEST.forEach(s => { const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.textContent = s; b.addEventListener('click', () => ask(s)); sug.appendChild(b); });
    mode(); w.querySelector('#chat-key').addEventListener('click', setKey);
    fab.addEventListener('click', () => open(!win.classList.contains('open')));
    w.querySelector('#chat-x').addEventListener('click', () => open(false));
    w.querySelector('#chat-send').addEventListener('click', () => ask(inp.value));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') ask(inp.value); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
