import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AOSP_EXPRESSIVE_MOTION,
  SpringState,
  stepAospSpring,
} from '../tokens/aospTokens';

export interface AospTabItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
}

export interface AospTabsProps<T extends string = string> {
  items: AospTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * MD3 Expressive Tabs with Spring-Driven Sliding Bottom Highlight Capsule
 * + Smooth Translating Background Pill.
 */
export function AospTabs<T extends string = string>({
  items,
  value,
  onChange,
  className = '',
}: AospTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [pill, setPill] = useState({ x: 0, w: 0, ready: false });
  const xSpring = useRef<SpringState>({ value: 0, velocity: 0, target: 0 });
  const wSpring = useRef<SpringState>({ value: 0, velocity: 0, target: 0 });
  const rafRef = useRef<number>(0);

  const syncTarget = (snapImmediate = false) => {
    const activeEl = tabRefs.current[value];
    if (!activeEl) return;
    const nextX = activeEl.offsetLeft;
    const nextW = activeEl.offsetWidth;
    if (!pill.ready || snapImmediate) {
      xSpring.current = { value: nextX, velocity: 0, target: nextX };
      wSpring.current = { value: nextW, velocity: 0, target: nextW };
      setPill({ x: nextX, w: nextW, ready: true });
      return;
    }
    xSpring.current.target = nextX;
    wSpring.current.target = nextW;

    if (!rafRef.current) {
      let last = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
        last = now;
        const m1 = stepAospSpring(
          xSpring.current,
          dt,
          AOSP_EXPRESSIVE_MOTION.SpringFastSpatial,
          0.15
        );
        const m2 = stepAospSpring(
          wSpring.current,
          dt,
          AOSP_EXPRESSIVE_MOTION.SpringFastSpatial,
          0.15
        );
        setPill({
          x: xSpring.current.value,
          w: Math.max(16, wSpring.current.value),
          ready: true,
        });
        if (m1 || m2) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = 0;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    }
  };

  useLayoutEffect(() => {
    syncTarget(false);
    const activeEl = tabRefs.current[value];
    if (activeEl && activeEl.scrollIntoView) {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }, [value, items.length]);

  useEffect(() => {
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => syncTarget(true))
        : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);
    return () => {
      if (ro) ro.disconnect();
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [value]);

  // Capsule indicator stretches smoothly during motion
  const velStretch = Math.min(
    1.18,
    1 + Math.abs(xSpring.current.velocity) * 0.00028
  );

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={`relative flex items-center gap-1 overflow-x-auto aosp-scroll pb-2 pt-0.5 ${className}`}
      style={{
        borderBottom:
          '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 42%, transparent)',
      }}
    >
      {/* Translating tonal pill backdrop */}
      {pill.ready && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0.5 h-9 rounded-full"
          style={{
            width: `${pill.w}px`,
            transform: `translate3d(${pill.x}px, 0, 0)`,
            backgroundColor: 'var(--md-sys-color-secondary-container)',
            opacity: 0.92,
          }}
        />
      )}

      {/* Animated sliding bottom highlight capsule */}
      {pill.ready && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 h-[3.5px] rounded-full"
          style={{
            width: `${Math.max(20, pill.w * 0.56)}px`,
            transform: `translate3d(${pill.x + pill.w * 0.22}px, 0, 0) scaleX(${velStretch})`,
            transformOrigin: 'center center',
            backgroundColor: 'var(--md-sys-color-primary)',
          }}
        />
      )}

      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className="aosp-ripple relative z-1 inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[13px] font-medium whitespace-nowrap cursor-pointer shrink-0 transition-colors duration-150"
            style={{
              backgroundColor: 'transparent',
              color: active
                ? 'var(--md-sys-color-on-secondary-container)'
                : 'var(--md-sys-color-on-surface-variant)',
            }}
          >
            {item.icon && <span className="inline-flex shrink-0">{item.icon}</span>}
            <span>{item.label}</span>
            {item.badge != null && (
              <span
                className="text-[11px] font-semibold tabular-nums px-1.5 py-0.2 rounded-full transition-colors duration-150"
                style={{
                  backgroundColor: active
                    ? 'var(--md-sys-color-primary)'
                    : 'var(--md-sys-color-surface-container-highest)',
                  color: active
                    ? 'var(--m3e-on-filled, var(--md-sys-color-on-primary))'
                    : 'var(--md-sys-color-on-surface-variant)',
                }}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
