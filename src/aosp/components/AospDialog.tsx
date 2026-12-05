import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AOSP_SHAPE_TOKENS } from '../tokens/aospTokens';
import { AospStretchList } from './AospStretchList';

export interface AospDialogProps {
  open: boolean;
  onClose?: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: number | string;
  closeOnScrim?: boolean;
  showCloseButton?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Port of AndroidX DialogTokens.kt & BasicAlertDialog:
 * - Container: SurfaceContainerHigh
 * - Shape: CornerExtraLarge (28dp) scaled by --m3e-shape-scale
 * - Elevation: Level3
 * - Scrim + Expressive entrance spring
 */
export const AospDialog: React.FC<AospDialogProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  headerActions,
  footer,
  maxWidth = 760,
  closeOnScrim = true,
  showCloseButton = true,
  children,
  className = '',
}) => {
  useEffect(() => {
    if (!open || !onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      {/* Scrim */}
      <div
        className="absolute inset-0 transition-opacity duration-200"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--md-sys-color-surface-container-lowest) 76%, transparent)',
          backdropFilter: 'blur(10px)',
        }}
        onClick={() => {
          if (closeOnScrim && onClose) onClose();
        }}
      />

      {/* Dialog Surface */}
      <div
        className={`relative z-10 w-full flex flex-col max-h-[90dvh] overflow-hidden ${className}`}
        style={{
          maxWidth: typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth,
          borderRadius: `calc(${AOSP_SHAPE_TOKENS.CornerExtraLarge}px * var(--m3e-shape-scale, 1))`,
          backgroundColor: 'color-mix(in srgb, var(--md-sys-color-surface-container-high) 94%, transparent)',
          color: 'var(--md-sys-color-on-surface)',
          border: '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 60%, transparent)',
          boxShadow: 'var(--md-sys-elevation-3)',
          backdropFilter: 'blur(20px)',
          animation:
            'aospDialogIn calc(280ms * var(--m3e-motion-scale, 1)) cubic-bezier(0.05, 0.7, 0.1, 1) forwards',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || icon || headerActions || (showCloseButton && onClose)) && (
          <div
            className="flex items-start justify-between gap-3 px-5 pt-5 pb-3.5 shrink-0"
            style={{
              borderBottom:
                '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 42%, transparent)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              {icon && (
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--md-sys-color-secondary-container)',
                    color: 'var(--md-sys-color-on-secondary-container)',
                  }}
                >
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                {title && (
                  <h2 className="text-[19px] sm:text-[21px] font-semibold tracking-tight leading-snug truncate">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p
                    className="text-[12px] mt-0.5 leading-snug truncate"
                    style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                  >
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {headerActions}
              {showCloseButton && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="aosp-ripple w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer transition-colors"
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                    color: 'var(--md-sys-color-on-surface-variant)',
                  }}
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </div>
        )}

        <AospStretchList className="flex-1 px-4 sm:px-5 py-4">{children}</AospStretchList>

        {footer && (
          <div
            className="px-5 py-3.5 flex items-center justify-end gap-2.5 shrink-0"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container)',
              borderTop:
                '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 42%, transparent)',
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
