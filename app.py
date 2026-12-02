
import json
import os
import time
import threading
from collections import defaultdict, deque
from functools import wraps
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory, send_file
from werkzeug.middleware.proxy_fix import ProxyFix

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024  # Batas body request 16 KB
# Render berada di belakang satu reverse proxy. Jangan gunakan konfigurasi ini
# bila aplikasi dipindahkan ke lingkungan dengan jumlah proxy berbeda.
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)

_RATE_BUCKETS = defaultdict(deque)
_RATE_LOCK = threading.Lock()

def rate_limit(max_requests, window_seconds=60):
    """Rate limit per IP per proses; gunakan proxy/edge protection untuk DDoS besar."""
    def decorate(view):
        @wraps(view)
        def wrapped(*args, **kwargs):
            ip = request.remote_addr or "unknown"
            now = time.monotonic()
            with _RATE_LOCK:
                bucket = _RATE_BUCKETS[ip]
                while bucket and now - bucket[0] >= window_seconds:
                    bucket.popleft()
                if len(_RATE_BUCKETS) > 10000:
                    cutoff = now - window_seconds
                    for old_ip in list(_RATE_BUCKETS.keys()):
                        old_bucket = _RATE_BUCKETS[old_ip]
                        while old_bucket and now - old_bucket[0] >= window_seconds:
                            old_bucket.popleft()
                        if not old_bucket:
                            _RATE_BUCKETS.pop(old_ip, None)
                    bucket = _RATE_BUCKETS[ip]
                if len(bucket) >= max_requests:
                    response = jsonify({"error": "RATE_LIMITED", "message": "Terlalu banyak permintaan. Coba lagi nanti."})
                    response.status_code = 429
                    response.headers["Retry-After"] = str(window_seconds)
                    return response
                bucket.append(now)
            return view(*args, **kwargs)
        return wrapped
    return decorate

API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
CONFIGURED_MODEL = os.getenv("GEMINI_MODEL", "").strip()
DEFAULT_MODEL = "gemini-3.5-flash-lite"
PREFERRED_MODELS = [DEFAULT_MODEL]
API_BASE = "https://generativelanguage.googleapis.com/v1beta"
MODEL_CACHE = {"expires": 0, "models": []}

SYSTEM_CHAT = """Kamu adalah Asisten Harmoni di situs edukasi moderasi beragama untuk mahasiswa Indonesia.
Jawab langsung dengan bahasa Indonesia yang jelas dan mudah dipahami, sekitar maksimal 120 kata.
Berikan contoh konkret dari kehidupan digital mahasiswa bila relevan. Jangan mengarang fakta, angka, tokoh, atau pasal; jika tidak yakin, katakan demikian dan sarankan sumber resmi.
Netral terhadap semua agama dan politik. Jangan menilai benar atau salahnya ajaran agama; bahas sikap dan cara beragama.
Fokus pada moderasi beragama, toleransi, keberagaman, literasi digital, hoaks, dan fitur Harmony Digital.
Empat indikator moderasi beragama: komitmen kebangsaan, toleransi, anti-kekerasan, dan akomodatif terhadap budaya lokal.
Metode R-U-L-E: Reputasi sumber, URL dan tanggal, Lacak gambar, dan Emosi.
Jika pertanyaan di luar topik, tolak singkat dan arahkan kembali ke topik yang dapat dibantu."""


def _request_json(url, method="GET", payload=None):
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    headers = {"x-goog-api-key": API_KEY}

    if data is not None:
        headers["Content-Type"] = "application/json"

    req = urllib.request.Request(
        url, data=data, headers=headers, method=method
    )

    with urllib.request.urlopen(req, timeout=45) as response:
        raw = response.read().decode("utf-8")

    return json.loads(raw)


def list_models(force=False):
    """Mengambil daftar model yang tersedia untuk API key."""
    now = time.time()

    if not force and MODEL_CACHE["expires"] > now:
        return MODEL_CACHE["models"]

    if not API_KEY:
        return []

    try:
        url = API_BASE + "/models?pageSize=1000"
        result = _request_json(url)

        available = []

        for item in result.get("models", []):
            methods = item.get("supportedGenerationMethods", [])
            name = item.get("name", "")

            if "generateContent" in methods and name.startswith("models/"):
                available.append(name.split("/", 1)[1])

        MODEL_CACHE["models"] = available
        MODEL_CACHE["expires"] = now + 600

        return available

    except Exception as exc:
        app.logger.warning("Model list request failed (%s)", type(exc).__name__)
        return []


