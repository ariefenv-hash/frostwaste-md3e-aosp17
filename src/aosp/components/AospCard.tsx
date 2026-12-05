import React, { useState } from 'react';
import { AOSP_EXPRESSIVE_CARD_SHAPE, AOSP_SHAPE_TOKENS } from '../tokens/aospTokens';

export type AospCardVariant = 'filled' | 'elevated' | 'outlined' | 'tonal';

export interface AospCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AospCardVariant;
  interactive?: boolean;
  selected?: boolean;
  corner?: 'medium' | 'large' | 'extraLarge';
}

export const AospCard: React.FC<AospCardProps> = ({
  variant = 'filled',
  interactive = false,
  selected = false,
  corner = 'large',
  className = '',
  style,
  children,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  ...rest
}) => {
  const [pressed, setPressed] = useState(false);

  const radiusPx = pressed && interactive
    ? AOSP_EXPRESSIVE_CARD_SHAPE.PressedRadius
    : selected
      ? AOSP_EXPRESSIVE_CARD_SHAPE.SelectedRadius
      : corner === 'extraLarge'
        ? AOSP_SHAPE_TOKENS.CornerExtraLarge
        : corner === 'medium'
          ? AOSP_SHAPE_TOKENS.CornerMedium
          : AOSP_SHAPE_TOKENS.CornerLarge;

  let surfaceStyle: React.CSSProperties = {};
  if (variant === 'filled') {
    surfaceStyle = {
      backgroundColor: selected
        ? 'color-mix(in srgb, var(--md-sys-color-primary-container) 90%, var(--md-sys-color-surface))'
        : 'color-mix(in srgb, var(--md-sys-color-surface-container) 95%, var(--md-sys-color-primary) 5%)',
      color: selected
        ? 'var(--md-sys-color-on-primary-container)'
        : 'var(--md-sys-color-on-surface)',
      border: selected
        ? '1.5px solid var(--md-sys-color-primary)'
        : '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 48%, transparent)',
    };
  } else if (variant === 'elevated') {
    surfaceStyle = {
      backgroundColor:
        'color-mix(in srgb, var(--md-sys-color-surface-container-low) 92%, var(--md-sys-color-primary) 8%)',
      color: 'var(--md-sys-color-on-surface)',
      boxShadow: 'var(--md-sys-elevation-2)',
      border: '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 36%, transparent)',
    };
  } else if (variant === 'outlined') {
    surfaceStyle = {
      backgroundColor: 'var(--md-sys-color-surface)',
      color: 'var(--md-sys-color-on-surface)',
      border: selected
        ? '1.5px solid var(--md-sys-color-primary)'
        : '1px solid var(--md-sys-color-outline-variant)',
    };
  } else if (variant === 'tonal') {
    surfaceStyle = {
      backgroundColor: selected
        ? 'color-mix(in srgb, var(--md-sys-color-primary-container) 92%, var(--md-sys-color-primary) 8%)'
        : 'color-mix(in srgb, var(--md-sys-color-surface-container-high) 92%, var(--md-sys-color-secondary) 8%)',
      color: selected
        ? 'var(--md-sys-color-on-primary-container)'
        : 'var(--md-sys-color-on-surface)',
      border: selected
        ? '1.5px solid var(--md-sys-color-primary)'
        : '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 48%, transparent)',
    };
  }

  return (
    <div
      className={`aosp-card relative ${interactive ? 'aosp-ripple cursor-pointer' : ''} ${className}`}
      style={{
        borderRadius: `calc(${radiusPx}px * var(--m3e-shape-scale, 1))`,
        transform: pressed && interactive ? 'scale(0.988)' : 'scale(1)',
        transition:
          'border-radius calc(260ms * var(--m3e-motion-scale, 1)) cubic-bezier(0.05, 0.7, 0.1, 1), transform calc(180ms * var(--m3e-motion-scale, 1)) cubic-bezier(0.05, 0.7, 0.1, 1), background-color 180ms ease, border-color 180ms ease',
        ...surfaceStyle,
        ...style,
      }}
      onPointerDown={(e) => {
        if (interactive) setPressed(true);
        onPointerDown?.(e);
      }}
      onPointerUp={(e) => {
        setPressed(false);
        onPointerUp?.(e);
      }}
      onPointerLeave={(e) => {
        setPressed(false);
        onPointerLeave?.(e);
      }}
      onPointerCancel={(e) => {
        setPressed(false);
        onPointerCancel?.(e);
      }}
      {...rest}
    >
      {children}
    </div>
  );
};
