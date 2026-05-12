"""
Son de tension AUDIBLE pour le timer du quiz.
  - Ticking qui accelere (wood clock)
  - Tone montant (riser)
  - Sub-bass pulsant
  - Pad mineur sombre
  - Heartbeat sourd
DURATION = displaySeconds depuis quiz.json (match exacte du countdown).
Sortie : public/audio/tension.mp3
"""

import json, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
import subprocess, os, tempfile

SR = 44100

with open(os.path.join(os.path.dirname(__file__), "quiz.json"), encoding="utf-8") as f:
    _quiz = json.load(f)
DURATION = float(_quiz["timing"]["displaySeconds"])
print(f"Countdown : {DURATION}s — génération tension.mp3 sur cette durée")
N = int(SR * DURATION)
t = np.linspace(0, DURATION, N, endpoint=False)
progress = t / DURATION  # 0 -> 1

def lowpass(sig, cutoff, sr=SR, order=4):
    b, a = butter(order, cutoff / (sr / 2), btype='low')
    return lfilter(b, a, sig)

def add_at(target, sig, pos_sec):
    start = int(pos_sec * SR)
    end = min(start + len(sig), len(target))
    if start < 0 or start >= len(target): return
    target[start:end] += sig[:end-start]

mix = np.zeros(N)

# ========== 1. TICKING ACCELERANT (audible, type horloge) ==========
ticking = np.zeros(N)

def clock_tick(sr=SR, high=False):
    """Tick d'horloge en bois — audible mais pas metallique"""
    dur = 0.04
    n = int(sr * dur)
    tt = np.linspace(0, dur, n, endpoint=False)
    freq = 1400 if high else 900
    sig = np.sin(2 * np.pi * freq * tt) * 0.7
    sig += np.sin(2 * np.pi * freq * 1.5 * tt) * 0.2
    noise = np.random.randn(n) * 0.3
    noise = lowpass(noise, 3500)
    sig = (sig + noise) * np.exp(-tt * 80)
    return sig

np.random.seed(42)
tick_lo = clock_tick(high=False)
tick_hi = clock_tick(high=True)

pos = 0.0
tick_i = 0
while pos < DURATION:
    p = pos / DURATION
    rate = 1.5 + p * p * 6.5  # accelere de 1.5 ticks/s a 8 ticks/s
    interval = 1.0 / rate
    vol = 0.15 + p * 0.35
    sig = tick_lo if tick_i % 2 == 0 else tick_hi
    add_at(ticking, sig * vol, pos)
    pos += interval
    tick_i += 1

mix += ticking

# ========== 2. RISERING — tone qui monte (tension classique) ==========
start_f = 200
end_f = 800
freq_curve = np.exp(np.linspace(np.log(start_f), np.log(end_f), N))
phase = np.cumsum(freq_curve) / SR * 2 * np.pi
riser = np.sin(phase)
riser += 0.25 * np.sin(phase * 2)
riser *= 0.02 + progress ** 1.5 * 0.18
riser = lowpass(riser, 2000)
mix += riser

# ========== 3. SUB-BASS PULSANT (pression) ==========
pulse_freq = 45
pulse_rate = 1.5 + progress * 3
pulse_phase = np.cumsum(pulse_rate) / SR * 2 * np.pi
sub = np.sin(2 * np.pi * pulse_freq * t)
sub += 0.35 * np.sin(2 * np.pi * pulse_freq * 2 * t)
pulse_env = 0.5 + 0.5 * np.sin(pulse_phase)
sub *= pulse_env
sub *= 0.06 + progress * 0.18
sub = lowpass(sub, 200)
mix += sub

# ========== 4. PAD MINEUR SOMBRE ==========
pad = np.zeros(N)
# Am diminished = sombre
pad_freqs = [110, 130.81, 155.56]  # A2, C3, Eb3
for freq in pad_freqs:
    sig = np.sin(2 * np.pi * freq * t)
    sig += 0.2 * np.sin(2 * np.pi * freq * 2 * t)
    sig *= 0.03 + progress * 0.06
    pad += sig

pad = lowpass(pad, 800)
mix += pad

# ========== 5. HEARTBEAT SOURD ==========
heartbeat = np.zeros(N)

def heart_thump(sr=SR):
    dur = 0.2
    n = int(sr * dur)
    tt = np.linspace(0, dur, n, endpoint=False)
    freq = 55 * np.exp(-tt * 10) + 30
    sig = np.sin(2 * np.pi * np.cumsum(freq) / sr)
    sig *= np.exp(-tt * 15)
    return sig

thump = heart_thump()
pos = 0.0
while pos < DURATION:
    p = pos / DURATION
    bpm = 60 + p * 80  # 60 -> 140 BPM
    vol = 0.06 + p * 0.14
    add_at(heartbeat, thump * vol, pos)
    pos += 60.0 / bpm

heartbeat = lowpass(heartbeat, 250)
mix += heartbeat

# ========== FINALISATION ==========
fade_in = int(SR * 0.3)
mix[:fade_in] *= np.linspace(0, 1, fade_in)

peak = np.max(np.abs(mix))
if peak > 0:
    mix = mix / peak * 0.90

mix_int16 = np.int16(mix * 32767)

tmp_wav = os.path.join(tempfile.gettempdir(), "tension_raw.wav")
out_mp3 = os.path.join(os.path.dirname(__file__), "public", "audio", "tension.mp3")

wavfile.write(tmp_wav, SR, mix_int16)

subprocess.run([
    "ffmpeg", "-y", "-i", tmp_wav,
    "-af", ",".join([
        "equalizer=f=100:t=q:w=1:g=2",
        "equalizer=f=400:t=q:w=1.5:g=1",
        "equalizer=f=1200:t=q:w=1.5:g=1",
        "equalizer=f=5000:t=q:w=2:g=-4",
        "acompressor=threshold=-16dB:ratio=3:attack=20:release=100",
        "alimiter=limit=0.92",
    ]),
    "-b:a", "192k",
    out_mp3,
], check=True)

os.remove(tmp_wav)
print(f"Tension generee : {out_mp3}")
print(f"Duree : {DURATION}s — ticks + riser + sub + pad + heartbeat")
