import React, { useRef, useState } from 'react';
import { AOSP_SLIDER_TOKENS } from '../tokens/aospTokens';

export interface AospSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
  showValueBubble?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}

/**
 * Port of androidx.compose.material3.Slider & SliderTokens.kt (M3 Expressive):
 * - Track height: 16dp split around a 4dp/2dp handle with 6dp Leading/Trailing gap
 * - Handle height: 44dp, width 4dp (rest) -> 2dp (pressed)
 * - Stop indicator: 4dp dot on inactive track end
 * - Over-drag EdgeEffect stretch feedback when dragging beyond min/max
 */
export const AospSlider: React.FC<AospSliderProps> = ({
  value,
  min,
  max,
  step = 1,
  onChange,
  formatValue,
  showValueBubble = true,
  disabled = false,
  ariaLabel,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [pressed, setPressed] = useState(false);
  const [overStretch, setOverStretch] = useState(0); // -1..1 edge pull feedback

  const span = Math.max(1e-6, max - min);
  const clamped = Math.max(min, Math.min(max, value));
  const frac = (clamped - min) / span;

  const snapValue = (rawFrac: number) => {
    const f = Math.max(0, Math.min(1, rawFrac));
    const raw = min + f * span;
    const stepped = Math.round((raw - min) / step) * step + min;
    const decimals = step < 1 ? Math.max(0, String(step).split('.')[1]?.length || 2) : 0;
    return Number(Math.max(min, Math.min(max, stepped)).toFixed(decimals));
  };

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rawFrac = (clientX - rect.left) / Math.max(1, rect.width);
    if (rawFrac < 0) {
      setOverStretch(Math.max(-0.04, rawFrac * 0.08));
    } else if (rawFrac > 1) {
      setOverStretch(Math.min(0.04, (rawFrac - 1) * 0.08));
    } else {
      setOverStretch(0);
    }
    const next = snapValue(rawFrac);
    if (next !== clamped) onChange(next);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setPressed(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pressed || disabled) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pressed) return;
    setPressed(false);
    setOverStretch(0);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const pct = frac * 100;
  const handleW = pressed ? AOSP_SLIDER_TOKENS.PressedHandleWidth : AOSP_SLIDER_TOKENS.HandleWidth;
  const gapPx = AOSP_SLIDER_TOKENS.ActiveHandleLeadingSpace; // 6px

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={clamped}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={(e) => {
        if (disabled) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          onChange(Math.min(max, snapValue((clamped - min + step) / span)));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          onChange(Math.max(min, snapValue((clamped - min - step) / span)));
        }
      }}
      className="relative flex items-center w-full select-none cursor-pointer focus:outline-none disabled:opacity-40"
      style={{
        height: `${AOSP_SLIDER_TOKENS.HandleHeight}px`,
        touchAction: 'none',
        transform:
          overStretch !== 0
            ? `scaleX(${1 + Math.abs(overStretch)}) translateX(${overStretch * 28}px)`
            : 'none',
        transition: pressed ? 'none' : 'transform 260ms cubic-bezier(0.05, 0.7, 0.1, 1)',
      }}
    >
      {/* Active Left Track */}
      <div
        className="absolute left-0"
        style={{
          height: `${AOSP_SLIDER_TOKENS.ActiveTrackHeight}px`,
          width: `max(0px, calc(${pct}% - ${gapPx + handleW / 2}px))`,
          backgroundColor: 'var(--md-sys-color-primary)',
          borderTopLeftRadius: '9999px',
          borderBottomLeftRadius: '9999px',
          borderTopRightRadius: `${AOSP_SLIDER_TOKENS.InnerCornerRadius}px`,
          borderBottomRightRadius: `${AOSP_SLIDER_TOKENS.InnerCornerRadius}px`,
        }}
      />

      {/* Inactive Right Track */}
      <div
        className="absolute right-0 flex items-center justify-end pr-1.5"
        style={{
          height: `${AOSP_SLIDER_TOKENS.InactiveTrackHeight}px`,
          width: `max(0px, calc(${100 - pct}% - ${gapPx + handleW / 2}px))`,
          backgroundColor: 'var(--md-sys-color-surface-container-highest)',
          borderTopLeftRadius: `${AOSP_SLIDER_TOKENS.InnerCornerRadius}px`,
          borderBottomLeftRadius: `${AOSP_SLIDER_TOKENS.InnerCornerRadius}px`,
          borderTopRightRadius: '9999px',
          borderBottomRightRadius: '9999px',
        }}
      >
        {pct < 94 && (
          <span
            aria-hidden="true"
            className="rounded-full"
            style={{
              width: `${AOSP_SLIDER_TOKENS.StopIndicatorSize}px`,
              height: `${AOSP_SLIDER_TOKENS.StopIndicatorSize}px`,
              backgroundColor: 'var(--md-sys-color-primary)',
            }}
          />
        )}
      </div>

      {/* Expressive Vertical Pill Handle */}
      <div
        aria-hidden="true"
        className="absolute top-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: `calc(${pct}% - ${handleW / 2}px)`,
          width: `${handleW}px`,
          height: `${AOSP_SLIDER_TOKENS.HandleHeight}px`,
          backgroundColor: 'var(--md-sys-color-primary)',
          transition: 'width 140ms cubic-bezier(0.05, 0.7, 0.1, 1)',
        }}
      />

      {/* Value Bubble on press */}
      {showValueBubble && pressed && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[11px] font-medium tabular-nums shadow-md whitespace-nowrap"
          style={{
            left: `${pct}%`,
            backgroundColor: 'var(--md-sys-color-inverse-surface)',
            color: 'var(--md-sys-color-inverse-on-surface)',
          }}
        >
          {formatValue ? formatValue(clamped) : clamped}
        </div>
      )}
    </div>
  );
};