def choose_model(force_refresh=False, exclude=None):
    """Memilih model dari konfigurasi atau model default."""
    excluded = set(exclude or [])

    for candidate in (CONFIGURED_MODEL, DEFAULT_MODEL):
        if candidate and candidate not in excluded:
            return candidate

    return None


def friendly_error(code):
    if code == "API_KEY_MISSING":
        return "Gemini API belum dikonfigurasi. Atur GEMINI_API_KEY pada file .env."

    if code.startswith("API_KEY_INVALID"):
        return "Gemini API key tidak valid atau belum memiliki izin."

    if code.startswith("RATE_LIMIT"):
        return "Batas permintaan Gemini tercapai. Coba lagi sebentar."

    if code.startswith("BAD_REQUEST"):
        return "Permintaan ke Gemini ditolak. Periksa konfigurasi model."

    if code.startswith("MODEL_NOT_FOUND"):
        return "Model Gemini tidak tersedia untuk API key ini."

    if code.startswith("PERMISSION"):
        return "API key belum memiliki izin menggunakan Gemini API."

    return "AI sedang tidak bisa dihubungi. Periksa koneksi internet dan konfigurasi Gemini."


def _generate_once(model, contents, system_instruction, temperature):
    url = (
        f"{API_BASE}/models/"
        f"{urllib.parse.quote(model, safe='-_.')}:generateContent"
    )

    payload = {
        "systemInstruction": {
            "parts": [{"text": system_instruction}]
        },
        "contents": contents,
        "generationConfig": {
            "temperature": temperature,
            "maxOutputTokens": 700
        }
    }

    try:
        result = _request_json(url, method="POST", payload=payload)

        candidates = result.get("candidates") or []

        if not candidates:
            prompt_feedback = result.get("promptFeedback", {})
            reason = prompt_feedback.get(
                "blockReason", "Tidak ada jawaban dari model."
            )
            return None, ("EMPTY_RESPONSE: " + str(reason), 502)

        parts = candidates[0].get("content", {}).get("parts", [])

        answer = "".join(
            part.get("text", "")
            for part in parts
            if part.get("text")
        )

        if not answer.strip():
            return None, ("EMPTY_RESPONSE", 502)

        return answer.strip(), None

    except urllib.error.HTTPError as exc:
        try:
            error_data = json.loads(
                exc.read().decode("utf-8")
            ).get("error", {})

            detail = error_data.get("message", "")
            status_text = error_data.get("status", "")

        except Exception:
            detail, status_text = "", ""

        if exc.code == 400:
            return None, ("BAD_REQUEST: " + detail, 400)

        if exc.code in (401, 403):
            return None, ("API_KEY_INVALID: " + detail, exc.code)

        if exc.code == 404:
            return None, ("MODEL_NOT_FOUND: " + detail, 404)

        if exc.code == 429:
            return None, ("RATE_LIMIT: " + detail, 429)

        return None, (
            f"GEMINI_ERROR {exc.code} {status_text}: {detail}",
            502
        )

    except Exception as exc:
        app.logger.warning("Gemini upstream request failed (%s)", type(exc).__name__)
        return None, ("UPSTREAM_ERROR", 502)


def gemini_generate(contents, system_instruction, temperature=0.5):
    if not API_KEY:
        return None, ("API_KEY_MISSING", 503), None

    model = choose_model()

    if not model:
        return None, (
            "MODEL_NOT_FOUND: Tidak ada model yang dikonfigurasi.",
            404
        ), None

    answer, error = _generate_once(
        model,
        contents,
        system_instruction,
        temperature
    )

    return answer, error, model


@app.before_request
def protect_api_from_cross_origin_posts():
    """Reject browser cross-origin POSTs to API endpoints.

    Same-origin requests from localhost and the deployed site continue to work.
    Requests without an Origin header (for example, server-to-server clients)
    retain the existing behavior; JSON/content validation still applies.
    """
    if request.path.startswith("/api/") and request.method == "POST":
        origin = request.headers.get("Origin")
        if origin:
            expected_origin = request.host_url.rstrip("/")
            if origin.rstrip("/") != expected_origin:
                return jsonify({
                    "error": "CROSS_ORIGIN_REQUEST",
                    "message": "Permintaan lintas origin tidak diizinkan."
                }), 403


