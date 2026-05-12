import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { NUM_QUESTIONS } from "../engine/timing";
import quizData from "../../quiz.json";

interface Props {
  questionsRemaining: number;
}

export const EngagementScene: React.FC<Props> = ({ questionsRemaining }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const opacity = interpolate(
    frame,
    [0, 10, durationInFrames - 14, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const titleSp = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 9, stiffness: 230 } });
  const titleY  = interpolate(titleSp, [0, 1], [-220, 0]);
  const titleOp = interpolate(frame, [4, 20], [0, 1], { extrapolateRight: "clamp" });

  const likeSp = spring({ frame: Math.max(0, frame - 14), fps, config: { damping: 11, stiffness: 250 } });
  const likeX  = interpolate(likeSp, [0, 1], [-760, 0]);

  const followSp = spring({ frame: Math.max(0, frame - 20), fps, config: { damping: 11, stiffness: 250 } });
  const followX  = interpolate(followSp, [0, 1], [760, 0]);

  const pulse     = 1 + Math.sin(frame * 0.13) * 0.035;
  const glowAlpha = 0.55 + Math.sin(frame * 0.16) * 0.20;

  const progressOp = interpolate(frame, [40, 60], [0, 1], { extrapolateRight: "clamp" });
  const doneBefore = NUM_QUESTIONS - questionsRemaining;

  const engT     = frame / fps;
  const engTiltX = Math.sin(engT * 0.19) * 2.2;
  const engTiltY = Math.cos(engT * 0.15) * 3.2;

  const lineW = interpolate(frame, [12, 55], [0, 480], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill>
      {/* Neon lines */}
      <div style={{ position: "absolute", top: "32%", left: 0, width: lineW, height: 1.5, background: "linear-gradient(90deg, transparent, #f43f5e, #f59e0b)", boxShadow: "0 0 14px #f43f5e" }} />
      <div style={{ position: "absolute", top: "32%", right: 0, width: lineW, height: 1.5, background: "linear-gradient(270deg, transparent, #7c3aed, #06b6d4)", boxShadow: "0 0 14px #7c3aed" }} />
      <div style={{ position: "absolute", top: "68%", left: 0, width: lineW, height: 1.5, background: "linear-gradient(90deg, transparent, #7c3aed, #06b6d4)", boxShadow: "0 0 14px #06b6d4" }} />
      <div style={{ position: "absolute", top: "68%", right: 0, width: lineW, height: 1.5, background: "linear-gradient(270deg, transparent, #f43f5e, #f59e0b)", boxShadow: "0 0 14px #f59e0b" }} />

      {/* 3D container */}
      <div style={{ position: "absolute", inset: 0, perspective: "900px", perspectiveOrigin: "50% 50%" }}>
        <div
          style={{
            position: "absolute", inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 32px",
            gap: 32,
            transform: `rotateX(${engTiltX}deg) rotateY(${engTiltY}deg)`,
            transformStyle: "preserve-3d",
          }}
        >
          {/* Title */}
          <div
            style={{
              transform: `translateY(${titleY}px) translateZ(40px)`,
              opacity: titleOp,
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontFamily: "'Arial Black', sans-serif",
                fontSize: 88,
                fontWeight: 900,
                lineHeight: 1.05,
                background: "linear-gradient(135deg, #ffffff, #fbbf24, #f97316)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                letterSpacing: -1,
              }}
            >
              {(quizData as any).texts?.engagementTitle ?? "T'as aimé ce quiz ?"}
            </div>
            <div style={{ fontSize: 60, lineHeight: 1, marginTop: 6 }}>🔥</div>
          </div>

          {/* Two cards */}
          <div style={{ display: "flex", gap: 18, width: "100%" }}>

            {/* LIKE card */}
            <div
              style={{
                flex: 1,
                transform: `translateX(${likeX}px) scale(${pulse}) translateZ(30px)`,
                background: "linear-gradient(135deg, #f43f5e, #e11d48, #fb923c)",
                padding: "2px",
                borderRadius: 34,
                boxShadow: `0 0 70px rgba(244,63,94,${glowAlpha}), 0 0 140px rgba(244,63,94,0.28)`,
              }}
            >
              <div
                style={{
                  background: "rgba(6,0,16,0.86)",
                  borderRadius: 32,
                  backdropFilter: "blur(22px)",
                  WebkitBackdropFilter: "blur(22px)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "46px 16px",
                  gap: 18,
                }}
              >
                <div style={{ fontSize: 112, lineHeight: 1, filter: "drop-shadow(0 0 20px rgba(244,63,94,0.9))" }}>❤️</div>
                <div
                  style={{
                    fontFamily: "'Arial Black', sans-serif",
                    fontSize: 60,
                    fontWeight: 900,
                    color: "#f43f5e",
                    textShadow: "0 0 40px rgba(244,63,94,0.9)",
                    letterSpacing: 2,
                  }}
                >
                  LIKE
                </div>
                <div
                  style={{
                    fontFamily: "'Arial', sans-serif",
                    fontSize: 28,
                    color: "rgba(255,255,255,0.55)",
                    textAlign: "center",
                    lineHeight: 1.3,
                  }}
                >
                  Ça m'encourage !
                </div>
              </div>
            </div>

            {/* FOLLOW card */}
            <div
              style={{
                flex: 1,
                transform: `translateX(${followX}px) scale(${pulse}) translateZ(-20px)`,
                background: "linear-gradient(135deg, #7c3aed, #6366f1, #06b6d4)",
                padding: "2px",
                borderRadius: 34,
                boxShadow: `0 0 70px rgba(124,58,237,${glowAlpha}), 0 0 140px rgba(6,182,212,0.28)`,
              }}
            >
              <div
                style={{
                  background: "rgba(4,0,18,0.86)",
                  borderRadius: 32,
                  backdropFilter: "blur(22px)",
                  WebkitBackdropFilter: "blur(22px)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "46px 16px",
                  gap: 18,
                }}
              >
                <div style={{ fontSize: 112, lineHeight: 1, filter: "drop-shadow(0 0 20px rgba(124,58,237,0.9))" }}>🔔</div>
                <div
                  style={{
                    fontFamily: "'Arial Black', sans-serif",
                    fontSize: 48,
                    fontWeight: 900,
                    color: "#a78bfa",
                    textShadow: "0 0 40px rgba(124,58,237,0.9)",
                    letterSpacing: 1,
                  }}
                >
                  SUIS-MOI !
                </div>
                <div
                  style={{
                    fontFamily: "'Arial', sans-serif",
                    fontSize: 28,
                    color: "rgba(255,255,255,0.55)",
                    textAlign: "center",
                    lineHeight: 1.3,
                  }}
                >
                  Prochain quiz bientôt !
                </div>
              </div>
            </div>
          </div>

          {/* Progress bar + text */}
          <div style={{ opacity: progressOp, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <div style={{ display: "flex", gap: 10 }}>
              {Array.from({ length: NUM_QUESTIONS }).map((_, i) => {
                const done = i < doneBefore;
                return (
                  <div
                    key={i}
                    style={{
                      height: 10,
                      width: done ? 52 : 28,
                      borderRadius: 5,
                      background: done
                        ? "linear-gradient(90deg, #4ade80, #16a34a)"
                        : "rgba(255,255,255,0.18)",
                      boxShadow: done ? "0 0 10px #4ade8080" : "none",
                    }}
                  />
                );
              })}
            </div>
            <div
              style={{
                fontFamily: "'Arial', sans-serif",
                fontSize: 42,
                fontWeight: 700,
                color: "rgba(255,255,255,0.75)",
                textAlign: "center",
              }}
            >
              ⚡ Plus que {questionsRemaining} question{questionsRemaining !== 1 ? "s" : ""} !
            </div>
          </div>
        </div>
      </div>

      {/* Opacity overlay (separate from 3D context) */}
      <AbsoluteFill style={{ opacity, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
