/**
 * Port of MDC-Android `com.google.android.material.shape.MaterialShapes.java`
 * and AndroidX `androidx.graphics.shapes.RoundedPolygon` / `Morph`.
 *
 * Baseline (native Kotlin/Java source, not the Web implementation):
 * - androidx compose/material3 LoadingIndicator.kt (androidx-main)
 * - androidx compose/material3/tokens/LoadingIndicatorTokens.kt (v41.1.19)
 * - material-components-android LoadingIndicatorDrawingDelegate.java
 * - material-components-android MaterialShapes.java
 *
 * 与上一版「sampleScallop / samplePolygon 余弦波近似」的区别：
 *  1) 形状顶点逐值照抄 MDC MaterialShapes.java 的 customPolygon / star / circle 参数；
 *  2) 按 CornerRounding.radius 做二次贝塞尔切角（真源是三次，平滑语义一致）；
 *  3) `normalize(shape, radial=true)`：以中心到曲线最大距离 R 归一化到单位圆，
 *     保证任意旋转都不裁剪（真源 calculateMaxBounds 的语义）；
 *  4) 所有形状在**同一组角度网格**上重采样，Morph 变成 r(θ) 的径向插值，
 *     与 AndroidX Morph 的 feature/角度对齐语义一致，形变不再「打转」或错位。
 */

export type MaterialShapeId =
  | 'softBurst'
  | 'cookie9'
  | 'cookie7'
  | 'cookie4'
  | 'pentagon'
  | 'pill'
  | 'sunny'
  | 'oval'
  | 'clover4'
  | 'gem'
  | 'circle';

/** 统一角度采样点数：所有形状共用同一组 θ，morph 天然逐角对齐。 */
const SAMPLE_POINTS = 72;
/** 统一角度起点，与 MDC DrawingDelegate.adjustCanvas 的 -90° 及星形默认起点一致。 */
const START_ANGLE = -Math.PI / 2;
const CENTER: [number, number] = [0.5, 0.5];

type Pt = [number, number];
interface VertexAndRounding {
  p: Pt;
  /** CornerRounding.radius（绝对长度，smoothing 一律为 0） */
  round: number;
}

const CORNER_ROUND = {
  R15: 0.15,
  R20: 0.2,
  R30: 0.3,
  R50: 0.5,
  R100: 1,
} as const;

function cross(a: Pt, b: Pt): number {
  return a[0] * b[1] - a[1] * b[0];
}

/** MDC MaterialShapes.VertexAndRounding.toRadial */
function toRadial(p: Pt): Pt {
  const dx = p[0] - CENTER[0];
  const dy = p[1] - CENTER[1];
  return [Math.atan2(dy, dx), Math.hypot(dx, dy)];
}

/** MDC MaterialShapes.VertexAndRounding.toCartesian */
function toCartesian(polar: Pt): Pt {
  return [
    CENTER[0] + polar[1] * Math.cos(polar[0]),
    CENTER[1] + polar[1] * Math.sin(polar[0]),
  ];
}

/** 逐值照抄 MDC MaterialShapes.repeatAroundCenter（含 mirroring 分支）。 */
function repeatAroundCenter(
  template: VertexAndRounding[],
  repeatCount: number,
  mirroring: boolean
): VertexAndRounding[] {
  const radial = template.map((v) => ({ ...v, p: toRadial(v.p) }));
  const out: Pt[] = [];
  const rounds: number[] = [];
  let span = (2 * Math.PI) / repeatCount;

  if (mirroring) {
    const mirroredRepeatCount = repeatCount * 2;
    span /= 2;
    for (let i = 0; i < mirroredRepeatCount; i++) {
      const reverse = i % 2 !== 0;
      for (let j = 0; j < radial.length; j++) {
        const indexInTemplate = reverse ? radial.length - 1 - j : j;
        const tp = radial[indexInTemplate];
        if (indexInTemplate > 0 || !reverse) {
          const angle =
            span * i +
            (reverse
              ? span - tp.p[0] + 2 * radial[0].p[0]
              : tp.p[0]);
          out.push([angle, tp.p[1]]);
          rounds.push(template[indexInTemplate].round);
        }
      }
    }
  } else {
    for (let i = 0; i < repeatCount; i++) {
      for (const tp of radial) {
        out.push([span * i + tp.p[0], tp.p[1]]);
      }
    }
    for (let i = 0; i < repeatCount; i++) {
      for (const v of template) rounds.push(v.round);
    }
  }

  return out.map((polar, i) => ({
    p: toCartesian(polar),
    round: rounds[i] ?? 0,
  }));
}

