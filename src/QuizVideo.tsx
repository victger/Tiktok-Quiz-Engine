import React from "react";
import { Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { QuizData } from "./engine/schema";
import { Background } from "./components/Background";
import {
  introFrames,
  numQuestions,
  outroFrames,
  getQuestion,
  getQuestionGlobalStart,
  getQuestionTiming,
  getTotalDurationFrames,
  hasStaticFile,
  setQuiz,
} from "./engine/timing";
import { IntroScene } from "./scenes/IntroScene";
import { QuizScene } from "./QuizScene";

const BGM_VOLUME = 0.08;

// Joue le son seulement s'il existe dans public/ (l'audio est optionnel).
const SafeAudio: React.FC<{ file: string; volume?: number; loop?: boolean }> = ({ file, ...rest }) =>
  hasStaticFile(file) ? <Audio src={staticFile(file)} {...rest} /> : null;

export const QuizVideo: React.FC<QuizData> = (props) => {
  setQuiz(props);

  return (
    <div style={{ width: "100%", height: "100%", overflow: "hidden" }}>
      {/* Background — always rendered */}
      <Background />

      {/* BGM loop */}
      <SafeAudio
        file={"audio/bgm.mp3"}
        volume={BGM_VOLUME}
        loop
      />

      {/* Intro scene */}
      {introFrames() > 0 && (
        <Sequence from={0} durationInFrames={introFrames()} name="Intro">
          <IntroScene />
          <SafeAudio file={"audio/intro.mp3"} volume={1} />
        </Sequence>
      )}

      {/* Question scenes */}
      {Array.from({ length: numQuestions() }).map((_, qi) => {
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
              <SafeAudio
                file={`audio/q${qi + 1}.mp3`}
                volume={1}
              />
            </Sequence>

            {/* Tick-tock during countdown */}
            <Sequence from={timing.countdownStart} durationInFrames={timing.countdownFrames}>
              <SafeAudio
                file={"audio/tension.mp3"}
                volume={0.35}
                loop
              />
            </Sequence>

            {/* Reveal audio */}
            <Sequence from={timing.revealStart} durationInFrames={timing.revealFrames}>
              <SafeAudio
                file={`audio/reveal${qi + 1}.mp3`}
                volume={1}
              />
            </Sequence>

            {/* Correct answer SFX */}
            <Sequence from={timing.revealStart} durationInFrames={30}>
              <SafeAudio file={"audio/correct.mp3"} volume={0.6} />
            </Sequence>

            {/* Entertainment audio — joue juste après la question, pendant le compte à rebours */}
            <Sequence from={timing.countdownStart + timing.qAudioFrames} durationInFrames={Math.max(1, Math.min(timing.entertainmentAudioFrames + 10, timing.revealStart - timing.countdownStart - timing.qAudioFrames))}>
              <SafeAudio
                file={`audio/entertainment${qi + 1}.mp3`}
                volume={1}
              />
            </Sequence>

          </Sequence>
        );
      })}

      {/* Outro */}
      {outroFrames() > 0 && (
        <Sequence
          from={introFrames() + Array.from({ length: numQuestions() }).reduce<number>((acc, _, qi) => acc + getQuestionTiming(qi).totalFrames, 0)}
          durationInFrames={outroFrames()}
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
  const progress = frame / outroFrames();

  return (
    <>
      <SafeAudio file={"audio/outro.mp3"} volume={1} />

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
