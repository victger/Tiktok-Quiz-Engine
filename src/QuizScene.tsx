import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { AnswerOption } from "./components/AnswerOption";
import { Host } from "./components/Host";
import { TimerBar } from "./components/TimerBar";
import { UpcomingQueueStrip } from "./components/UpcomingQueueStrip";
import { Subtitles } from "./components/Subtitles";
import { getAccentColor, ACCENT_COLORS, getQuestion, getQuestionTiming, NUM_QUESTIONS, VIDEO_HEIGHT, VIDEO_WIDTH } from "./engine/timing";
import quizData from "../quiz.json";
import { ANSWER_GAP, ANSWER_ROW_H, ANSWERS_PADDING_X, storeAnswerTops } from "./engine/layout";

interface Props {
  qi: number;
}

type Phase = "QUESTION" | "ANSWERS" | "COUNTDOWN" | "REVEAL" | "ENTERTAINMENT";

function getPhase(localFrame: number, timing: ReturnType<typeof getQuestionTiming>): Phase {
  if (localFrame < timing.answersAppearStart) return "QUESTION";
  if (localFrame < timing.countdownStart) return "ANSWERS";
  if (localFrame < timing.revealStart) return "COUNTDOWN";
  if (localFrame < timing.entertainmentStart) return "REVEAL";
  return "ENTERTAINMENT";
}

