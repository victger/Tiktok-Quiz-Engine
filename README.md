# Quiz Vidéo — Remotion

Génère des vidéos quiz TikTok (1080×1920, 60fps) avec animations, voix TTS et sous-titres karaoké.

## Prérequis

- **Node.js** 18+
- **Python** 3.10+
- **ffmpeg** dans le PATH

## Installation

```bash
# Dépendances Node
npm install

# Dépendances Python
pip install -r requirements.txt
```

## Utilisation

### 1. Configurer le quiz

Éditer `quiz.json` : questions, réponses, textes audio, timing.

### 2. Générer l'audio

```bash
npm run audio
```

Génère les MP3 via edge-tts, aligne les timestamps mot-par-mot avec Whisper,
et produit `public/audio/amplitudes.json`.

```bash
npm run audio:force   # régénère tout même si les fichiers existent
```

### 3. Générer les sons d'ambiance

```bash
python generate-bgm.py      # musique de fond  → public/audio/bgm.mp3
python generate-tension.py  # son de countdown → public/audio/tension.mp3
```

### 4. Prévisualiser

```bash
npm run studio
```

### 5. Rendre la vidéo

```bash
npm run render   # → out/Quiz.mp4
```

## Structure

```
quiz.json              # source de vérité : contenu du quiz
src/
  engine/              # timing, layout, émotions
  components/          # Host, Background, Subtitles, ...
  scenes/              # IntroScene, EngagementScene
  QuizScene.tsx        # scène par question
  QuizVideo.tsx        # composition principale
public/
  audio/               # MP3 générés + amplitudes.json (gitignore sauf amplitudes.json vide)
  media/               # images des questions (gitignore)
generate-audio.py      # TTS + Whisper
generate-bgm.py        # musique de fond procédurale
generate-tension.py    # son de tension procédural
```
