import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { EMOJI_TRIGGERS, EmojiTrigger } from "../engine/engagement-triggers";
import { HOST_REST_X, HOST_REST_Y } from "../engine/layout";

// Robot mouth position relative to host rest position
// SVG viewBox centered at HOST_REST_X, HOST_REST_Y — mouth is ~60px down
const MOUTH_X = HOST_REST_X;
const MOUTH_Y = HOST_REST_Y + 60;

const PARTICLE_COUNT = 8;

function prand(seed: number): number {
  return ((seed * 1327 + 7919) % 1000) / 1000;
}

const EmojiParticle: React.FC<{
  trigger: EmojiTrigger;
  idx: number;
  frame: number;
  fps: number;
}> = ({ trigger, idx, frame, fps }) => {
  const age = frame - trigger.globalFrame;
  if (age < 0 || age > trigger.duration) return null;

  const t = age / trigger.duration;
  const seed = trigger.globalFrame * 100 + idx;
  const r1 = prand(seed);
  const r2 = prand(seed + 1);
  const r3 = prand(seed + 2);

  const angle = -90 + (r1 - 0.5) * 140;
  const speed = 220 + r2 * 320;
  const rad = (angle * Math.PI) / 180;

  const ease = 1 - Math.pow(1 - t, 2);
  const dx = Math.cos(rad) * speed * ease;
  const dy = Math.sin(rad) * speed * ease - 60 * t;

  const scaleSp = spring({ frame: age, fps, config: { damping: 6, stiffness: 400, mass: 0.5 } });
  const scaleOut = age > trigger.duration * 0.6
    ? interpolate(age, [trigger.duration * 0.6, trigger.duration], [1, 0], { extrapolateRight: "clamp" })
    : 1;
  const scale = scaleSp * scaleOut * (0.7 + r3 * 0.6);

  const opacity = interpolate(age, [0, 6, trigger.duration - 12, trigger.duration], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const rotation = (r1 - 0.5) * 50 * ease;

  return (
    <div style={{
      position: "absolute",
      left: MOUTH_X + dx,
      top: MOUTH_Y + dy,
      transform: `translate(-50%, -50%) scale(${scale}) rotate(${rotation}deg)`,
      fontSize: 56,
      opacity,
      filter: "drop-shadow(0 4px 16px rgba(0,0,0,0.6))",
      pointerEvents: "none",
    }}>
      {trigger.emoji}
    </div>
  );
};

export const EngagementEmoji: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const active = EMOJI_TRIGGERS.filter(
    t => frame >= t.globalFrame && frame <= t.globalFrame + t.duration,
  );

  if (active.length === 0) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 50 }}>
      {active.map((trigger) =>
        Array.from({ length: PARTICLE_COUNT }, (_, pi) => (
          <EmojiParticle
            key={`${trigger.globalFrame}-${pi}`}
            trigger={trigger}
            idx={pi}
            frame={frame}
            fps={fps}
          />
        )),
      )}
    </AbsoluteFill>
  );
};
