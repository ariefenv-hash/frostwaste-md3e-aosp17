import React from 'react';
import { PatchSvg } from './PatchVector';
import { A17_PLATLOGO_PATHS, PLATLOGO_VIEWBOX } from './platlogoPaths';

/**
 * Vector emblems & spacecraft/orbital icons ported from AOSP 14–17 Easter Eggs:
 * - Android 14 (UpsideDownCake): android14_patch_* Apollo/Spaceflight triangle capsule badge
 * - Android 15 (VanillaIceCream): android15_patch_* Sputnik dipole probe & star arc
 * - Android 16 (Baklava): android16_patch_* Orbital crescent eclipse & rocket bow
 * - Android 17 (Cinnamon Bun): android17_patch_* Crystalline polyhedral corona & spiral storm
 * - landroid/Assets.kt: spaceshipPath + spaceshipLegs + canopy visor
 *
 * 质量提升（AOSP 原生 XML 真源，非 Web 版）：A14/A15 徽章由自造三角形/虚线圆/
 * 矩形近似，改为 PatchSvg 按 adaptive icon 三层语义渲染原生 pathData、
 * clip-path、fillType 与配色；新增 A17 platlogo.xml（17 星 / Planet 17）。
 */

export const AOSP_SPACESHIP_PATH =
  'M11.853 0C11.853 -4.418 8.374 -8 4.083 -8L-5.5 -8C-6.328 -8 -7 -7.328 -7 -6.5C-7 -5.672 -6.328 -5 -5.5 -5L-2.917 -5C-1.26 -5 0.083 -3.657 0.083 -2L0.083 2C0.083 3.657 -1.26 5 -2.917 5L-5.5 5C-6.328 5 -7 5.672 -7 6.5C-7 7.328 -6.328 8 -5.5 8L4.083 8C8.374 8 11.853 4.418 11.853 0Z';

export const AOSP_SPACESHIP_LEGS_PATH =
  'M-7 -6.5l-3.5 0l-1 -2l0 4l1 -2ZM-7 6.5l-3.5 0l-1 -2l0 4l1 -2Z';

export const AOSP_SPACESHIP_VISOR_PATH =
  'M2.2 -4.2 L6.4 -4.2 A4.2 4.2 0 0 1 6.4 4.2 L2.2 4.2 Z';

const A17_SPIRAL_CORE =
  'M69.433 64.9271C53.173 81.1872 31.4413 60.2465 45.3868 46.3009C58.0335 33.6542 73.3702 48.3812 63.9081 58.9378C54.8306 69.0653 43.5472 57.2484 52.6301 49.9288C57.3957 46.0883 62.9004 52.5954 57.0534 55.8174';

const A17_SPIRAL_ACCENTS = [
  'M61.96 67.3896L73.8564 55.4932',
  'M49.5059 72.7268L56.8093 65.4234',
  'M62.6143 52.5017L70.854 44.262',
  'M40.5176 67.4834L43.3266 64.6744',
  'M59.6182 48.3821L65.2362 42.7641',
  'M69.918 52.3147L72.9142 49.3184',
];

const A17_FACETS_INNER = [
  'M73,54L54,35L35,54L54,73L73,54Z',
  'M44.5,44.5L54,44.5L44.5,54Z',
  'M63.5,63.5L54,63.5L63.5,54Z',
  'M54,44.5L54,35L63.5,44.5Z',
  'M54,63.5L54,73L44.5,63.5Z',
  'M63.5,54L63.5,44.5L73,54Z',
  'M44.5,54L44.5,63.5L35,54Z',
];

