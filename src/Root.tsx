import React from "react";
import { Composition } from "remotion";
import "./fonts";
import { FPS, getTotalDurationFrames, VIDEO_HEIGHT, VIDEO_WIDTH } from "./engine/timing";
import { QuizVideo } from "./QuizVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Quiz"
        component={QuizVideo}
        durationInFrames={getTotalDurationFrames()}
        fps={FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
    </>
  );
};
