import React, { useEffect, useRef, useState } from 'react';
import {
  AOSP_CONNECTED_BUTTON_GROUP_TOKENS,
  AOSP_EXPRESSIVE_MOTION,
  SpringState,
  stepAospSpring,
} from '../tokens/aospTokens';

export interface AospButtonGroupOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  title?: string;
}

export interface AospButtonGroupProps<T extends string = string> {
  options: AospButtonGroupOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

/**
 * Port of androidx.compose.material3.ButtonGroup / ConnectedButtonGroupSmallTokens:
 * - Height: 40dp
 * - BetweenSpace: 2dp
 * - Outer corners: CornerFull (9999px)
 * - Inner corners: 8dp resting, 4dp pressed, 50% (full pill) when selected
 * - Width-conserving 15% spring squeeze on pressed item, shrinking neighbors proportionally
 */
export function AospButtonGroup<T extends string = string>({
  options,
  value,
  onChange,
  className = '',
  size = 'md',
  fullWidth = true,
}: AospButtonGroupProps<T>) {
  const [pressedIdx, setPressedIdx] = useState<number | null>(null);
  const [deltas, setDeltas] = useState<number[]>(() => options.map(() => 0));
  const springsRef = useRef<SpringState[]>(options.map(() => ({ value: 0, velocity: 0, target: 0 })));
  const rafRef = useRef<number>(0);

  useEffect(() => {
    springsRef.current = options.map((_, i) => springsRef.current[i] || { value: 0, velocity: 0, target: 0 });
  }, [options.length]);

  useEffect(() => {
    const n = options.length;
    const expandedFraction = 0.15;
    for (let i = 0; i < n; i++) {
      let target = 0;
      if (pressedIdx !== null) {
        if (i === pressedIdx) {
          target = expandedFraction;
        } else if (pressedIdx === 0 || pressedIdx === n - 1) {
          // Edge button pressed: immediate neighbor absorbs squeeze (or share evenly if >2)
          target = n === 2 ? -expandedFraction : i === pressedIdx + 1 || i === pressedIdx - 1 ? -expandedFraction : 0;
        } else {
          // Middle button pressed: split equally across immediate neighbors
          if (i === pressedIdx - 1 || i === pressedIdx + 1) {
            target = -expandedFraction * 0.5;
          }
        }
      }
      springsRef.current[i].target = target;
    }

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      let anyMoving = false;
      const next: number[] = new Array(springsRef.current.length);
      for (let i = 0; i < springsRef.current.length; i++) {
        if (stepAospSpring(springsRef.current[i], dt, AOSP_EXPRESSIVE_MOTION.SpringFastSpatial, 0.001)) {
          anyMoving = true;
        }
        next[i] = springsRef.current[i].value;
      }
      setDeltas(next);
      if (anyMoving) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(tick);
    }
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [pressedIdx, options.length]);

  const height = size === 'sm' ? 36 : AOSP_CONNECTED_BUTTON_GROUP_TOKENS.ContainerHeight;

  return (
    <div
      role="group"
      className={`relative inline-flex items-stretch ${fullWidth ? 'w-full' : ''} ${className}`}
      style={{ gap: `${AOSP_CONNECTED_BUTTON_GROUP_TOKENS.BetweenSpace}px` }}
    >
      {options.map((opt, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === options.length - 1;
        const isSelected = opt.value === value;
        const isPressed = pressedIdx === idx;
        const innerR = isSelected
          ? 9999
          : isPressed
            ? AOSP_CONNECTED_BUTTON_GROUP_TOKENS.PressedInnerCornerSize
            : AOSP_CONNECTED_BUTTON_GROUP_TOKENS.InnerCornerSize;

        const rTopLeft = isFirst || isSelected ? '9999px' : `calc(${innerR}px * var(--m3e-shape-scale, 1))`;
        const rBottomLeft = isFirst || isSelected ? '9999px' : `calc(${innerR}px * var(--m3e-shape-scale, 1))`;
        const rTopRight = isLast || isSelected ? '9999px' : `calc(${innerR}px * var(--m3e-shape-scale, 1))`;
        const rBottomRight = isLast || isSelected ? '9999px' : `calc(${innerR}px * var(--m3e-shape-scale, 1))`;

        const flexGrow = Math.max(0.55, 1 + (deltas[idx] || 0));

        return (
          <button
            key={opt.value}
            type="button"
            disabled={opt.disabled}
            title={opt.title}
            aria-pressed={isSelected}
            onClick={() => !opt.disabled && onChange(opt.value)}
            onPointerDown={() => !opt.disabled && setPressedIdx(idx)}
            onPointerUp={() => setPressedIdx(null)}
            onPointerLeave={() => setPressedIdx(null)}
            onPointerCancel={() => setPressedIdx(null)}
            className="aosp-ripple relative inline-flex items-center justify-center gap-1.5 px-3 text-[13px] font-medium select-none overflow-hidden cursor-pointer disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap"
            style={{
              height: `${height}px`,
              flex: fullWidth ? `${flexGrow} 1 0%` : `0 0 auto`,
              borderTopLeftRadius: rTopLeft,
              borderBottomLeftRadius: rBottomLeft,
              borderTopRightRadius: rTopRight,
              borderBottomRightRadius: rBottomRight,
              backgroundColor: isSelected
                ? 'var(--md-sys-color-primary)'
                : 'var(--md-sys-color-surface-container-highest)',
              color: isSelected
                ? 'var(--m3e-on-filled, var(--md-sys-color-on-primary))'
                : 'var(--md-sys-color-on-surface)',
              transition:
                'border-radius calc(220ms * var(--m3e-motion-scale, 1)) cubic-bezier(0.05, 0.7, 0.1, 1), background-color 180ms ease, color 180ms ease, transform 150ms ease',
            }}
          >
            <span aria-hidden="true" className="aosp-state-layer pointer-events-none absolute inset-0" />
            {opt.icon && <span className="relative z-1 inline-flex shrink-0">{opt.icon}</span>}
            <span className="relative z-1 truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
