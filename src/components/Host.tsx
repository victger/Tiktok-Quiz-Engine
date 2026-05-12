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
          <radialGradient id={`hl${gid}`} cx="38%" cy="22%" r="58%">
            <stop offset="0%"  stopColor="#fff8f0" stopOpacity="0.45"/>
            <stop offset="100%" stopColor="#f0b98c" stopOpacity="0"/>
          </radialGradient>
          <filter id={`glow${gid}`}>
            <feGaussianBlur stdDeviation="3.5" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {/* ── LEGS (dark trousers) ── */}
        <rect x="58"  y="252" width="34" height="66" rx="10" fill="#263040"/>
        <rect x="108" y="252" width="34" height="66" rx="10" fill="#263040"/>
        <ellipse cx="75"  cy="317" rx="24" ry="8" fill="#18232e"/>
        <ellipse cx="125" cy="317" rx="24" ry="8" fill="#18232e"/>
        <line x1="75"  y1="256" x2="75"  y2="312" stroke="#1e2b38" strokeWidth="1.5" opacity="0.5"/>
        <line x1="125" y1="256" x2="125" y2="312" stroke="#1e2b38" strokeWidth="1.5" opacity="0.5"/>

        {/* ── BODY (jacket) ── */}
        <rect x="36" y="148" width="128" height="108" rx="22" fill="#2d3a4a"/>
        {/* Shirt front */}
        <polygon points="70,148 100,198 130,148" fill="#e8eef5"/>
        {/* Tie */}
        <polygon points="96,151 100,210 104,151" fill={coreColor} opacity="0.92"/>
        <ellipse cx="100" cy="153" rx="7" ry="5" fill={coreColor}/>
        {/* Lapels */}
        <path d="M70 148 L36 180 L36 256 L70 256 Z" fill="#222f3e"/>
        <path d="M130 148 L164 180 L164 256 L130 256 Z" fill="#222f3e"/>
        <path d="M70 148 L36 180" stroke="#3d5268" strokeWidth="1" fill="none" opacity="0.55"/>
        <path d="M130 148 L164 180" stroke="#3d5268" strokeWidth="1" fill="none" opacity="0.55"/>
        {/* Pocket square glows with accent */}
        <path d="M40 196 L56 196 L54 210 L38 210 Z"
          fill={coreColor} opacity={coreGlow * 0.55} filter={`url(#glow${gid})`}/>
        {/* Buttons */}
        <circle cx="100" cy="218" r="4" fill="#4a5e74"/>
        <circle cx="100" cy="234" r="4" fill="#4a5e74"/>
        <circle cx="100" cy="250" r="4" fill="#4a5e74"/>

        {/* ── LEFT ARM (jacket sleeve) ── */}
        <g transform={`rotate(${lArm}, 22, 165)`}>
          <rect x="-40" y="157" width="62" height="18" rx="9" fill="#2d3a4a"/>
          <ellipse cx="-36" cy="166" rx="14" ry="11" fill="#f0b98c"/>
        </g>

        {/* ── RIGHT ARM (jacket sleeve) ── */}
        <g transform={`rotate(${rArm}, 178, 165)`}>
          <rect x="178" y="157" width="58" height="18" rx="9" fill="#2d3a4a"/>
          <ellipse cx="234" cy="166" rx="14" ry="11" fill="#f0b98c"/>
        </g>

        {/* ── NECK (skin) ── */}
        <rect x="83" y="127" width="34" height="25" rx="9" fill="#f0b98c"/>
        {/* Shirt collar */}
        <path d="M70 148 Q83 130 100 127 Q117 130 130 148" fill="#e8eef5"/>
        <path d="M70 148 Q84 136 100 140" fill="#d8e4f0"/>
        <path d="M130 148 Q116 136 100 140" fill="#d8e4f0"/>

        {/* ── HEAD ── */}
        <g transform={`rotate(${headTilt}, 100, 68)`}>
          {/* Face */}
          <ellipse cx="100" cy="70" rx="58" ry="64" fill="#f0b98c"/>
          {/* Jaw shadow */}
          <ellipse cx="100" cy="126" rx="42" ry="9" fill="#d4956a" opacity="0.22"/>
          {/* Ears */}
          <ellipse cx="42"  cy="76" rx="11" ry="16" fill="#f0b98c"/>
          <ellipse cx="158" cy="76" rx="11" ry="16" fill="#f0b98c"/>
          <ellipse cx="42"  cy="76" rx="7"  ry="10" fill="#d4956a" opacity="0.38"/>
          <ellipse cx="158" cy="76" rx="7"  ry="10" fill="#d4956a" opacity="0.38"/>

          {/* ── HAIR ── */}
          <path d="M43 70 Q40 8 100 8 Q160 8 157 70 Q148 36 100 34 Q52 36 43 70 Z"
            fill="#3d2b1a"/>
          {/* Hair sheen */}
          <path d="M60 26 Q66 42 68 54" stroke="#5a4030" strokeWidth="3.5" fill="none" opacity="0.45"/>
          <path d="M100 11 L100 36"     stroke="#5a4030" strokeWidth="2.5" fill="none" opacity="0.38"/>
          <path d="M140 26 Q134 42 132 54" stroke="#5a4030" strokeWidth="3.5" fill="none" opacity="0.45"/>
          {/* Gray temples */}
          <path d="M43 70 Q44 54 51 42" stroke="#b0a898" strokeWidth="5.5"
            fill="none" strokeLinecap="round" opacity="0.78"/>
          <path d="M157 70 Q156 54 149 42" stroke="#b0a898" strokeWidth="5.5"
            fill="none" strokeLinecap="round" opacity="0.78"/>

          {/* ── FOREHEAD WRINKLES ── */}
          <path d="M72 50 Q100 46 128 50"
            stroke="#d4956a" strokeWidth="1.2" fill="none" opacity="0.32"/>
          <path d="M76 57 Q100 53 124 57"
            stroke="#d4956a" strokeWidth="1"   fill="none" opacity="0.26"/>

          {/* ── EYEBROWS (thick, mature) ── */}
          <path
            d={`M50 ${46 + lBrow} Q70 ${38 + lBrow} 90 ${46 + lBrow}`}
            stroke="#3d2b1a" strokeWidth="5.5" fill="none" strokeLinecap="round"
          />
          <path
            d={`M110 ${46 + rBrow} Q130 ${38 + rBrow} 150 ${46 + rBrow}`}
            stroke="#3d2b1a" strokeWidth="5.5" fill="none" strokeLinecap="round"
          />

          {/* ── LEFT EYE ── */}
          <g transform={`translate(70,68) scale(1,${eyeScaleY}) translate(-70,-68)`}>
            <ellipse cx="70" cy="68" rx={EYE_R} ry={EYE_R * 0.82} fill="white"/>
            <circle  cx="70" cy="68" r={PUP_R * 1.3} fill={accent} opacity="0.72"/>
            <circle  cx={70 + pupX} cy={68 + pupY} r={PUP_R} fill="#1a0800"/>
            <circle  cx={70 + pupX - PUP_R * 0.35} cy={68 + pupY - PUP_R * 0.38}
              r={PUP_R * 0.32} fill="white"/>
            {/* Upper eyelid */}
            <path d={`M ${70 - EYE_R} 68 Q 70 ${68 - EYE_R * 0.82} ${70 + EYE_R} 68`}
              stroke="#3d2b1a" strokeWidth="2" fill="none"/>
            {/* Crow's feet */}
            <path d={`M ${70 + EYE_R * 0.8} ${68 - 5} Q ${70 + EYE_R + 8} ${68} ${70 + EYE_R + 5} ${68 + 9}`}
              stroke="#d4956a" strokeWidth="1.2" fill="none" opacity="0.42"/>
          </g>

          {/* ── RIGHT EYE ── */}
          <g transform={`translate(130,68) scale(1,${eyeScaleY}) translate(-130,-68)`}>
            <ellipse cx="130" cy="68" rx={EYE_R} ry={EYE_R * 0.82} fill="white"/>
            <circle  cx="130" cy="68" r={PUP_R * 1.3} fill={accent} opacity="0.72"/>
            <circle  cx={130 + pupX} cy={68 + pupY} r={PUP_R} fill="#1a0800"/>
            <circle  cx={130 + pupX - PUP_R * 0.35} cy={68 + pupY - PUP_R * 0.38}
              r={PUP_R * 0.32} fill="white"/>
            <path d={`M ${130 - EYE_R} 68 Q 130 ${68 - EYE_R * 0.82} ${130 + EYE_R} 68`}
              stroke="#3d2b1a" strokeWidth="2" fill="none"/>
            <path d={`M ${130 - EYE_R * 0.8} ${68 - 5} Q ${130 - EYE_R - 8} ${68} ${130 - EYE_R - 5} ${68 + 9}`}
              stroke="#d4956a" strokeWidth="1.2" fill="none" opacity="0.42"/>
          </g>

          {/* ── NOSE ── */}
          <path d="M97 80 Q92 96 95 101 Q100 104 105 101 Q108 96 103 80"
            stroke="#d4956a" strokeWidth="1.8" fill="none" opacity="0.55"/>
          <ellipse cx="95"  cy="101" rx="5" ry="3.5" fill="#d4956a" opacity="0.28"/>
          <ellipse cx="105" cy="101" rx="5" ry="3.5" fill="#d4956a" opacity="0.28"/>

          {/* Nasolabial folds */}
          <path d="M88 103 Q85 110 87 118"
            stroke="#d4956a" strokeWidth="1.3" fill="none" opacity="0.38"/>
          <path d="M112 103 Q115 110 113 118"
            stroke="#d4956a" strokeWidth="1.3" fill="none" opacity="0.38"/>

          {/* ── MOUTH ── */}
          {isReveal && mouthOpen > 0.08 ? (
            <ellipse cx="100" cy="116"
              rx={18 + mouthOpen * 10} ry={4 + mouthOpen * 14}
              fill="#4a1a0a" stroke="#4ade80" strokeWidth="2"/>
          ) : isReveal ? (
            <path d="M70 114 Q100 132 130 114"
              stroke="#4ade80" strokeWidth="4.5" fill="rgba(74,222,128,0.08)" strokeLinecap="round"/>
          ) : mouthOpen > 0.08 ? (
            <ellipse cx="100" cy="116"
              rx={18 + mouthOpen * 10} ry={4 + mouthOpen * 14}
              fill="#4a1a0a" stroke={accent} strokeWidth="1.5"/>
          ) : (
            <path
              d={mods.antennaDroop > 0.3
                ? "M72 119 Q100 111 128 119"
                : emotion.emotion === "curious"
                  ? "M72 115 Q90 123 100 119 Q112 114 128 119"
                  : "M72 114 Q100 126 128 114"}
              stroke={accent} strokeWidth="3.5" fill="none" strokeLinecap="round"
            />
          )}

          {/* Face highlight */}
          <ellipse cx="82" cy="50" rx="14" ry="18" fill={`url(#hl${gid})`}/>

          {/* Fear sweat drop */}
          {fear > 0.75 && (
            <ellipse cx="152" cy="22" rx="5" ry="8" fill="rgba(96,165,250,0.82)"/>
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
