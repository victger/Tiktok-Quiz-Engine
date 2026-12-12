import React from "react";
import { spring, interpolate, useVideoConfig } from "remotion";
import { getAccentColor, getQuestion, numQuestions } from "../engine/timing";
import { ANSWERS_PADDING_X, VIDEO_WIDTH } from "../engine/layout";
import { FONT_DISPLAY, FONT_BODY } from "../fonts";

const STRIP_X = ANSWERS_PADDING_X;
const STRIP_W = VIDEO_WIDTH - ANSWERS_PADDING_X * 2;

// Colors matching AnswerOption gradients
const PILL_BG     = [
  "linear-gradient(90deg,rgba(127,29,29,0.55),rgba(220,38,38,0.22))",
  "linear-gradient(90deg,rgba(30,58,138,0.55),rgba(37,99,235,0.22))",
  "linear-gradient(90deg,rgba(120,53,15,0.55),rgba(217,119,6,0.22))",
  "linear-gradient(90deg,rgba(20,83,45,0.55),rgba(22,163,74,0.22))",
];
const PILL_BORDER = ["#dc262650","#2563eb50","#d9770650","#16a34a50"];
const PILL_LETTER = ["#f87171","#60a5fa","#fbbf24","#4ade80"];
const LABELS      = ["A","B","C","D"];

