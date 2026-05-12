import React from "react";
import { spring, interpolate, useVideoConfig } from "remotion";
import { getAccentColor, getQuestion, NUM_QUESTIONS } from "../engine/timing";
import { ANSWERS_PADDING_X, VIDEO_WIDTH } from "../engine/layout";

const CARD_H   = 195;
const CARD_GAP = 14;

const STRIP_X = ANSWERS_PADDING_X;
const STRIP_W = VIDEO_WIDTH - ANSWERS_PADDING_X * 2;
const STRIP_Y = 740;
const STRIP_H = 860; // ~4 cards

const COL_GAP = 10;
const INNER_W = STRIP_W - 40; // 20px padding each side
const colW    = (INNER_W - COL_GAP) / 2;
const LABELS  = ["A", "B", "C", "D"];

// Simple answer pill — all shown cards are future questions
const AnswerPill: React.FC<{ letter: string; text: string; accent: string; isNext: boolean }> = (
  { letter, text, accent, isNext }
) => (
  <div style={{
    height:       40,
    borderRadius: 10,
    border:       `1.5px solid ${isNext ? `${accent}50` : "rgba(255,255,255,0.13)"}`,
    background:   isNext ? `${accent}18` : "rgba(255,255,255,0.05)",
    display:      "flex",
    alignItems:   "center",
    justifyContent: "center",
    gap:          8,
    padding:      "0 12px",
    overflow:     "hidden",
  }}>
    <span style={{
      fontFamily: "'Arial', sans-serif",
      fontWeight: 800,
      fontSize:   13,
      color:      isNext ? accent : "rgba(255,255,255,0.45)",
      flexShrink: 0,
    }}>
      {letter}
    </span>
    <span style={{
      fontFamily:   "'Arial', sans-serif",
      fontWeight:   700,
      fontSize:     16,
      color:        isNext ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.55)",
      whiteSpace:   "nowrap",
      overflow:     "hidden",
      textOverflow: "ellipsis",
    }}>
      {text}
    </span>
  </div>
);

interface Props {
  qi:         number;
  localFrame: number;
  topY?:      number;
}

export const UpcomingQueueStrip: React.FC<Props> = ({ qi, localFrame, topY }) => {
  const { fps } = useVideoConfig();

  // Only render questions that come AFTER the current one
  const upcoming = Array.from(
    { length: Math.max(0, NUM_QUESTIONS - qi - 1) },
    (_, j) => qi + 1 + j,
  );

  if (upcoming.length === 0) return null;

  const fadeIn = Math.min(1, localFrame / 22);

  return (
    <div style={{
      position:        "absolute",
      left:            STRIP_X,
      top:             topY ?? STRIP_Y,
      width:           STRIP_W,
      height:          STRIP_H,
      overflow:        "hidden",
      opacity:         fadeIn,
      maskImage:       "linear-gradient(to bottom, transparent 0, black 16px, black 822px, transparent 860px)",
      WebkitMaskImage: "linear-gradient(to bottom, transparent 0, black 16px, black 822px, transparent 860px)",
    }}>
      <div style={{ paddingTop: 8 }}>
        {upcoming.map((i, rank) => {
          const q      = getQuestion(i);
          const accent = getAccentColor(i);
          const isNext = rank === 0; // first upcoming = highlighted

          // Each card slides in with a small stagger
          const entryFr = Math.max(0, localFrame - rank * 8);
          const entrySp = spring({ frame: entryFr, fps,
            config: { damping: 16, stiffness: 110, mass: 0.9 }, durationInFrames: 30 });
          const cardOp  = interpolate(entrySp, [0, 1], [0, 1]);
          const cardY   = interpolate(entrySp, [0, 1], [24, 0]);

          return (
            <div
              key={i}
              style={{
                marginBottom:  CARD_GAP,
                borderRadius:  20,
                padding:       "16px 20px",
                background:    isNext
                  ? `linear-gradient(160deg, ${accent}38, rgba(8,8,24,0.92))`
                  : "rgba(255,255,255,0.05)",
                border:        `1.5px solid ${isNext ? `${accent}65` : "rgba(255,255,255,0.11)"}`,
                boxShadow:     isNext ? `0 6px 32px ${accent}28` : "none",
                opacity:       isNext ? cardOp : cardOp * 0.72,
                transform:     `translateY(${cardY}px)`,
                display:       "flex",
                flexDirection: "column",
                alignItems:    "center",   // ← centrage horizontal
                gap:           10,
                overflow:      "hidden",
              }}
            >
              {/* Header row — centré */}
              <div style={{
                display:        "flex",
                alignItems:     "center",
                justifyContent: "center",
                gap:            10,
                width:          "100%",
              }}>
                {isNext && (
                  <span style={{
                    fontFamily:    "'Arial', sans-serif",
                    fontWeight:    800,
                    fontSize:      12,
                    letterSpacing: 2.5,
                    textTransform: "uppercase",
                    color:         accent,
                    background:    `${accent}22`,
                    border:        `1px solid ${accent}55`,
                    borderRadius:  20,
                    padding:       "3px 10px",
                    flexShrink:    0,
                  }}>
                    Suivant
                  </span>
                )}
                <span style={{ fontSize: 22, lineHeight: 1, flexShrink: 0 }}>{q.emoji}</span>
                <span style={{
                  fontFamily:    "'Arial', sans-serif",
                  fontWeight:    800,
                  fontSize:      15,
                  letterSpacing: 1.5,
                  textTransform: "uppercase",
                  color:         isNext ? accent : "rgba(255,255,255,0.42)",
                }}>
                  Q{i + 1} · {q.category}
                </span>
              </div>

              {/* Question text — centré, lisible */}
              <div style={{
                fontFamily:   "'Arial Black', sans-serif",
                fontWeight:   900,
                fontSize:     isNext ? 24 : 20,
                lineHeight:   1.25,
                textAlign:    "center",
                color:        isNext ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.55)",
                overflow:     "hidden",
                display:      "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                width:        "100%",
                userSelect:   "none",
              } as React.CSSProperties}>
                {q.question}
              </div>

              {/* 2×2 answer grid */}
              <div style={{
                display:             "grid",
                gridTemplateColumns: `${colW}px ${colW}px`,
                gap:                 `6px ${COL_GAP}px`,
                width:               "100%",
              }}>
                {q.answers.map((ans, ai) => (
                  <AnswerPill
                    key={ai}
                    letter={LABELS[ai]}
                    text={ans}
                    accent={accent}
                    isNext={isNext}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
