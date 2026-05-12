import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

const COLORS = [
  "#4ade80", "#facc15", "#f472b6", "#60a5fa",
  "#fb923c", "#a78bfa", "#34d399", "#f87171",
  "#38bdf8", "#e879f9",
];

const PARTICLES = Array.from({ length: 20 }, (_, i) => {
  const angle = (i / 20) * 2 * Math.PI + 0.15 * i;
  const dist  = 200 + (i % 5) * 60;
  return {
    dx:    Math.cos(angle) * dist,
    dy:    Math.sin(angle) * dist,
    size:  14 + (i % 6) * 7,
    color: COLORS[i % COLORS.length],
    delay: Math.floor(i / 4) * 4,
  };
});

interface Props {
  cx: number;
  cy: number;
}

export const Particles: React.FC<Props> = ({ cx, cy }) => {
  const frame = useCurrentFrame();

  return (
    <>
      {PARTICLES.map((p, i) => {
        const f = Math.max(0, frame - p.delay);

        const progress = interpolate(f, [0, 35], [0, 1], {
          extrapolateRight: "clamp",
        });
        const opacity = interpolate(f, [0, 8, 50, 80], [0, 1, 0.9, 0], {
          extrapolateRight: "clamp",
        });

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width:  p.size,
              height: p.size,
              borderRadius: "50%",
              backgroundColor: p.color,
              left: cx + p.dx * progress - p.size / 2,
              top:  cy + p.dy * progress - p.size / 2,
              opacity,
              boxShadow: `0 0 ${p.size * 1.5}px ${p.color}80`,
            }}
          />
        );
      })}
    </>
  );
};
