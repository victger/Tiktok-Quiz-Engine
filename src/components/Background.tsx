import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  getAccentColor,
  getQuestionTiming,
  introFrames,
  numQuestions,
} from "../engine/timing";

type BgPhase = "INTRO" | "COUNTDOWN" | "REVEAL" | "ENTERTAINMENT" | "OUTRO";

function getPhaseInfo(gf: number): { qi: number; phase: BgPhase; progress: number } {
  if (gf < introFrames()) return { qi: 0, phase: "INTRO", progress: gf / Math.max(1, introFrames()) };
  let offset = introFrames();
  for (let i = 0; i < numQuestions(); i++) {
    const t = getQuestionTiming(i);
    if (gf < offset + t.totalFrames) {
      const lf = gf - offset;
      if (lf >= t.entertainmentStart)
        return { qi: i, phase: "ENTERTAINMENT", progress: (lf - t.entertainmentStart) / Math.max(1, t.entertainmentFrames) };
      if (lf >= t.revealStart)
        return { qi: i, phase: "REVEAL", progress: (lf - t.revealStart) / Math.max(1, t.revealFrames) };
      return { qi: i, phase: "COUNTDOWN", progress: (lf - t.countdownStart) / Math.max(1, t.countdownFrames) };
    }
    offset += t.totalFrames;
  }
  return { qi: numQuestions() - 1, phase: "OUTRO", progress: 1 };
}

// Continuous cumulative angle: base speed + smooth acceleration during each countdown
const BASE_SPEED = 0.009;
const COUNTDOWN_BOOST = 1.8; // extra radians added (eased) during each countdown

function getSpiralAngle(gf: number): number {
  let angle = gf * BASE_SPEED;
  let offset = introFrames();
  for (let i = 0; i < numQuestions(); i++) {
    const t = getQuestionTiming(i);
    const cdGStart = offset + t.countdownStart;
    if (gf <= cdGStart) break;
    const p = Math.min(1, (gf - cdGStart) / Math.max(1, t.countdownFrames));
    angle += p * p * COUNTDOWN_BOOST;
    if (gf < offset + t.totalFrames) break;
    offset += t.totalFrames;
  }
  return angle;
}

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

// Annular sector path: half-circle ring band between r1 and r2, starting at angle a1
function annularArcPath(cx: number, cy: number, r1: number, r2: number, a1: number): string {
  const a2 = a1 + Math.PI;
  const cos1 = Math.cos(a1), sin1 = Math.sin(a1);
  const cos2 = Math.cos(a2), sin2 = Math.sin(a2);

  if (r1 < 1) {
    // Pie slice from center
    const ox = cx + r2 * cos1, oy = cy + r2 * sin1;
    const ex = cx + r2 * cos2, ey = cy + r2 * sin2;
    return `M ${cx} ${cy} L ${ox} ${oy} A ${r2} ${r2} 0 1 1 ${ex} ${ey} Z`;
  }

  const ix1 = cx + r1 * cos1, iy1 = cy + r1 * sin1;
  const ix2 = cx + r1 * cos2, iy2 = cy + r1 * sin2;
  const ox2 = cx + r2 * cos2, oy2 = cy + r2 * sin2;
  const ox1 = cx + r2 * cos1, oy1 = cy + r2 * sin1;

  // Inner arc clockwise (sweep=1), outer arc counterclockwise (sweep=0)
  return (
    `M ${ix1} ${iy1} A ${r1} ${r1} 0 1 1 ${ix2} ${iy2}` +
    ` L ${ox2} ${oy2} A ${r2} ${r2} 0 1 0 ${ox1} ${oy1} Z`
  );
}

const N_BANDS = 20;
// One full twist per N bands → tight single-arm spiral
const SPIRAL_TWIST = (2 * Math.PI) / N_BANDS;

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const { qi, phase, progress } = getPhaseInfo(frame);
  const spiralAngle = getSpiralAngle(frame);

  // Accent color, blending toward next question during ENTERTAINMENT
  let [ar, ag, ab] = hexToRgb(getAccentColor(qi));
  if (phase === "ENTERTAINMENT" && qi + 1 < numQuestions()) {
    const [nr, ng, nb] = hexToRgb(getAccentColor(qi + 1));
    const t = Math.min(1, progress * 1.6);
    ar = Math.round(ar + (nr - ar) * t);
    ag = Math.round(ag + (ng - ag) * t);
    ab = Math.round(ab + (nb - ab) * t);
  }

  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.hypot(cx, cy) + 40;

  // Very dark tinted BG
  const bgR = Math.round(ar * 0.06 + 4);
  const bgG = Math.round(ag * 0.06 + 4);
  const bgB = Math.round(ab * 0.06 + 4);

  // Brief opacity flash on reveal
  const revealFlash = phase === "REVEAL" && progress < 0.1 ? (1 - progress / 0.1) * 0.28 : 0;
  const bandOp = Math.min(1, 0.82 + revealFlash).toFixed(3);

  const paths: string[] = [];
  for (let i = 0; i < N_BANDS; i++) {
    const r1 = (i / N_BANDS) * maxR;
    const r2 = ((i + 1) / N_BANDS) * maxR;
    paths.push(annularArcPath(cx, cy, r1, r2, spiralAngle + i * SPIRAL_TWIST));
  }

  return (
    <div
      style={{
        position: "absolute",
        width,
        height,
        overflow: "hidden",
        background: `rgb(${bgR},${bgG},${bgB})`,
      }}
    >
      <svg
        style={{ position: "absolute", width: "100%", height: "100%" }}
        viewBox={`0 0 ${width} ${height}`}
      >
        <g fill={`rgba(${ar},${ag},${ab},${bandOp})`}>
          {paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </svg>

      {/* Dark vignette — draws focus to the center content */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 58% 68% at 50% 50%, transparent 15%, rgba(0,0,0,0.62) 100%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};
