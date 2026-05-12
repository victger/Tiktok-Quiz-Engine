import React from "react";
import { interpolate } from "remotion";

// Exported HIT_FRAMES are relative to countdown start, used by CountdownTimer too
export function computeHitFrames(countdownFrames: number, numShots = 5): number[] {
  if (countdownFrames <= 0) return [];
  const hits: number[] = [];
  const spacing = Math.floor(countdownFrames / (numShots + 1));
  for (let i = 1; i <= numShots; i++) {
    hits.push(i * spacing);
  }
  return hits;
}

interface BulletProps {
  fired: boolean;          // whether this bullet has been launched
  localFrame: number;      // frames since this bullet was fired
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  travelFrames: number;
}

const Bullet: React.FC<BulletProps> = ({ fired, localFrame, fromX, fromY, toX, toY, travelFrames }) => {
  if (!fired) return null;
  const t = Math.min(1, localFrame / travelFrames);
  if (t >= 1) return null;

  const x = interpolate(t, [0, 1], [fromX, toX]);
  const y = interpolate(t, [0, 1], [fromY, toY]);
  const opacity = t < 0.15 ? t / 0.15 : t > 0.8 ? (1 - t) / 0.2 : 1;
  const scale = 1 + 0.3 * Math.sin(t * Math.PI);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: 18,
        height: 18,
        borderRadius: "50%",
        background: "radial-gradient(circle, #fbbf24 0%, #f59e0b 50%, #d97706 100%)",
        boxShadow: "0 0 16px 6px rgba(251,191,36,0.7)",
        transform: `translate(-50%, -50%) scale(${scale})`,
        opacity,
      }}
    />
  );
};

interface CannonProps {
  localFrame: number;       // frame relative to countdown start
  countdownFrames: number;
  hitFrames: number[];      // precomputed
  cannonX: number;          // absolute px position of cannon barrel tip
  cannonY: number;
  timerX: number;           // center of timer
  timerY: number;
}

const TRAVEL_FRAMES = 18;

export const Cannon: React.FC<CannonProps> = ({
  localFrame,
  countdownFrames,
  hitFrames,
  cannonX,
  cannonY,
  timerX,
  timerY,
}) => {
  // Direction from cannon to timer
  const dx = timerX - cannonX;
  const dy = timerY - cannonY;
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  // Recoil: brief scale snap on fire
  let recoil = 1;
  for (const hf of hitFrames) {
    const fireFrame = hf - TRAVEL_FRAMES;
    const age = localFrame - fireFrame;
    if (age >= 0 && age < 10) {
      recoil = Math.max(recoil, 1 + 0.2 * Math.exp(-age * 0.5) * Math.cos(age * 1.2));
    }
  }

  return (
    <>
      {/* Cannon body */}
      <div
        style={{
          position: "absolute",
          left: cannonX - 50,
          top: cannonY - 20,
          width: 100,
          height: 40,
          transformOrigin: "50px 20px",
          transform: `rotate(${angle}deg) scaleX(${recoil})`,
        }}
      >
        {/* Barrel */}
        <div
          style={{
            position: "absolute",
            left: 20,
            top: 10,
            width: 80,
            height: 20,
            borderRadius: 10,
            background: "linear-gradient(180deg, #6b7280 0%, #374151 50%, #1f2937 100%)",
            boxShadow: "0 4px 12px rgba(0,0,0,0.6)",
          }}
        />
        {/* Wheel */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: "radial-gradient(circle, #374151, #111827)",
            border: "3px solid #4b5563",
            boxShadow: "0 2px 8px rgba(0,0,0,0.8)",
          }}
        />
        {/* Muzzle flash on fire */}
        {hitFrames.map((hf, i) => {
          const fireFrame = hf - TRAVEL_FRAMES;
          const age = localFrame - fireFrame;
          if (age < 0 || age > 8) return null;
          const flashOp = Math.max(0, 1 - age / 8);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                right: -10,
                top: "50%",
                transform: "translateY(-50%)",
                width: 30 * flashOp,
                height: 30 * flashOp,
                borderRadius: "50%",
                background: "radial-gradient(circle, #fef08a, #f59e0b, transparent)",
                opacity: flashOp,
              }}
            />
          );
        })}
      </div>

      {/* Bullets in flight */}
      {hitFrames.map((hf, i) => {
        const fireFrame = hf - TRAVEL_FRAMES;
        const bulletAge = localFrame - fireFrame;
        return (
          <Bullet
            key={i}
            fired={bulletAge >= 0}
            localFrame={bulletAge}
            fromX={cannonX}
            fromY={cannonY}
            toX={timerX}
            toY={timerY}
            travelFrames={TRAVEL_FRAMES}
          />
        );
      })}
    </>
  );
};
