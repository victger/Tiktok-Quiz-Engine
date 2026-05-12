export interface QuizMeta {
  voiceRef: string;
  voiceRefText: string;
  ttsVoice?: string;
  /** Active les sous-titres karaoke (nécessite generate-timestamps.py) */
  subtitles?: boolean;
}

export interface QuizTiming {
  introSeconds: number;
  outroSeconds: number;
  engagementSeconds?: number;
  /** Durée du compte à rebours pour toutes les questions (secondes) */
  displaySeconds: number;
  /** Durée minimale de la phase reveal (secondes) */
  revealSeconds?: number;
  /** Durée minimale de la phase entertainment/transition (secondes) */
  transitionSeconds?: number;
}

export interface QuizIntro {
  audioText: string;
  hookLine1?: string;
  hookLine2?: string;
  hookImpact?: string;
}

export interface QuizOutro {
  audioText: string;
  loopHint?: string;
}

export interface QuizEngagementScene {
  audioText: string;
  title?: string;
  likeLabel?: string;
  likeSubtitle?: string;
  followLabel?: string;
  followSubtitle?: string;
  progressText?: string;
}

export interface QuizTexts {
  nextQuestion?: string;
  correctAnswer?: string;
}

export interface QuizQuestion {
  question: string;
  emoji?: string;
  category?: string;
  answers: string[];
  answerImages?: (string | null)[];
  questionImage?: string | null;
  correctIndex: number;
  questionAudio: string;
  revealAudio: string;
  entertainment: string;
}

export interface QuizData {
  meta: QuizMeta;
  timing: QuizTiming;
  intro: QuizIntro;
  outro: QuizOutro;
  engagementScene?: QuizEngagementScene;
  texts?: QuizTexts;
  questions: QuizQuestion[];
}