@app.get("/api/health")
@rate_limit(60)
def health():
    return jsonify({
        "ok": True,
        "configured": bool(API_KEY),
        "message": (
            "API key terisi di server; validitasnya diuji saat mengirim pesan."
            if API_KEY else "GEMINI_API_KEY belum diatur."
        )
    })


@app.get("/api/models")
@rate_limit(2)
def models_endpoint():
    if not API_KEY:
        return jsonify({
            "error": "API_KEY_MISSING",
            "message": friendly_error("API_KEY_MISSING")
        }), 503

    available = list_models(force=False)
    selected = choose_model()

    if not available:
        return jsonify({
            "ok": False,
            "selected": selected,
            "models": [],
            "message": "Daftar model tidak berhasil dibaca."
        }), 502

    return jsonify({
        "ok": True,
        "selected": selected,
        "models": available
    })


@app.post("/api/chat")
@rate_limit(15)
def chat():
    if not request.is_json:
        return jsonify({"error": "JSON_REQUIRED", "message": "Kirim data dengan Content-Type application/json."}), 415
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify({"error": "INVALID_REQUEST", "message": "Format permintaan tidak valid."}), 400

    raw_message = body.get("message")
    if not isinstance(raw_message, str):
        return jsonify({"error": "INVALID_MESSAGE", "message": "Pesan harus berupa teks."}), 400
    message = raw_message.strip()
    history = body.get("history", [])
    if not isinstance(history, list):
        history = []

    if not message:
        return jsonify({
            "error": "EMPTY_MESSAGE",
            "message": "Pesan tidak boleh kosong."
        }), 400

    if len(message) > 2000:
        return jsonify({
            "error": "MESSAGE_TOO_LONG",
            "message": "Pesan terlalu panjang (maksimal 2.000 karakter)."
        }), 400

    contents = []

    if isinstance(history, list):
        for item in history[-10:]:
            if not isinstance(item, dict):
                continue

            incoming_role = item.get("role")
            if incoming_role not in ("user", "assistant", "model"):
                continue
            role = "model" if incoming_role in ("assistant", "model") else "user"
            incoming_content = item.get("content")
            if not isinstance(incoming_content, str):
                continue
            previous = incoming_content.strip()[:1000]

            if previous:
                contents.append({
                    "role": role,
                    "parts": [{"text": previous}]
                })

    contents.append({
        "role": "user",
        "parts": [{"text": message}]
    })

    answer, error, used_model = gemini_generate(
        contents, SYSTEM_CHAT
    )

    if error:
        code, status = error
        app.logger.warning("Gemini chat failed (%s)", code.split(":", 1)[0])

        return jsonify({
            "error": code.split(":", 1)[0],
            "message": friendly_error(code)
        }), status

    return jsonify({
        "answer": answer,
        "model": used_model
    })


