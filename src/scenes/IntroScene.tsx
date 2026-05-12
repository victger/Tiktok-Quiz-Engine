/**
 * IntroScene — Intro "Défi Quiz"
 *
 * Layout Q1 en fond avec blur progressif, hook texte centré,
 * badge "N questions", puis blur se dissipe pour la transition vers Q1.
 *
 * Timeline (300 frames = 5s @ 60fps) :
 *   0–20    Apparition du fond Q1 flou + titre
 *   8       Hook ligne 1 pop-in
 *   30      Hook ligne 2 + impact + screen shake
 *   95      Badge questions pop-in
 *   160–250 Blur Q1 → 0 (transition vers la vraie scène)
 *   140–240 Overlays texte disparaissent
 */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Host } from "../components/Host";
import {
  ACCENT_COLORS,
  getQuestion,
  getQuestionTiming,
  NUM_QUESTIONS,
} from "../engine/timing";
import { ANSWER_GAP, ANSWER_ROW_H, ANSWERS_PADDING_X } from "../engine/layout";

import quizData from "../../quiz.json";

const LETTERS = ["A", "B", "C", "D"];
const ANSWER_PALETTES = [
  { bg: "#4361a8" },
  { bg: "#b05c8a" },
  { bg: "#2d8f7b" },
  { bg: "#7a5230" },
];