/** MDC MaterialShapes.customPolygon（顶点数组 + 逐顶点圆角）。 */
function customPolygon(
  template: VertexAndRounding[],
  repeat: number,
  mirroring: boolean
): VertexAndRounding[] {
  return repeatAroundCenter(template, repeat, mirroring);
}

/** AndroidX ShapesKt.star(numVerticesPerRadius, radius=1, innerRadius, rounding)。 */
function star(
  numVerticesPerRadius: number,
  innerRadius: number,
  rounding: number,
  rotationRad = START_ANGLE
): VertexAndRounding[] {
  const verts: VertexAndRounding[] = [];
  const step = Math.PI / numVerticesPerRadius;
  for (let i = 0; i < numVerticesPerRadius * 2; i++) {
    const a = rotationRad + i * step;
    const r = i % 2 === 0 ? 1 : innerRadius;
    verts.push({
      p: [CENTER[0] + Math.cos(a) * r, CENTER[1] + Math.sin(a) * r],
      round: rounding,
    });
  }
  return verts;
}

/** AndroidX ShapesKt.circle(numVertices=10)，用密采样逼近其三次贝塞尔圆弧。 */
function circle(numVertices = 10): VertexAndRounding[] {
  const verts: VertexAndRounding[] = [];
  const n = numVertices * 6;
  for (let i = 0; i < n; i++) {
    const a = START_ANGLE + (i / n) * Math.PI * 2;
    verts.push({ p: [CENTER[0] + Math.cos(a), CENTER[1] + Math.sin(a)], round: 0 });
  }
  return verts;
}

function transform(
  verts: VertexAndRounding[],
  fn: (p: Pt) => Pt
): VertexAndRounding[] {
  return verts.map((v) => ({ ...v, p: fn(v.p) }));
}

function scaleY(verts: VertexAndRounding[], sy: number): VertexAndRounding[] {
  return transform(verts, ([x, y]) => [x, CENTER[1] + (y - CENTER[1]) * sy]);
}

function rotate(verts: VertexAndRounding[], deg: number): VertexAndRounding[] {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return transform(verts, ([x, y]) => {
    const dx = x - CENTER[0];
    const dy = y - CENTER[1];
    return [CENTER[0] + dx * c - dy * s, CENTER[1] + dx * s + dy * c];
  });
}

/**
 * 生成圆角轮廓：每个顶点沿前后边各取 radius 长度作为切点，
 * 二次贝塞尔 p0 → curr → p2 采样。smoothing 恒为 0（真源全部如此）。
 */
function roundedOutline(verts: VertexAndRounding[]): Pt[] {
  const pts: Pt[] = [];
  const n = verts.length;
  const perCorner = 8;
  for (let i = 0; i < n; i++) {
    const prev = verts[(i - 1 + n) % n].p;
    const curr = verts[i].p;
    const next = verts[(i + 1) % n].p;
    const r = verts[i].round;
    const lenPrev = Math.hypot(prev[0] - curr[0], prev[1] - curr[1]) || 1;
    const lenNext = Math.hypot(next[0] - curr[0], next[1] - curr[1]) || 1;
    const t0 = Math.min(0.5, r / lenPrev);
    const t2 = Math.min(0.5, r / lenNext);
    const p0: Pt = [curr[0] + (prev[0] - curr[0]) * t0, curr[1] + (prev[1] - curr[1]) * t0];
    const p2: Pt = [curr[0] + (next[0] - curr[0]) * t2, curr[1] + (next[1] - curr[1]) * t2];
    for (let s = 0; s < perCorner; s++) {
      const t = s / perCorner;
      const u = 1 - t;
      pts.push([
        u * u * p0[0] + 2 * u * t * curr[0] + t * t * p2[0],
        u * u * p0[1] + 2 * u * t * curr[1] + t * t * p2[1],
      ]);
    }
  }
  return pts;
}

