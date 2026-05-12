import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ANSWERS_PADDING_X, VIDEO_HEIGHT, VIDEO_WIDTH } from "../engine/layout";

// Timer center (matches TimerBar position in QuizScene layout)
const CARD_TOP = 72;
const CARD_H = 200;
const TIMER_TOP = CARD_TOP + CARD_H + 16;
const TIMER_C = { x: VIDEO_WIDTH / 2, y: TIMER_TOP + 11 };

const FLY_DURATION   = 22;
const POPUP_DURATION = 50;

// Seeded positions based on quiz content
// eslint-disable-next-line @typescript-eslint/no-require-imports
const _qd = require("../../quiz.json") as { questions: { question: string }[] };
const _seed = _qd.questions.reduce((s: number, q: { question: string }, i: number) => s + q.question.charCodeAt(0) * (i + 7), 0);
function seededFloat(salt: number, qi: number): number {
  const x = Math.sin(_seed * 0.003 + (salt + qi * 11) * 7.391) * 43758.5453;
  return x - Math.floor(x);
}

// Pre-compute orb positions per question (deterministic)
const ALL_ORB_DATA = Array.from({ length: _qd.questions.length }, (_, qi) => [
  {
    id: 0, emoji: "❤️", label: "Like !", color: "#f43f5e",
    x: Math.round(ANSWERS_PADDING_X + 30 + seededFloat(1, qi) * 160),
    y: Math.round(VIDEO_HEIGHT - 350 + seededFloat(2, qi) * 100),
  },
  {
    id: 1, emoji: "💬", label: "Comment !", color: "#06b6d4",
    x: Math.round(VIDEO_WIDTH - ANSWERS_PADDING_X - 190 + seededFloat(3, qi) * 160),
    y: Math.round(VIDEO_HEIGHT - 350 + seededFloat(4, qi) * 100),
  },
]);

interface Props {
  hitFrames:     readonly number[];
  questionIndex: number;
}

export const FloatingReactions: React.FC<Props> = ({ hitFrames, questionIndex }) => {
  const frame   = useCurrentFrame();
  const { fps } = useVideoConfig();
  const firstHit = hitFrames[0] ?? null;

  const ORB_DATA = ALL_ORB_DATA[Math.min(questionIndex, ALL_ORB_DATA.length - 1)];

  const effectiveAFs = ORB_DATA.map(orb =>
    firstHit !== null ? firstHit + orb.id * 8 : null
  );

  return (
    <>
      {ORB_DATA.map((orb, idx) => {
        const effectiveAF = effectiveAFs[idx];
        const activated   = effectiveAF !== null && frame >= effectiveAF;
        const lf          = effectiveAF !== null ? frame - effectiveAF : -1;

        // Idle phase: pulse + glow
        if (!activated) {
          const fadeIn = Math.min(1, Math.max(0, (frame - orb.id * 8) / 18));
          if (fadeIn === 0) return null;

          const pulse = 1 + Math.sin(frame * 0.09 + orb.id * 1.8) * 0.07;

          return (
            <div
              key={orb.id}
              style={{
                position:      "absolute",
                left:          orb.x - 28,
                top:           orb.y - 28,
                fontSize:      54,
                opacity:       fadeIn * 0.60,
                transform:     `scale(${pulse})`,
                filter:        `drop-shadow(0 0 10px ${orb.color})`,
                pointerEvents: "none",
                userSelect:    "none",
              }}
            >
              {orb.emoji}
            </div>
          );
        }

        // Flight + popup phase
        const popupFrame = lf - FLY_DURATION;
        if (lf > FLY_DURATION + POPUP_DURATION + 6) return null;

        const flyT     = Math.min(1, lf / FLY_DURATION);
        const arc      = -Math.sin(flyT * Math.PI) * 80;
        const px       = orb.x + (TIMER_C.x - orb.x) * flyT;
        const py       = orb.y + (TIMER_C.y - orb.y) * flyT + arc;
        const flyScale = interpolate(flyT, [0, 0.2, 0.85, 1], [1.1, 2.0, 0.85, 0.15]);
        const flyOp    = interpolate(flyT, [0, 0.08, 0.80, 1], [0.9, 1, 0.90, 0]);
        const flashOp  = interpolate(lf, [0, 3, 8], [0.8, 0.35, 0], { extrapolateRight: "clamp" });

        const showPopup  = popupFrame >= 0 && popupFrame <= POPUP_DURATION;
        const popupT     = showPopup ? popupFrame / POPUP_DURATION : 0;
        const popupDy    = interpolate(popupT, [0, 1], [0, -90]);
        const popupOp    = interpolate(popupT, [0, 0.08, 0.65, 1], [0, 1, 0.85, 0]);
        const popupSc    = spring({ frame: Math.max(0, popupFrame), fps,
          config: { damping: 7, stiffness: 420 } });
        const popupOffX  = idx % 2 === 0 ? -110 : 110;

        return (
          <React.Fragment key={orb.id}>
            {lf <= 8 && flashOp > 0 && (
              <div style={{
                position:      "absolute",
                left:          orb.x - 38,
                top:           orb.y - 38,
                width:         76,
                height:        76,
                borderRadius:  "50%",
                background:    orb.color,
                opacity:       flashOp * 0.65,
                filter:        "blur(14px)",
                pointerEvents: "none",
              }} />
            )}

            {lf <= FLY_DURATION + 3 && (
              <div style={{
                position:      "absolute",
                left:          px - 32,
                top:           py - 32,
                fontSize:      60,
                opacity:       flyOp,
                transform:     `scale(${flyScale})`,
                filter:        `drop-shadow(0 0 26px ${orb.color})`,
                pointerEvents: "none",
                userSelect:    "none",
              }}>
                {orb.emoji}
              </div>
            )}

            {showPopup && (
              <div style={{
                position:      "absolute",
                left:          TIMER_C.x + popupOffX - 55,
                top:           TIMER_C.y - 55 + popupDy,
                fontFamily:    "'Arial Black', sans-serif",
                fontSize:      50,
                fontWeight:    900,
                color:         "#ffffff",
                opacity:       popupOp,
                transform:     `scale(${popupSc})`,
                textShadow:    `0 0 20px ${orb.color}, 0 0 45px ${orb.color}80`,
                pointerEvents: "none",
                userSelect:    "none",
                whiteSpace:    "nowrap",
              }}>
                {orb.emoji} {orb.label}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
};
