import React from 'react';
import { AOSP_FLOATING_TOOLBAR_TOKENS } from '../tokens/aospTokens';

export interface AospFloatingToolbarProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Port of AndroidX FloatingToolbarTokens.kt (M3 Expressive):
 * - Container height: 64dp (compact variant 56dp on narrow mobile)
 * - Gap: 8dp, Leading/Trailing space: 8dp
 * - CornerFull pill shape, SurfaceContainerHigh, Elevation Level 3
 */
export const AospFloatingToolbar: React.FC<AospFloatingToolbarProps> = ({
  children,
  className = '',
}) => {
  return (
    <div
      role="toolbar"
      className={`inline-flex items-center pointer-events-auto ${className}`}
      style={{
        minHeight: `${AOSP_FLOATING_TOOLBAR_TOKENS.HorizontalContainerHeight - 8}px`,
        padding: `6px ${AOSP_FLOATING_TOOLBAR_TOKENS.ContainerLeadingSpace}px`,
        gap: `${AOSP_FLOATING_TOOLBAR_TOKENS.ContainerBetweenSpace}px`,
        borderRadius: '9999px',
        backgroundColor:
          'color-mix(in srgb, var(--md-sys-color-surface-container-high) 88%, transparent)',
        backdropFilter: 'blur(18px)',
        border: '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 50%, transparent)',
        boxShadow: 'var(--md-sys-elevation-3)',
      }}
    >
      {children}
    </div>
  );
};
