import React, { useEffect, useState } from 'react';
import { AOSP_LOADING_INDICATOR_TOKENS } from '../tokens/aospTokens';
import { LOADING_INDICATOR_SEQUENCE, morphShapePath } from '../vectors/MaterialShapes';

export interface AospLoadingIndicatorProps {
  size?: number;
  contained?: boolean;
  className?: string;
}

/**
 * Port of androidx.compose.material3.LoadingIndicator (Material 3 Expressive):
 * - Smoothly morphs through [SoftBurst, Cookie9Sided, Pentagon, Sunny, Cookie4Sided, Oval]
 * - Continuous expressive spring-paced rotation
 */
export const AospLoadingIndicator: React.FC<AospLoadingIndicatorProps> = ({
  size = AOSP_LOADING_INDICATOR_TOKENS.ContainerWidth,
  contained = true,
  className = '',
}) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      setTick((now - t0) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const stepDuration = 0.65;
  const idxFloat = (tick / stepDuration) % LOADING_INDICATOR_SEQUENCE.length;
  const idxA = Math.floor(idxFloat);
  const idxB = (idxA + 1) % LOADING_INDICATOR_SEQUENCE.length;
  const rawFrac = idxFloat - idxA;
  // Overshoot spring ease on morph fraction
  const easedFrac =
    rawFrac < 0.55
      ? 1 - Math.pow(1 - rawFrac / 0.55, 3)
      : 1;
  const angleDeg = (tick * 72) % 360;
  const path = morphShapePath(
    LOADING_INDICATOR_SEQUENCE[idxA],
    LOADING_INDICATOR_SEQUENCE[idxB],
    easedFrac,
    50,
    50,
    contained ? 34 : 42
  );

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '9999px',
        backgroundColor: contained ? 'var(--md-sys-color-primary-container)' : 'transparent',
      }}
      role="progressbar"
      aria-label="Loading"
    >
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
        <path
          d={path}
          fill={contained ? 'var(--md-sys-color-on-primary-container)' : 'var(--md-sys-color-primary)'}
          transform={`rotate(${angleDeg.toFixed(1)} 50 50)`}
        />
      </svg>
    </div>
  );
};
