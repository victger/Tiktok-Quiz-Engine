/**
 * Emotion system for the robot Host.
 * Audio texts support inline emotion tags: [emotion:intensity]
 * Example: "[excited:high] Qui est ce joueur ?"
 * Supported: sad | cheerful | excited | whispering
 * Intensities: low | medium | high
 */

export type Emotion = "neutral" | "sad" | "cheerful" | "excited" | "whispering" | "curious";
export type Intensity = "low" | "medium" | "high";

export interface EmotionState {
  emotion: Emotion;
  intensity: Intensity;
}

export interface EmotionMods {
  eyeSizeMult: number;
  eyeBrightness: number;    // 0-1
  mouthMult: number;
  antennaSpeed: number;     // multiplier on wave frequency
  antennaDroop: number;     // 0=upright, 1=fully drooped
  coreGlowMult: number;
  headBobAmp: number;       // 0-1, amplitude of vertical bob
  headTiltBias: number;     // degrees, added to base tilt
  // Behavioral flags
  shouldBounce: boolean;
  bounceAmp: number;
}

const EMOTION_MODS: Record<Emotion, Record<Intensity, EmotionMods>> = {
  neutral: {
    low:    { eyeSizeMult:1,    eyeBrightness:0.7, mouthMult:1,    antennaSpeed:1,    antennaDroop:0,    coreGlowMult:1,    headBobAmp:0.5, headTiltBias:0,  shouldBounce:false, bounceAmp:0 },
    medium: { eyeSizeMult:1,    eyeBrightness:0.7, mouthMult:1,    antennaSpeed:1,    antennaDroop:0,    coreGlowMult:1,    headBobAmp:0.5, headTiltBias:0,  shouldBounce:false, bounceAmp:0 },
    high:   { eyeSizeMult:1,    eyeBrightness:0.7, mouthMult:1,    antennaSpeed:1,    antennaDroop:0,    coreGlowMult:1,    headBobAmp:0.5, headTiltBias:0,  shouldBounce:false, bounceAmp:0 },
  },
  cheerful: {
    low:    { eyeSizeMult:1.04, eyeBrightness:0.85,mouthMult:1.03, antennaSpeed:1.1,  antennaDroop:0,    coreGlowMult:1.1,  headBobAmp:0.6, headTiltBias:1,  shouldBounce:false, bounceAmp:0 },
    medium: { eyeSizeMult:1.06, eyeBrightness:0.9, mouthMult:1.05, antennaSpeed:1.15, antennaDroop:0,    coreGlowMult:1.15, headBobAmp:0.7, headTiltBias:2,  shouldBounce:false, bounceAmp:0 },
    high:   { eyeSizeMult:1.08, eyeBrightness:1.0, mouthMult:1.05, antennaSpeed:1.2,  antennaDroop:0,    coreGlowMult:1.15, headBobAmp:0.8, headTiltBias:2,  shouldBounce:true,  bounceAmp:6 },
  },
  excited: {
    low:    { eyeSizeMult:1.1,  eyeBrightness:0.9, mouthMult:1.08, antennaSpeed:1.2,  antennaDroop:0,    coreGlowMult:1.2,  headBobAmp:0.8, headTiltBias:-1, shouldBounce:true,  bounceAmp:6 },
    medium: { eyeSizeMult:1.15, eyeBrightness:0.95,mouthMult:1.12, antennaSpeed:1.3,  antennaDroop:0,    coreGlowMult:1.3,  headBobAmp:0.9, headTiltBias:-2, shouldBounce:true,  bounceAmp:10 },
    high:   { eyeSizeMult:1.2,  eyeBrightness:1.0, mouthMult:1.15, antennaSpeed:1.4,  antennaDroop:0,    coreGlowMult:1.4,  headBobAmp:1.0, headTiltBias:-3, shouldBounce:true,  bounceAmp:14 },
  },
  sad: {
    low:    { eyeSizeMult:0.85, eyeBrightness:0.5, mouthMult:0.8,  antennaSpeed:0.7,  antennaDroop:0.3,  coreGlowMult:0.6,  headBobAmp:0.3, headTiltBias:-3, shouldBounce:false, bounceAmp:0 },
    medium: { eyeSizeMult:0.8,  eyeBrightness:0.4, mouthMult:0.7,  antennaSpeed:0.6,  antennaDroop:0.5,  coreGlowMult:0.5,  headBobAmp:0.2, headTiltBias:-4, shouldBounce:false, bounceAmp:0 },
    high:   { eyeSizeMult:0.7,  eyeBrightness:0.3, mouthMult:0.6,  antennaSpeed:0.5,  antennaDroop:0.7,  coreGlowMult:0.4,  headBobAmp:0.15,headTiltBias:-5, shouldBounce:false, bounceAmp:0 },
  },
  whispering: {
    low:    { eyeSizeMult:0.88, eyeBrightness:0.55,mouthMult:0.6,  antennaSpeed:0.4,  antennaDroop:0.2,  coreGlowMult:0.5,  headBobAmp:0.25,headTiltBias:2,  shouldBounce:false, bounceAmp:0 },
    medium: { eyeSizeMult:0.83, eyeBrightness:0.5, mouthMult:0.5,  antennaSpeed:0.3,  antennaDroop:0.3,  coreGlowMult:0.4,  headBobAmp:0.2, headTiltBias:3,  shouldBounce:false, bounceAmp:0 },
    high:   { eyeSizeMult:0.8,  eyeBrightness:0.45,mouthMult:0.45, antennaSpeed:0.25, antennaDroop:0.35, coreGlowMult:0.3,  headBobAmp:0.15,headTiltBias:4,  shouldBounce:false, bounceAmp:0 },
  },
  curious: {
    low:    { eyeSizeMult:1.06, eyeBrightness:0.82,mouthMult:0.90, antennaSpeed:0.90, antennaDroop:0.04, coreGlowMult:1.00, headBobAmp:0.35,headTiltBias:10, shouldBounce:false, bounceAmp:0 },
    medium: { eyeSizeMult:1.12, eyeBrightness:0.88,mouthMult:0.86, antennaSpeed:0.80, antennaDroop:0.07, coreGlowMult:1.02, headBobAmp:0.30,headTiltBias:14, shouldBounce:false, bounceAmp:0 },
    high:   { eyeSizeMult:1.18, eyeBrightness:0.94,mouthMult:0.80, antennaSpeed:0.70, antennaDroop:0.10, coreGlowMult:1.05, headBobAmp:0.25,headTiltBias:18, shouldBounce:false, bounceAmp:0 },
  },
};

const TAG_RE = /\[(\w+):(\w+)\]/;

/** Parse emotion tag from audio text string */
export function parseEmotionTag(text: string): EmotionState {
  const m = text.match(TAG_RE);
  if (!m) return { emotion: "neutral", intensity: "medium" };
  const emotion = m[1] as Emotion;
  const intensity = m[2] as Intensity;
  const valid: Emotion[] = ["sad", "cheerful", "excited", "whispering", "curious"];
  const validI: Intensity[] = ["low", "medium", "high"];
  return {
    emotion: valid.includes(emotion) ? emotion : "neutral",
    intensity: validI.includes(intensity) ? intensity : "medium",
  };
}

export function getEmotionMods(state: EmotionState): EmotionMods {
  return EMOTION_MODS[state.emotion]?.[state.intensity] ?? EMOTION_MODS.neutral.medium;
}
