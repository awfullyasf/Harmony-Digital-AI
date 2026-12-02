
/* Harmony AI: Gemini melalui backend Flask */
(function () {
  'use strict';

  const history = [];
  let configured = false;

  async function refreshStatus() {
    try {
      const response = await fetch('/api/health');
      const data = await response.json();
      configured = !!(response.ok && data.configured);
    } catch (error) {
      configured = false;
    }
    return configured;
  }

  async function chat(question) {
    const message = String(question || '').trim();

    if (!message) {
      throw new Error('Pesan kosong.');
    }

    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: message,
        history: history.slice(-12)
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(
        data.message || data.error || 'AI tidak dapat dihubungi.'
      );
      error.status = response.status;
      throw error;
    }

    // Backend Flask menggunakan "answer", bukan "reply".
    const reply = data.answer || data.reply;

    if (typeof reply !== 'string' || !reply.trim()) {
      throw new Error('Balasan AI kosong atau format respons tidak sesuai.');
    }

    history.push(
      { role: 'user', content: message },
      { role: 'assistant', content: reply }
    );

    if (history.length > 12) {
      history.splice(0, history.length - 12);
    }

    configured = true;
    return reply;
  }

  async function analyzeHoax(text) {
    const response = await fetch('/api/analyze-hoax', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: String(text || '').slice(0, 1500)
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(
        data.message || data.error || 'Analisis AI gagal.'
      );
      error.status = response.status;
      throw error;
    }

    return data;
  }

  function localHoax(text) {
    const flags = [];
    let score = 10;
    const lower = String(text).toLowerCase();

    if (/[A-Z]{6,}/.test(text) || /!{2,}/.test(text)) {
      score += 20;
      flags.push('Huruf kapital atau tanda seru berlebihan');
    }

    if (/(viral|sebarkan|share|bagikan|forward|sebelum dihapus)/.test(lower)) {
      score += 25;
      flags.push('Mendesak untuk disebarkan');
    }

    if (/(breaking|heboh|terbongkar|ternyata|rahasia|dihapus pemerintah)/.test(lower)) {
      score += 20;
      flags.push('Judul sensasional');
    }

    if (!/(menurut|kata|dilansir|sumber|data|https?:)/.test(lower)) {
      score += 20;
      flags.push('Tidak menyebut sumber');
    }

    if (/(100%|pasti|semua orang|tidak ada yang)/.test(lower)) {
      score += 10;
      flags.push('Klaim mutlak');
    }

    score = Math.min(95, score);

    return {
      verdict: score >= 60
        ? 'mencurigakan'
        : score >= 35
          ? 'perlu dicek'
          : 'cenderung aman',
      score,
      flags,
      tips: [
        'Cari berita yang sama di media kredibel',
        'Cek di turnbackhoax.id atau cekfakta.com',
        'Lacak gambar dengan pencarian gambar terbalik'
      ],
      summary: 'Penilaian lokal berdasarkan pola bahasa, bukan verifikasi fakta.'
    };
  }

  function errText(error) {
    if ((error.message || '').includes('belum dikonfigurasi')) {
      return 'Gemini API belum dikonfigurasi di server.';
    }

    if (error.status === 401 || error.status === 403) {
      return 'Gemini API key tidak valid atau belum memiliki izin.';
    }

    if (error.status === 429) {
      return 'Batas permintaan Gemini tercapai. Coba lagi sebentar.';
    }

    if (error.status === 404) {
      return 'Model Gemini tidak ditemukan. Periksa GEMINI_MODEL di .env.';
    }

    if (error.status === 503) {
      return 'Gemini API belum dikonfigurasi. Periksa file .env.';
    }

    return error.message ||
      'Tidak bisa terhubung ke AI. Pastikan server Flask berjalan.';
  }

  window.HD_AI = {
    enabled: () => configured,
    refreshStatus,
    chat,
    analyzeHoax,
    localHoax,
    errText,
    reset: () => {
      history.length = 0;
    }
  };

  refreshStatus();
})();
