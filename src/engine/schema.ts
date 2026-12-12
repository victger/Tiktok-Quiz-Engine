import { z } from "zod";

// Schéma du quiz : Remotion Studio en génère le formulaire d'édition.

const questionSchema = z.object({
  question: z.string(),
  category: z.string().optional(),
  emoji: z.string().optional(),
  /** Chemin dans public/, ex. "media/photo.png" */
  questionImage: z.string().nullable().optional(),
  answers: z.array(z.string()).length(4),
  /** 0 = A, 1 = B, 2 = C, 3 = D */
  correctIndex: z.number().int().min(0).max(3),
  answerImages: z.array(z.string().nullable()).length(4).optional(),
  questionAudio: z.string(),
  revealAudio: z.string(),
  entertainment: z.string(),
});

export const quizSchema = z.object({
  questions: z.array(questionSchema).min(1),
  meta: z.object({
    ttsVoice: z.string().optional(),
    subtitles: z.boolean().optional(),
  }),
  timing: z.object({
    introSeconds: z.number().min(0),
    outroSeconds: z.number().min(0),
    engagementSeconds: z.number().min(0).optional(),
    displaySeconds: z.number().min(1),
    revealSeconds: z.number().min(0).optional(),
    transitionSeconds: z.number().min(0).optional(),
  }),
  intro: z.object({
    audioText: z.string(),
    hookLine1: z.string().optional(),
    hookLine2: z.string().optional(),
    hookImpact: z.string().optional(),
  }),
  outro: z.object({
    audioText: z.string(),
    loopHint: z.string().optional(),
  }),
  engagementScene: z
    .object({
      audioText: z.string(),
      title: z.string().optional(),
      likeLabel: z.string().optional(),
      likeSubtitle: z.string().optional(),
      followLabel: z.string().optional(),
      followSubtitle: z.string().optional(),
      progressText: z.string().optional(),
    })
    .optional(),
  texts: z
    .object({
      nextQuestion: z.string().optional(),
      correctAnswer: z.string().optional(),
    })
    .optional(),
});

export type QuizData = z.infer<typeof quizSchema>;
export type QuizQuestion = z.infer<typeof questionSchema>;
