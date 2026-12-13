import React from "react";
import { CalculateMetadataFunction, Composition } from "remotion";
import "./fonts";
import { quizSchema, QuizData } from "./engine/schema";
import { FPS, getTotalDurationFrames, setQuiz, VIDEO_HEIGHT, VIDEO_WIDTH } from "./engine/timing";
import { QuizVideo } from "./QuizVideo";
import quiz from "../quiz.json";

// La durée dépend du quiz édité dans Studio.
const calculateMetadata: CalculateMetadataFunction<QuizData> = ({ props }) => {
  setQuiz(props);
  return { durationInFrames: getTotalDurationFrames() };
};

// Le quiz se modifie avec l'éditeur : npm run editor
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Quiz"
        component={QuizVideo}
        schema={quizSchema}
        calculateMetadata={calculateMetadata}
        durationInFrames={1}
        fps={FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        defaultProps={quiz as QuizData}
      />
    </>
  );
};