const A17_FACETS_OUTER = [
  'M78.973 35.0677L78.5343 30.3342C78.3676 28.5353 76.8584 27.1594 75.0518 27.1594H70.2979L73.1035 32.7939L78.9728 35.0677Z',
  'M84.205 45.5758L85.506 41.0033C86.0004 39.2657 85.09 37.4375 83.4056 36.7849L78.9727 35.0676L79.5535 41.3352Z',
  'M70.2983 27.1594L68.1794 22.904C67.3742 21.2869 65.4698 20.5491 63.7854 21.2016L59.3525 22.9189L64.0041 27.1594Z',
  'M59.3521 22.919L55.8388 19.7162C54.5038 18.4992 52.4615 18.4992 51.1265 19.7162L47.6133 22.919L53.4827 25.1928Z',
  'M65.0215 84.1021L69.6945 84.9756C71.4702 85.3075 73.2065 84.2325 73.7009 82.495L75.0019 77.9226L68.8148 79.0792Z',
  'M53.4826 86.2591L57.5244 88.7618C59.0603 89.7128 61.0677 89.3375 62.1564 87.8959L65.0214 84.1021L58.8341 82.9456Z',
  'M41.9435 84.1021L44.8085 87.8959C45.8971 89.3375 47.9047 89.7128 49.4405 88.7618L53.4823 86.2591L48.1306 82.9456Z',
  'M87.7183 48.7784L84.205 45.5757L82.4824 51.6297L85.2881 57.2642L88.1529 53.4705C89.2416 52.0288 89.0531 49.9953 87.7181 48.7783Z',
  'M82.0759 68.5549L86.1177 66.0522C87.6537 65.1012 88.2125 63.1369 87.4074 61.5198L85.2884 57.2644L81.4951 62.2875Z',
  'M75.0021 77.9225L79.6749 77.049C81.4506 76.7171 82.6814 75.0872 82.5148 73.2884L82.0761 68.5547L76.7245 71.8682Z',
  'M31.9639 77.9225L33.2649 82.4949C33.7592 84.2324 35.4956 85.3076 37.2713 84.9755L41.9443 84.102L38.1511 79.0789Z',
  'M27.9927 35.0676L23.5598 36.7849C21.8752 37.4375 20.965 39.2656 21.4594 41.0033L22.7603 45.5758L27.4119 41.3351Z',
  'M36.6673 27.1594H31.9134C30.1068 27.1594 28.5977 28.5353 28.4309 30.3342L27.9922 35.0677L33.8615 32.7939Z',
  'M47.6128 22.9189L43.18 21.2016C41.4954 20.5491 39.5911 21.2868 38.7859 22.904L36.667 27.1594H42.9614Z',
  'M22.76 45.5757L19.2468 48.7784C17.9117 49.9954 17.7233 52.029 18.8119 53.4706L21.6768 57.2644L24.4824 51.6299Z',
  'M24.8893 68.5549L24.4506 73.2886C24.284 75.0874 25.5146 76.7172 27.2905 77.0492L31.9633 77.9227L30.2407 71.8686Z',
  'M21.6765 57.2644L19.5575 61.5198C18.7524 63.1369 19.3112 65.1012 20.8472 66.0522L24.889 68.5549L25.4698 62.2875Z',
];

const DIAL_TICKS = Array.from({ length: 24 }, (_, i) => {
  const rad = (i / 24) * Math.PI * 2;
  const r1 = i % 2 === 0 ? 43.5 : 45.5;
  const r2 = 48.2;
  return {
    x1: (54 + Math.cos(rad) * r1).toFixed(1),
    y1: (54 + Math.sin(rad) * r1).toFixed(1),
    x2: (54 + Math.cos(rad) * r2).toFixed(1),
    y2: (54 + Math.sin(rad) * r2).toFixed(1),
    major: i % 2 === 0,
  };
});

export const A17PatchEmblem: React.FC<{
  size?: number;
  className?: string;
  animate?: boolean;
}> = ({ size = 96, className = '', animate = true }) => (
  <svg width={size} height={size} viewBox="0 0 108 108" className={className} aria-hidden="true">
    <circle
      cx="54"
      cy="54"
      r="49"
      fill="var(--md-sys-color-surface-container-highest)"
      stroke="var(--md-sys-color-outline-variant)"
      strokeWidth="1.5"
    />
    {/* Android 14-17 Universe.kt orbital compass dial ticks */}
    {DIAL_TICKS.map((t, i) => (
      <line
        key={i}
        x1={t.x1}
        y1={t.y1}
        x2={t.x2}
        y2={t.y2}
        stroke={t.major ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-outline-variant)'}
        strokeWidth={t.major ? '1.3' : '0.8'}
        strokeOpacity={t.major ? 0.65 : 0.45}
      />
    ))}
    <g
      style={
        animate
          ? { transformOrigin: '54px 54px', animation: 'a17FacetSpin 36s linear infinite' }
          : undefined
      }
    >
      {A17_FACETS_OUTER.map((d, i) => (
        <path
          key={i}
          d={d}
          fill={i % 2 === 0 ? 'var(--md-sys-color-tertiary)' : 'var(--md-sys-color-tertiary-container)'}
          opacity={i % 2 === 0 ? 0.86 : 0.72}
        />
      ))}
      {A17_FACETS_INNER.map((d, i) => (
        <path
          key={i}
          d={d}
          fill={i === 0 ? 'var(--md-sys-color-secondary-container)' : 'var(--md-sys-color-primary-container)'}
          opacity={0.78}
        />
      ))}
    </g>
    <circle
      cx="54"
      cy="54"
      r="21.5"
      fill="var(--md-sys-color-primary-container)"
      stroke="var(--md-sys-color-primary)"
      strokeWidth="2.5"
    />
    <g
      fill="none"
      stroke="var(--md-sys-color-primary)"
      strokeWidth="2.6"
      strokeLinecap="round"
      style={
        animate
          ? { transformOrigin: '54px 54px', animation: 'a17SpiralSpin 22s linear infinite reverse' }
          : undefined
      }
    >
      <path d={A17_SPIRAL_CORE} />
      {A17_SPIRAL_ACCENTS.map((d, i) => (
        <path key={i} d={d} strokeWidth="2.2" opacity="0.85" />
      ))}
    </g>
  </svg>
);

/* ---- A14 / A15：原生 adaptive icon 三层（背景 + 前景 / 单色）---- */

