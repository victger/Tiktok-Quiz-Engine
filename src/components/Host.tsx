/**
 * Host "Nova" — visits each answer option during countdown.
 * - Smaller (170×237 vs 200×320 before)
 * - 4 segments: one per answer position (TL → TR → BL → BR)
 * - Mirrors horizontally (scaleX) when on left side so it always faces the answers
 * - Emotions: curious (early) → excited (mid) → frightened (late) → cheerful (reveal)
 */
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { parseEmotionTag, getEmotionMods, EmotionState } from "../engine/emotions";
import { getAmplitude, getQuestion, QuestionTiming, getAccentColor } from "../engine/timing";
import {
  HOST_REST_X, HOST_REST_Y,
  ANSWER_ROW_H, ANSWER_GAP,
  getAnswerTops, estimateAnswerTops,
} from "../engine/layout";

const ROBOT_W = 170;
const ROBOT_H = 237; // keeps viewBox 230:320 aspect ratio

const LEFT_X  = 10;   // host left edge when presenting left answers
const RIGHT_X = 878;  // host left edge when presenting right answers

// ── helpers ────────────────────────────────────────────────────────────────

type Phase = "countdown" | "reveal" | "entertainment";

function getPhase(lf: number, t: QuestionTiming): Phase {
  if (lf >= t.entertainmentStart) return "entertainment";
  if (lf >= t.revealStart)        return "reveal";
  return "countdown";
}

function phaseDefaultEmotion(phase: Phase, cdProgress: number): EmotionState {
  if (phase === "reveal")        return { emotion: "cheerful", intensity: "high" };
  if (phase === "entertainment") return { emotion: "cheerful", intensity: "medium" };
  if (cdProgress < 0.35) return { emotion: "curious", intensity: "medium" };
  if (cdProgress < 0.72) return { emotion: "excited", intensity: "medium" };
  return                         { emotion: "excited", intensity: "high" };
}

function resolveEmotion(lf: number, t: QuestionTiming): EmotionState {
  const { qi, countdownStart, qAudioFrames, revealStart } = t;
  const q = getQuestion(qi);
  const phase = getPhase(lf, t);
  const cdP   = t.countdownFrames > 0 ? Math.min(1, lf / t.countdownFrames) : 0;
  const text  =
    lf >= revealStart                   ? q.revealAudio   :
    lf >= countdownStart + qAudioFrames ? q.entertainment :
                                          q.questionAudio;
  const tagged = parseEmotionTag(text);
  return tagged.emotion !== "neutral" ? tagged : phaseDefaultEmotion(phase, cdP);
}

function getMouthAmp(lf: number, t: QuestionTiming): number {
  const { qi, countdownStart, qAudioFrames, revealStart } = t;
  const qKey  = `q${qi + 1}`;
  const revKey = `reveal${qi + 1}`;
  const entKey = `entertainment${qi + 1}`;
  if (lf >= revealStart)                   return getAmplitude(revKey, lf - revealStart);
  if (lf >= countdownStart + qAudioFrames) return getAmplitude(entKey, lf - (countdownStart + qAudioFrames));
  return getAmplitude(qKey, lf - countdownStart);
}

function calcFear(lf: number, t: QuestionTiming): number {
  const cd = lf - t.countdownStart;
  if (cd < 0) return 0;
  return Math.pow(Math.min(1, cd / t.countdownFrames), 2);
}

// ── component ──────────────────────────────────────────────────────────────

interface Props {
  timing: QuestionTiming;
  paddingTop?: number;
}

