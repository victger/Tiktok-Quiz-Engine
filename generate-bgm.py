"""
Generateur de musique de fond CHALEUREUSE pour le quiz.
Style : lofi-quiz groovy, chaleureux, boucle SANS COUPURE.
  - Rhodes/piano chaud avec accords lumineux
  - Bassline bouncy
  - Beat lofi doux (kick + snare feutre)
  - Melodie pentatonique joyeuse
  - Pad constant pour eviter les trous
  - Crossfade circulaire pour loop parfaite
Sortie : public/audio/bgm.mp3
"""

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
import subprocess, os, tempfile

SR = 44100
BPM = 95
BEAT = 60.0 / BPM
BAR = BEAT * 4
N_BARS = 16  # plus long pour plus de variete
DURATION = BAR * N_BARS
N = int(SR * DURATION)

def note_freq(name):
    notes = {'C':0,'Db':1,'D':2,'Eb':3,'E':4,'F':5,'Gb':6,'G':7,'Ab':8,'A':9,'Bb':10,'B':11}
    octave = int(name[-1])
    midi = 12 * (octave + 1) + notes[name[:-1]]
    return 440.0 * 2**((midi - 69) / 12.0)

def lowpass(sig, cutoff, sr=SR, order=4):
    b, a = butter(order, cutoff / (sr / 2), btype='low')
    return lfilter(b, a, sig)

def highpass(sig, cutoff, sr=SR, order=2):
    b, a = butter(order, cutoff / (sr / 2), btype='high')
    return lfilter(b, a, sig)

def rhodes_note(freq, dur, sr=SR):
    """Son type Rhodes chaleureux"""
    n = int(sr * dur)
    tt = np.linspace(0, dur, n, endpoint=False)
    sig = np.sin(2 * np.pi * freq * tt)
    sig += 0.45 * np.sin(2 * np.pi * freq * 2 * tt + 0.3)
    sig += 0.15 * np.sin(2 * np.pi * freq * 3 * tt)
    # Enveloppe
    attack = int(sr * 0.008)
    decay = int(sr * 0.15)
    env = np.ones(n)
    env[:attack] = np.linspace(0, 1, attack)
    if attack + decay < n:
        env[attack:attack+decay] = np.linspace(1, 0.55, decay)
        env[attack+decay:] = 0.55 * np.exp(-np.linspace(0, 3, n - attack - decay))
    # Tremolo Rhodes
    tremolo = 1 + 0.06 * np.sin(2 * np.pi * 5.2 * tt)
    sig *= env * tremolo
    return sig

def pluck_note(freq, dur, sr=SR):
    """Bass pluckee groovy"""
    n = int(sr * dur)
    tt = np.linspace(0, dur, n, endpoint=False)
    sig = np.sin(2 * np.pi * freq * tt)
    sig += 0.5 * np.sin(2 * np.pi * freq * 2 * tt)
    sig += 0.25 * np.sin(2 * np.pi * freq * 0.5 * tt)  # sub
    env = np.exp(-tt * 4.5)
    sig *= env
    return sig

def add_at(target, sig, pos_sec):
    start = int(pos_sec * SR)
    end = min(start + len(sig), len(target))
    if start < 0: return
    target[start:end] += sig[:end-start]

mix = np.zeros(N)

# ========== 1. PAD CONTINU (jamais de silence) ==========
pad = np.zeros(N)
pad_chords = [
    ['C3', 'E3', 'G3'],   # C
    ['F3', 'A3', 'C4'],   # F
    ['G3', 'B3', 'D4'],   # G
    ['A3', 'C4', 'E4'],   # Am
]
for bar in range(N_BARS):
    chord = pad_chords[bar % len(pad_chords)]
    bar_start = bar * BAR
    for note_name in chord:
        freq = note_freq(note_name)
        dur = BAR + 0.3  # overlap leger entre mesures
        n_s = int(SR * dur)
        if n_s <= 0: continue
        tt = np.linspace(0, dur, n_s, endpoint=False)
        sig = np.sin(2 * np.pi * freq * tt)
        sig += 0.3 * np.sin(2 * np.pi * freq * 2 * tt)
        fade = int(SR * 0.4)
        if fade < n_s // 2:
            sig[:fade] *= np.linspace(0, 1, fade)
            sig[-fade:] *= np.linspace(1, 0, fade)
        sig *= 0.06
        add_at(pad, sig, bar_start)

