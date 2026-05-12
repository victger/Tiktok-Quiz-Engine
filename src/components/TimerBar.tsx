import React from "react";
import { interpolate } from "remotion";

interface Props {
  countdownFrames: number;
  localFrame: number; // relative to countdown start
  accentColor: string;
}

export const TimerBar: React.FC<Props> = ({ countdownFrames, localFrame, accentColor }) => {
  const progress = Math.max(0, Math.min(1, localFrame / countdownFrames));
  const remaining = 1 - progress;

  // Color shifts from accent → yellow → red as time runs out
  const barColor = progress > 0.75
    ? `rgba(239,68,68,0.95)`
    : progress > 0.5
    ? `rgba(234,179,8,0.95)`
    : accentColor + "f2";

  // Pulse when low
  const pulseOp = progress > 0.75
    ? 0.3 + 0.3 * Math.sin(localFrame * 0.4)
    : 0;

  return (
    <div
      style={{
        width: "100%",
        height: 22,
        borderRadius: 11,
        background: "rgba(255,255,255,0.08)",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* Fill */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: "100%",
          width: `${remaining * 100}%`,
          borderRadius: 11,
          background: barColor,
          boxShadow: `0 0 12px ${barColor}`,
          transition: undefined,
        }}
      />
      {/* Urgency pulse overlay */}
      {pulseOp > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 11,
            background: "rgba(239,68,68,0.4)",
            opacity: pulseOp,
          }}
        />
      )}
    </div>
  );
};
