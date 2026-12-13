/* 实验田 drop-in 组件 ↔ 本仓 --md-sys-color-* 令牌的适配桥。
 * ------------------------------------------------------------
 * 本仓主题层（theme/dynamic-color.js + hct.js）仍是 AOSP17 真源移植、
 * 负责派生 CSS 变量；实验田组件需要 M3ThemeTokens / ripple 参数对象，
 * 这里只做「读已算好的变量 → 填结构」，不重新实现任何色彩算法。
 * 这样 src/drop-in/ 保持与 md3e-try 逐位同源、不被本仓改写。 */
import type { M3ThemeTokens } from '../../drop-in/aosp/dynamicColor';

const V = (name: string, fallback: string): string => {
  if (typeof document === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
};

const ROLE_MAP: [keyof M3ThemeTokens, string, string][] = [
  ['primary', '--md-sys-color-primary', '#81D3DF'],
  ['onPrimary', '--md-sys-color-on-primary', '#00363D'],
  ['primaryContainer', '--md-sys-color-primary-container', '#004F56'],
  ['onPrimaryContainer', '--md-sys-color-on-primary-container', '#B1EBF4'],
  ['secondary', '--md-sys-color-secondary', '#B1CBCF'],
  ['onSecondary', '--md-sys-color-on-secondary', '#1B3538'],
  ['secondaryContainer', '--md-sys-color-secondary-container', '#324B4F'],
  ['onSecondaryContainer', '--md-sys-color-on-secondary-container', '#CDE7EB'],
  ['tertiary', '--md-sys-color-tertiary', '#B9C6EA'],
  ['onTertiary', '--md-sys-color-on-tertiary', '#253158'],
  ['tertiaryContainer', '--md-sys-color-tertiary-container', '#3C4870'],
  ['onTertiaryContainer', '--md-sys-color-on-tertiary-container', '#DCE2FF'],
  ['surface', '--md-sys-color-surface', '#0E1415'],
  ['surfaceContainerLowest', '--md-sys-color-surface-container-lowest', '#090F10'],
  ['surfaceContainerLow', '--md-sys-color-surface-container-low', '#161C1D'],
  ['surfaceContainer', '--md-sys-color-surface-container', '#1A2021'],
  ['surfaceContainerHigh', '--md-sys-color-surface-container-high', '#242A2B'],
  ['surfaceContainerHighest', '--md-sys-color-surface-container-highest', '#2F3536'],
  ['onSurface', '--md-sys-color-on-surface', '#DEE4E4'],
  ['onSurfaceVariant', '--md-sys-color-on-surface-variant', '#BFC8C9'],
  ['outline', '--md-sys-color-outline', '#899294'],
  ['outlineVariant', '--md-sys-color-outline-variant', '#3F4849'],
  ['inverseSurface', '--md-sys-color-inverse-surface', '#DEE4E4'],
  ['inverseOnSurface', '--md-sys-color-inverse-on-surface', '#2B3132'],
  ['inversePrimary', '--md-sys-color-inverse-primary', '#006972'],
];

/** 把当前 --md-sys-color-* 角色摊成实验田组件的 M3ThemeTokens。 */
export function dropinThemeTokens(): M3ThemeTokens {
  const t: Record<string, unknown> = {
    seedHex: V('--md-sys-color-primary', '#81D3DF'),
    variant: 'tonal_spot',
    isDark: document.body ? document.body.classList.contains('theme-dark') : true,
    isMonochrome: false,
    hct: { hue: 0, chroma: 0, tone: 50 },
    palettes: {
      primary: { hue: 0, chroma: 0, tones: [] },
      secondary: { hue: 0, chroma: 0, tones: [] },
      tertiary: { hue: 0, chroma: 0, tones: [] },
      neutral: { hue: 0, chroma: 0, tones: [] },
    },
  };
  for (const [key, cssName, fallback] of ROLE_MAP) t[key] = V(cssName, fallback);
  return t as unknown as M3ThemeTokens;
}

export interface DropinRippleProps {
  mode: 'framework';
  color: { r: number; g: number; b: number; a: number };
  waveColor: { r: number; g: number; b: number; a: number };
  sparkleColor: { r: number; g: number; b: number; a: number };
  sparkleStrength: number;
  distortionStrength: number;
  systemUiShape: 'circle';
  speedMultiplier: number;
  densityScale: number;
  accentHex: string;
}

function hexToRgb01(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** 与 sandtrix-vite / 墨影玄刃同一套 AOSP framework 涟漪参数。 */
export function dropinRippleProps(): DropinRippleProps {
  const accentHex = V('--md-sys-color-primary', '#81D3DF');
  const [r, g, b] = hexToRgb01(accentHex);
  const c = { r, g, b, a: 0.24 };
  return {
    mode: 'framework',
    color: c,
    waveColor: c,
    sparkleColor: { r: 1, g: 1, b: 1, a: 0x8d / 255 },
    sparkleStrength: 0.3,
    distortionStrength: 1.0,
    systemUiShape: 'circle',
    speedMultiplier: 1.0,
    densityScale: 2.1,
    accentHex,
  };
}

export function dropinSwitchColors() {
  return {
    onPrimaryHex: V('--md-sys-color-on-primary', '#00363D'),
    inactiveTrackHex: V('--md-sys-color-surface-container-high', '#242A2B'),
    outlineHex: V('--md-sys-color-outline', '#899294'),
  };
}
