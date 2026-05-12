// Shared layout constants and dynamic position store

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;

// Answer card dimensions (horizontal 2×2 grid)
export const ANSWER_COL_W = 490;  // each cell width (~half of 1080 minus gaps)
export const ANSWER_ROW_H = 180;  // each cell height
export const ANSWER_GAP = 22;
export const ANSWERS_PADDING_X = 44;

// Estimated Y positions (used as fallback before DOM measurement)
export const HEADER_H = 80;
export const QUESTION_CARD_H = 220;
export const TIMER_BAR_H = 24;

// Host REST position — beside the question title, top-right quadrant
export const HOST_REST_X = 800;
export const HOST_REST_Y = 110;

// Store for dynamically measured answer top positions (set by QuizScene)
let _answerTops: number[] = [];

export function storeAnswerTops(tops: number[]): void {
  _answerTops = tops;
}

export function getAnswerTops(): number[] {
  return _answerTops;
}

/** Estimate answer tops from layout constants (fallback) */
export function estimateAnswerTops(paddingTop: number): number[] {
  const baseY = paddingTop + HEADER_H + QUESTION_CARD_H + 36;
  return [
    baseY,
    baseY,
    baseY + ANSWER_ROW_H + ANSWER_GAP,
    baseY + ANSWER_ROW_H + ANSWER_GAP,
  ];
}