const AnswerPill: React.FC<{
  letter: string;
  text:   string;
  lIdx:   number;
  accent: string;
}> = ({ letter, text, lIdx, accent }) => (
  <div style={{
    height:         44,
    borderRadius:   10,
    border:         `1.5px solid ${PILL_BORDER[lIdx]}`,
    background:     PILL_BG[lIdx],
    display:        "flex",
    alignItems:     "center",
    gap:            8,
    padding:        "0 12px",
    overflow:       "hidden",
  }}>
    <span style={{
      fontFamily:  FONT_DISPLAY,
      fontWeight:  900,
      fontSize:    14,
      color:       PILL_LETTER[lIdx],
      flexShrink:  0,
    }}>
      {letter}
    </span>
    <span style={{
      fontFamily:   FONT_BODY,
      fontWeight:   700,
      fontSize:     17,
      color:        "rgba(255,255,255,0.82)",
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

export const UpcomingQueueStrip: React.FC<Props> = ({ qi, localFrame, topY = 1540 }) => {
  const { fps } = useVideoConfig();

  const upcoming = Array.from(
    { length: Math.max(0, numQuestions() - qi - 1) },
    (_, j) => qi + 1 + j,
  );

  if (upcoming.length === 0) return null;

  const fadeIn = Math.min(1, localFrame / 22);

  return (
    <div style={{
      position:        "absolute",
      left:            STRIP_X,
      top:             topY,
      width:           STRIP_W,
      opacity:         fadeIn,
      display:         "flex",
      flexDirection:   "column",
      gap:             10,
      maskImage:       "linear-gradient(to bottom, black 0%, black 85%, transparent 100%)",
      WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 85%, transparent 100%)",
    }}>
      {upcoming.map((i, rank) => {
        const q      = getQuestion(i);
        const accent = getAccentColor(i);
        const isNext = rank === 0;

        const entryFr = Math.max(0, localFrame - rank * 10);
        const entrySp = spring({ frame: entryFr, fps,
          config: { damping: 16, stiffness: 110, mass: 0.9 }, durationInFrames: 30 });
        const cardOp = interpolate(entrySp, [0, 1], [0, 1]);
        const cardY  = interpolate(entrySp, [0, 1], [20, 0]);

        if (isNext) {
          /* ── FEATURED "NEXT" CARD ── */
          return (
            <div key={i} style={{
              opacity:       cardOp,
              transform:     `translateY(${cardY}px)`,
              borderRadius:  22,
              overflow:      "hidden",
              background:    `linear-gradient(145deg, ${accent}35 0%, rgba(6,6,20,0.92) 60%)`,
              border:        `1.5px solid ${accent}60`,
              boxShadow:     `0 8px 40px ${accent}28, inset 0 1px 0 rgba(255,255,255,0.08)`,
              display:       "flex",
              flexDirection: "row",
            }}>
              {/* Left accent stripe */}
              <div style={{
                width:      5,
                flexShrink: 0,
                background: `linear-gradient(to bottom, ${accent}, ${accent}44)`,
              }} />

              <div style={{
                flex:          1,
                padding:       "16px 18px 16px 16px",
                display:       "flex",
                flexDirection: "column",
                alignItems:    "center",
                gap:           10,
              }}>
                {/* Header row — centré */}
                <div style={{
                  display:        "flex",
                  alignItems:     "center",
                  justifyContent: "center",
                  gap:            10,
                  width:          "100%",
                }}>
                  {/* NEXT badge */}
                  <div style={{
                    background:    `${accent}28`,
                    border:        `1px solid ${accent}55`,
                    borderRadius:  20,
                    padding:       "3px 10px",
                    display:       "flex",
                    alignItems:    "center",
                    gap:           5,
                  }}>
                    <div style={{
                      width:        6,
                      height:       6,
                      borderRadius: "50%",
                      background:   accent,
                      boxShadow:    `0 0 6px ${accent}`,
                      flexShrink:   0,
                    }} />
                    <span style={{
                      fontFamily:    FONT_DISPLAY,
                      fontWeight:    800,
                      fontSize:      11,
                      letterSpacing: 2,
                      textTransform: "uppercase" as const,
                      color:         accent,
                    }}>
                      Suivant
                    </span>
                  </div>

                  <span style={{ fontSize: 26, lineHeight: 1 }}>{q.emoji}</span>

                  {/* Q number */}
                  <span style={{
                    fontFamily:    FONT_DISPLAY,
                    fontWeight:    800,
                    fontSize:      12,
                    letterSpacing: 1.5,
                    textTransform: "uppercase" as const,
                    color:         "rgba(255,255,255,0.40)",
                  }}>
                    Q{i + 1}
                  </span>
                </div>

                {/* Question text — centré */}
                <div style={{
                  fontFamily:      FONT_BODY,
                  fontWeight:      900,
                  fontSize:        22,
                  lineHeight:      1.3,
                  textAlign:       "center",
                  color:           "rgba(255,255,255,0.92)",
                  display:         "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical" as const,
                  overflow:        "hidden",
                  width:           "100%",
                } as React.CSSProperties}>
                  {q.question}
                </div>

                {/* Answer pills 2×2 */}
                <div style={{
                  display:             "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap:                 6,
                  width:               "100%",
                }}>
                  {q.answers.map((ans, ai) => (
                    <AnswerPill
                      key={ai}
                      letter={LABELS[ai]}
                      text={ans}
                      lIdx={ai}
                      accent={accent}
                    />
                  ))}
                </div>
              </div>
            </div>
          );
        }

        /* ── COMPACT "LATER" CARD ── */
        return (
          <div key={i} style={{
            opacity:        cardOp * 0.65,
            transform:      `translateY(${cardY}px)`,
            borderRadius:   14,
            background:     "rgba(255,255,255,0.05)",
            border:         "1.5px solid rgba(255,255,255,0.10)",
            padding:        "10px 16px",
            display:        "flex",
            alignItems:     "center",
            justifyContent: "center",
            gap:            12,
          }}>
            {/* Rank badge */}
            <div style={{
              width:          28,
              height:         28,
              borderRadius:   "50%",
              background:     `${accent}25`,
              border:         `1px solid ${accent}40`,
              display:        "flex",
              alignItems:     "center",
              justifyContent: "center",
              flexShrink:     0,
            }}>
              <span style={{
                fontFamily: FONT_DISPLAY,
                fontWeight: 900,
                fontSize:   13,
                color:      accent,
              }}>
                {rank + 1}
              </span>
            </div>

            <span style={{ fontSize: 20, lineHeight: 1, flexShrink: 0 }}>{q.emoji}</span>

            <span style={{
              fontFamily:   FONT_BODY,
              fontWeight:   700,
              fontSize:     17,
              color:        "rgba(255,255,255,0.55)",
              whiteSpace:   "nowrap",
              overflow:     "hidden",
              textOverflow: "ellipsis",
              maxWidth:     500,
            }}>
              {q.question}
            </span>

            <span style={{
              fontFamily:    FONT_DISPLAY,
              fontWeight:    800,
              fontSize:      12,
              letterSpacing: 1,
              color:         `${accent}99`,
              flexShrink:    0,
            }}>
              Q{i + 1}
            </span>
          </div>
        );
      })}
    </div>
  );
};