@app.post("/api/analyze-hoax")
@rate_limit(8)
def analyze_hoax():
    if not request.is_json:
        return jsonify({"error": "JSON_REQUIRED", "message": "Kirim data dengan Content-Type application/json."}), 415
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify({"error": "INVALID_REQUEST", "message": "Format permintaan tidak valid."}), 400
    raw_text = body.get("text")
    if not isinstance(raw_text, str):
        return jsonify({"error": "INVALID_TEXT", "message": "Teks harus berupa string."}), 400
    text = raw_text.strip()

    if len(text) < 10:
        return jsonify({
            "error": "TEXT_TOO_SHORT",
            "message": "Teks minimal 10 karakter."
        }), 400

    if len(text) > 1500:
        return jsonify({
            "error": "TEXT_TOO_LONG",
            "message": "Teks maksimal 1.500 karakter."
        }), 400

    system = """Kamu membantu edukasi literasi digital. Analisis teks berdasarkan pola bahasa dengan metode R-U-L-E.
Kamu tidak dapat memastikan kebenaran fakta di dunia nyata; jangan menyatakan berita pasti hoaks hanya dari teks.
Balas HANYA JSON valid tanpa markdown dengan format: {"verdict":"mencurigakan|perlu dicek|cenderung aman","score":0 sampai 100,"flags":["tanda bahaya singkat"],"tips":["langkah verifikasi singkat"],"summary":"1-2 kalimat"}. Maksimal 4 flags dan 4 tips."""

    answer, error, used_model = gemini_generate(
        [{"role": "user", "parts": [{"text": text}]}],
        system,
        temperature=0.2
    )

    if error:
        code, status = error
        app.logger.warning("Gemini hoax analysis failed (%s)", code.split(":", 1)[0])

        return jsonify({
            "error": code.split(":", 1)[0],
            "message": friendly_error(code)
        }), status

    try:
        cleaned = answer.strip()

        if cleaned.startswith("```"):
            cleaned = (
                cleaned.removeprefix("```json")
                .removeprefix("```")
                .strip()
            )
            cleaned = cleaned.removesuffix("```").strip()

        result = json.loads(cleaned)

        verdicts = {
            "mencurigakan",
            "perlu dicek",
            "cenderung aman"
        }

        verdict = str(
            result.get("verdict", "perlu dicek")
        ).lower()

        if verdict not in verdicts:
            verdict = "perlu dicek"

        flags = result.get("flags", [])
        tips = result.get("tips", [])

        if not isinstance(flags, list):
            flags = []

        if not isinstance(tips, list):
            tips = []

        result["verdict"] = verdict
        result["score"] = max(
            0, min(100, int(result.get("score", 0)))
        )
        result["flags"] = [
            str(item)[:180] for item in flags[:4]
        ]
        result["tips"] = [
            str(item)[:180] for item in tips[:4]
        ]
        result["summary"] = str(
            result.get("summary", "Analisis pola bahasa selesai.")
        )[:500]
        result["model"] = used_model

        return jsonify(result)

    except (ValueError, TypeError, AttributeError):
        return jsonify({
            "error": "INVALID_AI_JSON",
            "message": "Format jawaban AI tidak terbaca. Coba lagi."
        }), 502


@app.get("/")
@app.get("/index.html")
def index():
    return send_from_directory(BASE_DIR, "index.html")


@app.get("/<path:path>")
def static_files(path):
    # Hanya folder publik assets/ dan pages/ yang boleh disajikan.
    # File root seperti .env, app.py, README, Procfile, dan konfigurasi tidak pernah disajikan.
    parts = Path(path).parts
    if not parts or any(part.startswith(".") for part in parts):
        return jsonify({"error": "Not found"}), 404
    if parts[0] not in {"assets", "pages"}:
        return jsonify({"error": "Not found"}), 404
    allowed_extensions = {".css", ".js", ".html", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".ico", ".woff", ".woff2", ".ttf", ".mp4", ".webm"}
    if Path(path).suffix.lower() not in allowed_extensions:
        return jsonify({"error": "Not found"}), 404
    base = (BASE_DIR / parts[0]).resolve()
    target = (BASE_DIR / path).resolve()
    if not target.is_relative_to(base) or not target.is_file():
        return jsonify({"error": "Not found"}), 404
    # Kirim aset dengan MIME type eksplisit agar browser tidak menolak CSS/JS
    # ketika X-Content-Type-Options: nosniff aktif.
    mime_types = {
        ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".svg": "image/svg+xml",
        ".json": "application/json; charset=utf-8",
        ".woff": "font/woff",
        ".woff2": "font/woff2",
        ".ttf": "font/ttf",
    }
    mimetype = mime_types.get(target.suffix.lower())
    response = send_file(target, mimetype=mimetype, conditional=True)
    if target.suffix.lower() in {".css", ".js"}:
        response.headers["Cache-Control"] = "no-cache"
    return response


@app.errorhandler(413)
def request_too_large(_error):
    return jsonify({"error": "REQUEST_TOO_LARGE", "message": "Ukuran permintaan terlalu besar."}), 413


@app.errorhandler(500)
def internal_server_error(_error):
    return jsonify({"error": "INTERNAL_ERROR", "message": "Terjadi kesalahan internal. Coba lagi nanti."}), 500


@app.after_request
def security_headers(response):
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    response.headers.setdefault("Cross-Origin-Resource-Policy", "same-origin")
    response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
    response.headers.setdefault("X-Permitted-Cross-Domain-Policies", "none")
    response.headers.setdefault("X-DNS-Prefetch-Control", "off")
    if request.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    if request.is_secure:
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    return response


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=int(os.getenv("PORT", "5000")),
        debug=False
    )
