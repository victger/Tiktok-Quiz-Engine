import quizData from "../../quiz.json";
import amplitudeData from "../../public/audio/amplitudes.json";
import { QuizQuestion } from "./types";

export const FPS = 60;
export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;

// Fixed phase durations (frames)
export const QUESTION_APPEAR_FRAMES = 20;  // question card slides in
export const ANSWERS_APPEAR_FRAMES = 180;  // 3s — answers appear one by one

function secToFrames(s: number) { return Math.round(s * FPS); }

const TIMING = quizData.timing;
export const INTRO_FRAMES = secToFrames(TIMING.introSeconds ?? 0);
export const OUTRO_FRAMES = secToFrames(TIMING.outroSeconds ?? 0);
export const ENGAGEMENT_FRAMES = secToFrames(TIMING.engagementSeconds ?? 0);
export const REVEAL_MIN_FRAMES = secToFrames(TIMING.revealSeconds ?? 1.5);
export const ENTERTAINMENT_MIN_FRAMES = secToFrames(TIMING.transitionSeconds ?? 1.5);

type AmplitudeMap = Record<string, number[]>;
const AMP = amplitudeData as unknown as AmplitudeMap;

function ampFrames(key: string): number {
  return AMP[key]?.length ?? 0;
}

export interface QuestionTiming {
  qi: number;
  immediateMode: boolean;
  // Phase start frames (relative to scene start = 0)
  questionAppearStart: number;   // always 0
  answersAppearStart: number;
  countdownStart: number;
  revealStart: number;
  entertainmentStart: number;
  // Durations
  countdownFrames: number;
  revealFrames: number;
  entertainmentFrames: number;
  // Audio frames from amplitudes.json
  qAudioFrames: number;
  revealAudioFrames: number;
  entertainmentAudioFrames: number;
  totalFrames: number;
}

export function getQuestionTiming(qi: number): QuestionTiming {
  const q = quizData.questions[qi] as QuizQuestion;
  const immediateMode = true;

  const qKey = `q${qi + 1}`;
  const revealKey = `reveal${qi + 1}`;
  const entKey = `entertainment${qi + 1}`;

  const qAudioFrames = ampFrames(qKey);
  const revealAudioFrames = ampFrames(revealKey);
  const entertainmentAudioFrames = ampFrames(entKey);

  const countdownFrames = secToFrames(TIMING.displaySeconds);
  const revealFrames = Math.max(revealAudioFrames, REVEAL_MIN_FRAMES);
  const entertainmentFrames = ENTERTAINMENT_MIN_FRAMES;

  if (immediateMode) {
    const countdownStart = 0;
    const revealStart = countdownFrames;
    const entertainmentStart = revealStart + revealFrames;
    return {
      qi, immediateMode: true,
      questionAppearStart: 0,
      answersAppearStart: 0,
      countdownStart,
      revealStart,
      entertainmentStart,
      countdownFrames,
      revealFrames,
      entertainmentFrames,
      qAudioFrames,
      revealAudioFrames,
      entertainmentAudioFrames,
      totalFrames: entertainmentStart + entertainmentFrames,
    };
  }

  const countdownStart = QUESTION_APPEAR_FRAMES + ANSWERS_APPEAR_FRAMES; // 200
  const revealStart = countdownStart + countdownFrames;
  const entertainmentStart = revealStart + revealFrames;

  return {
    qi, immediateMode: false,
    questionAppearStart: 0,
    answersAppearStart: QUESTION_APPEAR_FRAMES,
    countdownStart,
    revealStart,
    entertainmentStart,
    countdownFrames,
    revealFrames,
    entertainmentFrames,
    qAudioFrames,
    revealAudioFrames,
    entertainmentAudioFrames,
    totalFrames: entertainmentStart + entertainmentFrames,
  };
}

export function getQuestionGlobalStart(qi: number): number {
  let offset = INTRO_FRAMES;
  for (let i = 0; i < qi; i++) {
    offset += getQuestionTiming(i).totalFrames;
  }
  return offset;
}

export function getTotalDurationFrames(): number {
  let total = INTRO_FRAMES;
  for (let i = 0; i < quizData.questions.length; i++) {
    total += getQuestionTiming(i).totalFrames;
  }
  if (ENGAGEMENT_FRAMES > 0) total += ENGAGEMENT_FRAMES;
  total += OUTRO_FRAMES;
  return total;
}

export function getAmplitude(key: string, frame: number): number {
  const arr = AMP[key];
  if (!arr || frame < 0 || frame >= arr.length) return 0;
  return arr[frame];
}

export const NUM_QUESTIONS = quizData.questions.length;

export function getQuestion(qi: number): QuizQuestion {
  return quizData.questions[qi] as QuizQuestion;
}

// Accent colour palette — one per question
export const ACCENT_COLORS = [
  "#6366f1", // indigo
  "#f59e0b", // amber
  "#14b8a6", // teal
  "#ec4899", // pink
  "#22c55e", // green
  "#3b82f6", // blue
  "#a855f7", // purple
  "#f97316", // orange
];

export function getAccentColor(qi: number): string {
  return ACCENT_COLORS[qi % ACCENT_COLORS.length];
}
