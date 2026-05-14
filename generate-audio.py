"""
generate-audio.py — Génère tous les fichiers audio du quiz.
  - TTS via edge-tts + timestamps mot-par-mot via stable-whisper
  - Amplitudes par frame (animation bouche Host)
  - BGM et son de tension via les scripts dédiés

Usage:
  python generate-audio.py                         # tout générer (incrémental)
  python generate-audio.py --force                 # tout régénérer
  python generate-audio.py --only q1               # régénérer une clé précise (forcé)
  python generate-audio.py --only q1,reveal2,bgm   # plusieurs clés
  python generate-audio.py --amplitudes-only       # recalculer amplitudes.json sans TTS

Clés disponibles : q1..qN, reveal1..N, entertainment1..N, bgm, tension, intro, outro, engagement, correct
"""

import asyncio
import hashlib
import json
import os
import re
import subprocess
import sys
import time

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

import numpy as np
import soundfile as sf

# ─── Config ───────────────────────────────────────────────────────────────────
SCRIPT_DIR      = os.path.dirname(os.path.abspath(__file__))
AUDIO_DIR       = os.path.join(SCRIPT_DIR, "public", "audio")
QUIZ_JSON       = os.path.join(SCRIPT_DIR, "quiz.json")
AMPLITUDES_JSON = os.path.join(AUDIO_DIR, "amplitudes.json")

os.makedirs(AUDIO_DIR, exist_ok=True)

# ─── Quiz JSON ────────────────────────────────────────────────────────────────
with open(QUIZ_JSON, encoding="utf-8") as f:
    quiz = json.load(f)

meta       = quiz["meta"]
questions  = quiz["questions"]
timing_cfg = quiz.get("timing", {})
VOICE      = meta.get("ttsVoice", "fr-FR-HenriNeural")
FPS_VIDEO  = 60

# ─── Arguments ────────────────────────────────────────────────────────────────
FORCE           = "--force" in sys.argv
AMPLITUDES_ONLY = "--amplitudes-only" in sys.argv

ONLY_KEYS: set[str] = set()
if "--only" in sys.argv:
    idx = sys.argv.index("--only")
    if idx + 1 < len(sys.argv):
        ONLY_KEYS = {k.strip() for k in sys.argv[idx + 1].split(",") if k.strip()}

# Clés de sons d'ambiance (pas de TTS, gérées par scripts séparés)
AMBIENT_KEYS = {"bgm", "tension"}

# Ce qu'on doit faire selon les flags
_SFX_KEYS      = AMBIENT_KEYS | {"correct"}
TTS_REQUESTED  = not AMPLITUDES_ONLY and (not ONLY_KEYS or not ONLY_KEYS.issubset(_SFX_KEYS))
BGM_REQUESTED  = not AMPLITUDES_ONLY and (not ONLY_KEYS or "bgm"     in ONLY_KEYS)
TENS_REQUESTED = not AMPLITUDES_ONLY and (not ONLY_KEYS or "tension" in ONLY_KEYS)
CORR_REQUESTED = not AMPLITUDES_ONLY and (not ONLY_KEYS or "correct" in ONLY_KEYS)
AMP_REQUESTED  = not (bool(ONLY_KEYS) and ONLY_KEYS.issubset(_SFX_KEYS))

# ─── Helpers texte ────────────────────────────────────────────────────────────
def strip_emotion_tags(text: str) -> str:
    return re.sub(r"\[\w+(?::\w+)*\]\s*", "", text).strip()

def _text_hash(text: str) -> str:
    return hashlib.md5(text.encode("utf-8")).hexdigest()[:12]

# ─── Données existantes (amplitudes.json) ─────────────────────────────────────
if os.path.exists(AMPLITUDES_JSON):
    with open(AMPLITUDES_JSON, encoding="utf-8") as f:
        _existing = json.load(f)
    word_timestamps: dict = _existing.get("words", {})
    text_hashes: dict     = _existing.get("_hashes", {})
else:
    word_timestamps = {}
    text_hashes     = {}

# ─── stable-whisper ───────────────────────────────────────────────────────────
_whisper_model = None

def _get_whisper():
    global _whisper_model
    if _whisper_model is None:
        import stable_whisper
        print("  ⏳ Chargement stable-whisper base…", flush=True)
        _whisper_model = stable_whisper.load_model("base")
        print("  ✅ stable-whisper prêt", flush=True)
    return _whisper_model

