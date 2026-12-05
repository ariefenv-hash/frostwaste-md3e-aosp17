import React, { useEffect, useRef, useState } from 'react';
import {
  SpringState,
  stepAospSpring,
  useAospTheme,
} from '../tokens/aospTokens';

export interface AospStretchListProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** 与 AOSP EdgeEffect 的 distance 上限同义（0..1），默认 1；不是缩放增量。 */
  maxStretch?: number;
  children: React.ReactNode;
}

/**
 * Port of AOSP android-17.0.0_r1 frameworks/base EdgeEffect.java (TYPE_STRETCH)，
 * 与 graphite-workshop-v3 的 Md3StretchContainer(mode='scroll') 同一套真源档位：
 * - onPullDistance(deltaPx / height) → distance(0..1)，输入与容器高度挂钩
 * - dampStretchVector 非线性压缩：LINEAR 0.016 / EXP 0.016 / SCROLL_DIST 0.33
 * - scaleY = 1 + |stretchVec| * 1.35 + distance * 1.35 * 0.01，视觉上限 ≈ +5.7%
 * - 回弹 ω=24.657 / ζ=0.98 近临界阻尼；静止 140ms 视为抬手
 * - 只有 scaleY 锚点拉伸，无 translateY 位移；静止不写 transform / will-change
 *
 * 与 pull 档（木料仓「拽得动」，k=4.2）刻意区分：列表滚动只应「轻轻弹一下」。
 */
const EDGE_EFFECT = {
  LINEAR_STRETCH_INTENSITY: 0.016,
  EXP_STRETCH_INTENSITY: 0.016,
  SCROLL_DIST_AFFECTED_BY_EXP_STRETCH: 0.33,
  NATURAL_FREQUENCY: 24.657,
  DAMPING_RATIO: 0.98,
} as const;

/** scroll 档视觉强度（pull 档为 4.2，本组件只服务列表/对话框滚动）。 */
const SCROLL_INTENSITY = 1.35;

/** SpringSimulation.kt 的 k = ω²，c = 2ζ√k；ζ=0.98 近临界，不来回晃。 */
const EDGE_SPRING = {
  stiffness: EDGE_EFFECT.NATURAL_FREQUENCY * EDGE_EFFECT.NATURAL_FREQUENCY,
  dampingRatio: EDGE_EFFECT.DAMPING_RATIO,
};

/** AOSP EdgeEffect.dampStretchVector：越拉越难拉，杜绝「一拉就到底」。 */
function dampStretchVector(distance: number): number {
  const sign = distance >= 0 ? 1 : -1;
  const abs = Math.min(1, Math.abs(distance));
  const linearPart = EDGE_EFFECT.LINEAR_STRETCH_INTENSITY * abs;
  const expScale = Math.E / EDGE_EFFECT.SCROLL_DIST_AFFECTED_BY_EXP_STRETCH;
  const expPart =
    EDGE_EFFECT.EXP_STRETCH_INTENSITY * (1 - Math.exp(-abs * expScale));
  return sign * (linearPart + expPart);
}

export const AospStretchList: React.FC<AospStretchListProps> = ({
  maxStretch = 1,
  className = '',
  style,
  children,
  ...rest
}) => {
  const theme = useAospTheme();
  const scrollRef = useRef<HTMLDivElement>(null);
  // 带符号 distance：>0 触顶（origin top），<0 触底（origin bottom）
  const [distance, setDistance] = useState(0);
  const springRef = useRef<SpringState>({ value: 0, velocity: 0, target: 0 });
  const rafRef = useRef<number>(0);
  const releaseTimerRef = useRef<number>(0);
  const touchLastY = useRef<number | null>(null);

  const kickSpring = () => {
    if (rafRef.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const moving = stepAospSpring(springRef.current, dt, EDGE_SPRING, 0.0008);
      setDistance(springRef.current.value);
      if (moving) {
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
      if (releaseTimerRef.current) window.clearTimeout(releaseTimerRef.current);
    };
  }, []);

  const enabled = theme.stretch && !theme.reducedOverride;

  /** deltaPx 为像素增量（触顶为正 / 触底为负），按真源除以容器高度。 */
  const applyPull = (deltaPx: number) => {
    if (!enabled) return;
    const el = scrollRef.current;
    if (!el) return;
    const h = Math.max(120, el.clientHeight);
    const cur = springRef.current.value;
    const next = Math.max(-maxStretch, Math.min(maxStretch, cur + deltaPx / h));
    // PULL 期间跟手直达，不跑弹簧；RECEDE 才由弹簧收敛（EdgeEffect 状态机）
    springRef.current.value = next;
    springRef.current.target = next;
    springRef.current.velocity = 0;
    setDistance(next);
    // 静止 140ms 视为抬手，触发回弹
    if (releaseTimerRef.current) window.clearTimeout(releaseTimerRef.current);
    releaseTimerRef.current = window.setTimeout(releasePull, 140);
  };

  const releasePull = () => {
    if (releaseTimerRef.current) {
      window.clearTimeout(releaseTimerRef.current);
      releaseTimerRef.current = 0;
    }
    springRef.current.target = 0;
    springRef.current.velocity = 0;
    kickSpring();
  };

  const edgeAt = (el: HTMLDivElement) => ({
    atTop: el.scrollTop <= 1,
    atBottom: el.scrollTop + el.clientHeight >= el.scrollHeight - 2,
  });

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!enabled) return;
    const el = scrollRef.current;
    if (!el) return;
    const { atTop, atBottom } = edgeAt(el);
    if ((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0)) {
      applyPull(-e.deltaY);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!enabled || !e.touches[0]) return;
    touchLastY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!enabled || touchLastY.current === null || !e.touches[0]) return;
    const el = scrollRef.current;
    if (!el) return;
    const y = e.touches[0].clientY;
    const dy = y - touchLastY.current;
    touchLastY.current = y;
    const { atTop, atBottom } = edgeAt(el);
    if ((atTop && dy > 0) || (atBottom && dy < 0)) {
      applyPull(dy);
    }
  };

  const absDistance = Math.min(1, Math.abs(distance));
  const stretchVec = dampStretchVector(distance);
  const scaleY =
    1 +
    Math.abs(stretchVec) * SCROLL_INTENSITY +
    absDistance * SCROLL_INTENSITY * 0.01;
  const origin = distance >= 0 ? '50% 0%' : '50% 100%';
  // 静止时不写 transform / will-change，避免无谓创建 containing block
  const stretched = enabled && scaleY > 1.0005;

  return (
    <div
      ref={scrollRef}
      onWheel={handleWheel}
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
        style={
          stretched
            ? {
                transform: `scaleY(${scaleY.toFixed(4)})`,
                transformOrigin: origin,
                willChange: 'transform',
              }
            : {}
        }
      >
        {children}
      </div>
    </div>
  );
};
