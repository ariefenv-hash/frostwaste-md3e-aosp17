import React, { useEffect, useState } from 'react';
import { AOSP_WAVY_PROGRESS_TOKENS } from '../tokens/aospTokens';

export interface AospWavyProgressProps {
  value: number; // 0..1
  color?: string;
  trackColor?: string;
  height?: number;
  animate?: boolean;
  className?: string;
}

/**
 * Port of AndroidX WavyProgressIndicatorTokens.kt (M3 Expressive LinearWavyProgressIndicator):
 * - Sine-wave active stroke with amplitude tapering smoothly near 0% and 100%
 * - Straight inactive track segment separated by Gap (4dp)
 * - 4dp stop indicator dot at end
 */
export const AospWavyProgress: React.FC<AospWavyProgressProps> = ({
  value,
  color = 'var(--md-sys-color-primary)',
  trackColor = 'var(--md-sys-color-surface-container-highest)',
  height = 14,
  animate = true,
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(1, value));
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!animate || clamped <= 0.01 || clamped >= 0.999) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPhase((p) => (p + dt * 5.2) % (Math.PI * 2));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [animate, clamped]);

  const W = 240;
  const H = 20;
  const cy = H / 2;
  const strokeW = AOSP_WAVY_PROGRESS_TOKENS.StrokeWidth;
  const pad = 4;
  const usableW = W - pad * 2;
  const activeEnd = pad + usableW * clamped;
  const gap = AOSP_WAVY_PROGRESS_TOKENS.Gap + strokeW;

  // Taper amplitude cleanly at empty/full endpoints like WavyProgressIndicator.kt
  const ampTaper = Math.min(1, clamped / 0.1, (1 - clamped) / 0.06);
  const amp = 3.2 * Math.max(0, ampTaper);

  let wavePath = '';
  if (clamped > 0.005) {
    const samples = Math.max(8, Math.round(usableW * clamped * 0.6));
    for (let i = 0; i <= samples; i++) {
      const x = pad + (activeEnd - pad) * (i / samples);
      const y = cy + Math.sin((x / AOSP_WAVY_PROGRESS_TOKENS.Wavelength) * Math.PI * 2 - phase) * amp;
      wavePath += i === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)}` : `L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }

  const trackStart = Math.min(W - pad, activeEnd + (clamped > 0.005 ? gap : 0));

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={`w-full block ${className}`}
      style={{ height: `${height}px` }}
      aria-hidden="true"
    >
      {/* Inactive right track */}
      {trackStart < W - pad - 2 && (
        <line
          x1={trackStart}
          y1={cy}
          x2={W - pad}
          y2={cy}
          stroke={trackColor}
          strokeWidth={strokeW}
          strokeLinecap="round"
        />
      )}
      {/* Stop indicator dot */}
      {clamped < 0.96 && (
        <circle cx={W - pad} cy={cy} r={AOSP_WAVY_PROGRESS_TOKENS.StopSize / 2} fill={color} />
      )}
      {/* Active wavy indicator */}
      {wavePath && (
        <path
          d={wavePath}
          fill="none"
          stroke={color}
          strokeWidth={strokeW}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};