def get_word_timestamps_whisper(audio_path: str, text_clean: str) -> list[dict]:
    result = _get_whisper().align(audio_path, text_clean, language="fr")
    timings: list[dict] = []
    for seg in result.segments:
        for w in (seg.words or []):
            word = w.word.strip()
            if word:
                timings.append({
                    "word":  word,
                    "start": round(w.start * FPS_VIDEO),
                    "end":   round(w.end   * FPS_VIDEO),
                })
    for i in range(1, len(timings)):
        if timings[i]["start"] <= timings[i - 1]["start"]:
            timings[i]["start"] = timings[i - 1]["start"] + 1
    return timings

# ─── TTS (edge-tts) ───────────────────────────────────────────────────────────
async def _tts_async(text_clean: str, out_mp3: str):
    import edge_tts
    communicate = edge_tts.Communicate(text_clean, VOICE)
    chunks: list[bytes] = []
    async for event in communicate.stream():
        if event["type"] == "audio":
            chunks.append(event["data"])
    with open(out_mp3, "wb") as f:
        for chunk in chunks:
            f.write(chunk)

def generate_segment(text: str, out_mp3: str, ts_key: str | None = None):
    # --only : sauter les clés non ciblées
    if ONLY_KEYS and ts_key not in ONLY_KEYS:
        return

    text_clean = strip_emotion_tags(text)
    force_this = FORCE or bool(ONLY_KEYS)  # --only implique force sur les clés ciblées

    ts_entry  = word_timestamps.get(ts_key) if ts_key else None
    ts_stale  = (ts_key is not None and bool(ts_entry)
                 and text_hashes.get(ts_key) != _text_hash(text_clean))
    ts_missing = ts_key is not None and not ts_entry
    if ts_stale:
        print(f"  ↻  {ts_key}: texte modifié → recalcul timestamps", flush=True)

    if os.path.exists(out_mp3) and not force_this and not ts_missing and not ts_stale:
        print(f"  ✓  {os.path.basename(out_mp3)} (existant)", flush=True)
        return

    if not text_clean:
        print(f"  ⏩ Texte vide : {os.path.basename(out_mp3)}", flush=True)
        return

    # 1. TTS
    if not os.path.exists(out_mp3) or force_this:
        print(f"  🎙 {os.path.basename(out_mp3)}", flush=True)
        for attempt in range(3):
            try:
                asyncio.run(_tts_async(text_clean, out_mp3))
                break
            except Exception as e:
                if attempt < 2:
                    print(f"  ⚠ TTS erreur (tentative {attempt+1}) : {e} — retry…", flush=True)
                    time.sleep(2)
                else:
                    print(f"  ❌ TTS échec : {e}", flush=True)
                    return
    else:
        print(f"  🔄 {os.path.basename(out_mp3)} (timestamps seuls)", flush=True)

    # 2. Timestamps Whisper
    if ts_key is not None:
        try:
            timings = get_word_timestamps_whisper(out_mp3, text_clean)
            word_timestamps[ts_key] = timings
            text_hashes[ts_key]     = _text_hash(text_clean)
            print(f"  ✅ {os.path.basename(out_mp3)}  ({len(timings)} mots)", flush=True)
        except Exception as e:
            print(f"  ⚠ Whisper erreur {ts_key} : {e}", flush=True)
            word_timestamps[ts_key] = []
    else:
        print(f"  ✅ {os.path.basename(out_mp3)}", flush=True)

# ─── Sons d'ambiance ──────────────────────────────────────────────────────────
def run_ambient(script: str, out_mp3: str):
    if os.path.exists(out_mp3) and not FORCE and not ONLY_KEYS:
        print(f"  ✓  {os.path.basename(out_mp3)} (existant)", flush=True)
        return
    subprocess.run([sys.executable, os.path.join(SCRIPT_DIR, script)], check=False)


def _generate_correct_sfx(out_mp3: str):
    if os.path.exists(out_mp3) and not FORCE and not ONLY_KEYS:
        print(f"  ✓  correct.mp3 (existant)", flush=True)
        return
    import numpy as np
    import tempfile
    import scipy.io.wavfile as wf

    SR, DUR = 44100, 0.55
    t       = np.linspace(0, DUR, int(SR * DUR), endpoint=False)
    freqs   = [523.25, 659.25, 783.99]  # C5, E5, G5 — accord Do majeur
    wave    = sum(np.sin(2 * np.pi * f * t) for f in freqs) / len(freqs)

    # Enveloppe ADSR
    env = np.ones_like(t)
    A, D, S, R = 0.01, 0.05, 0.6, 0.15
    att = int(A * SR); dec = int(D * SR); rel = int(R * SR)
    env[:att]           = np.linspace(0, 1, att)
    env[att:att + dec]  = np.linspace(1, S, dec)
    env[-rel:]          = np.linspace(S, 0, rel)

    pcm = (wave * env * 0.7 * 32767).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        tmp_wav = tf.name
    try:
        wf.write(tmp_wav, SR, pcm)
        subprocess.run(["ffmpeg", "-y", "-i", tmp_wav, out_mp3], capture_output=True, check=True)
        print(f"  ✅ correct.mp3", flush=True)
    except Exception as e:
        print(f"  ❌ Erreur correct.mp3 : {e}", flush=True)
    finally:
        if os.path.exists(tmp_wav):
            os.unlink(tmp_wav)

