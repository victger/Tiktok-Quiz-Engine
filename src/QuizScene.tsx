import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { AnswerOption } from "./components/AnswerOption";
import { Host } from "./components/Host";
import { TimerBar } from "./components/TimerBar";
import { UpcomingQueueStrip } from "./components/UpcomingQueueStrip";
import { Subtitles } from "./components/Subtitles";
import { getAccentColor, getQuestion, getQuestionTiming, numQuestions, VIDEO_HEIGHT, VIDEO_WIDTH, getQuiz, hasStaticFile } from "./engine/timing";
import { ANSWER_COL_W, ANSWER_GAP, ANSWER_ROW_H, ANSWERS_PADDING_X, storeAnswerTops } from "./engine/layout";
import { FONT_DISPLAY, FONT_BODY } from "./fonts";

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
  const qImage = hasStaticFile(q.questionImage) ? q.questionImage! : null;
  const CARD_H = qImage ? 520 : 268;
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
  const hasNextQ = nextQi < numQuestions();
  const nextQ = hasNextQ ? getQuestion(nextQi) : null;
  const nextAccent = hasNextQ ? getAccentColor(nextQi) : "#fff";
  const texts = getQuiz().texts;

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
          {Array.from({ length: numQuestions() }).map((_, i) => (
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
            fontFamily: FONT_DISPLAY,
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

      {/* Next question teaser — visible during ENTERTAINMENT */}
      {hasNextQ && nextQ && phase === "ENTERTAINMENT" && (() => {
        const entF   = Math.max(0, localFrame - timing.entertainmentStart);
        const prevSp = spring({ frame: Math.max(0, entF - 6), fps,
          config: { damping: 14, stiffness: 120 }, durationInFrames: 30 });
        const teaserOp = interpolate(prevSp, [0, 1], [0, 1]);
        const teaserY  = interpolate(prevSp, [0, 1], [-28, 0]);

        // Pulsing glow on the border
        const glowPulse = 0.45 + 0.25 * Math.sin(entF * 0.18);

        return (
          <div style={{
            position:  "absolute",
            top:       CARD_TOP - 2,
            left:      PAD_X,
            right:     PAD_X,
            height:    CARD_H,
            opacity:   teaserOp,
            transform: `translateY(${teaserY}px)`,
          }}>
            <div style={{
              height:        "100%",
              borderRadius:  28,
              overflow:      "hidden",
              background:    `linear-gradient(145deg, ${nextAccent}28 0%, rgba(4,4,18,0.95) 55%, ${nextAccent}14 100%)`,
              border:        `2px solid ${nextAccent}${Math.round(glowPulse * 255).toString(16).padStart(2,"0")}`,
              boxShadow:     `0 0 60px ${nextAccent}35, 0 12px 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.07)`,
              display:       "flex",
              flexDirection: "column",
              alignItems:    "center",
              justifyContent:"center",
              gap:           18,
              position:      "relative",
            }}>
              {/* Top accent bar */}
              <div style={{
                position:     "absolute",
                top: 0, left: 0, right: 0,
                height:       13,
                background:   `linear-gradient(90deg, ${nextAccent}, ${nextAccent}99)`,
                borderRadius: "28px 28px 0 0",
                boxShadow:    `0 2px 14px ${nextAccent}66`,
              }} />

              {/* "PROCHAINE QUESTION" label */}
              <div style={{
                display:    "flex",
                alignItems: "center",
                gap:        10,
                marginTop:  10,
              }}>
                <div style={{
                  width:        8,
                  height:       8,
                  borderRadius: "50%",
                  background:   nextAccent,
                  boxShadow:    `0 0 10px ${nextAccent}`,
                  opacity:      0.7 + 0.3 * Math.sin(entF * 0.22),
                }} />
                <span style={{
                  fontFamily:    FONT_DISPLAY,
                  fontWeight:    800,
                  fontSize:      18,
                  letterSpacing: 3.5,
                  textTransform: "uppercase" as const,
                  color:         nextAccent,
                  textShadow:    `0 0 20px ${nextAccent}88`,
                }}>
                  {texts?.nextQuestion ?? "Question suivante"}
                </span>
                <div style={{
                  width:        8,
                  height:       8,
                  borderRadius: "50%",
                  background:   nextAccent,
                  boxShadow:    `0 0 10px ${nextAccent}`,
                  opacity:      0.7 + 0.3 * Math.sin(entF * 0.22 + 1),
                }} />
              </div>

              {/* Big emoji */}
              <div style={{
                fontSize:   72,
                lineHeight: 1,
                filter:     `drop-shadow(0 0 18px ${nextAccent}88)`,
                transform:  `scale(${1 + 0.03 * Math.sin(entF * 0.12)})`,
              }}>
                {nextQ.emoji}
              </div>

              {/* Blurred question text */}
              <div style={{
                padding:       "0 36px",
                textAlign:     "center",
                fontFamily:    FONT_BODY,
                fontWeight:    900,
                fontSize:      36,
                color:         "rgba(255,255,255,0.55)",
                lineHeight:    1.25,
                filter:        "blur(5px)",
                userSelect:    "none",
                overflow:      "hidden",
                display:       "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical" as const,
              } as React.CSSProperties}>
                {nextQ.question}
              </div>

              {/* Bottom "reveal soon" dots */}
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {[0, 1, 2].map(d => (
                  <div key={d} style={{
                    width:        10,
                    height:       10,
                    borderRadius: "50%",
                    background:   nextAccent,
                    opacity:      0.2 + 0.7 * ((Math.sin(entF * 0.25 - d * 0.9) + 1) / 2),
                    boxShadow:    `0 0 8px ${nextAccent}`,
                  }} />
                ))}
              </div>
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
            fontFamily:  FONT_BODY,
            fontWeight:  900,
            fontSize:    44,
            color:       "#0f172a",
            lineHeight:  1.25,
            textAlign:   "center",
          }}>
            {q.question}
          </p>

          {/* Image — fits entirely, any aspect ratio */}
          {qImage && (() => {
            const imgPath = staticFile(qImage.replace(/^public\//, ""));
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
          const flyX  = isWrongAtReveal ? interpolate(flyOff, [0, 1], [0, i % 2 === 0 ? -1200 : 1200]) : 0;
          const flyOp = isWrongAtReveal ? interpolate(flyOff, [0, 0.2, 1], [1, 1, 0]) : 1;
          return (
            <div key={i} style={{ transform: `translateX(${flyX}px)`, opacity: flyOp }}>
              <AnswerOption
                index={i}
                text={ans}
                image={hasStaticFile(q.answerImages?.[i]) ? q.answerImages?.[i] : null}
                state={getOptionState(i)}
                appearFrame={optionAppearFrames[i]}
                accentColor={accentColor}
              />
            </div>
          );
        })}
      </div>

      {/* ── Reveal animation — draws eye to correct card ── */}
      {isReveal && (() => {
        const col      = q.correctIndex % 2;
        const row      = Math.floor(q.correctIndex / 2);
        const cardLeft = PAD_X + col * (ANSWER_COL_W + ANSWER_GAP);
        const cardTopY = ANSWERS_TOP + row * (ANSWER_ROW_H + ANSWER_GAP);
        const cardCX   = cardLeft + ANSWER_COL_W / 2;
        const cardCY   = cardTopY + ANSWER_ROW_H / 2;

        // Spotlight: darken everything except the correct card area
        const spotOp = interpolate(rlf, [0, 14, 55, 72], [0, 0.72, 0.72, 0], { extrapolateRight: "clamp" });

        // Two shockwave rings expanding from card center
        const r1  = interpolate(rlf, [0, 30], [0, 400], { extrapolateRight: "clamp" });
        const op1 = interpolate(rlf, [0, 2, 30], [0, 0.9, 0], { extrapolateRight: "clamp" });
        const r2  = interpolate(Math.max(0, rlf - 9), [0, 30], [0, 400], { extrapolateRight: "clamp" });
        const op2 = interpolate(Math.max(0, rlf - 9), [0, 2, 30], [0, 0.7, 0], { extrapolateRight: "clamp" });

        // Pulsing halo border
        const haloOp    = interpolate(rlf, [0, 8, 55, 72], [0, 1, 1, 0], { extrapolateRight: "clamp" });
        const haloPulse = 1 + 0.05 * Math.sin(rlf * 0.3);
        const HALO_PAD  = 10;

        // Sparkles bursting from card center
        const SPARKS = Array.from({ length: 12 }, (_, i) => ({ a: i * 30 }));

        return (
          <>
            {/* Spotlight vignette */}
            {spotOp > 0.01 && (
              <div style={{
                position: "absolute", inset: 0,
                background: `radial-gradient(ellipse 270px 170px at ${cardCX}px ${cardCY}px, transparent 50%, rgba(0,0,0,${spotOp.toFixed(3)}) 100%)`,
                pointerEvents: "none", zIndex: 79,
              }} />
            )}

            {/* Shockwave rings */}
            {([[r1, op1], [r2, op2]] as [number, number][]).map(([r, op], i) => op > 0.01 && (
              <div key={i} style={{
                position: "absolute",
                left: cardCX - r, top: cardCY - r,
                width: r * 2, height: r * 2,
                borderRadius: "50%",
                border: `4px solid rgba(74,222,128,${op.toFixed(3)})`,
                boxShadow: `0 0 18px rgba(74,222,128,${(op * 0.5).toFixed(3)})`,
                pointerEvents: "none", zIndex: 82,
              }} />
            ))}

            {/* Halo border around correct card */}
            {haloOp > 0.01 && (
              <div style={{
                position: "absolute",
                left: cardLeft - HALO_PAD, top: cardTopY - HALO_PAD,
                width: ANSWER_COL_W + HALO_PAD * 2, height: ANSWER_ROW_H + HALO_PAD * 2,
                borderRadius: 30,
                border: "3px solid rgba(74,222,128,0.95)",
                boxShadow: `0 0 ${28 * haloPulse}px rgba(74,222,128,0.8), 0 0 ${60 * haloPulse}px rgba(74,222,128,0.4)`,
                opacity: haloOp,
                transform: `scale(${haloPulse})`,
                pointerEvents: "none", zIndex: 85,
              }} />
            )}

            {/* Sparkles */}
            {SPARKS.map(({ a }, i) => {
              const rad  = a * Math.PI / 180;
              const dist = 100 + (i % 3) * 28;
              const p    = Math.min(1, rlf / 20);
              const x    = cardCX + Math.cos(rad) * dist * p;
              const y    = cardCY + Math.sin(rad) * dist * p;
              const op   = Math.max(0, 1 - rlf / 35);
              const sz   = 5 + (i % 3) * 3;
              return op > 0.01 && (
                <div key={i} style={{
                  position: "absolute",
                  left: x - sz / 2, top: y - sz / 2,
                  width: sz, height: sz,
                  borderRadius: "50%",
                  background: i % 2 === 0 ? "#4ade80" : "#fff",
                  opacity: op,
                  boxShadow: `0 0 ${sz * 2}px ${i % 2 === 0 ? "#4ade80" : "#22d3ee"}`,
                  pointerEvents: "none", zIndex: 86,
                }} />
              );
            })}
          </>
        );
      })()}

      {/* Host */}
      <Host timing={timing} paddingTop={CARD_TOP} />

      {/* Scrolling question queue — left half, below answer grid */}
      <UpcomingQueueStrip qi={qi} localFrame={localFrame} topY={STRIP_TOP} />

      {/* Karaoke subtitles — just below the answer cards */}
      {getQuiz().meta.subtitles && (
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
