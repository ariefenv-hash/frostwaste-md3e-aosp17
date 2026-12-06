import { LANDROID_PLANET_TEXTURE_SIZE, LANDROID_SVG_PATHS } from './landroidPaths';
import {
  A15_DOME_HEAD_PATH,
  A16_ORBIT_ARC_PATH,
  A17_FACETS_OUTER_PATHS,
  A17_SPIRAL_CORE_PATH,
  AOSP_SPACESHIP_VISOR_PATH,
} from './eggVectorPaths';

/**
 * Cached Path2D geometry + Canvas 2D draw helpers derived directly from AOSP 14–17
 * packages/EasterEgg (landroid/Assets.kt, Universe.kt, VisibleUniverse.kt,
 * android14_patch_*, android15_patch_*, android16_patch_*, android17_patch_*).
 * Attached to window.FW.AospVectors for direct zero-overhead use inside world.js & entities.js.
 *
 * 矢量质量提升：A17 螺旋 / 17 片结晶外环 / A16 轨道彗弧 / A15 Sputnik head
 * 由自造贝塞尔近似改为原生 XML pathData 经 DOMMatrix 归一化；行星纹理补齐
 * Assets.kt 全 10 条（gradient1 / contour1-3），默认变体由 6 增至 8。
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

/**
 * AOSP 108×108 adaptive-icon 坐标 → [-1,1] 单位盒。
 * 用 Path2D.addPath + DOMMatrix 做真源路径的仿射归一化，不再自造贝塞尔近似；
 * 调用方仍按原来的 ctx.scale / ctx.translate 使用，几何语义保持不变。
 */
const PATCH_CENTER = 54;
const PATCH_SCALE = 1 / 54;

function normalizeEggPath(d: string): Path2D | null {
  const src = makePath(d);
  if (!src) return null;
  if (typeof DOMMatrix === 'undefined' || typeof (Path2D.prototype as any).addPath !== 'function') {
    return src; // 老 WebView 无 addPath：退回原 108 坐标，由调用方缩放
  }
  const out = new Path2D();
  const m = new DOMMatrix()
    .translate(-PATCH_CENTER * PATCH_SCALE, -PATCH_CENTER * PATCH_SCALE)
    .scale(PATCH_SCALE, PATCH_SCALE);
  out.addPath(src, m);
  return out;
}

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
    gradient1: Path2D | null;
    contour1: Path2D | null;
    contour2: Path2D | null;
    contour3: Path2D | null;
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
  gradient1: makePath(LANDROID_SVG_PATHS.texture_gradient1),
  contour1: makePath(LANDROID_SVG_PATHS.texture_contour1),
  contour2: makePath(LANDROID_SVG_PATHS.texture_contour2),
  contour3: makePath(LANDROID_SVG_PATHS.texture_contour3),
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
  // 新增 AOSP Assets.kt 真源纹理（旧 6 个变体索引保持不变）
  { path: planetTextures.gradient1, stroke: true },
  { path: planetTextures.contour3, stroke: true },
];

export const AOSP_CANVAS_VECTORS: AospCanvasVectors = {
  planetTextureSize: LANDROID_PLANET_TEXTURE_SIZE,
  spaceship: makePath(LANDROID_SVG_PATHS.spaceshipPath),
  spaceshipLegs: makePath(LANDROID_SVG_PATHS.spaceshipLegs),
  spaceshipThrust: makePath('M-7.2 0 L-13.2 -3.3 L-11.0 0 L-13.2 3.3 Z'),
  spaceshipVisor: makePath(AOSP_SPACESHIP_VISOR_PATH),
  a17Spiral: normalizeEggPath(A17_SPIRAL_CORE_PATH),
  a17Facets: A17_FACETS_OUTER_PATHS.map(normalizeEggPath).filter((x): x is Path2D => !!x),
  a16OrbitArc: normalizeEggPath(A16_ORBIT_ARC_PATH),
  a15Dome: normalizeEggPath(A15_DOME_HEAD_PATH),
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

    // 主驾舱装点层：所有几何仍来自 landroid/Assets.kt 真源，只补层次与分色，
    // 不改 pathData、不引入渐变。与 SpacecraftIcon（SVG）保持同源形象。

    // 1 · 瞄准环 / 十字刻度（A14–17 autopilot nose telemetry）
    if (opts.showReticle) {
      ctx.strokeStyle = opts.reticleColor;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(15.5, 0);
      ctx.lineTo(22.0, 0);
      ctx.moveTo(18.8, -2.6);
      ctx.lineTo(18.8, 2.6);
      ctx.arc(0, 0, 14.8, -0.42, 0.42);
      ctx.stroke();
    }

    // 2 · 双色推进焰：外焰主题色 + 内焰白芯（真源 thrust 轮廓缩放）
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

    // 3 · 可展开着陆支架（Assets.kt spaceshipLegs）+ 关节节点
    if (opts.legsOut && AOSP_CANVAS_VECTORS.spaceshipLegs) {
      ctx.strokeStyle = opts.legColor;
      ctx.lineWidth = 1.25;
      ctx.stroke(AOSP_CANVAS_VECTORS.spaceshipLegs);
      ctx.fillStyle = opts.legColor;
      for (const [jx, jy] of [[-10.5, -6.5], [-10.5, 6.5]] as const) {
        ctx.beginPath();
        ctx.arc(jx, jy, 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4 · 侧稳定翼 /  Stabilizer ribs
    ctx.fillStyle = opts.legColor;
    ctx.fillRect(-5.8, -9.2, 4.4, 1.3);
    ctx.fillRect(-5.8, 7.9, 4.4, 1.3);

    // 5 · 胶囊主舱体（Assets.kt spaceshipPath）
    if (AOSP_CANVAS_VECTORS.spaceship) {
      ctx.fillStyle = opts.hullColor;
      ctx.fill(AOSP_CANVAS_VECTORS.spaceship);
      ctx.strokeStyle = opts.edgeColor;
      ctx.lineWidth = 1.45;
      ctx.stroke(AOSP_CANVAS_VECTORS.spaceship);
      // 舱体中线 + 尾部引擎环（装点）
      ctx.lineWidth = 0.7;
      ctx.globalAlpha *= 0.42;
      ctx.beginPath();
      ctx.moveTo(0.083, -8);
      ctx.lineTo(0.083, 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-6.4, 0, 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha /= 0.42;
    }

    // 6 · 驾驶舱面罩（Assets.kt 真源 visor）+ 内框 + 高光斜线
    if (AOSP_CANVAS_VECTORS.spaceshipVisor) {
      ctx.fillStyle = opts.visorColor;
      ctx.fill(AOSP_CANVAS_VECTORS.spaceshipVisor);
      ctx.strokeStyle = opts.edgeColor;
      ctx.lineWidth = 0.8;
      ctx.stroke(AOSP_CANVAS_VECTORS.spaceshipVisor);
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha *= 0.8;
      ctx.beginPath();
      ctx.moveTo(3.4, -2.5);
      ctx.lineTo(6.6, -1.3);
      ctx.stroke();
      ctx.globalAlpha /= 0.8;
    }

    ctx.restore();
  },
};

// Register immediately onto global FW.AospVectors for non-TS core modules
if (typeof window !== 'undefined') {
  const FW = ((window as any).FW = (window as any).FW || {});
  FW.AospVectors = AOSP_CANVAS_VECTORS;
}
