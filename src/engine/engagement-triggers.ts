import { getQuestionGlobalStart, getQuestionTiming, NUM_QUESTIONS, INTRO_FRAMES } from "./timing";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const WORD_TIMESTAMPS: Record<string, { word: string; start: number; end: number }[]> =
  require("./word-timestamps.json");

const TRIGGER_MAP: Record<string, string> = {
  like:       "❤️",
  partage:    "📤",
  envoie:     "📤",
  share:      "📤",
  commente:   "💬",
  comment:    "💬",
  abonne:     "🔔",
  "suis-moi": "🔔",
  follow:     "🔔",
  amis:       "👥",
  potes:      "👥",
  score:      "🏆",
};

function normalize(word: string): string {
  return word
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z-]/g, "");
}

export interface EmojiTrigger {
  globalFrame: number;
  emoji: string;
  duration: number;
}

function findTriggersInTrack(trackKey: string, globalStart: number): EmojiTrigger[] {
  const words = WORD_TIMESTAMPS[trackKey];
  if (!words) return [];
  const triggers: EmojiTrigger[] = [];
  for (const w of words) {
    const norm = normalize(w.word);
    for (const [key, emoji] of Object.entries(TRIGGER_MAP)) {
      if (norm === key || norm.startsWith(key)) {
        triggers.push({ globalFrame: globalStart + w.start, emoji, duration: 60 });
        break;
      }
    }
  }
  return triggers;
}

export const EMOJI_TRIGGERS: EmojiTrigger[] = (() => {
  const all: EmojiTrigger[] = [];

  // Intro
  all.push(...findTriggersInTrack("intro", 0));

  // Entertainment tracks
  for (let i = 0; i < NUM_QUESTIONS; i++) {
    const globalStart = getQuestionGlobalStart(i) + getQuestionTiming(i).entertainmentStart;
    all.push(...findTriggersInTrack(`entertainment_${i}`, globalStart));
  }

  return all.sort((a, b) => a.globalFrame - b.globalFrame);
})();