export interface PatchEmblemProps {
  size?: number;
  className?: string;
  /** 'full' 原貌（默认）| 'mono' 主题化单色层 | 'fg' 仅前景 */
  layer?: 'full' | 'mono' | 'fg';
  /** 单色覆盖（currentColor 语义），不传则用 AOSP 真源配色 */
  tint?: string;
}

export const A14RocketEmblem: React.FC<PatchEmblemProps> = ({
  size = 44,
  className = '',
  layer = 'full',
  tint,
}) => (
  <PatchSvg
    size={size}
    className={className}
    tint={tint}
    title="Android 14 UpsideDownCake patch"
    layers={
      layer === 'mono'
        ? ['android14_patch_monochrome']
        : layer === 'fg'
          ? ['android14_patch_adaptive_foreground']
          : [
              'android14_patch_adaptive_background',
              'android14_patch_adaptive_foreground',
            ]
    }
  />
);

export const A15SputnikEmblem: React.FC<PatchEmblemProps> = ({
  size = 44,
  className = '',
  layer = 'full',
  tint,
}) => (
  <PatchSvg
    size={size}
    className={className}
    tint={tint}
    title="Android 15 VanillaIceCream patch"
    layers={
      layer === 'mono'
        ? ['android15_patch_monochrome']
        : layer === 'fg'
          ? ['android15_patch_adaptive_foreground']
          : [
              'android15_patch_adaptive_background',
              'android15_patch_adaptive_foreground',
            ]
    }
  />
);

/* ---- A16 Baklava：轨道彗弧 + 火箭结（真源 pathData，保持既有逐值提取）---- */

export const A16OrbitEmblem: React.FC<{ size?: number; className?: string }> = ({
  size = 28,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 108 108" className={className} aria-hidden="true">
    <path
      d="M40.65,63.013C40.722,62.922 40.716,62.789 40.633,62.707C40.537,62.61 40.377,62.62 40.292,62.727C34.567,69.881 31.569,75.536 33.089,77.056C35.366,79.333 46.923,71.469 58.901,59.491C60.049,58.343 61.159,57.199 62.226,56.066C62.342,55.943 62.339,55.751 62.219,55.632L61.566,54.978C61.441,54.854 61.238,54.857 61.117,54.985C60.057,56.11 58.951,57.25 57.806,58.395C46.882,69.319 36.496,76.646 34.61,74.759C33.417,73.567 35.903,68.982 40.65,63.013Z"
      fill="var(--md-sys-color-tertiary)"
      fillRule="evenodd"
    />
    <path
      d="M67.956,52.033L63.683,53.178M64.497,49.237L63.352,53.509"
      stroke="var(--md-sys-color-primary)"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M66.145,51.236C64.869,49.961 62.83,49.931 61.591,51.17L58.825,53.937L62.578,58.557L66.211,55.79C67.45,54.551 67.42,52.512 66.145,51.236Z"
      fill="var(--md-sys-color-primary)"
    />
  </svg>
);

/* ---- A17 PlatLogo：core/res/res/drawable-nodpi/platlogo.xml 逐值提取 ---- */

export const A17PlatLogo: React.FC<{
  size?: number;
  className?: string;
  /** 只画某一组（如 'android-17-logo/heptadecagram-petals/tier1'） */
  group?: string;
  tint?: string;
}> = ({ size = 44, className = '', group, tint }) => (
  <svg
    width={size}
    height={size}
    viewBox={PLATLOGO_VIEWBOX}
    className={className}
    aria-hidden="true"
  >
    {A17_PLATLOGO_PATHS.filter((p) => !group || p.group === group).map((p, i) => (
      <path
        key={`${p.name}-${i}`}
        d={p.d}
        fill={p.fill ? tint || p.fill : 'none'}
        stroke={p.stroke ? tint || p.stroke : undefined}
        strokeWidth={p.strokeWidth}
        strokeLinecap={p.strokeLineCap}
      />
    ))}
  </svg>
);

export const SpacecraftIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="-16 -14 34 28" className={className} aria-hidden="true">
    {/* Thruster plume + landing struts + A14-17 Landroid capsule ship */}
    <path d="M-7.2 0 L-13.5 -3 L-11 0 L-13.5 3 Z" fill="var(--md-sys-color-tertiary)" opacity="0.88" />
    <path d={AOSP_SPACESHIP_LEGS_PATH} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    <path
      d={AOSP_SPACESHIP_PATH}
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="2"
    />
    <path d={AOSP_SPACESHIP_VISOR_PATH} fill="currentColor" fillOpacity="0.72" />
  </svg>
);

export const PlanetRingIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 108 108" className={className} aria-hidden="true">
    <ellipse cx="54" cy="54" rx="46" ry="15" transform="rotate(-18 54 54)" fill="none" stroke="currentColor" strokeWidth="4.5" opacity="0.55" />
    <circle cx="54" cy="54" r="28" fill="none" stroke="currentColor" strokeWidth="6" />
    <path
      d={A17_SPIRAL_CORE}
      transform="translate(-4,-4) scale(1.06)"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.8"
      strokeLinecap="round"
    />
  </svg>
);