pad = lowpass(pad, 1500)
mix += pad

# ========== 2. ACCORDS RHODES CHALEUREUX ==========
chord_prog = [
    ['F3', 'A3', 'C4', 'E4'],   # Fmaj7
    ['G3', 'B3', 'D4', 'F4'],   # G7
    ['A3', 'C4', 'E4', 'G4'],   # Am7
    ['C3', 'E3', 'G3', 'B3'],   # Cmaj7
]

rhodes = np.zeros(N)
for bar in range(N_BARS):
    chord = chord_prog[bar % len(chord_prog)]
    bar_start = bar * BAR

    for note_name in chord:
        freq = note_freq(note_name)
        note_sig = rhodes_note(freq, BEAT * 2.5) * 0.20
        add_at(rhodes, note_sig, bar_start)

    for j, note_name in enumerate(chord):
        freq = note_freq(note_name)
        if bar % 2 == 0:
            beat_off = BEAT * (1 + j * 0.5)
        else:
            beat_off = BEAT * (1.5 + j * 0.5)
        if beat_off < BAR - BEAT * 0.5:
            note_sig = rhodes_note(freq, BEAT * 1.0) * 0.12
            add_at(rhodes, note_sig, bar_start + beat_off)

rhodes = lowpass(rhodes, 4500)
mix += rhodes

# ========== 3. BASSLINE GROOVY ==========
bass_patterns = [
    [('F2', 0), ('F2', 1.5), ('A2', 2), ('G2', 3), ('A2', 3.5)],
    [('G2', 0), ('G2', 1.5), ('B2', 2), ('A2', 3), ('B2', 3.5)],
    [('A2', 0), ('A2', 1.5), ('C3', 2), ('B2', 3)],
    [('C3', 0), ('C3', 1.5), ('E3', 2), ('D3', 3), ('E3', 3.5)],
]
bass_patterns_alt = [
    [('F2', 0), ('A2', 1), ('F2', 2), ('C3', 2.5), ('A2', 3)],
    [('G2', 0), ('B2', 1), ('G2', 2), ('D3', 2.5), ('B2', 3)],
    [('A2', 0), ('C3', 1), ('A2', 2), ('E3', 2.5), ('C3', 3)],
    [('C3', 0), ('E3', 1), ('C3', 2), ('G3', 2.5), ('E3', 3)],
]

