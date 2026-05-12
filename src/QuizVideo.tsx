import React from "react";
import { Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Background } from "./components/Background";
import {
  INTRO_FRAMES,
  NUM_QUESTIONS,
  OUTRO_FRAMES,
  getQuestion,
  getQuestionGlobalStart,
  getQuestionTiming,
  getTotalDurationFrames,
} from "./engine/timing";
import { IntroScene } from "./scenes/IntroScene";
import { QuizScene } from "./QuizScene";

const BGM_VOLUME = 0.08;

export const QuizVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const totalFrames = getTotalDurationFrames();

  return (
    <div style={{ width: "100%", height: "100%", overflow: "hidden" }}>
      {/* Background — always rendered */}
      <Background />

      {/* BGM loop */}
      <Audio
        src={staticFile("audio/bgm.mp3")}
        volume={BGM_VOLUME}
        loop
      />

      {/* Intro scene */}
      {INTRO_FRAMES > 0 && (
        <Sequence from={0} durationInFrames={INTRO_FRAMES} name="Intro">
          <IntroScene />
          <Audio src={staticFile("audio/intro.mp3")} volume={1} />
        </Sequence>
      )}

      {/* Question scenes */}
      {Array.from({ length: NUM_QUESTIONS }).map((_, qi) => {
        const timing = getQuestionTiming(qi);
        const globalStart = getQuestionGlobalStart(qi);
        const q = getQuestion(qi);

        return (
          <Sequence
            key={qi}
            from={globalStart}
            durationInFrames={timing.totalFrames}
            name={`Q${qi + 1}`}
          >
            {/* Scene visuals */}
            <QuizScene qi={qi} />

            {/* Q audio: plays from countdownStart within scene */}
            <Sequence from={timing.countdownStart} durationInFrames={timing.qAudioFrames + 10}>
              <Audio
                src={staticFile(`audio/q${qi + 1}.mp3`)}
                volume={1}
              />
            </Sequence>

            {/* Tick-tock during countdown */}
            <Sequence from={timing.countdownStart} durationInFrames={timing.countdownFrames}>
              <Audio
                src={staticFile("audio/tension.mp3")}
                volume={0.35}
                loop
              />
            </Sequence>

            {/* Reveal audio */}
            <Sequence from={timing.revealStart} durationInFrames={timing.revealFrames}>
              <Audio
                src={staticFile(`audio/reveal${qi + 1}.mp3`)}
                volume={1}
              />
            </Sequence>

            {/* Correct answer SFX */}
            <Sequence from={timing.revealStart} durationInFrames={30}>
              <Audio src={staticFile("audio/correct.mp3")} volume={0.6} />
            </Sequence>

            {/* Entertainment audio — joue juste après la question, pendant le compte à rebours */}
            <Sequence from={timing.countdownStart + timing.qAudioFrames} durationInFrames={timing.entertainmentAudioFrames + 10}>
              <Audio
                src={staticFile(`audio/entertainment${qi + 1}.mp3`)}
                volume={1}
              />
            </Sequence>

          </Sequence>
        );
      })}

      {/* Outro */}
      {OUTRO_FRAMES > 0 && (
        <Sequence
          from={INTRO_FRAMES + Array.from({ length: NUM_QUESTIONS }).reduce<number>((acc, _, qi) => acc + getQuestionTiming(qi).totalFrames, 0)}
          durationInFrames={OUTRO_FRAMES}
          name="Outro"
        >
          <OutroScene />
        </Sequence>
      )}
    </div>
  );
};

const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const progress = frame / OUTRO_FRAMES;

  return (
    <>
      <Audio src={staticFile("audio/outro.mp3")} volume={1} />

      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 32,
          padding: 60,
        }}
      >
        {/* Gradient title */}
        <div
          style={{
            fontFamily: "'Arial Black', sans-serif",
            fontWeight: 900,
            fontSize: 72,
            textAlign: "center",
            background: "linear-gradient(135deg,#a78bfa,#60a5fa,#2dd4bf)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            lineHeight: 1.1,
            opacity: Math.min(1, progress * 5),
            transform: `translateY(${(1 - Math.min(1, progress * 5)) * 40}px)`,
          }}
        >
          Bien joué !
        </div>

        <div
          style={{
            fontFamily: "'Arial', sans-serif",
            fontWeight: 700,
            fontSize: 40,
            color: "rgba(255,255,255,0.8)",
            textAlign: "center",
            opacity: Math.min(1, Math.max(0, (progress - 0.15) * 6)),
          }}
        >
          Abonne-toi pour{"\n"}plus de quiz foot ! ⚽
        </div>

        {/* Subscribe button */}
        <div
          style={{
            marginTop: 20,
            padding: "20px 48px",
            borderRadius: 60,
            background: "linear-gradient(135deg,#7c3aed,#4f46e5)",
            fontFamily: "'Arial Black', sans-serif",
            fontWeight: 900,
            fontSize: 38,
            color: "#fff",
            opacity: Math.min(1, Math.max(0, (progress - 0.3) * 5)),
            transform: `scale(${1 + 0.05 * Math.sin(frame * 0.15)})`,
            boxShadow: "0 8px 32px rgba(124,58,237,0.6)",
          }}
        >
          S'abonner
        </div>
      </div>
    </>
  );
};