export const QuizScene: React.FC<Props> = ({ qi }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame;

  const timing = getQuestionTiming(qi);
  const q = getQuestion(qi);
  const phase = getPhase(localFrame, timing);
  const accentColor = getAccentColor(qi);

  const cdLocal = localFrame - timing.countdownStart;

  // Question card slide-in
  const cardSpring = spring({
    frame: timing.immediateMode ? 0 : localFrame,
    fps,
    config: { damping: 14, stiffness: 130, mass: 0.9 },
    durationInFrames: 25,
  });
  const cardY = timing.immediateMode ? 0 : interpolate(cardSpring, [0, 1], [-60, 0]);
  const cardOp = timing.immediateMode ? 1 : interpolate(cardSpring, [0, 1], [0, 1]);

  // Reveal scale pop
  const revealLocalFrame = localFrame - timing.revealStart;
  const revealSpring = (phase === "REVEAL" || phase === "ENTERTAINMENT")
    ? spring({ frame: Math.max(0, revealLocalFrame), fps, config: { damping: 10, stiffness: 200 }, durationInFrames: 20 })
    : 0;
  const cardRevealScale = 1 + revealSpring * 0.025;
  const correctGlow = revealSpring > 0
    ? `0 0 ${36 * revealSpring}px rgba(74,222,128,0.5)`
    : "none";

  // Answer appear frames (staggered)
  const optionAppearFrames = [0, 1, 2, 3].map(
    (i) => timing.immediateMode ? 0 : timing.answersAppearStart + i * 14
  );

  function getOptionState(i: number): "idle" | "correct" | "wrong" | "dimmed" {
    if (phase !== "REVEAL" && phase !== "ENTERTAINMENT") return "idle";
    if (i === q.correctIndex) return "correct";
    return "wrong";
  }

  // Layout — card grows when there's a question image
  const PAD_X = ANSWERS_PADDING_X;
  const CARD_TOP = 90;
  const CARD_H = q.questionImage ? 520 : 268;
  const TIMER_TOP = CARD_TOP + CARD_H + 24;
  const ANSWERS_TOP = TIMER_TOP + 24 + 28;
  const SUBTITLE_TOP = ANSWERS_TOP + 2 * ANSWER_ROW_H + ANSWER_GAP;
  const SUBTITLE_H = 160;
  const STRIP_TOP = SUBTITLE_TOP + SUBTITLE_H;

  // Store answer tops for Host pointing
  storeAnswerTops([
    ANSWERS_TOP,
    ANSWERS_TOP,
    ANSWERS_TOP + ANSWER_ROW_H + ANSWER_GAP,
    ANSWERS_TOP + ANSWER_ROW_H + ANSWER_GAP,
  ]);

  const isReveal = phase === "REVEAL" || phase === "ENTERTAINMENT";

  // Screen shake at reveal start
  const rlf = Math.max(0, revealLocalFrame);
  const shakeDecay = isReveal ? Math.max(0, 1 - rlf / 26) : 0;
  const shakeX = Math.sin(rlf * 2.3) * 24 * shakeDecay;
  const shakeY = Math.cos(rlf * 1.8) * 13 * shakeDecay;

  // Next question preview
  const nextQi = qi + 1;
  const hasNextQ = nextQi < NUM_QUESTIONS;
  const nextQ = hasNextQ ? getQuestion(nextQi) : null;
  const nextAccent = hasNextQ ? getAccentColor(nextQi) : "#fff";
  const texts = (quizData as any).texts;

  return (
    <div style={{
      position: "absolute",
      width: VIDEO_WIDTH,
      height: VIDEO_HEIGHT,
      transform: `translate(${shakeX}px, ${shakeY}px)`,
    }}>

      {/* Progress dots + category header */}
      <div style={{
        position: "absolute",
        top: 28,
        left: PAD_X,
        right: PAD_X,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {Array.from({ length: NUM_QUESTIONS }).map((_, i) => (
            <div key={i} style={{
              height: 10,
              width: i === qi ? 42 : 18,
              borderRadius: 5,
              background: i < qi
                ? "linear-gradient(90deg,#4ade80,#22d3ee)"
                : i === qi
                ? `linear-gradient(90deg,${accentColor},${accentColor}88)`
                : "rgba(255,255,255,0.22)",
              boxShadow: i === qi ? `0 0 12px ${accentColor}90` : "none",
            }} />
          ))}
        </div>
        {q.category && (
          <span style={{
            fontFamily: "'Arial', sans-serif",
            fontWeight: 800,
            fontSize: 20,
            letterSpacing: 2,
            textTransform: "uppercase" as const,
            color: accentColor,
            background: `${accentColor}22`,
            border: `1.5px solid ${accentColor}55`,
            borderRadius: 20,
            padding: "4px 14px",
            textShadow: `0 0 12px ${accentColor}66`,
          }}>
            {q.category}
          </span>
        )}
      </div>

      {/* Next question preview — visible during ENTERTAINMENT */}
      {hasNextQ && nextQ && phase === "ENTERTAINMENT" && (() => {
        const previewSp = spring({ frame: Math.max(0, localFrame - timing.entertainmentStart - 10), fps, config: { damping: 14, stiffness: 120 }, durationInFrames: 30 });
        return (
          <div style={{
            position: "absolute",
            top: CARD_TOP - 2,
            left: PAD_X,
            right: PAD_X,
            opacity: interpolate(previewSp, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(previewSp, [0, 1], [-20, 0])}px)`,
          }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              background: `linear-gradient(135deg,${nextAccent}30,rgba(10,10,30,0.82))`,
              border: `2px solid ${nextAccent}55`,
              borderRadius: 24,
              padding: "18px 28px",
              boxShadow: `0 0 20px ${nextAccent}30`,
            }}>
              <span style={{ fontSize: 40, lineHeight: 1, flexShrink: 0 }}>{nextQ.emoji}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "'Arial', sans-serif", fontWeight: 800, fontSize: 20, letterSpacing: 3, textTransform: "uppercase" as const, color: nextAccent, marginBottom: 4 }}>
                  {texts?.nextQuestion ?? "Question suivante"}
                </div>
                <div style={{
                  fontFamily: "'Arial', sans-serif",
                  fontSize: 30,
                  fontWeight: 800,
                  color: "rgba(255,255,255,0.50)",
                  lineHeight: 1.2,
                  whiteSpace: "nowrap" as const,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  filter: "blur(3px)",
                }}>
                  {nextQ.question}
                </div>
              </div>
              <span style={{ fontSize: 36, color: nextAccent, flexShrink: 0 }}>›</span>
            </div>
          </div>
        );
      })()}

      {/* Question card */}
      <div
        style={{
          position: "absolute",
          top: CARD_TOP,
          left: PAD_X,
          right: PAD_X,
          height: CARD_H,
          transform: `translateY(${cardY}px) scale(${cardRevealScale})`,
          opacity: cardOp,
          transformOrigin: "top center",
          display: phase === "ENTERTAINMENT" && hasNextQ ? "none" : undefined,
        }}
      >
        <div
          style={{
            borderRadius:        28,
            height:              "100%",
            overflow:            "hidden",
            background:          isReveal ? "#f0fdf4" : "rgba(255,255,255,0.97)",
            boxShadow:           correctGlow !== "none"
              ? `${correctGlow}, 0 32px 80px rgba(0,0,0,0.45)`
              : "0 32px 80px rgba(0,0,0,0.45), 0 8px 24px rgba(0,0,0,0.18)",
            display:             "flex",
            flexDirection:       "column",
            alignItems:          "center",
            justifyContent:      "center",
            padding:             "34px 40px 28px",
            gap:                 20,
            textAlign:           "center",
            position:            "relative",
          }}
        >
          {/* Top accent bar */}
          <div style={{
            position:     "absolute",
            top: 0, left: 0, right: 0,
            height:       9,
            background:   isReveal
              ? "#16a34a"
              : `linear-gradient(90deg, ${accentColor}, ${accentColor}bb)`,
            borderRadius: "28px 28px 0 0",
          }} />

          {/* Question text */}
          <p style={{
            margin:      0,
            fontFamily:  "'Arial Black', sans-serif",
            fontWeight:  900,
            fontSize:    44,
            color:       "#0f172a",
            lineHeight:  1.25,
            textAlign:   "center",
          }}>
            {q.question}
          </p>

          {/* Image — fits entirely, any aspect ratio */}
          {q.questionImage && (() => {
            const imgPath = staticFile(q.questionImage.replace(/^public\//, ""));
            return (
              <div style={{ position: "relative", width: "100%", height: 312 }}>
                <div style={{
                  position:           "absolute",
                  top: -12, left: -12, right: -12, bottom: -12,
                  backgroundImage:    `url("${imgPath}")`,
                  backgroundSize:     "cover",
                  backgroundPosition: "center",
                  filter:             "blur(20px)",
                  opacity:            0.22,
                }} />
                <Img src={imgPath} style={{
                  position:       "absolute",
                  inset:          0,
                  width:          "100%",
                  height:         "100%",
                  objectFit:      "contain",
                  objectPosition: "center",
                  borderRadius:   14,
                }} />
              </div>
            );
          })()}
        </div>
      </div>

      {/* Timer bar */}
      {(phase === "COUNTDOWN" || phase === "REVEAL" || phase === "ENTERTAINMENT") && (
        <div
          style={{
            position: "absolute",
            top: TIMER_TOP,
            left: PAD_X,
            right: PAD_X,
          }}
        >
          <TimerBar
            countdownFrames={timing.countdownFrames}
            localFrame={Math.min(timing.countdownFrames, Math.max(0, cdLocal))}
            accentColor={accentColor}
          />
        </div>
      )}

      {/* 2×2 Answer grid */}
      <div
        style={{
          position: "absolute",
          top: ANSWERS_TOP,
          left: PAD_X,
          right: PAD_X,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gridTemplateRows: `${ANSWER_ROW_H}px ${ANSWER_ROW_H}px`,
          gap: ANSWER_GAP,
        }}
      >
        {q.answers.map((ans, i) => {
          const isWrongAtReveal = isReveal && i !== q.correctIndex;
          const flyOff = isWrongAtReveal
            ? spring({ frame: Math.max(0, rlf - 4), fps, config: { damping: 16, stiffness: 420 }, durationInFrames: 18 })
            : 0;
          const flyX = isWrongAtReveal ? interpolate(flyOff, [0, 1], [0, i % 2 === 0 ? -1200 : 1200]) : 0;
          const flyOp = isWrongAtReveal ? interpolate(flyOff, [0, 0.2, 1], [1, 1, 0]) : 1;
          return (
            <div key={i} style={{ transform: `translateX(${flyX}px)`, opacity: flyOp }}>
              <AnswerOption
                index={i}
                text={ans}
                image={q.answerImages?.[i]}
                state={getOptionState(i)}
                appearFrame={optionAppearFrames[i]}
                accentColor={accentColor}
              />
            </div>
          );
        })}
      </div>

      {/* ── Reveal animation overlay ── */}
      {isReveal && (() => {
        // 1. Bright green flash
        const flashOp = interpolate(rlf, [0, 4, 22], [0.68, 0.68, 0], { extrapolateRight: "clamp" });

        // 2. Shockwave ring expanding from center
        const ringR  = interpolate(rlf, [0, 38], [0, 1000], { extrapolateRight: "clamp" });
        const ringOp = interpolate(rlf, [0, 3, 38], [0, 0.75, 0], { extrapolateRight: "clamp" });

        // 3. Stamp: crashes in from BIG (2.8×) → normal, with a bounce
        const stampSp = spring({ frame: Math.min(rlf, 22), fps, config: { damping: 10, stiffness: 540 } });
        const stampScale = interpolate(stampSp, [0, 1], [2.8, 1]);
        const stampRot   = interpolate(stampSp, [0, 1], [-6, 0]);
        const stampOp    = interpolate(rlf, [0, 5, 58, 78], [0, 1, 1, 0], { extrapolateRight: "clamp" });

        return (
          <>
            {/* Green flash */}
            {flashOp > 0.01 && (
              <div style={{
                position: "absolute", inset: 0,
                background: "rgba(22,163,74,0.72)",
                opacity: flashOp,
                pointerEvents: "none",
                zIndex: 80,
              }} />
            )}

            {/* Shockwave ring */}
            {ringOp > 0.01 && (
              <div style={{
                position: "absolute",
                left: VIDEO_WIDTH / 2 - ringR,
                top: VIDEO_HEIGHT / 2 - ringR,
                width: ringR * 2,
                height: ringR * 2,
                borderRadius: "50%",
                border: `8px solid rgba(74,222,128,${ringOp})`,
                boxShadow: `0 0 32px rgba(74,222,128,${ringOp * 0.6})`,
                pointerEvents: "none",
                zIndex: 82,
              }} />
            )}

            {/* STAMP text */}
            <div style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              pointerEvents: "none",
              zIndex: 90,
              opacity: stampOp,
              transform: `scale(${stampScale}) rotate(${stampRot}deg)`,
            }}>
              <div style={{
                background: "#15803d",
                borderRadius: 24,
                padding: "18px 52px",
                border: "6px solid rgba(255,255,255,0.95)",
                boxShadow: "0 0 90px rgba(22,163,74,1), 0 0 160px rgba(74,222,128,0.55), 0 10px 40px rgba(0,0,0,0.45)",
              }}>
                <span style={{
                  fontFamily: "'Arial Black', sans-serif",
                  fontWeight: 900,
                  fontSize: 76,
                  color: "#fff",
                  letterSpacing: 2,
                  textTransform: "uppercase" as const,
                  textShadow: "0 4px 0 rgba(0,0,0,0.4), 0 0 40px rgba(255,255,255,0.55)",
                }}>
                  {texts?.correctAnswer ?? "Bonne réponse !"}
                </span>
              </div>
            </div>
          </>
        );
      })()}

      {/* Host */}
      <Host timing={timing} paddingTop={CARD_TOP} />

      {/* Scrolling question queue — left half, below answer grid */}
      <UpcomingQueueStrip qi={qi} localFrame={localFrame} topY={STRIP_TOP} />

      {/* Karaoke subtitles — just below the answer cards */}
      {(quizData.meta as any).subtitles && (
        <div style={{
          position:     "absolute",
          left:         0,
          right:        0,
          top:          SUBTITLE_TOP,
          height:       SUBTITLE_H,
          pointerEvents:"none",
        }}>
          <Subtitles
            text={q.questionAudio}
            localStart={timing.countdownStart}
            audioDurationFrames={timing.qAudioFrames}
            audioKey={`q${qi + 1}`}
          />
          <Subtitles
            text={q.revealAudio}
            localStart={timing.revealStart}
            audioDurationFrames={timing.revealAudioFrames}
            audioKey={`reveal${qi + 1}`}
          />
          <Subtitles
            text={q.entertainment}
            localStart={timing.countdownStart + timing.qAudioFrames}
            audioDurationFrames={timing.entertainmentAudioFrames}
            audioKey={`entertainment${qi + 1}`}
          />
        </div>
      )}
    </div>
  );
};