export const Host: React.FC<Props> = ({ timing, paddingTop = 100 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = frame;

  const phase   = getPhase(lf, timing);
  const cdP     = timing.countdownFrames > 0 ? Math.min(1, lf / timing.countdownFrames) : 0;
  const emotion = resolveEmotion(lf, timing);
  const mods    = getEmotionMods(emotion);
  const amp     = getMouthAmp(lf, timing);
  const fear    = calcFear(lf, timing);
  const accent  = getAccentColor(timing.qi);

  // ── Answer-aligned positions ──────────────────────────────────────────
  const tops     = getAnswerTops().length > 0 ? getAnswerTops() : estimateAnswerTops(paddingTop);
  const answerY  = tops[0] ?? HOST_REST_Y + 300;
  const topRowY  = Math.max(HOST_REST_Y, answerY - Math.round(ROBOT_H * 0.3));
  const botRowY  = topRowY + ANSWER_ROW_H + ANSWER_GAP;

  // 4 positions: answer A (TL), B (TR), C (BL), D (BR)
  const SEG = [
    { x: LEFT_X,  y: topRowY },
    { x: RIGHT_X, y: topRowY },
    { x: LEFT_X,  y: botRowY },
    { x: RIGHT_X, y: botRowY },
  ] as const;

  // ── Countdown: cycle through 4 segments ──────────────────────────────
  const NSEG   = 4;
  const segDur = timing.countdownFrames / NSEG;
  const seg    = Math.min(NSEG - 1, Math.floor(lf / segDur));
  const segLF  = lf - seg * segDur;

  const fromPos = seg === 0 ? { x: RIGHT_X, y: HOST_REST_Y } : SEG[seg - 1];
  const toPos   = SEG[seg];

  const moveSpring = spring({
    frame: Math.max(0, segLF),
    fps,
    config: { damping: 22, mass: 1.1, stiffness: 95 },
    durationInFrames: 30,
  });

  // ── Phase-based host position + mirroring ─────────────────────────────
  let hostX: number;
  let hostY: number;
  let mirrorX = 1; // 1 = normal (faces left), -1 = flipped (faces right)

  if (phase === "countdown") {
    hostX   = interpolate(moveSpring, [0, 1], [fromPos.x, toPos.x]);
    hostY   = interpolate(moveSpring, [0, 1], [fromPos.y, toPos.y]);
    mirrorX = toPos.x < 500 ? -1 : 1;

  } else if (phase === "reveal") {
    // Celebrate at final position (segment 3 = BR, right side)
    const rvLF = lf - timing.revealStart;
    hostX   = SEG[3].x;
    hostY   = SEG[3].y + Math.exp(-rvLF * 0.04) * Math.sin(rvLF * 0.28) * -26;
    mirrorX = 1;

  } else {
    // Entertainment: return to rest (top-right)
    const entF  = Math.max(0, lf - timing.entertainmentStart);
    const entSpr = spring({ frame: entF, fps, config: { damping: 16, mass: 1, stiffness: 70 }, durationInFrames: 50 });
    hostX   = interpolate(entSpr, [0, 1], [SEG[3].x, HOST_REST_X]);
    hostY   = interpolate(entSpr, [0, 1], [SEG[3].y, HOST_REST_Y]);
    mirrorX = 1;
  }

  // ── Entry slide-in ───────────────────────────────────────────────────
  const entrySpring = spring({ frame: lf, fps, config: { damping: 14, stiffness: 130 }, durationInFrames: 28 });
  const entryDX = interpolate(entrySpring, [0, 1], [50, 0]);

  // ── Body motion ──────────────────────────────────────────────────────
  const bob    = mods.headBobAmp * 5 * Math.sin(lf * 0.08);
  const bounce = mods.shouldBounce ? mods.bounceAmp * Math.abs(Math.sin(lf * 0.18)) : 0;
  const bodyY  = bob - bounce;

  // ── Head tilt — multiply by mirrorX so the tilt is always visually consistent ──
  const fearTilt    = fear > 0.5 ? Math.sin(lf * 0.4) * fear * 5 : 0;
  const curiousTilt = emotion.emotion === "curious" ? mods.headTiltBias * mirrorX : 0;
  const headTilt    = curiousTilt + fearTilt;

  // ── Blink ────────────────────────────────────────────────────────────
  const eyeScaleY = (lf % 118) > 113 ? 0.05 : 1;

  // ── Eyes ─────────────────────────────────────────────────────────────
  const EYE_R = 20 * mods.eyeSizeMult * (1 + fear * 0.25);
  const PUP_R = EYE_R * 0.48;
  // Pupils look toward answers; -0.32 = left in SVG space.
  // After scaleX(-1) that becomes "right" visually — correct for left-side host.
  const lookX = phase === "reveal" ? 0 : -0.32;
  const lookY = fear > 0.7 ? 0.22 : emotion.emotion === "curious" ? -0.2 : 0;
  const pupX  = PUP_R * 0.4 * lookX;
  const pupY  = PUP_R * lookY;

  // ── Mouth ─────────────────────────────────────────────────────────────
  const mouthOpen = Math.min(1, amp * 4) * mods.mouthMult;
  const isReveal  = phase === "reveal";

  // ── Eyebrows — swap L/R when mirrored so raise stays on correct visual side ──
  const iF = emotion.intensity === "high" ? 1 : emotion.intensity === "medium" ? 0.65 : 0.35;
  let lBrow = 0, rBrow = 0;
  if (fear > 0.4) {
    lBrow = rBrow = -7 * Math.min(1, fear);
  } else {
    switch (emotion.emotion) {
      case "excited":    lBrow = rBrow = -9 * iF;          break;
      case "curious":    lBrow = -8 * iF; rBrow = 2 * iF; break; // one brow up
      case "cheerful":   lBrow = rBrow = -5 * iF;          break;
      case "sad":        lBrow = rBrow =  6 * iF;          break;
      case "whispering": lBrow = 1;       rBrow = -2;      break;
    }
  }
  if (mirrorX === -1) { [lBrow, rBrow] = [rBrow, lBrow]; }

  // ── Antennae ─────────────────────────────────────────────────────────
  const antSpd = mods.antennaSpeed * (1 + fear * 0.5);
  const ant1   = (1 - mods.antennaDroop) * Math.sin(lf * 0.07 * antSpd) * 20 + mods.antennaDroop * 38;
  const ant2   = (1 - mods.antennaDroop) * Math.sin(lf * 0.07 * antSpd + 1.2) * 20 + mods.antennaDroop * 38;

  // ── Arms ─────────────────────────────────────────────────────────────
  const wave = 5 * Math.sin(lf * 0.05);
  let lArm: number, rArm: number;

  if (phase === "reveal") {
    // Both arms up — celebrate
    const rvProg = Math.min(1, (lf - timing.revealStart) / 20);
    lArm = interpolate(rvProg, [0, 1], [-55, -82]);
    rArm = interpolate(rvProg, [0, 1], [15, -78]);

  } else if (phase === "entertainment") {
    lArm = -30 + wave;
    rArm =  20 + wave * 1.3;

  } else {
    // Countdown: left arm rises progressively + slow scan sweep
    const scan = 10 * Math.sin(lf * 0.022);
    lArm = interpolate(cdP, [0, 0.3, 1], [-22, -48, -68]) + scan;
    rArm = 15 + wave;
  }

  // ── Core glow ─────────────────────────────────────────────────────────
  const coreGlow  = 0.5 + mods.coreGlowMult * 0.5 * (0.7 + 0.3 * Math.sin(lf * 0.09));
  const coreColor = isReveal ? "#4ade80" : accent;

  // ── Reveal sparkles ───────────────────────────────────────────────────
  const rlf   = isReveal ? lf - timing.revealStart : 0;
  const sparks = [
    { cx: -12, cy: 16,  r: 4, ph: 0.0 },
    { cx: 210, cy: 12,  r: 5, ph: 1.2 },
    { cx: -18, cy: 84,  r: 3, ph: 2.1 },
    { cx: 218, cy: 90,  r: 3, ph: 0.7 },
    { cx:  46, cy: -14, r: 4, ph: 1.5 },
    { cx: 156, cy: -12, r: 3, ph: 0.4 },
  ];

  const gid = `n${timing.qi}`;

  return (
    <div style={{
      position:        "absolute",
      left:            hostX,
      top:             hostY,
      width:           ROBOT_W,
      height:          ROBOT_H,
      transform:       `translateX(${entryDX}px) translateY(${bodyY}px) scaleX(${mirrorX})`,
      transformOrigin: "center bottom",
      zIndex:          10,
    }}>
      <svg width={ROBOT_W} height={ROBOT_H} viewBox="-15 0 230 320" overflow="visible">
        <defs>
          <radialGradient id={`core${gid}`} cx="50%" cy="35%" r="65%">
            <stop offset="0%"   stopColor={coreColor} stopOpacity={coreGlow}/>
            <stop offset="100%" stopColor={coreColor} stopOpacity={coreGlow * 0.18}/>
          </radialGradient>
          <filter id={`glow${gid}`}>
            <feGaussianBlur stdDeviation="3.5" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {/* ── LEGS ── */}
        <rect x="44"  y="252" width="34" height="62" rx="12" fill="#94a3b8"/>
        <rect x="122" y="252" width="34" height="62" rx="12" fill="#94a3b8"/>
        <ellipse cx="61"  cy="314" rx="22" ry="7" fill="#64748b"/>
        <ellipse cx="139" cy="314" rx="22" ry="7" fill="#64748b"/>
        <circle cx="61"  cy="254" r="9" fill="#b4bfcc"/>
        <circle cx="139" cy="254" r="9" fill="#b4bfcc"/>

        {/* ── BODY ── */}
        <rect x="18" y="148" width="164" height="108" rx="22" fill="#dde5f0"/>
        <circle cx="18"  cy="165" r="10" fill="#b4bfcc"/>
        <circle cx="182" cy="165" r="10" fill="#b4bfcc"/>
        <rect x="28" y="162" width="28" height="5" rx="2.5" fill="#94a3b8"/>
        <rect x="28" y="172" width="28" height="5" rx="2.5" fill="#94a3b8"/>
        <rect x="28" y="182" width="28" height="5" rx="2.5" fill="#94a3b8"/>
        <ellipse cx="100" cy="202" rx="28" ry="28" fill={`url(#core${gid})`} filter={`url(#glow${gid})`}/>
        <ellipse cx="100" cy="202" rx="18" ry="18" fill={coreColor} opacity={coreGlow * 0.65}/>
        <ellipse cx="100" cy="202" rx="9"  ry="9"  fill="#fff"      opacity={coreGlow * 0.85}/>

        {/* ── LEFT ARM (pointing / raises) ── */}
        <g transform={`rotate(${lArm}, 22, 165)`}>
          <rect x="-40" y="158" width="62" height="14" rx="7" fill="#94a3b8"/>
          <circle cx="-40" cy="165" r="12" fill="#b4bfcc"/>
          <rect x="-58" y="161" width="18" height="8" rx="4" fill="#cbd5e1"/>
        </g>

        {/* ── RIGHT ARM (wave) ── */}
        <g transform={`rotate(${rArm}, 178, 165)`}>
          <rect x="178" y="158" width="56" height="14" rx="7" fill="#94a3b8"/>
          <circle cx="234" cy="165" r="12" fill="#b4bfcc"/>
        </g>

        {/* ── NECK ── */}
        <rect x="80" y="126" width="40" height="26" rx="10" fill="#94a3b8"/>
        <rect x="87" y="131" width="26" height="4" rx="2" fill="#b4bfcc"/>
        <rect x="87" y="139" width="26" height="4" rx="2" fill="#b4bfcc"/>

        {/* ── HEAD ── */}
        <g transform={`rotate(${headTilt}, 100, 70)`}>
          <rect x="20" y="8" width="160" height="120" rx="34" fill="#dde5f0"/>
          <rect x="30" y="18" width="140" height="100" rx="26" fill="#0d1b2e"/>
          <circle cx="21"  cy="68" r="9"   fill="#b4bfcc"/>
          <circle cx="179" cy="68" r="9"   fill="#b4bfcc"/>
          <circle cx="21"  cy="68" r="4.5" fill={accent} opacity="0.8"/>
          <circle cx="179" cy="68" r="4.5" fill={accent} opacity="0.8"/>

          {/* ANTENNAE */}
          <line
            x1="65" y1="10"
            x2={65  - 14 * Math.sin(ant1 * Math.PI / 180)}
            y2={10  - 32 * Math.cos(ant1 * Math.PI / 180)}
            stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round"
          />
          <circle
            cx={65  - 14 * Math.sin(ant1 * Math.PI / 180)}
            cy={10  - 32 * Math.cos(ant1 * Math.PI / 180)}
            r="6" fill={accent} opacity="0.9" filter={`url(#glow${gid})`}
          />
          <line
            x1="135" y1="10"
            x2={135 + 14 * Math.sin(ant2 * Math.PI / 180)}
            y2={10  - 32 * Math.cos(ant2 * Math.PI / 180)}
            stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round"
          />
          <circle
            cx={135 + 14 * Math.sin(ant2 * Math.PI / 180)}
            cy={10  - 32 * Math.cos(ant2 * Math.PI / 180)}
            r="6" fill={accent} opacity="0.9" filter={`url(#glow${gid})`}
          />

          {/* EYEBROWS */}
          <path
            d={`M52 ${46 + lBrow} Q70 ${38 + lBrow} 88 ${46 + lBrow}`}
            stroke={accent} strokeWidth="4.5" fill="none" strokeLinecap="round"
          />
          <path
            d={`M112 ${46 + rBrow} Q130 ${38 + rBrow} 148 ${46 + rBrow}`}
            stroke={accent} strokeWidth="4.5" fill="none" strokeLinecap="round"
          />

          {/* LEFT EYE */}
          <g transform={`translate(70,68) scale(1,${eyeScaleY}) translate(-70,-68)`}>
            <ellipse cx="70" cy="68" rx={EYE_R} ry={EYE_R * 0.88}
              fill={`rgba(255,255,255,${mods.eyeBrightness})`}/>
            <circle  cx="70" cy="68" r={PUP_R * 1.3} fill={accent} opacity="0.7"/>
            <circle  cx={70 + pupX} cy={68 + pupY} r={PUP_R} fill="#070d1a"/>
            <circle  cx={70 + pupX - PUP_R * 0.35} cy={68 + pupY - PUP_R * 0.38}
              r={PUP_R * 0.32} fill="white"/>
          </g>

          {/* RIGHT EYE */}
          <g transform={`translate(130,68) scale(1,${eyeScaleY}) translate(-130,-68)`}>
            <ellipse cx="130" cy="68" rx={EYE_R} ry={EYE_R * 0.88}
              fill={`rgba(255,255,255,${mods.eyeBrightness})`}/>
            <circle  cx="130" cy="68" r={PUP_R * 1.3} fill={accent} opacity="0.7"/>
            <circle  cx={130 + pupX} cy={68 + pupY} r={PUP_R} fill="#070d1a"/>
            <circle  cx={130 + pupX - PUP_R * 0.35} cy={68 + pupY - PUP_R * 0.38}
              r={PUP_R * 0.32} fill="white"/>
          </g>

          {/* MOUTH */}
          {isReveal && mouthOpen > 0.08 ? (
            <ellipse cx="100" cy="104"
              rx={18 + mouthOpen * 10} ry={4 + mouthOpen * 14}
              fill="#060c1a" stroke="#4ade80" strokeWidth="2"/>
          ) : isReveal ? (
            <path d="M62 102 Q100 122 138 102"
              stroke="#4ade80" strokeWidth="4.5" fill="rgba(74,222,128,0.08)" strokeLinecap="round"/>
          ) : mouthOpen > 0.08 ? (
            <ellipse cx="100" cy="104"
              rx={18 + mouthOpen * 10} ry={4 + mouthOpen * 14}
              fill="#060c1a" stroke={accent} strokeWidth="1.5"/>
          ) : (
            <path
              d={mods.antennaDroop > 0.3
                ? "M68 108 Q100 100 132 108"
                : emotion.emotion === "curious"
                  ? "M68 104 Q88 112 100 107 Q114 102 132 108"
                  : "M68 104 Q100 114 132 104"}
              stroke={accent} strokeWidth="3.5" fill="none" strokeLinecap="round"
            />
          )}

          {/* Fear sweat drop */}
          {fear > 0.75 && (
            <ellipse cx="150" cy="26" rx="5" ry="8" fill="rgba(96,165,250,0.82)"/>
          )}
        </g>

        {/* REVEAL SPARKLES */}
        {isReveal && rlf < 55 && sparks.map(({ cx, cy, r, ph }, i) => (
          <circle
            key={i}
            cx={cx} cy={cy}
            r={r + 2 * Math.sin(rlf * 0.25 + ph)}
            fill={i % 2 === 0 ? accent : "#fff"}
            opacity={Math.max(0, 1 - rlf / 50)}
            filter={`url(#glow${gid})`}
          />
        ))}
      </svg>
    </div>
  );
};
