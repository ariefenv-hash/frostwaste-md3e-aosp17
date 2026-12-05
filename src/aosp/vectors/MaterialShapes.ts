/**
 * Port of androidx.compose.material3.MaterialShapes (Material 3 Expressive)
 * Generates smooth rounded-polygon & star shapes with uniform vertex count
 * so LoadingIndicator & expressive emblems can smoothly morph between shapes.
 */

export type MaterialShapeId =
  | 'softBurst'
  | 'cookie9'
  | 'cookie7'
  | 'cookie4'
  | 'pentagon'
  | 'sunny'
  | 'oval'
  | 'clover4'
  | 'gem'
  | 'circle';

const SAMPLE_POINTS = 72;

function samplePolygon(
  sides: number,
  innerRatio = 1,
  roundness = 0.25,
  rotationRad = 0,
  aspectY = 1
): [number, number][] {
  const pts: [number, number][] = [];
  const totalVerts = innerRatio < 1 ? sides * 2 : sides;
  const corners: [number, number][] = [];
  for (let i = 0; i < totalVerts; i++) {
    const a = rotationRad + (i / totalVerts) * Math.PI * 2;
    const r = innerRatio < 1 && i % 2 === 1 ? innerRatio : 1;
    corners.push([Math.cos(a) * r, Math.sin(a) * r * aspectY]);
  }
  const perEdge = Math.max(1, Math.floor(SAMPLE_POINTS / totalVerts));
  for (let i = 0; i < totalVerts; i++) {
    const prev = corners[(i - 1 + totalVerts) % totalVerts];
    const curr = corners[i];
    const next = corners[(i + 1) % totalVerts];
    const p0: [number, number] = [
      curr[0] + (prev[0] - curr[0]) * roundness,
      curr[1] + (prev[1] - curr[1]) * roundness,
    ];
    const p2: [number, number] = [
      curr[0] + (next[0] - curr[0]) * roundness,
      curr[1] + (next[1] - curr[1]) * roundness,
    ];
    for (let s = 0; s < perEdge; s++) {
      const t = s / perEdge;
      const u = 1 - t;
      pts.push([
        u * u * p0[0] + 2 * u * t * curr[0] + t * t * p2[0],
        u * u * p0[1] + 2 * u * t * curr[1] + t * t * p2[1],
      ]);
    }
  }
  while (pts.length < SAMPLE_POINTS) pts.push(pts[pts.length - 1]);
  return pts.slice(0, SAMPLE_POINTS);
}

function sampleScallop(
  lobes: number,
  depth: number,
  rotationRad = 0,
  aspectY = 1
): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < SAMPLE_POINTS; i++) {
    const a = rotationRad + (i / SAMPLE_POINTS) * Math.PI * 2;
    const r = 1 - depth * 0.5 * (1 - Math.cos(lobes * (a - rotationRad)));
    pts.push([Math.cos(a) * r, Math.sin(a) * r * aspectY]);
  }
  return pts;
}

export const MATERIAL_SHAPES: Record<MaterialShapeId, [number, number][]> = {
  softBurst: sampleScallop(10, 0.24, -Math.PI / 2),
  cookie9: sampleScallop(9, 0.19, -Math.PI / 2),
  cookie7: sampleScallop(7, 0.22, -Math.PI / 2),
  cookie4: sampleScallop(4, 0.26, Math.PI / 4),
  pentagon: samplePolygon(5, 1, 0.32, -Math.PI / 2),
  sunny: samplePolygon(8, 0.74, 0.34, -Math.PI / 2),
  oval: samplePolygon(24, 1, 0.45, 0, 0.74),
  clover4: sampleScallop(4, 0.42, 0),
  gem: samplePolygon(6, 1, 0.18, -Math.PI / 2, 1.06),
  circle: sampleScallop(1, 0, 0),
};

export const LOADING_INDICATOR_SEQUENCE: MaterialShapeId[] = [
  'softBurst',
  'cookie9',
  'pentagon',
  'sunny',
  'cookie4',
  'oval',
];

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
    mixed[i] = [
      a[i][0] + (b[i][0] - a[i][0]) * t,
      a[i][1] + (b[i][1] - a[i][1]) * t,
    ];
  }
  return pointsToSvgPath(mixed, cx, cy, radius);
}

export function shapePath(id: MaterialShapeId, cx = 50, cy = 50, radius = 44): string {
  return pointsToSvgPath(MATERIAL_SHAPES[id], cx, cy, radius);
}
