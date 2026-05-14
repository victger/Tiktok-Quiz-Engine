import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FPS } from "../engine/timing";
import { FONT_DISPLAY } from "../fonts";

interface Props {
  countdownFrames: number; // total duration of countdown in frames
  localFrame: number;      // current frame relative to countdown start
  hitFrames: number[];     // frames (relative to countdown start) when bullets hit
  radius?: number;
}

const STROKE_WIDTH = 14;

// +1s flash: show arc fill-back animation for a few frames after each hit
function getHitFlash(localFrame: number, hitFrames: number[]): number {
  let flash = 0;
  for (const hf of hitFrames) {
    const age = localFrame - hf;
    if (age >= 0 && age < 20) {
      flash = Math.max(flash, 1 - age / 20);
    }
  }
  return flash;
}

export const CountdownTimer: React.FC<Props> = ({
  countdownFrames,
  localFrame,
  hitFrames,
  radius = 110,
}) => {
  const { fps } = useVideoConfig();

  const progress = Math.max(0, Math.min(1, localFrame / countdownFrames));
  const remaining = Math.max(0, countdownFrames - localFrame);
  const secondsLeft = Math.ceil(remaining / FPS);

  // Arc geometry
  const r = radius - STROKE_WIDTH / 2;
  const circumference = 2 * Math.PI * r;
  const fillRatio = 1 - progress;
  const strokeDashoffset = circumference * (1 - fillRatio);

  const flash = getHitFlash(localFrame, hitFrames);
  const flashFill = fillRatio + flash * 0.12; // brief +12% arc flash

  // Fear color: green → yellow → orange → red as time runs out
  const fearLevel = progress;
  const hue = interpolate(fearLevel, [0, 0.5, 0.8, 1], [120, 60, 20, 0]);
  const arcColor = `hsl(${hue}, 90%, 55%)`;

  // Pulse scale when running low
  const pulseScale = fearLevel > 0.75
    ? 1 + 0.025 * Math.sin(localFrame * 0.4)
    : 1;

  // Entry pop
  const entrySpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 12, stiffness: 180 },
    durationInFrames: 25,
  });
  const entryScale = interpolate(entrySpring, [0, 1], [0, 1]);

  const size = (radius + STROKE_WIDTH) * 2 + 8;
  const cx = size / 2;
  const cy = size / 2;

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        transform: `scale(${entryScale * pulseScale})`,
        transformOrigin: "center center",
      }}
    >
      <svg width={size} height={size} style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="33%" stopColor="#60a5fa" />
            <stop offset="66%" stopColor="#2dd4bf" />
            <stop offset="100%" stopColor={arcColor} />
          </linearGradient>
          <filter id="timerGlow">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background track */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={STROKE_WIDTH}
        />

        {/* Countdown arc — rotated so it starts at top */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="url(#arcGrad)"
          strokeWidth={STROKE_WIDTH}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.min(1, flashFill))}
          transform={`rotate(-90 ${cx} ${cy})`}
          filter="url(#timerGlow)"
        />

        {/* +1 flash ring */}
        {flash > 0 && (
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth={STROKE_WIDTH * 0.4}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - flash * 0.12)}
            transform={`rotate(-90 ${cx} ${cy})`}
            opacity={flash}
          />
        )}
      </svg>

      {/* Center text: seconds */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span
          style={{
            fontFamily: FONT_DISPLAY,
            fontWeight: 900,
            fontSize: radius * 0.72,
            lineHeight: 1,
            background: fearLevel > 0.75
              ? "linear-gradient(135deg,#fbbf24,#ef4444)"
              : "linear-gradient(135deg,#a78bfa,#60a5fa)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          {secondsLeft}
        </span>
        <span
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: radius * 0.22,
            color: "rgba(255,255,255,0.5)",
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          sec
        </span>
      </div>

      {/* +1 flash label */}
      {flash > 0.3 && (
        <div
          style={{
            position: "absolute",
            top: -24,
            left: "50%",
            transform: `translateX(-50%) translateY(${-flash * 16}px)`,
            fontFamily: FONT_DISPLAY,
            fontWeight: 900,
            fontSize: 28,
            color: "#4ade80",
            opacity: flash,
            textShadow: "0 0 12px rgba(74,222,128,0.8)",
          }}
        >
          +1s
        </div>
      )}
    </div>
  );
};
