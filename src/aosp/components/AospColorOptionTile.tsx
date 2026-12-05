import React from 'react';
import { Check } from 'lucide-react';

export interface AospColorOptionTileProps {
  colors: [string, string, string, string]; // [c0 top-left, c1 top-right, c2 bottom-left, c3 bottom-right]
  label?: string;
  selected?: boolean;
  onClick?: () => void;
  size?: number;
  className?: string;
}

/**
 * Port of AOSP 17 ThemePicker ColorOptionIconView.kt:
 * Renders the canonical 4-quadrant Monet preview circle inside a squircle tile,
 * with crisp ring + checkmark badge when selected.
 */
export const AospColorOptionTile: React.FC<AospColorOptionTileProps> = ({
  colors,
  label,
  selected = false,
  onClick,
  size = 52,
  className = '',
}) => {
  const [c0, c1, c2, c3] = colors;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={label}
      title={label}
      className={`aosp-ripple group relative inline-flex flex-col items-center justify-center gap-1.5 p-2 select-none cursor-pointer transition-all duration-200 ${className}`}
      style={{
        borderRadius: 'calc(18px * var(--m3e-shape-scale, 1))',
        backgroundColor: selected
          ? 'var(--md-sys-color-primary-container)'
          : 'var(--md-sys-color-surface-container-high)',
        border: selected
          ? '2px solid var(--md-sys-color-primary)'
          : '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 55%, transparent)',
      }}
    >
      <div className="relative" style={{ width: `${size}px`, height: `${size}px` }}>
        <svg viewBox="0 0 48 48" width={size} height={size} className="block" aria-hidden="true">
          <clipPath id={`aosp-quad-${size}`}>
            <circle cx="24" cy="24" r="22" />
          </clipPath>
          <g>
            {/* Top-left [180..270] */}
            <path d="M24,24 L2,24 A22,22 0 0,1 24,2 Z" fill={c0} />
            {/* Top-right [270..360] */}
            <path d="M24,24 L24,2 A22,22 0 0,1 46,24 Z" fill={c1} />
            {/* Bottom-left [90..180] */}
            <path d="M24,24 L24,46 A22,22 0 0,1 2,24 Z" fill={c2} />
            {/* Bottom-right [0..90] */}
            <path d="M24,24 L46,24 A22,22 0 0,1 24,46 Z" fill={c3} />
          </g>
          <circle
            cx="24"
            cy="24"
            r="21.5"
            fill="none"
            stroke="color-mix(in srgb, var(--md-sys-color-outline) 30%, transparent)"
            strokeWidth="1"
          />
        </svg>
        {selected && (
          <span
            className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center shadow"
            style={{
              backgroundColor: 'var(--md-sys-color-primary)',
              color: 'var(--m3e-on-filled, var(--md-sys-color-on-primary))',
            }}
          >
            <Check size={12} strokeWidth={3} />
          </span>
        )}
      </div>
      {label && (
        <span
          className="text-[11px] font-medium leading-tight text-center truncate max-w-[72px]"
          style={{
            color: selected
              ? 'var(--md-sys-color-on-primary-container)'
              : 'var(--md-sys-color-on-surface)',
          }}
        >
          {label}
        </span>
      )}
    </button>
  );
};