# ─── Exécution ────────────────────────────────────────────────────────────────

if BGM_REQUESTED:
    print("\n── BGM ──────────────────────────────────────────────────────", flush=True)
    run_ambient("generate-bgm.py", os.path.join(AUDIO_DIR, "bgm.mp3"))

if TENS_REQUESTED:
    print("\n── Tension ──────────────────────────────────────────────────", flush=True)
    run_ambient("generate-tension.py", os.path.join(AUDIO_DIR, "tension.mp3"))

if CORR_REQUESTED:
    print("\n── Correct SFX ──────────────────────────────────────────────", flush=True)
    _generate_correct_sfx(os.path.join(AUDIO_DIR, "correct.mp3"))

if TTS_REQUESTED:
    print(f"\n── TTS + Whisper  (voix : {VOICE}) ──────────────────────────", flush=True)

    if (timing_cfg.get("introSeconds") or 0) > 0:
        generate_segment(
            quiz.get("intro", {}).get("audioText", ""),
            os.path.join(AUDIO_DIR, "intro.mp3"), "intro",
        )

    for qi, q in enumerate(questions):
        n = qi + 1
        print(f"\n  ── Q{n}/{len(questions)} ───────────────────────────────────", flush=True)
        generate_segment(q.get("questionAudio",  ""), os.path.join(AUDIO_DIR, f"q{n}.mp3"),             f"q{n}")
        generate_segment(q.get("revealAudio",    ""), os.path.join(AUDIO_DIR, f"reveal{n}.mp3"),        f"reveal{n}")
        generate_segment(q.get("entertainment",  ""), os.path.join(AUDIO_DIR, f"entertainment{n}.mp3"), f"entertainment{n}")

    if (timing_cfg.get("engagementSeconds") or 0) > 0:
        generate_segment(
            quiz.get("engagementScene", {}).get("audioText", ""),
            os.path.join(AUDIO_DIR, "engagement.mp3"), "engagement",
        )

    if (timing_cfg.get("outroSeconds") or 0) > 0:
        generate_segment(
            quiz.get("outro", {}).get("audioText", ""),
            os.path.join(AUDIO_DIR, "outro.mp3"), "outro",
        )

# ─── Amplitudes + sauvegarde amplitudes.json ─────────────────────────────────
if AMP_REQUESTED:
    print("\n── Amplitudes ───────────────────────────────────────────────", flush=True)

    AMP_KEYS = (
        (["intro"] if (timing_cfg.get("introSeconds") or 0) > 0 else []) +
        [f"q{i+1}"             for i in range(len(questions))] +
        [f"reveal{i+1}"        for i in range(len(questions))] +
        [f"entertainment{i+1}" for i in range(len(questions))] +
        (["engagement"] if (timing_cfg.get("engagementSeconds") or 0) > 0 else []) +
        (["outro"]      if (timing_cfg.get("outroSeconds")      or 0) > 0 else [])
    )

    amplitudes: dict = {}
    for key in AMP_KEYS:
        mp3_path = os.path.join(AUDIO_DIR, f"{key}.mp3")
        if not os.path.exists(mp3_path):
            print(f"  ⚠ Manquant : {key}.mp3", flush=True)
            continue
        try:
            audio_data, sr = sf.read(mp3_path, dtype="float32", always_2d=True)
            mono     = audio_data.mean(axis=1)
            spf      = sr / FPS_VIDEO
            n_frames = int(len(mono) / spf)
            amps     = [
                round(min(1.0, float(np.sqrt(np.mean(mono[int(fi*spf):int((fi+1)*spf)]**2))) * 8), 3)
                for fi in range(n_frames)
            ]
            amplitudes[key] = amps
            print(f"  ✅ {key}: {n_frames} frames", flush=True)
        except Exception as e:
            print(f"  ⚠ Erreur {key}: {e}", flush=True)

    amplitudes["words"]   = word_timestamps
    amplitudes["_hashes"] = text_hashes

    with open(AMPLITUDES_JSON, "w", encoding="utf-8") as f:
        json.dump(amplitudes, f, separators=(",", ":"), ensure_ascii=False)

    n_tracks = len(amplitudes) - 2
    print(f"\n  ✅ amplitudes.json : {n_tracks} pistes", flush=True)

print("\n🎉 Génération audio terminée !", flush=True)
