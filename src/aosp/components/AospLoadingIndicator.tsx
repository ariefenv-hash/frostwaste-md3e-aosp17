import React, { useEffect, useRef, useState } from 'react';
import {
  AOSP_LOADING_INDICATOR_TOKENS,
  useAospTheme,
} from '../tokens/aospTokens';
import {
  LOADING_INDICATOR_SEQUENCE,
  calculateShapeScaleFactor,
  morphShapePath,
} from '../vectors/MaterialShapes';

export interface AospLoadingIndicatorProps {
  size?: number;
  contained?: boolean;
  className?: string;
}

/**
 * Port of androidx.compose.material3.LoadingIndicator (Material 3 Expressive)，
 * 基准为原生 Kotlin/Java 源码，不是官方 Web 版（Web 版有取舍）：
 * - LoadingIndicator.kt：7 形状 circular morph 序列、spring(200 / 0.6)、
 *   MorphIntervalMillis=650、GlobalRotationDurationMillis=4666、
 *   QuarterRotation=90、rotate(progress*90 + rotationTarget + globalRotation)、
 *   calculateScaleFactor × ActiveIndicatorScale
 * - LoadingIndicatorTokens.kt：Container 48dp / ActiveSize 38dp / CornerFull /
 *   Primary · OnPrimaryContainer · PrimaryContainer
 * - MDC LoadingIndicatorDrawingDelegate.java：同样 7 形状（含 PILL）
 * - MDC LoadingIndicatorAnimatorDelegate.java：650ms / 50°+90° 旋转交叉验证
 */
const T = AOSP_LOADING_INDICATOR_TOKENS;
const SPRING_C = 2 * T.MorphSpringDampingRatio * Math.sqrt(T.MorphSpringStiffness);
const SHAPE_SCALE = calculateShapeScaleFactor() * T.ActiveIndicatorScale;

interface Frame {
  path: string;
  rotation: number;
}

function frameAt(progress: number, rotation: number): Frame {
  return {
    path: morphShapePath(
      LOADING_INDICATOR_SEQUENCE[0],
      LOADING_INDICATOR_SEQUENCE[1],
      progress,
      50,
      50,
      50 * SHAPE_SCALE
    ),
    rotation,
  };
}

export const AospLoadingIndicator: React.FC<AospLoadingIndicatorProps> = ({
  size = T.ContainerWidth,
  contained = true,
  className = '',
}) => {
  const theme = useAospTheme();
  const reduced = theme.reducedOverride || theme.motionScale <= 0;
  const [frame, setFrame] = useState<Frame>(() => frameAt(0, T.QuarterRotationDeg));

  useEffect(() => {
    if (reduced) {
      setFrame(frameAt(0, T.QuarterRotationDeg));
      return;
    }
    let raf = 0;
    let last = performance.now();
    const t0 = last;
    let morphValue = 0;
    let morphVelocity = 0;
    let stepElapsed = 0;
    let morphIndex = 0;
    let rotationTarget = T.QuarterRotationDeg;
    const n = LOADING_INDICATOR_SEQUENCE.length;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      stepElapsed += dt * 1000;

      // SpringSimulation：F = -k(x-1) - c·v，与真源 spring(200, 0.6) 同解。
      // 4ms 子步，与 stepAospSpring 一致，避免大 dt 下数值发散。
      const steps = Math.max(1, Math.ceil(dt / 0.004));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        const a = -T.MorphSpringStiffness * (morphValue - 1) - SPRING_C * morphVelocity;
        morphVelocity += a * h;
        morphValue += morphVelocity * h;
      }

      // 650ms 一个形状；snapTo(0) + index++ + rotationTarget += 90°
      if (stepElapsed >= T.MorphIntervalMs) {
        stepElapsed -= T.MorphIntervalMs;
        morphIndex = (morphIndex + 1) % n;
        morphValue = 0;
        morphVelocity = 0;
        rotationTarget = (rotationTarget + T.QuarterRotationDeg) % T.FullRotationDeg;
      }

      // 真源注释：morph 用 coerced progress 消除 bounciness，弹性改由缩放模拟
      const raw = morphValue;
      const progress = Math.max(0, Math.min(1, raw));
      const bounce = 1 + (raw - progress) * 0.12;
      const globalRotation =
        (((now - t0) / T.GlobalRotationDurationMs) * T.FullRotationDeg) % T.FullRotationDeg;
      const rotation = progress * T.QuarterRotationDeg + rotationTarget + globalRotation;

      setFrame({
        path: morphShapePath(
          LOADING_INDICATOR_SEQUENCE[morphIndex],
          LOADING_INDICATOR_SEQUENCE[(morphIndex + 1) % n],
          progress,
          50,
          50,
          50 * SHAPE_SCALE * bounce
        ),
        rotation,
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        // LoadingIndicatorTokens.ContainerShape = CornerFull
        borderRadius: '9999px',
        backgroundColor: contained ? 'var(--md-sys-color-primary-container)' : 'transparent',
      }}
      role="progressbar"
      aria-label="Loading"
    >
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
        <path
          d={frame.path}
          fill={
            contained
              ? 'var(--md-sys-color-on-primary-container)'
              : 'var(--md-sys-color-primary)'
          }
          transform={reduced ? undefined : `rotate(${frame.rotation.toFixed(1)} 50 50)`}
        />
      </svg>
    </div>
  );
};
