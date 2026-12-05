import { LANDROID_PLANET_TEXTURE_SIZE, LANDROID_SVG_PATHS } from './landroidPaths';

/**
 * Cached Path2D geometry + Canvas 2D draw helpers derived directly from AOSP 14–17
 * packages/EasterEgg (landroid/Assets.kt, Universe.kt, VisibleUniverse.kt,
 * android14_patch_*, android15_patch_*, android16_patch_*, android17_patch_*).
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

export interface SpaceshipDrawOptions {
  hullColor: string;
  edgeColor: string;
  visorColor: string;
  legColor: string;
  thrustColor: string;
  reticleColor: string;
  thrustScale?: number;
  legsOut?: boolean;
  showReticle?: boolean;
}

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
    strokeMode?: boolean,
    ringColor?: string | null,
    ringTilt?: number
  ) => void;
  drawLandingFlag: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    angleRad: number,
    color: string
  ) => void;
  drawSputnikBeacon: (
    ctx: CanvasRenderingContext2D,
    size: number,
    bodyColor: string,
    accentColor: string,
    pulsePhase?: number
  ) => void;
  drawSpaceshipFull: (
    ctx: CanvasRenderingContext2D,
    scale: number,
    opts: SpaceshipDrawOptions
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
  spaceshipThrust: makePath('M-7.2 0 L-13.2 -3.3 L-11.0 0 L-13.2 3.3 Z'),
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
    strokeMode,
    ringColor = null,
    ringTilt = 0.28
  ) {
    const tex = TEXTURE_ORDER[Math.abs(variantIdx | 0) % TEXTURE_ORDER.length];

    // Optional back-half Saturnian ring arc (drawn behind planet sphere)
    if (ringColor) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ringTilt);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = Math.max(1.2, radius * 0.14);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.78, radius * 0.48, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Atmosphere subtle corona rim
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.12, 0, Math.PI * 2);
    ctx.strokeStyle = overlayColor;
    ctx.lineWidth = Math.max(0.8, radius * 0.08);
    ctx.stroke();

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

    // Front-half Saturnian ring arc (drawn cleanly over planet equator)
    if (ringColor) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ringTilt);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = Math.max(1.2, radius * 0.14);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.78, radius * 0.48, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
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
    ctx.lineTo(radius + 9.5, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(radius + 9.5, 0);
    ctx.lineTo(radius + 5.5, 0);
    ctx.lineTo(radius + 7.5, -5.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  drawSputnikBeacon(ctx, size, bodyColor, accentColor, pulsePhase = 0) {
    // Solar array paddles + A15 Sputnik capsule dome + V twin antennas + beacon ping arc
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.1;
    ctx.fillRect(-size * 0.92, -size * 0.13, size * 0.58, size * 0.26);
    ctx.fillRect(size * 0.34, -size * 0.13, size * 0.58, size * 0.26);
    ctx.strokeRect(-size * 0.92, -size * 0.13, size * 0.58, size * 0.26);
    ctx.strokeRect(size * 0.34, -size * 0.13, size * 0.58, size * 0.26);

    if (AOSP_CANVAS_VECTORS.a15Dome) {
      ctx.save();
      ctx.scale(size * 0.72, size * 0.72);
      ctx.fill(AOSP_CANVAS_VECTORS.a15Dome);
      ctx.stroke(AOSP_CANVAS_VECTORS.a15Dome);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-size * 0.14, -size * 0.24);
    ctx.lineTo(-size * 0.42, -size * 0.68);
    ctx.moveTo(size * 0.14, -size * 0.24);
    ctx.lineTo(size * 0.42, -size * 0.68);
    ctx.stroke();

    if (pulsePhase > 0) {
      const k = pulsePhase % 1;
      ctx.save();
      ctx.globalAlpha *= 1 - k;
      ctx.beginPath();
      ctx.arc(0, -size * 0.48, size * (0.28 + k * 0.55), -Math.PI * 0.75, -Math.PI * 0.25);
      ctx.stroke();
      ctx.restore();
    }
  },

  drawSpaceshipFull(ctx, scale, opts) {
    ctx.save();
    ctx.scale(scale, scale);

    // Subtle Android 14/15/16 autopilot nose telemetry reticule
    if (opts.showReticle) {
      ctx.strokeStyle = opts.reticleColor;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(15.5, 0);
      ctx.lineTo(22.0, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 14.8, -0.42, 0.42);
      ctx.stroke();
    }

    // Twin thrust plume & inner bright core
    if (opts.thrustScale && opts.thrustScale > 0 && AOSP_CANVAS_VECTORS.spaceshipThrust) {
      ctx.save();
      ctx.scale(opts.thrustScale, 1);
      ctx.fillStyle = opts.thrustColor;
      ctx.fill(AOSP_CANVAS_VECTORS.spaceshipThrust);
      ctx.scale(0.6, 0.55);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill(AOSP_CANVAS_VECTORS.spaceshipThrust);
      ctx.restore();
    }

    // Deployable landing struts (Assets.kt spaceshipLegs)
    if (opts.legsOut && AOSP_CANVAS_VECTORS.spaceshipLegs) {
      ctx.strokeStyle = opts.legColor;
      ctx.lineWidth = 1.25;
      ctx.stroke(AOSP_CANVAS_VECTORS.spaceshipLegs);
    }

    // Side thruster pods / stabilizer ribs
    ctx.fillStyle = opts.legColor;
    ctx.fillRect(-5.8, -9.2, 4.4, 1.3);
    ctx.fillRect(-5.8, 7.9, 4.4, 1.3);

    // Main Android 14–17 capsule fuselage
    if (AOSP_CANVAS_VECTORS.spaceship) {
      ctx.fillStyle = opts.hullColor;
      ctx.fill(AOSP_CANVAS_VECTORS.spaceship);
      ctx.strokeStyle = opts.edgeColor;
      ctx.lineWidth = 1.45;
      ctx.stroke(AOSP_CANVAS_VECTORS.spaceship);
    }

    // Canopy visor + specular slash
    if (AOSP_CANVAS_VECTORS.spaceshipVisor) {
      ctx.fillStyle = opts.visorColor;
      ctx.fill(AOSP_CANVAS_VECTORS.spaceshipVisor);
      ctx.strokeStyle = opts.edgeColor;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(3.4, -2.5);
      ctx.lineTo(6.6, -1.3);
      ctx.stroke();
    }

    ctx.restore();
  },
};

// Register immediately onto global FW.AospVectors for non-TS core modules
if (typeof window !== 'undefined') {
  const FW = ((window as any).FW = (window as any).FW || {});
  FW.AospVectors = AOSP_CANVAS_VECTORS;
}