export const IntroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const q1 = getQuestion(0);
  const timing = getQuestionTiming(0);
  const accent = ACCENT_COLORS[0];

  // Blur Q1 fond — commence flou, se dissipe vers la fin
  const bgBlur = interpolate(frame, [0, 160, 250], [14, 14, 0], { extrapolateRight: "clamp" });

  // Overlay global opacity — disparaît en fin d'intro
  const overlayFade = interpolate(frame, [170, 250], [1, 0], { extrapolateRight: "clamp" });

  // === TITRE "DÉFI QUIZ" ===
  const titleSp = spring({ frame, fps, config: { damping: 6, stiffness: 500, mass: 0.7 }, durationInFrames: 20 });
  const titleFade = interpolate(frame, [140, 175], [1, 0], { extrapolateRight: "clamp" });

  // === HOOK LIGNE 1 ===
  const h1Sp = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 5, stiffness: 500, mass: 0.6 }, durationInFrames: 20 });
  const h1Op = interpolate(frame, [8, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const h1Fade = interpolate(frame, [120, 150], [1, 0], { extrapolateRight: "clamp" });

  // === HOOK LIGNE 2 + IMPACT ===
  const h2Sp = spring({ frame: Math.max(0, frame - 30), fps, config: { damping: 4, stiffness: 550, mass: 0.5 }, durationInFrames: 20 });
  const h2Op = interpolate(frame, [30, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const h2Fade = interpolate(frame, [130, 160], [1, 0], { extrapolateRight: "clamp" });
  const shakeAmt = frame >= 30 && frame < 44
    ? (1 - spring({ frame: frame - 30, fps, config: { damping: 4, stiffness: 800 }, durationInFrames: 14 })) * 12
    : 0;

  // === BADGE "N questions" ===
  const badgeSp = spring({ frame: Math.max(0, frame - 95), fps, config: { damping: 7, stiffness: 320 }, durationInFrames: 20 });
  const badgeFade = interpolate(frame, [155, 180], [1, 0], { extrapolateRight: "clamp" });

  // Layout constants (identiques à QuizScene)
  const PAD_X = ANSWERS_PADDING_X;
  const CARD_TOP = 72;
  const CARD_H = 200;
  const TIMER_TOP = CARD_TOP + CARD_H + 16;
  const ANSWERS_TOP = TIMER_TOP + 22 + 20;

  const intro = (quizData as any).intro;

  return (
    <AbsoluteFill>

      {/* ─── Q1 LAYOUT en fond (blurred) ─── */}
      <AbsoluteFill style={{ filter: bgBlur > 0.3 ? `blur(${bgBlur}px)` : undefined }}>

        {/* Question card */}
        <div style={{
          position: "absolute",
          top: CARD_TOP,
          left: PAD_X,
          right: PAD_X,
          height: CARD_H,
        }}>
          <div style={{
            padding: "2px",
            borderRadius: 26,
            height: "100%",
            background: `linear-gradient(135deg,${accent}99,${accent}44)`,
          }}>
            <div style={{
              borderRadius: 24,
              height: "100%",
              background: "rgba(10,10,30,0.85)",
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              justifyContent: "center",
              padding: "20px 220px 20px 28px",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                {q1.emoji && <span style={{ fontSize: 32 }}>{q1.emoji}</span>}
                {q1.category && (
                  <span style={{ fontFamily: "sans-serif", fontWeight: 700, fontSize: 20, color: accent, textTransform: "uppercase" as const, letterSpacing: 1 }}>
                    {q1.category}
                  </span>
                )}
                <span style={{ marginLeft: "auto", background: `${accent}33`, borderRadius: 16, padding: "3px 14px", fontFamily: "sans-serif", fontWeight: 700, fontSize: 18, color: "rgba(255,255,255,0.6)" }}>
                  1 / {NUM_QUESTIONS}
                </span>
              </div>
              <p style={{ margin: 0, fontFamily: "sans-serif", fontWeight: 900, fontSize: 36, color: "#f1f5f9", lineHeight: 1.25 }}>
                {q1.question}
              </p>
            </div>
          </div>
        </div>

        {/* Timer placeholder */}
        <div style={{
          position: "absolute",
          top: TIMER_TOP,
          left: PAD_X,
          right: PAD_X,
          height: 22,
          borderRadius: 11,
          background: "rgba(255,255,255,0.08)",
        }} />

        {/* 2×2 answers */}
        <div style={{
          position: "absolute",
          top: ANSWERS_TOP,
          left: PAD_X,
          right: PAD_X,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gridTemplateRows: `${ANSWER_ROW_H}px ${ANSWER_ROW_H}px`,
          gap: ANSWER_GAP,
        }}>
          {q1.answers.map((ans: string, i: number) => (
            <div key={i} style={{
              height: ANSWER_ROW_H,
              padding: "1.5px",
              borderRadius: 20,
              background: `linear-gradient(135deg,${accent}99,${accent}44)`,
            }}>
              <div style={{
                borderRadius: 18,
                height: "100%",
                background: ANSWER_PALETTES[i]?.bg ?? "rgba(10,10,30,0.80)",
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "0 18px",
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: `${accent}cc`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "sans-serif", fontWeight: 900, fontSize: 22, color: "#fff", flexShrink: 0,
                }}>
                  {LETTERS[i]}
                </div>
                <span style={{ fontFamily: "sans-serif", fontWeight: 700, fontSize: 26, color: "#f1f5f9", lineHeight: 1.2, flex: 1 }}>
                  {ans}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Host at rest position */}
        <Host timing={timing} paddingTop={CARD_TOP} />
      </AbsoluteFill>

      {/* ─── Overlays texte (disparaissent en fin d'intro) ─── */}
      <AbsoluteFill style={{
        opacity: overlayFade,
        transform: `translateX(${shakeAmt * Math.sin(frame * 14)}px) translateY(${shakeAmt * Math.cos(frame * 10) * 0.4}px)`,
        pointerEvents: "none",
      }}>

        {/* Fond sombre semi-transparent derrière les textes */}
        <div style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.5) 50%, rgba(0,0,0,0.7) 100%)",
        }} />

        {/* Titre "DÉFI QUIZ" */}
        {titleFade > 0 && (
          <div style={{
            position: "absolute",
            top: 120,
            left: 0, right: 0,
            textAlign: "center",
            opacity: titleSp * titleFade,
            transform: `scale(${interpolate(titleSp, [0, 1], [0.5, 1])})`,
          }}>
            <div style={{
              display: "inline-block",
              background: "linear-gradient(135deg,rgba(0,0,0,0.6),rgba(10,0,40,0.5))",
              backdropFilter: "blur(12px)",
              borderRadius: 24,
              padding: "16px 48px",
              border: "1.5px solid rgba(255,255,255,0.12)",
            }}>
              <span style={{
                fontFamily: "sans-serif",
                fontWeight: 900,
                fontSize: 56,
                letterSpacing: 6,
                background: `linear-gradient(135deg,#fff,${accent})`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}>
                DÉFI QUIZ
              </span>
            </div>
          </div>
        )}

        {/* Hook ligne 1 */}
        {h1Op > 0 && h1Fade > 0 && (
          <div style={{
            position: "absolute",
            bottom: 580,
            left: 40, right: 40,
            opacity: h1Op * h1Fade,
            transform: `perspective(800px) rotateX(${interpolate(h1Sp, [0, 1], [22, 0])}deg) scale(${interpolate(h1Sp, [0, 1], [0.65, 1])})`,
            transformOrigin: "50% 100%",
          }}>
            <div style={{
              background: "linear-gradient(145deg, rgba(0,0,0,0.75), rgba(10,0,40,0.65))",
              backdropFilter: "blur(16px)",
              borderRadius: 28,
              padding: "32px 40px 28px",
              textAlign: "center",
              border: "1.5px solid rgba(255,255,255,0.12)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.7)",
            }}>
              <div style={{ fontFamily: "sans-serif", fontSize: 72, fontWeight: 900, lineHeight: 1.15, color: "white", textShadow: "0 3px 0 rgba(0,0,0,0.4), 0 6px 20px rgba(0,0,0,0.8)", marginBottom: 8 }}>
                {intro?.hookLine1 ?? ""}
              </div>
              <div style={{
                fontFamily: "sans-serif", fontSize: 80, fontWeight: 900, lineHeight: 1.1,
                background: "linear-gradient(135deg,#f43f5e,#ff6b6b,#fbbf24)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                filter: "drop-shadow(0 3px 0 rgba(180,40,60,0.6)) drop-shadow(0 8px 24px rgba(0,0,0,0.7))",
              }}>
                {intro?.hookLine2 ?? ""}
              </div>
            </div>
          </div>
        )}

        {/* Hook impact */}
        {h2Op > 0 && h2Fade > 0 && (
          <div style={{
            position: "absolute",
            bottom: 390,
            left: 40, right: 40,
            textAlign: "center",
            opacity: h2Op * h2Fade,
            transform: `perspective(600px) scale(${interpolate(h2Sp, [0, 1], [0.1, 1])}) rotateX(${interpolate(h2Sp, [0, 1], [-20, 0])}deg)`,
          }}>
            <span style={{
              fontFamily: "sans-serif",
              fontSize: 108,
              fontWeight: 900,
              letterSpacing: 6,
              color: "white",
              textShadow: "0 4px 0 rgba(0,0,0,0.4), 0 8px 0 rgba(0,0,0,0.2), 0 12px 40px rgba(0,0,0,0.8), 0 0 60px rgba(251,191,36,0.5)",
            }}>
              {intro?.hookImpact ?? "PROUVE-LE !"}
            </span>
          </div>
        )}

        {/* Badge N questions */}
        {badgeSp > 0.05 && badgeFade > 0 && (
          <div style={{
            position: "absolute",
            bottom: 280,
            left: 0, right: 0,
            display: "flex",
            justifyContent: "center",
            opacity: badgeSp * badgeFade,
            transform: `scale(${interpolate(badgeSp, [0, 1], [0.3, 1])})`,
          }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              background: "rgba(255,255,255,0.12)",
              backdropFilter: "blur(12px)",
              borderRadius: 60,
              padding: "16px 40px",
              border: "1.5px solid rgba(255,255,255,0.2)",
            }}>
              <span style={{ fontSize: 38 }}>⚽</span>
              <span style={{
                fontFamily: "sans-serif",
                fontWeight: 900,
                fontSize: 38,
                color: "white",
                letterSpacing: 2,
              }}>
                {NUM_QUESTIONS} questions
              </span>
            </div>
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