bass = np.zeros(N)
for bar in range(N_BARS):
    patterns = bass_patterns if (bar // 4) % 2 == 0 else bass_patterns_alt
    pattern = patterns[bar % len(patterns)]
    bar_start = bar * BAR
    for note_name, beat_pos in pattern:
        freq = note_freq(note_name)
        note_sig = pluck_note(freq, BEAT * 0.7) * 0.28
        add_at(bass, note_sig, bar_start + beat_pos * BEAT)

bass = lowpass(bass, 700)
mix += bass

# ========== 4. DRUMS LOFI ==========
drums = np.zeros(N)

def soft_kick(sr=SR):
    dur = 0.12
    n = int(sr * dur)
    tt = np.linspace(0, dur, n, endpoint=False)
    freq = 150 * np.exp(-tt * 30) + 50
    sig = np.sin(2 * np.pi * np.cumsum(freq) / sr)
    sig *= np.exp(-tt * 22)
    return sig * 0.38

def soft_snare(sr=SR):
    dur = 0.1
    n = int(sr * dur)
    tt = np.linspace(0, dur, n, endpoint=False)
    noise = np.random.randn(n)
    noise = lowpass(noise, 5000)
    tone = np.sin(2 * np.pi * 200 * tt)
    sig = (noise * 0.5 + tone * 0.5) * np.exp(-tt * 28)
    return sig * 0.14

def hihat(sr=SR, open_hat=False):
    dur = 0.06 if open_hat else 0.03
    n = int(sr * dur)
    tt = np.linspace(0, dur, n, endpoint=False)
    sig = np.random.randn(n)
    sig = highpass(sig, 7000)
    decay = 30 if open_hat else 80
    sig *= np.exp(-tt * decay)
    return sig * (0.10 if open_hat else 0.07)

np.random.seed(42)
kick_sig = soft_kick()
snare_sig = soft_snare()
hh_sig = hihat()
oh_sig = hihat(open_hat=True)

for bar in range(N_BARS):
    bar_start = bar * BAR
    for beat in range(4):
        beat_time = bar_start + beat * BEAT
        if beat in [0, 2]:
            add_at(drums, kick_sig, beat_time)
        if beat in [1, 3]:
            add_at(drums, snare_sig, beat_time)
        add_at(drums, hh_sig, beat_time)
        add_at(drums, hh_sig * 0.5, beat_time + BEAT * 0.5)
        if beat == 3 and bar % 4 == 3:
            add_at(drums, oh_sig, beat_time + BEAT * 0.75)
    if bar % 2 == 1:
        add_at(drums, snare_sig * 0.4, bar_start + BEAT * 2.75)

mix += drums

# ========== 5. MELODIE PENTATONIQUE ==========
phrases = [
    ['C5', 'D5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5'],
    ['E5', 'G5', 'A5', 'C6', 'A5', 'G5', 'E5', 'C5'],
    ['G5', 'E5', 'D5', 'C5', 'D5', 'E5', 'G5', 'A5'],
    ['A5', 'G5', 'E5', 'D5', 'C5', 'D5', 'E5', 'G5'],
]

melody = np.zeros(N)
for phrase_i in range(N_BARS // 2):
    phrase = phrases[phrase_i % len(phrases)]
    phrase_start = phrase_i * 2 * BAR
    for i, note_name in enumerate(phrase):
        freq = note_freq(note_name)
        note_time = phrase_start + BAR + i * BEAT * 0.5
        dur = BEAT * 0.45
        n_s = int(SR * dur)
        tt = np.linspace(0, dur, n_s, endpoint=False)
        sig = np.sin(2 * np.pi * freq * tt) * 0.7
        sig += np.sin(2 * np.pi * freq * 4 * tt) * 0.12
        sig += np.sin(2 * np.pi * freq * 2.01 * tt) * 0.08
        env = np.exp(-tt * 7)
        sig *= env * 0.09
        add_at(melody, sig, note_time)

melody = lowpass(melody, 7000)
mix += melody

# ========== 6. SHAKER CONTINU ==========
shaker = np.zeros(N)
for bar in range(N_BARS):
    bar_start = bar * BAR
    for eighth in range(8):
        t_pos = bar_start + eighth * BEAT * 0.5
        dur = 0.02
        n_s = int(SR * dur)
        sig = np.random.randn(n_s) * 0.015
        sig = highpass(sig, 9000)
        tt = np.linspace(0, dur, n_s, endpoint=False)
        sig *= np.exp(-tt * 100)
        vol = 1.0 if eighth % 2 == 0 else 0.5
        add_at(shaker, sig * vol, t_pos)

mix += shaker

# ========== CROSSFADE CIRCULAIRE (loop sans coupure) ==========
crossfade_dur = int(SR * 1.5)
tail = mix[-crossfade_dur:].copy()
head = mix[:crossfade_dur].copy()
fade_out = np.linspace(1, 0, crossfade_dur)
fade_in = np.linspace(0, 1, crossfade_dur)
mix[-crossfade_dur:] = tail * fade_out + head * fade_in
mix[:crossfade_dur] = mix[-crossfade_dur:]

# ========== NORMALISATION ==========
peak = np.max(np.abs(mix))
if peak > 0:
    mix = mix / peak * 0.90

mix_int16 = np.int16(mix * 32767)

tmp_wav = os.path.join(tempfile.gettempdir(), "bgm_raw.wav")
out_mp3 = os.path.join(os.path.dirname(__file__), "public", "audio", "bgm.mp3")

wavfile.write(tmp_wav, SR, mix_int16)

subprocess.run([
    "ffmpeg", "-y", "-i", tmp_wav,
    "-af", ",".join([
        "equalizer=f=200:t=q:w=1.5:g=2.5",
        "equalizer=f=800:t=q:w=2:g=-1",
        "equalizer=f=4500:t=q:w=1.5:g=1.5",
        "acompressor=threshold=-18dB:ratio=2.5:attack=30:release=150",
        "alimiter=limit=0.92",
    ]),
    "-b:a", "192k",
    out_mp3,
], check=True)

os.remove(tmp_wav)
print(f"BGM generee : {out_mp3}")
print(f"Duree : {DURATION:.1f}s ({BPM} BPM, {N_BARS} mesures) — loopable dans Remotion")
