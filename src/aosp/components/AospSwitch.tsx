import React, { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  AOSP_EXPRESSIVE_MOTION,
  AOSP_SWITCH_TOKENS,
  SpringState,
  stepAospSpring,
} from '../tokens/aospTokens';

export interface AospSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  showIcons?: boolean;
  ariaLabel?: string;
  id?: string;
}

/**
 * Exact port of androidx.compose.material3.Switch & SwitchTokens.kt:
 * - Track: 52dp × 32dp, outline 2dp when unchecked
 * - Thumb: 16dp (unchecked) / 24dp (checked or unchecked+icon) / 28dp (pressed)
 * - State layer halo: 40dp centered on thumb
 * - Interactive tap + pointer drag/fling with Expressive SpringFastSpatial solver
 */
export const AospSwitch: React.FC<AospSwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  showIcons = true,
  ariaLabel,
  id,
}) => {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);

  const trackW = AOSP_SWITCH_TOKENS.TrackWidth; // 52
  const trackH = AOSP_SWITCH_TOKENS.TrackHeight; // 32
  const uncheckedThumbX = trackH / 2; // 16px center
  const checkedThumbX = trackW - trackH / 2; // 36px center
  const travel = checkedThumbX - uncheckedThumbX; // 20px

  const [thumbFraction, setThumbFraction] = useState(checked ? 1 : 0);
  const [thumbDiameter, setThumbDiameter] = useState<number>(
    checked
      ? AOSP_SWITCH_TOKENS.SelectedHandleSize
      : showIcons
        ? AOSP_SWITCH_TOKENS.SelectedHandleSize
        : AOSP_SWITCH_TOKENS.UnselectedHandleSize
  );

  const posSpring = useRef<SpringState>({
    value: checked ? 1 : 0,
    velocity: 0,
    target: checked ? 1 : 0,
  });
  const sizeSpring = useRef<SpringState>({
    value: thumbDiameter,
    velocity: 0,
    target: thumbDiameter,
  });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startFrac: number;
    moved: boolean;
  }>({ active: false, startX: 0, startFrac: checked ? 1 : 0, moved: false });
  const rafRef = useRef<number>(0);

  const targetSize = pressed
    ? AOSP_SWITCH_TOKENS.PressedHandleSize
    : checked
      ? AOSP_SWITCH_TOKENS.SelectedHandleSize
      : showIcons
        ? AOSP_SWITCH_TOKENS.SelectedHandleSize
        : AOSP_SWITCH_TOKENS.UnselectedHandleSize;

  useEffect(() => {
    if (!dragRef.current.active) {
      posSpring.current.target = checked ? 1 : 0;
    }
    sizeSpring.current.target = targetSize;

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const m1 = stepAospSpring(posSpring.current, dt, AOSP_EXPRESSIVE_MOTION.SpringFastSpatial, 0.002);
      const m2 = stepAospSpring(sizeSpring.current, dt, AOSP_EXPRESSIVE_MOTION.SpringFastSpatial, 0.05);
      setThumbFraction(Math.max(-0.08, Math.min(1.08, posSpring.current.value)));
      setThumbDiameter(sizeSpring.current.value);
      if (m1 || m2) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };
    if (!rafRef.current) rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [checked, targetSize]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setPressed(true);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startFrac: posSpring.current.value,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 3) dragRef.current.moved = true;
    const nextFrac = Math.max(0, Math.min(1, dragRef.current.startFrac + dx / travel));
    posSpring.current.value = nextFrac;
    posSpring.current.target = nextFrac;
    posSpring.current.velocity = 0;
    setThumbFraction(nextFrac);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    setPressed(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    if (disabled) return;
    if (wasMoved) {
      const nextChecked = posSpring.current.value >= 0.5;
      posSpring.current.target = nextChecked ? 1 : 0;
      if (nextChecked !== checked) onChange(nextChecked);
    } else {
      onChange(!checked);
    }
  };

  const activeVisual = thumbFraction >= 0.5;
  const thumbCenterX = uncheckedThumbX + thumbFraction * travel;
  const haloSize = AOSP_SWITCH_TOKENS.StateLayerSize;

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragRef.current.active = false;
        setPressed(false);
      }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => {
        setHovered(false);
        if (!dragRef.current.active) setPressed(false);
      }}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !disabled) {
          e.preventDefault();
          onChange(!checked);
        }
      }}
      className="relative inline-flex items-center shrink-0 cursor-pointer select-none focus:outline-none disabled:opacity-40 disabled:pointer-events-none"
      style={{
        width: `${trackW}px`,
        height: `${trackH}px`,
        borderRadius: '9999px',
        backgroundColor: activeVisual
          ? 'var(--md-sys-color-primary)'
          : 'var(--md-sys-color-surface-container-highest)',
        border: activeVisual
          ? '2px solid transparent'
          : `${AOSP_SWITCH_TOKENS.TrackOutlineWidth}px solid var(--md-sys-color-outline)`,
        transition: 'background-color 180ms ease, border-color 180ms ease',
        touchAction: 'none',
      }}
    >
      {/* 40dp State Layer Halo centered on thumb */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 rounded-full transition-opacity duration-150"
        style={{
          width: `${haloSize}px`,
          height: `${haloSize}px`,
          left: `${thumbCenterX - haloSize / 2 - (activeVisual ? 2 : 2)}px`,
          transform: 'translateY(-50%)',
          backgroundColor: activeVisual
            ? 'var(--md-sys-color-primary)'
            : 'var(--md-sys-color-on-surface)',
          opacity: pressed ? 0.14 : hovered ? 0.08 : 0,
        }}
      />

      {/* Thumb */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 rounded-full flex items-center justify-center shadow-sm"
        style={{
          width: `${thumbDiameter}px`,
          height: `${thumbDiameter}px`,
          left: `${thumbCenterX - thumbDiameter / 2 - 2}px`,
          transform: 'translateY(-50%)',
          backgroundColor: activeVisual
            ? 'var(--m3e-on-filled, var(--md-sys-color-on-primary))'
            : 'var(--md-sys-color-outline)',
          color: activeVisual
            ? 'var(--md-sys-color-primary)'
            : 'var(--md-sys-color-surface-container-highest)',
          transition: 'background-color 180ms ease, color 180ms ease',
        }}
      >
        {showIcons && (
          activeVisual ? (
            <Check size={14} strokeWidth={2.75} />
          ) : (
            <X size={13} strokeWidth={2.5} />
          )
        )}
      </span>
    </button>
  );
};
