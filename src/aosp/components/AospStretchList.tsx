import React, { useEffect, useRef, useState } from 'react';
import {
  AOSP_EXPRESSIVE_MOTION,
  SpringState,
  stepAospSpring,
  useAospTheme,
} from '../tokens/aospTokens';

export interface AospStretchListProps
  extends React.HTMLAttributes<HTMLDivElement> {
  maxStretch?: number;
  children: React.ReactNode;
}

/**
 * Port of Android 12–17 EdgeEffect overscroll stretch & MD3E spring list elasticity.
 * - Wheel / touch / drag overscroll at top or bottom edge applies GPU scaleY stretch
 *   anchored at the pulled edge, rebounding via SpringDefaultSpatial.
 * - Subtle scroll-velocity expansion gives lists tactile MD3 Expressive weight.
 */
export const AospStretchList: React.FC<AospStretchListProps> = ({
  maxStretch = 0.085,
  className = '',
  style,
  children,
  ...rest
}) => {
  const theme = useAospTheme();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [stretch, setStretch] = useState(0); // >0 = top pull, <0 = bottom pull
  const [scrollVel, setScrollVel] = useState(0);

  const springRef = useRef<SpringState>({ value: 0, velocity: 0, target: 0 });
  const velRef = useRef(0);
  const lastScrollTop = useRef(0);
  const lastScrollTime = useRef(performance.now());
  const rafRef = useRef<number>(0);
  const wheelDecayRef = useRef<number>(0);
  const touchStartY = useRef<number | null>(null);

  const kickSpring = () => {
    if (rafRef.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const moving = stepAospSpring(
        springRef.current,
        dt,
        AOSP_EXPRESSIVE_MOTION.SpringDefaultSpatial,
        0.0008
      );
      velRef.current *= Math.pow(0.08, dt);
      const vDone = Math.abs(velRef.current) < 0.002;
      if (vDone) velRef.current = 0;

      setStretch(springRef.current.value);
      setScrollVel(velRef.current);

      if (moving || !vDone) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (wheelDecayRef.current) window.clearTimeout(wheelDecayRef.current);
    };
  }, []);

  const enabled = theme.stretch && !theme.reducedOverride;

  const applyPull = (delta: number) => {
    if (!enabled) return;
    const cur = springRef.current.target;
    const next = Math.max(-maxStretch, Math.min(maxStretch, cur + delta));
    springRef.current.target = next;
    springRef.current.value = springRef.current.value + (next - springRef.current.value) * 0.45;
    setStretch(springRef.current.value);
    kickSpring();
  };

  const releasePull = () => {
    springRef.current.target = 0;
    kickSpring();
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!enabled) return;
    const el = scrollRef.current;
    if (!el) return;
    const atTop = el.scrollTop <= 1;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    if ((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0)) {
      const pull = Math.sign(-e.deltaY) * Math.min(0.028, Math.abs(e.deltaY) * 0.00028);
      applyPull(pull);
      if (wheelDecayRef.current) window.clearTimeout(wheelDecayRef.current);
      wheelDecayRef.current = window.setTimeout(releasePull, 90);
    }
  };

  const handleScroll = () => {
    if (!enabled) return;
    const el = scrollRef.current;
    if (!el) return;
    const now = performance.now();
    const dt = Math.max(8, now - lastScrollTime.current);
    const dy = el.scrollTop - lastScrollTop.current;
    lastScrollTop.current = el.scrollTop;
    lastScrollTime.current = now;
    const v = Math.max(-0.025, Math.min(0.025, (dy / dt) * 0.012));
    velRef.current = v;
    setScrollVel(v);
    kickSpring();
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!enabled || !e.touches[0]) return;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!enabled || touchStartY.current === null || !e.touches[0]) return;
    const el = scrollRef.current;
    if (!el) return;
    const y = e.touches[0].clientY;
    const dy = y - touchStartY.current;
    touchStartY.current = y;
    const atTop = el.scrollTop <= 1;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    if ((atTop && dy > 0) || (atBottom && dy < 0)) {
      applyPull(dy * 0.00075);
    }
  };

  const absStretch = Math.abs(stretch);
  const scaleY = 1 + absStretch + Math.abs(scrollVel) * 0.35;
  const translateY = stretch * 28;
  const origin = stretch >= 0 ? 'top center' : 'bottom center';

  return (
    <div
      ref={scrollRef}
      onWheel={handleWheel}
      onScroll={handleScroll}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={releasePull}
      onTouchCancel={releasePull}
      className={`overflow-y-auto aosp-scroll ${className}`}
      style={{
        overscrollBehavior: 'contain',
        ...style,
      }}
      {...rest}
    >
      <div
        style={{
          transformOrigin: origin,
          transform: enabled
            ? `translate3d(0, ${translateY.toFixed(2)}px, 0) scaleY(${scaleY.toFixed(4)})`
            : undefined,
          willChange: enabled ? 'transform' : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
};