/** MDC MaterialShapes.normalize(shape, radial=true)：按最大半径归一化到单位圆。 */
function normalizeRadial(pts: Pt[]): Pt[] {
  let maxR = 0;
  for (const [x, y] of pts) {
    maxR = Math.max(maxR, Math.hypot(x - CENTER[0], y - CENTER[1]));
  }
  const scale = 1 / (maxR || 1);
  return pts.map(([x, y]) => [
    (x - CENTER[0]) * scale,
    (y - CENTER[1]) * scale,
  ]);
}

/** 射线与线段求交，返回半径；保证形状按角度参数化，形变逐角对齐。 */
function radialAt(pts: Pt[], theta: number): number {
  const d: Pt = [Math.cos(theta), Math.sin(theta)];
  let best = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const v: Pt = [b[0] - a[0], b[1] - a[1]];
    const den = cross(d, v);
    if (Math.abs(den) < 1e-9) continue;
    const s = cross(a, v) / den;
    const t = cross(a, d) / den;
    if (s > 0 && t >= -1e-6 && t <= 1 + 1e-6) best = Math.max(best, s);
  }
  return best || 1;
}

/** 统一角度网格重采样：所有形状共用同一组 θ，Morph = r(θ) 线性插值。 */
function resample(pts: Pt[]): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k < SAMPLE_POINTS; k++) {
    const theta = START_ANGLE + (k / SAMPLE_POINTS) * Math.PI * 2;
    const r = radialAt(pts, theta);
    out.push([Math.cos(theta) * r, Math.sin(theta) * r]);
  }
  return out;
}

function build(verts: VertexAndRounding[]): [number, number][] {
  return resample(normalizeRadial(roundedOutline(verts)));
}

/** 逐值照抄 MDC MaterialShapes.java 的形状构造参数。 */
const SHAPE_BUILDERS: Record<MaterialShapeId, () => VertexAndRounding[]> = {
  // getSoftBurst(): customPolygon(points, 10, 0.5, 0.5, false)
  softBurst: () =>
    customPolygon(
      [
        { p: [0.193, 0.277], round: 0.053 },
        { p: [0.176, 0.055], round: 0.053 },
      ],
      10,
      false
    ),
  // getCookie9(): star(9, 1, 0.8, CORNER_ROUND_50) rotated -90°
  cookie9: () => rotate(star(9, 0.8, CORNER_ROUND.R50), -90),
  // getCookie7(): star(7, 1, 0.75, CORNER_ROUND_50) rotated -90°
  cookie7: () => rotate(star(7, 0.75, CORNER_ROUND.R50), -90),
  // getCookie4(): customPolygon(points, 4, ..., false)
  cookie4: () =>
    customPolygon(
      [
        { p: [1.237, 1.236], round: 0.258 },
        { p: [0.5, 0.918], round: 0.233 },
      ],
      4,
      false
    ),
  // getPentagon(): customPolygon([{0.500,-0.009, r0.172}], 5, ..., false)
  pentagon: () => customPolygon([{ p: [0.5, -0.009], round: 0.172 }], 5, false),
  // getPill(): customPolygon(points, 2, ..., true)
  pill: () =>
    customPolygon(
      [
        { p: [0.961, 0.039], round: 0.426 },
        { p: [1.001, 0.428], round: 0 },
        { p: [1.0, 0.609], round: CORNER_ROUND.R100 },
      ],
      2,
      true
    ),
  // getSunny(): star(8, 1, 0.8, CORNER_ROUND_15)
  sunny: () => star(8, 0.8, CORNER_ROUND.R15),
  // getOval(-45): circle() scaled y 0.64 then rotated -45°
  oval: () => rotate(scaleY(circle(), 0.64), -45),
  // getClover4(): customPolygon(points, 4, ..., true)
  clover4: () =>
    customPolygon(
      [
        { p: [0.5, 0.074], round: 0 },
        { p: [0.725, -0.099], round: 0.476 },
      ],
      4,
      true
    ),
  // getGem(-90)
  gem: () =>
    rotate(
      customPolygon(
        [
          { p: [0.499, 1.023], round: 0.241 },
          { p: [-0.005, 0.792], round: 0.208 },
          { p: [0.073, 0.258], round: 0.228 },
          { p: [0.433, 0.0], round: 0.491 },
        ],
        1,
        true
      ),
      -90
    ),
  circle: () => circle(10),
};

