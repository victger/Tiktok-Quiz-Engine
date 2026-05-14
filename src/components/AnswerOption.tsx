import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ANSWER_ROW_H } from "../engine/layout";
import { FONT_BODY } from "../fonts";

const OPTION_LETTERS = ["A", "B", "C", "D"];
const CARD_COLORS    = ["#e8433a", "#1a6fd4", "#f0a500", "#2da84e"];

type OptionState = "idle" | "correct" | "wrong" | "dimmed";

interface Props {
  index:       number;
  text:        string;
  image?:      string | null;
  state:       OptionState;
  appearFrame: number;
  accentColor: string;
}

export const AnswerOption: React.FC<Props> = ({ index, text, image, state, appearFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localFrame = frame - appearFrame;

  const slideProgress = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 120 },
    durationInFrames: 30,
  });
  const translateX = interpolate(slideProgress, [0, 1], [index % 2 === 0 ? -70 : 70, 0]);
  const opacity    = interpolate(slideProgress, [0, 1], [0, 1]);

  const isCorrect  = state === "correct";
  const isWrong    = state === "wrong";
  const dimOpacity = isWrong ? 0.42 : 1;

  let correctScale = 1;
  if (isCorrect) {
    const sc = spring({ frame: Math.max(0, localFrame), fps,
      config: { damping: 10, stiffness: 200 }, durationInFrames: 20 });
    correctScale = interpolate(sc, [0, 1], [1, 1.05]);
  }

  const bgColor    = isCorrect ? "#16a34a" : CARD_COLORS[index];
  const cardShadow = isCorrect
    ? "0 0 44px rgba(22,163,74,0.55), 0 10px 32px rgba(0,0,0,0.3)"
    : "0 6px 24px rgba(0,0,0,0.28)";

  const imgSrc = image ? staticFile(image.replace(/^public\//, "")) : null;

  return (
    <div style={{
      transform:    `translateX(${translateX}px) scale(${correctScale})`,
      opacity:      opacity * dimOpacity,
      height:       ANSWER_ROW_H,
      borderRadius: 22,
      overflow:     "hidden",
      background:   bgColor,
      boxShadow:    cardShadow,
      position:     "relative",
    }}>

      {/* Top shine */}
      <div style={{
        position:     "absolute",
        top:          0, left: 0, right: 0,
        height:       "46%",
        background:   "linear-gradient(to bottom, rgba(255,255,255,0.22), transparent)",
        borderRadius: "22px 22px 0 0",
        pointerEvents:"none",
      }} />

      {imgSrc ? (
        /* ── IMAGE CARD ── */
        <div style={{ display: "flex", height: "100%", position: "relative" }}>

          {/* Image strip — left */}
          <div style={{ position: "relative", width: 158, flexShrink: 0 }}>
            <div style={{
              position:           "absolute",
              top: -20, left: -20, right: -20, bottom: -20,
              backgroundImage:    `url("${imgSrc}")`,
              backgroundSize:     "cover",
              backgroundPosition: "center",
              filter:             "blur(14px)",
              opacity:            0.88,
            }} />
            <Img src={imgSrc} style={{
              position:       "absolute",
              inset:          0,
              width:          "100%",
              height:         "100%",
              objectFit:      "contain",
              objectPosition: "center",
            }} />
            {isWrong && <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.45)" }} />}
          </div>

          {/* Text area */}
          <div style={{
            flex:        1,
            display:     "flex",
            alignItems:  "center",
            padding:     "0 20px 0 20px",
            gap:         12,
          }}>
            <span style={{
              fontFamily: FONT_BODY,
              fontWeight: 800,
              fontSize:   40,
              color:      "#fff",
              lineHeight: 1.2,
              flex:       1,
            }}>
              {text}
            </span>
            {(isCorrect || isWrong) && (
              <span style={{ fontSize: 28, color: "#fff", flexShrink: 0, fontWeight: 900 }}>
                {isCorrect ? "✓" : "✗"}
              </span>
            )}
          </div>
        </div>

      ) : (
        /* ── TEXT-ONLY CARD ── */
        <div style={{
          height:         "100%",
          display:        "flex",
          alignItems:     "center",
          justifyContent: "center",
          padding:        "0 28px",
          gap:            16,
        }}>
          <span style={{
            fontFamily: FONT_BODY,
            fontWeight: 800,
            fontSize:   40,
            color:      "#fff",
            lineHeight: 1.2,
            flex:       1,
            minWidth:   0,
            textAlign:  "center",
          }}>
            {text}
          </span>
          {(isCorrect || isWrong) && (
            <span style={{ fontSize: 34, flexShrink: 0, color: "#fff", fontWeight: 900 }}>
              {isCorrect ? "✓" : "✗"}
            </span>
          )}
        </div>
      )}

    </div>
  );
};
