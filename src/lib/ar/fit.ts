// AR fitting math: given body points from MediaPipe, decide where to draw a
// garment image. Pure functions (no browser APIs) so they're easy to test.
//
// MediaPipe gives 33 body points ("landmarks"), each with x/y from 0 to 1
// (fraction of the frame) and a "visibility" score. The ones we use:
//   11/12 shoulders · 23/24 hips · 25/26 knees · 27/28 ankles

import type { Category } from "@/lib/types";

export interface Landmark {
  x: number;
  y: number;
  visibility?: number;
}

export interface Placement {
  cx: number; // where the garment's top-centre goes (pixels)
  cy: number;
  width: number;
  height: number;
  angle: number; // radians, so it tilts with your body
}

export const LM = { lShoulder: 11, rShoulder: 12, lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnkle: 27, rAnkle: 28 };

// Which order garments are drawn in (lower first), so a kurta sits on top of pants.
export const LAYER: Record<Category, number> = {
  bottom: 1,
  lehenga: 2,
  saree: 2,
  dress: 2,
  top: 3,
  kurta: 3,
  other: 3,
  outerwear: 4,
  footwear: -1, // not drawn in AR (yet)
  accessory: -1,
};

export const canShowInAR = (c: Category) => LAYER[c] >= 0;

const mid = (a: Landmark, b: Landmark) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** Returns null when the body isn't visible enough to place this garment. */
export function placeGarment(category: Category, pts: Landmark[], w: number, h: number, sizeScale = 1): Placement | null {
  // Is this point detected confidently and inside the frame (not below it)?
  const seen = (p?: Landmark) => !!p && (p.visibility ?? 1) > 0.5 && p.y < h * 1.02;
  const px = (i: number) => (pts[i] ? { x: pts[i].x * w, y: pts[i].y * h, visibility: pts[i].visibility } : undefined);
  const ls = px(LM.lShoulder), rs = px(LM.rShoulder), lh = px(LM.lHip), rh = px(LM.rHip);
  if (!seen(ls) || !seen(rs) || !ls || !rs || !lh || !rh) return null;

  const shoulderMid = mid(ls, rs);
  const hipMid = mid(lh, rh);
  const shoulderW = dist(ls, rs);
  // If hips are out of frame, guess where they'd be (torso ≈ 1.3× shoulder width).
  const torso = seen(lh) && seen(rh) ? dist(shoulderMid, hipMid) : shoulderW * 1.3;
  if (torso < 10) return null;

  // Unit vector pointing "down the body", from shoulders to hips.
  const down = seen(lh) && seen(rh)
    ? { x: (hipMid.x - shoulderMid.x) / torso, y: (hipMid.y - shoulderMid.y) / torso }
    : { x: 0, y: 1 };
  const angle = -Math.atan2(down.x, down.y);

  const kneeMid = seen(px(LM.lKnee)) && seen(px(LM.rKnee)) ? mid(px(LM.lKnee)!, px(LM.rKnee)!) : undefined;
  const ankleMid = seen(px(LM.lAnkle)) && seen(px(LM.rAnkle)) ? mid(px(LM.lAnkle)!, px(LM.rAnkle)!) : undefined;
  // Distance from the shoulder line down to a body point (or a guess if not visible).
  const along = (p: { x: number; y: number } | undefined, guessInTorsos: number) =>
    p ? (p.x - shoulderMid.x) * down.x + (p.y - shoulderMid.y) * down.y : torso * guessInTorsos;

  // [start, end] measured down from the shoulders, and width relative to shoulders.
  let start = -0.15 * torso;
  let end = torso * 1.1;
  let width = shoulderW * 1.7;
  switch (category) {
    case "kurta":
      end = along(kneeMid, 1.9);
      break;
    case "dress":
      end = along(kneeMid, 1.9) + torso * 0.15;
      width = shoulderW * 1.8;
      break;
    case "saree":
    case "lehenga":
      end = along(ankleMid, 2.9);
      width = shoulderW * 2.0;
      break;
    case "outerwear":
      start = -0.2 * torso;
      end = torso * 1.25;
      width = shoulderW * 1.95;
      break;
    case "bottom":
      start = torso * 0.85;
      end = along(ankleMid, 2.9) + torso * 0.05;
      width = shoulderW * 1.25;
      break;
  }

  const height = end - start;
  if (height <= 0) return null;
  return {
    cx: shoulderMid.x + down.x * start,
    cy: shoulderMid.y + down.y * start,
    width: width * sizeScale,
    height: height * (0.85 + 0.15 * sizeScale),
    angle,
  };
}

/** Smooths jitter: moves each point part of the way towards the new reading. */
export function smooth(prev: Landmark[] | null, next: Landmark[], amount = 0.5): Landmark[] {
  if (!prev || prev.length !== next.length) return next;
  return next.map((p, i) => ({
    x: prev[i].x + (p.x - prev[i].x) * amount,
    y: prev[i].y + (p.y - prev[i].y) * amount,
    visibility: p.visibility,
  }));
}