export const MATERIAL_SHAPES: Record<MaterialShapeId, [number, number][]> =
  Object.fromEntries(
    (Object.keys(SHAPE_BUILDERS) as MaterialShapeId[]).map((id) => [id, build(SHAPE_BUILDERS[id]())])
  ) as Record<MaterialShapeId, [number, number][]>;

/**
 * LoadingIndicatorDefaults.IndeterminateIndicatorPolygons（7 个，含 Pill）：
 * SoftBurst → Cookie9Sided → Pentagon → Pill → Sunny → Cookie4Sided → Oval
 * buildMorphSequence(circularSequence=true) 额外补一条 Oval → SoftBurst。
 */
export const LOADING_INDICATOR_SEQUENCE: MaterialShapeId[] = [
  'softBurst',
  'cookie9',
  'pentagon',
  'pill',
  'sunny',
  'cookie4',
  'oval',
];

/**
 * AndroidX LoadingIndicator.kt calculateScaleFactor：
 * min over shapes of max(boundsW / maxBoundsW, boundsH / maxBoundsH)。
 * 归一化到单位圆后 maxBounds = 2×2，故取每个形状轴对齐包围盒半宽/半高的较大值，
 * 再取全局最小值，保证旋转时所有形状都不被裁剪。
 */
export function calculateShapeScaleFactor(ids: MaterialShapeId[] = LOADING_INDICATOR_SEQUENCE): number {
  let factor = 1;
  for (const id of ids) {
    const pts = MATERIAL_SHAPES[id];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of pts) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    factor = Math.min(factor, Math.max((maxX - minX) / 2, (maxY - minY) / 2));
  }
  return factor;
}

export function pointsToSvgPath(
  pts: [number, number][],
  cx = 50,
  cy = 50,
  radius = 44
): string {
  if (!pts.length) return '';
  let d = '';
  for (let i = 0; i < pts.length; i++) {
    const x = (cx + pts[i][0] * radius).toFixed(2);
    const y = (cy + pts[i][1] * radius).toFixed(2);
    d += i === 0 ? `M${x} ${y}` : `L${x} ${y}`;
  }
  return `${d}Z`;
}

/** Morph.toPath(progress)：因所有形状共用角度网格，逐点插值即等价于径向 Morph。 */
export function morphShapePath(
  from: MaterialShapeId,
  to: MaterialShapeId,
  progress: number,
  cx = 50,
  cy = 50,
  radius = 44
): string {
  const a = MATERIAL_SHAPES[from];
  const b = MATERIAL_SHAPES[to];
  const t = Math.max(0, Math.min(1, progress));
  const mixed: [number, number][] = new Array(SAMPLE_POINTS);
  for (let i = 0; i < SAMPLE_POINTS; i++) {
    mixed[i] = [a[i][0] + (b[i][0] - a[i][0]) * t, a[i][1] + (b[i][1] - a[i][1]) * t];
  }
  return pointsToSvgPath(mixed, cx, cy, radius);
}

export function shapePath(id: MaterialShapeId, cx = 50, cy = 50, radius = 44): string {
  return pointsToSvgPath(MATERIAL_SHAPES[id], cx, cy, radius);
}
