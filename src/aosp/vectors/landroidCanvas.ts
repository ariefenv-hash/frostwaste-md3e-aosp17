import { LANDROID_PLANET_TEXTURE_SIZE, LANDROID_SVG_PATHS } from './landroidPaths';

/**
 * Cached Path2D geometry + Canvas 2D draw helpers derived from AOSP 17
 * packages/EasterEgg (landroid/Assets.kt, android17_patch_*, android16_patch_*, android15_patch_*).
 * Attached to window.FW.AospVectors for direct zero-overhead use inside world.js & entities.js.
 */

const canPath2D = typeof Path2D !== 'undefined';

function makePath(d: string): Path2D | null {
  if (!canPath2D) return null;
  try {
    return new Path2D(d);
  } catch {
    return null;
  }
}

// Centered Android 17 Cinnamon Bun spiral path in normalized [-1, 1] unit box
const A17_SPIRAL_UNIT =
  'M0.62 0.35 C-0.02 0.98 -0.88 0.16 -0.34 -0.38 C0.16 -0.88 0.76 -0.30 0.39 0.11 C0.03 0.51 -0.41 0.05 -0.05 -0.24 C0.13 -0.39 0.35 -0.14 0.12 -0.01';

// Android 16 orbital swept crescent arc in normalized [-1, 1] unit box
const A16_ORBIT_ARC_UNIT =
  'M-0.45 0.36 C-0.68 0.65 -0.78 0.85 -0.72 0.92 C-0.62 1.02 -0.16 0.70 0.32 0.22 C0.48 0.06 0.62 -0.10 0.72 -0.24 L0.66 -0.30 C0.56 -0.16 0.42 0.00 0.26 0.16 C-0.18 0.60 -0.58 0.88 -0.66 0.81 C-0.71 0.76 -0.62 0.58 -0.44 0.37 Z';

// Android 15/16 Sputnik dome capsule head in normalized [-1, 1] unit box
const A15_DOME_UNIT =
  'M-0.42 0.12 C-0.42 -0.24 -0.20 -0.44 0 -0.44 C0.20 -0.44 0.42 -0.24 0.42 0.12 L0.42 0.30 L-0.42 0.30 Z';

// Normalized crystalline ring shards derived from android17_patch_adaptive_foreground.xml
const A17_FACET_SHARDS: Path2D[] = (() => {
  if (!canPath2D) return [];
  const shards: Path2D[] = [];
  const count = 12;
  for (let i = 0; i < count; i++) {
    const a0 = (i / count) * Math.PI * 2;
    const a1 = ((i + 0.72) / count) * Math.PI * 2;
    const am = (a0 + a1) * 0.5;
    const rIn = i % 2 === 0 ? 0.78 : 0.84;
    const rOut = i % 2 === 0 ? 1.18 : 1.08;
    const p = new Path2D();
    p.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    p.lineTo(Math.cos(a0 + 0.04) * rOut, Math.sin(a0 + 0.04) * rOut);
    p.lineTo(Math.cos(am) * (rOut + 0.08), Math.sin(am) * (rOut + 0.08));
    p.lineTo(Math.cos(a1 - 0.04) * rOut, Math.sin(a1 - 0.04) * rOut);
    p.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
    p.closePath();
    shards.push(p);
  }
  return shards;
})();

export interface AospCanvasVectors {
  planetTextureSize: number;
  spaceship: Path2D | null;
  spaceshipLegs: Path2D | null;
  spaceshipThrust: Path2D | null;
  spaceshipVisor: Path2D | null;
  a17Spiral: Path2D | null;
  a17Facets: Path2D[];
  a16OrbitArc: Path2D | null;
  a15Dome: Path2D | null;
  planetTextures: {
    planet17: Path2D | null;
    planet17Nostorm: Path2D | null;
    bands1: Path2D | null;
    bands2: Path2D | null;
    offsetCircles: Path2D | null;
    bigradient: Path2D | null;
  };
  drawClippedPlanetTexture: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    variantIdx: number,
    baseColor: string,
    overlayColor: string,
    rotRad?: number,
    strokeMode?: boolean
  ) => void;
  drawLandingFlag: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    angleRad: number,
    color: string
  ) => void;
}

const planetTextures = {
  planet17: makePath(LANDROID_SVG_PATHS.texture_planet17),
  planet17Nostorm: makePath(LANDROID_SVG_PATHS.texture_planet17_nostorm),
  bands1: makePath(LANDROID_SVG_PATHS.texture_bands1),
  bands2: makePath(LANDROID_SVG_PATHS.texture_bands2),
  offsetCircles: makePath(LANDROID_SVG_PATHS.texture_offset_circles),
  bigradient: makePath(LANDROID_SVG_PATHS.texture_bigradient),
};

const TEXTURE_ORDER: Array<{
  path: Path2D | null;
  stroke: boolean;
}> = [
  { path: planetTextures.planet17, stroke: false },
  { path: planetTextures.bands1, stroke: true },
  { path: planetTextures.offsetCircles, stroke: false },
  { path: planetTextures.planet17Nostorm, stroke: false },
  { path: planetTextures.bands2, stroke: true },
  { path: planetTextures.bigradient, stroke: true },
];

export const AOSP_CANVAS_VECTORS: AospCanvasVectors = {
  planetTextureSize: LANDROID_PLANET_TEXTURE_SIZE,
  spaceship: makePath(LANDROID_SVG_PATHS.spaceshipPath),
  spaceshipLegs: makePath(LANDROID_SVG_PATHS.spaceshipLegs),
  spaceshipThrust: makePath('M-7.2 0 L-12.4 -3.1 L-12.4 3.1 Z'),
  spaceshipVisor: makePath('M2.2 -4.2 L6.4 -4.2 A4.2 4.2 0 0 1 6.4 4.2 L2.2 4.2 Z'),
  a17Spiral: makePath(A17_SPIRAL_UNIT),
  a17Facets: A17_FACET_SHARDS,
  a16OrbitArc: makePath(A16_ORBIT_ARC_UNIT),
  a15Dome: makePath(A15_DOME_UNIT),
  planetTextures,

  drawClippedPlanetTexture(
    ctx,
    x,
    y,
    radius,
    variantIdx,
    baseColor,
    overlayColor,
    rotRad = 0,
    strokeMode
  ) {
    const tex = TEXTURE_ORDER[Math.abs(variantIdx | 0) % TEXTURE_ORDER.length];
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = baseColor;
    ctx.fill();
    ctx.clip();

    if (tex && tex.path) {
      ctx.rotate(rotRad);
      const scale = (radius * 2) / LANDROID_PLANET_TEXTURE_SIZE;
      ctx.scale(scale, scale);
      ctx.translate(-LANDROID_PLANET_TEXTURE_SIZE / 2, -LANDROID_PLANET_TEXTURE_SIZE / 2);
      const useStroke = strokeMode ?? tex.stroke;
      if (useStroke) {
        ctx.strokeStyle = overlayColor;
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.stroke(tex.path);
      } else {
        ctx.fillStyle = overlayColor;
        ctx.fill(tex.path, 'evenodd');
      }
    }
    ctx.restore();
  },

  drawLandingFlag(ctx, x, y, radius, angleRad, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(radius + 9, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(radius + 9, 0);
    ctx.lineTo(radius + 5.5, 0);
    ctx.lineTo(radius + 7.2, -5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
};

// Register immediately onto global FW.AospVectors for non-TS core modules
if (typeof window !== 'undefined') {
  const FW = ((window as any).FW = (window as any).FW || {});
  FW.AospVectors = AOSP_CANVAS_VECTORS;
}
