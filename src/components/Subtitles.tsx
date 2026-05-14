import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import audioData from "../../public/audio/amplitudes.json";
import { FONT_BODY } from "../fonts";

type TsEntry = { word: string; start: number; end: number };
const TS_MAP = (audioData as any).words as Record<string, TsEntry[]>;

const WORDS_PER_CHUNK = 3;
const ACTIVE_RED      = "#ff3b5c";
const MAX_PILL_W      = 920;
const CHAR_W_RATIO    = 0.62;

function estimateChunkWidth(chunkWords: string[], activeLocalIdx: number): number {
  let w = 36;
  chunkWords.forEach((word, i) => {
    if (i > 0) w += 4;
    const fs   = i === activeLocalIdx ? 70 : 64;
    const padH = i === activeLocalIdx ? 40 : 16;
    w += Math.ceil(word.length * fs * CHAR_W_RATIO) + padH;
  });
  return w;
}

interface Props {
  text:                string;
  localStart:          number;
  audioDurationFrames: number;
  speechEnd?:          number;
  audioKey?:           string;
}

export const Subtitles: React.FC<Props> = ({
  localStart,
  audioDurationFrames,
  speechEnd,
  audioKey,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const tsData = audioKey ? TS_MAP[audioKey] : undefined;
  if (!tsData || tsData.length === 0 || audioDurationFrames <= 0) return null;

  const elapsed    = frame - localStart;
  const visibleEnd = speechEnd ?? audioDurationFrames;
  if (elapsed < 0 || elapsed >= visibleEnd) return null;

  const starts = tsData.map(t => t.start);
  // Garantir des starts strictement croissants
  for (let i = 1; i < starts.length; i++) {
    if (starts[i] <= starts[i - 1]) starts[i] = starts[i - 1] + 1;
  }

  if (elapsed < starts[0]) return null;

  let activeWordIdx = 0;
  for (let i = 1; i < tsData.length; i++) {
    if (elapsed >= starts[i]) activeWordIdx = i;
  }

  const activeChunkIdx = Math.floor(activeWordIdx / WORDS_PER_CHUNK);
  const chunkStart     = activeChunkIdx * WORDS_PER_CHUNK;
  const chunkWords     = tsData.slice(chunkStart, chunkStart + WORDS_PER_CHUNK).map(t => t.word);
  const activeLocalIdx = activeWordIdx - chunkStart;

  const estWidth  = estimateChunkWidth(chunkWords, activeLocalIdx);
  const fontScale = Math.min(1, MAX_PILL_W / estWidth);
  const fsActive  = Math.round(70 * fontScale);
  const fsOther   = Math.round(64 * fontScale);

  const chunkAge = Math.max(0, elapsed - starts[chunkStart]);
  const chunkPop = spring({
    frame: Math.min(chunkAge, 18),
    fps,
    config: { damping: 10, stiffness: 400 },
  });
  const chunkScale = interpolate(chunkPop, [0, 1], [0.82, 1.0]);
  const globalOp   = interpolate(elapsed, [0, 6], [0, 1], { extrapolateRight: "clamp" });

  return (
    <div style={{
      position:       "absolute",
      inset:          0,
      display:        "flex",
      alignItems:     "center",
      justifyContent: "center",
      pointerEvents:  "none",
      overflow:       "visible",
      opacity:        globalOp,
    }}>
      <div style={{
        display:              "flex",
        flexDirection:        "row",
        alignItems:           "center",
        gap:                  4,
        background:           "rgba(0, 0, 0, 0.75)",
        backdropFilter:       "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
        borderRadius:         24,
        paddingTop:           12,
        paddingBottom:        12,
        paddingLeft:          18,
        paddingRight:         18,
        transform:            `scale(${chunkScale})`,
        transformOrigin:      "center center",
        maxWidth:             MAX_PILL_W,
        overflow:             "hidden",
      }}>
        {chunkWords.map((word, i) => {
          const globalIdx    = chunkStart + i;
          const isActive     = globalIdx === activeWordIdx;
          const isPast       = globalIdx < activeWordIdx;
          const wordLocalAge = Math.max(0, elapsed - starts[globalIdx]);

          const wordPop = isActive
            ? spring({
                frame: Math.min(wordLocalAge, 16),
                fps,
                config: { damping: 4, stiffness: 750 },
              })
            : 0;
          const wordScale = isActive ? interpolate(wordPop, [0, 1], [0.45, 1.0]) : 1.0;
          const wordBumpY = isActive ? interpolate(wordPop, [0, 0.6, 1], [6, -6, 0]) : 0;

          return (
            <div key={i} style={{
              display:         "flex",
              alignItems:      "center",
              justifyContent:  "center",
              borderRadius:    14,
              paddingTop:      8,
              paddingBottom:   8,
              paddingLeft:     isActive ? 20 : 8,
              paddingRight:    isActive ? 20 : 8,
              background:      isActive ? ACTIVE_RED : "transparent",
              boxShadow:       isActive
                ? `0 0 28px ${ACTIVE_RED}AA, 0 0 56px ${ACTIVE_RED}55`
                : "none",
              transform:       `scale(${wordScale}) translateY(${wordBumpY}px)`,
              transformOrigin: "center center",
              flexShrink:      0,
            }}>
              <span style={{
                fontFamily:    FONT_BODY,
                fontSize:      isActive ? fsActive : fsOther,
                fontWeight:    900,
                color:         "white",
                opacity:       isActive ? 1.0 : isPast ? 0.42 : 0.24,
                letterSpacing: -1.5,
                lineHeight:    1,
                whiteSpace:    "nowrap",
                textShadow:    isActive ? "0 0 16px rgba(255,255,255,0.6)" : "none",
              }}>
                {word}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
