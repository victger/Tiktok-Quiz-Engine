# 🎬 TikTok Quiz Engine

> **Generate professional, fully-animated TikTok quiz videos from a single JSON file — completely free, open-source, and copyright-safe. Can be used to generate money on Tiktok.**

![Format](https://img.shields.io/badge/Format-1080×1920%2060fps-blueviolet)
![Stack](https://img.shields.io/badge/Stack-Remotion%20%2B%20React%20%2B%20TypeScript-blue)
![TTS](https://img.shields.io/badge/TTS-edge--tts%20(free)-green)
![Music](https://img.shields.io/badge/Music-Procedural%20(copyright--free)-orange)
![License](https://img.shields.io/badge/License-MIT-lightgrey)

<p align="center">
  <img src="docs/preview.png" alt="Quiz video preview" width="320" />
</p>

---

## What is this?

**TikTok Quiz Engine** is a fully automated pipeline that turns a structured JSON file into a ready-to-publish TikTok video. It handles everything:

- 🎙️ **Voice-over** — free neural TTS via Microsoft Edge (no API key, no monthly cost)
- 🎵 **Background music** — procedurally generated lofi groove, 100% copyright-free
- ⏱️ **Tension sound** — procedural ticking/riser that syncs exactly to your countdown timer
- 📝 **Karaoke subtitles** — word-by-word highlight synced to the voice via Whisper alignment
- 🤖 **Animated host** — SVG robot character with amplitude-driven mouth, emotion expressions, arm pointing
- 💥 **Reveal effects** — spotlight darkening, shockwave rings, sparkle burst on the correct answer
- 🌀 **Dynamic background** — rotating hypnotic spiral that accelerates during each countdown
- 🃏 **Answer cards** — slide in from alternating sides with staggered spring animations
- 🔢 **Countdown timer** — segmented LED bar + circular arc timer with cannon impact effects
- 📋 **Upcoming queue** — live preview strip showing next questions with answer pills

**One JSON file → one terminal command → broadcast-ready 1080×1920 MP4.**

---

## Why this project makes money

TikTok quiz videos are one of the highest-performing content formats in 2024–2025:

- ✅ **High completion rate** — viewers stay to see the reveal
- ✅ **Massive engagement** — people debate answers in comments, tag friends
- ✅ **Loop mechanic** — "wait, was I right?" drives replays and inflates watch time
- ✅ **Infinite topics** — sports, history, science, movies, geography, celebrities…
- ✅ **No filming, no editing** — a full video is generated and ready in under 10 minutes
- ✅ **Scale freely** — produce dozens of videos per week from simple JSON files

A single channel posting 1–2 quiz videos per day can realistically reach **100K+ followers in 3 months** in a focused niche topic.

**Monetization paths:**
- TikTok Creator Rewards Program (views-based revenue)
- Brand sponsorships (niche quiz channels attract highly targeted audiences)
- Cross-posting to YouTube Shorts + Instagram Reels (triple the reach, zero extra work)
- Merchandise / digital products related to the niche

---

## Feature highlights

| Feature | Detail |
|---|---|
| **Resolution** | 1080 × 1920 px — TikTok, Instagram Reels, YouTube Shorts |
| **Frame rate** | 60 fps |
| **Questions per video** | Unlimited (2–10 recommended for engagement) |
| **Languages** | Any language supported by edge-tts (FR, EN, ES, DE, PT…) |
| **TTS voices** | 300+ free neural voices from Microsoft Edge |
| **Subtitles** | Word-level karaoke via Whisper forced alignment |
| **Music** | Procedural lofi (BPM 95, seamless loop, royalty-free) |
| **Image support** | Question image + per-answer images (any aspect ratio) |
| **Scenes** | Intro · N Questions · Engagement CTA · Outro |
| **Fonts** | Bebas Neue (display) + Poppins (body) via Google Fonts |
| **Render engine** | Remotion (headless Chromium, deterministic, frame-perfect) |

---

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| **Node.js** | 18+ | [nodejs.org](https://nodejs.org) |
| **Python** | 3.10+ | [python.org](https://python.org) |
| **ffmpeg** | any | Must be in `PATH` — [ffmpeg.org](https://ffmpeg.org) |

---

## Installation

```bash
# 1. Clone the repo
git clone https://github.com/your-username/tiktok-quiz-engine
cd tiktok-quiz-engine

# 2. Node dependencies
npm install

# 3. Python dependencies
pip install -r requirements.txt
```

**Python packages installed:**

| Package | Role |
|---|---|
| `edge-tts` | Free neural TTS via Microsoft Edge |
| `stable-whisper` | Word-level timestamp alignment (forced alignment via Whisper) |
| `numpy` | Audio amplitude extraction per frame |
| `soundfile` | Read generated MP3 files |
| `scipy` | DSP filters for procedural music generation |

---

## Quick start — 5 minutes to your first video

### 1. Edit `quiz.json`

```json
{
  "meta": { "ttsVoice": "fr-FR-HenriNeural", "subtitles": true },
  "timing": { "displaySeconds": 5 },
  "questions": [
    {
      "question": "Quelle est la capitale de la France ?",
      "category": "Géographie",
      "answers": ["Paris", "Lyon", "Marseille", "Bordeaux"],
      "correctIndex": 0,
      "questionAudio": "Quelle est la capitale de la France ?",
      "revealAudio": "C'est Paris !",
      "entertainment": "Bien joué !"
    }
  ]
}
```

### 2. Generate audio

```bash
npm run audio
```

Generates everything in one pass: BGM, tension sound, correct answer SFX, TTS voice-over for all segments, Whisper word-level timestamps, amplitude data for the animated host — then writes `public/audio/amplitudes.json`.

The first run takes 10–20 minutes (Whisper alignment is the slow step).
Subsequent runs skip unchanged files — typically under 1 minute if only one segment changed.

### 3. Preview (optional)

```bash
npm run studio       # opens http://localhost:3000 — live preview
```

### 4. Render

```bash
npm run render       # headless render → out/quiz.mp4
```

---

### Advanced audio commands

```bash
npm run audio:force        # force-regenerate all audio files
npm run audio:amplitudes   # recompute amplitudes.json only (no TTS)

# Regenerate specific segments only:
python generate-audio.py --only q1,reveal3,entertainment2
```

---

## `quiz.json` — Complete reference

### `meta`

```jsonc
"meta": {
  "ttsVoice": "fr-FR-HenriNeural",  // Edge TTS voice ID (see list below)
  "subtitles": true                  // Enable karaoke subtitles (requires Whisper)
}
```

**Popular voice IDs:**

| Language | Voice IDs |
|---|---|
| French (France) | `fr-FR-HenriNeural` · `fr-FR-DeniseNeural` |
| English (US) | `en-US-GuyNeural` · `en-US-JennyNeural` |
| English (UK) | `en-GB-RyanNeural` · `en-GB-SoniaNeural` |
| Spanish (Spain) | `es-ES-AlvaroNeural` |
| Spanish (Mexico) | `es-MX-JorgeNeural` |
| German | `de-DE-ConradNeural` |
| Portuguese (Brazil) | `pt-BR-AntonioNeural` |
| Italian | `it-IT-DiegoNeural` |

> Run `edge-tts --list-voices` to browse all 300+ available voices.

---

### `timing`

```jsonc
"timing": {
  "introSeconds":      0,  // Intro scene duration — 0 to skip
  "outroSeconds":      0,  // Outro scene duration — 0 to skip
  "engagementSeconds": 0,  // Like/follow CTA scene duration — 0 to skip
  "displaySeconds":    5,  // Countdown timer duration per question (seconds)
  "revealSeconds":     1,  // Minimum reveal phase duration (auto-extends to audio length)
  "transitionSeconds": 0   // Minimum entertainment/transition phase duration
}
```

> All phases automatically extend to fit their audio — a 3-second reveal voice-over will never be cut short even if `revealSeconds` is set to 1.

---

### `questions[]`

```jsonc
{
  // The question text displayed on the card
  "question": "Qui a marqué le but en or de l'Euro 2000 ?",

  // Optional — shown as a badge in the top-right corner
  "category": "Histoire",

  // Optional — shown in the next-question preview strip
  "emoji": "⚽",

  // Optional — displayed in the question card (any aspect ratio, auto-fitted)
  "questionImage": "public/media/euro_2000.png",

  // 4 answer options (displayed in a 2×2 grid)
  "answers": ["Zinedine Zidane", "David Trezeguet", "Thierry Henry", "Patrick Vieira"],

  // 0-based index of the correct answer
  "correctIndex": 1,

  // Optional — per-answer images (null = text-only for that answer)
  "answerImages": [
    "public/media/zidane.jpg",
    "public/media/trezeguet.jpg",
    "public/media/henry.jpg",
    null
  ],

  // Audio texts read aloud by the TTS voice — support emotion tags
  "questionAudio":  "[cheerful:medium] Tu penses à qui ?",
  "revealAudio":    "[excited:high] David Trezeguet !",
  "entertainment":  "[cheerful:high] Like si tu veux plus de quiz foot !"
}
```

---

### Emotion tags

Emotion tags prefixed to audio text change the host robot's facial expression:

```
[emotion:intensity] Text spoken aloud here
```

| Tag | Host expression |
|---|---|
| `[cheerful:medium]` | Wide eyes, slight smile, relaxed posture |
| `[cheerful:high]` | Very wide eyes, big smile, bright eye glow |
| `[excited:medium]` | Raised eyebrows, open mouth, forward lean |
| `[excited:high]` | Maximum expression, full glow, animated |
| `[curious:medium]` | Tilted head, one eyebrow raised |
| *(no tag)* | Neutral — driven by phase defaults |

> Emotion tags are stripped from the text before TTS synthesis — the voice is never read the tag itself.

---

### `intro` · `outro` · `engagementScene`

Activate by setting the corresponding `*Seconds` value in `timing` to a positive number.

```jsonc
"intro": {
  "audioText":  "[excited:high] Tu crois connaître le foot ?",
  "hookLine1":  "Tu connais",
  "hookLine2":  "le foot ?",
  "hookImpact": "PROUVE-LE !"
},

"outro": {
  "audioText": "[cheerful:high] Abonne-toi pour plus de quiz !",
  "loopHint":  "Recommence depuis le début !"
},

"engagementScene": {
  "audioText":     "",
  "title":         "Tu as aimé ?",
  "likeLabel":     "Like 👍",
  "likeSubtitle":  "Si tu as tout bon",
  "followLabel":   "Abonne-toi 🔔",
  "followSubtitle":"Pour le prochain quiz",
  "progressText":  "Partage à tes amis !"
},

"texts": {
  "nextQuestion":  "Question suivante",  // Shown in the teaser card
  "correctAnswer": "Bonne réponse !"     // Shown in the reveal stamp
}
```

---

## Audio commands

```bash
# Generate everything (TTS + music + subtitles) — skips existing files
npm run audio

# Force-regenerate everything from scratch
npm run audio:force

# Regenerate only specific segments (fast iteration while editing)
python generate-audio.py --only q2,reveal2,entertainment3

# Recalculate amplitudes.json without re-running TTS
npm run audio:amplitudes
```

**Available segment keys:** `intro` · `q1..qN` · `reveal1..N` · `entertainment1..N` · `engagement` · `outro` · `bgm` · `tension`

---

## Project structure

```
tiktok-quiz-engine/
│
├── quiz.json                      ← SINGLE SOURCE OF TRUTH — only file you edit
│
├── src/
│   ├── index.ts                   ← Remotion entry point
│   ├── Root.tsx                   ← Composition registration + Google Fonts loading
│   ├── QuizVideo.tsx              ← Top-level: sequences all scenes + audio tracks
│   ├── QuizScene.tsx              ← Per-question scene (all phases)
│   ├── fonts.ts                   ← Bebas Neue + Poppins font loader
│   │
│   ├── engine/
│   │   ├── timing.ts              ← Computes ALL frame timings from quiz.json
│   │   ├── layout.ts              ← Layout constants + dynamic position store
│   │   ├── emotions.ts            ← Emotion tag parser + expression value modifiers
│   │   └── types.ts               ← TypeScript interfaces for quiz.json schema
│   │
│   ├── components/
│   │   ├── Background.tsx         ← Rotating spiral illusion, phase/color-aware
│   │   ├── Host.tsx               ← SVG robot: mouth animation, emotions, arm pointing
│   │   ├── AnswerOption.tsx       ← Answer card with spring animation + reveal states
│   │   ├── CountdownTimer.tsx     ← Circular arc timer + cannon bullet impacts
│   │   ├── TimerBar.tsx           ← Segmented LED progress bar
│   │   ├── Subtitles.tsx          ← Word-by-word karaoke subtitles
│   │   ├── UpcomingQueueStrip.tsx ← Upcoming questions live preview
│   │   ├── Cannon.tsx             ← Cannon that fires at the timer during countdown
│   │   ├── Particles.tsx          ← Particle system for celebrations
│   │   └── FloatingReactions.tsx  ← Emoji reactions floating up
│   │
│   └── scenes/
│       ├── IntroScene.tsx         ← Hook screen with blurred Q1 background
│       └── EngagementScene.tsx    ← Like / follow / share CTA screen
│
├── generate-audio.py              ← Main audio pipeline (TTS + Whisper + amplitudes)
├── generate-bgm.py                ← Procedural lofi background music (pure Python DSP)
├── generate-tension.py            ← Procedural tension sound: ticking + riser + heartbeat
├── requirements.txt               ← Python dependencies
│
└── public/
    └── audio/
        ├── amplitudes.json        ← Generated: amplitude arrays + word timestamps
        ├── bgm.mp3                ← Generated background music (seamless loop)
        ├── tension.mp3            ← Generated tension sound (matches displaySeconds)
        └── q1.mp3 … qN.mp3       ← Generated TTS voice-overs (gitignored)
```

---

## How the pipeline works

```
quiz.json
    │
    ├─► generate-audio.py
    │       │
    │       ├─ edge-tts          → q1.mp3, reveal1.mp3, entertainment1.mp3 …
    │       ├─ stable-whisper    → word timestamps {word, start_frame, end_frame}
    │       ├─ soundfile+numpy   → per-frame RMS amplitude arrays
    │       ├─ generate-bgm.py   → bgm.mp3       (procedural lofi, seamless loop)
    │       └─ generate-tension  → tension.mp3   (procedural ticking/riser)
    │                │
    │                └─► public/audio/amplitudes.json
    │                        ├ "q1": [0.0, 0.12, 0.34, …]  ← amplitude per frame
    │                        ├ "words": { "q1": [{word, start, end}] }  ← timestamps
    │                        └ "_hashes": { … }  ← Whisper incremental cache
    │
    └─► npx remotion render
            │
            ├─ timing.ts     reads quiz.json + amplitudes.json
            │                computes frame-precise timings for all phases
            │
            ├─ QuizVideo.tsx orchestrates <Sequence> blocks with audio tracks
            │
            └─ QuizScene.tsx per question (all phases in one component)
                    ├─ Background  : spiral angle computed from global frame
                    ├─ Host        : amplitude → mouth open % · emotion → face
                    ├─ AnswerOption × 4 : spring slide-in from alternating sides
                    ├─ CountdownTimer   : circular arc + LED bar + cannon
                    ├─ Subtitles        : word timestamps → karaoke highlight
                    └─ UpcomingQueueStrip : next questions with answer pills

                    → out/quiz.mp4   ✓  ready to upload
```

---

## Customization

### Change countdown duration

```jsonc
"timing": { "displaySeconds": 7 }
```

The tension sound regenerates at the exact matching duration automatically.

### Change language / voice

```jsonc
"meta": { "ttsVoice": "en-US-GuyNeural" }
```

Then: `npm run audio:force`

### Add images to answers

```jsonc
"answerImages": [
  "public/media/option_a.png",
  "public/media/option_b.jpg",
  null,
  null
]
```

Images are displayed with a blurred background fill automatically. Any aspect ratio works.

### Change accent colors

Edit `ACCENT_COLORS` in `src/engine/timing.ts` — one hex color per question, cycling automatically.

```typescript
export const ACCENT_COLORS = [
  "#6366f1",  // indigo
  "#f59e0b",  // amber
  "#14b8a6",  // teal
  "#ec4899",  // pink
  // add more…
];
```

### Enable the intro scene

```jsonc
"timing":  { "introSeconds": 4 },
"intro": {
  "audioText":  "[excited:high] Can you answer all 5?",
  "hookLine1":  "Only 1%",
  "hookLine2":  "get them all",
  "hookImpact": "CAN YOU?"
}
```

---

## Tech stack

| Layer | Technology |
|---|---|
| **Video framework** | [Remotion](https://remotion.dev) 4.0 — React-based programmatic video rendering |
| **UI / Animations** | React 18 + TypeScript + spring physics |
| **Fonts** | Bebas Neue + Poppins via `@remotion/google-fonts` |
| **TTS** | [edge-tts](https://github.com/rany2/edge-tts) — Microsoft Edge neural voices (free, no API key) |
| **Word alignment** | [stable-whisper](https://github.com/jianfch/stable-whisper) — Whisper + forced alignment |
| **Audio DSP** | NumPy + SciPy + SoundFile |
| **Music generation** | Pure Python DSP — no samples, no external libraries |
| **Renderer** | Headless Chromium via Remotion CLI |

---

## Why everything is copyright-free

| Asset | How it's produced | Status |
|---|---|---|
| Voice-over | Generated by edge-tts | Your content |
| Background music | Pure algorithmic synthesis (Python DSP) | No copyright — no samples used |
| Tension sound | Pure algorithmic synthesis | No copyright — no samples used |
| Fonts | Google Fonts (OFL license) | Free for commercial use |
| Host character | SVG drawn in code | Original work |
| All animations | CSS/JS math (spring physics, interpolation) | Original work |
| Your images | Supplied by you | Use public domain / your own |

> **Tip for images:** [Wikimedia Commons](https://commons.wikimedia.org), [Unsplash](https://unsplash.com), and [Pexels](https://pexels.com) offer high-quality images that are free for commercial use.

---

## Contributing

Pull requests are welcome. High-value contributions:

- **True/False scene type** — binary choice variant
- **Image-only question cards** — no text, just a photo to identify
- **Web UI** — browser-based `quiz.json` editor
- **Batch rendering** — script to render multiple JSON files in sequence
- **More host emotions** — scared, surprised, triumphant
- **Alternative backgrounds** — particles, waveform, geometric patterns

---

## License

MIT — free for personal and commercial use.
