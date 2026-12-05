import React from 'react';
import { AOSP_SHAPE_TOKENS } from '../tokens/aospTokens';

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
  ...rest
}) => {
  const radiusPx =
    corner === 'extraLarge'
      ? AOSP_SHAPE_TOKENS.CornerExtraLarge
      : corner === 'medium'
        ? AOSP_SHAPE_TOKENS.CornerMedium
        : AOSP_SHAPE_TOKENS.CornerLarge;

  let surfaceStyle: React.CSSProperties = {};
  if (variant === 'filled') {
    surfaceStyle = {
      backgroundColor: selected
        ? 'var(--md-sys-color-primary-container)'
        : 'var(--md-sys-color-surface-container)',
      color: selected
        ? 'var(--md-sys-color-on-primary-container)'
        : 'var(--md-sys-color-on-surface)',
      border: selected
        ? '1.5px solid var(--md-sys-color-primary)'
        : '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 45%, transparent)',
    };
  } else if (variant === 'elevated') {
    surfaceStyle = {
      backgroundColor: 'var(--md-sys-color-surface-container-low)',
      color: 'var(--md-sys-color-on-surface)',
      boxShadow: 'var(--md-sys-elevation-1)',
      border: '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 32%, transparent)',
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
        ? 'var(--md-sys-color-primary-container)'
        : 'var(--md-sys-color-surface-container-high)',
      color: selected
        ? 'var(--md-sys-color-on-primary-container)'
        : 'var(--md-sys-color-on-surface)',
      border: selected
        ? '1.5px solid var(--md-sys-color-primary)'
        : '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 45%, transparent)',
    };
  }

  return (
    <div
      className={`${interactive ? 'aosp-ripple cursor-pointer transition-transform duration-150 active:scale-[0.99]' : ''} ${className}`}
      style={{
        borderRadius: `calc(${radiusPx}px * var(--m3e-shape-scale, 1))`,
        ...surfaceStyle,
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
};
