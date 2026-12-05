import React, { useState } from 'react';

export type AospButtonVariant =
  | 'filled'
  | 'tonal'
  | 'outlined'
  | 'text'
  | 'elevated'
  | 'icon'
  | 'fab';

export type AospButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface AospButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AospButtonVariant;
  size?: AospButtonSize;
  selected?: boolean;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
}

const SIZE_CLASSES: Record<AospButtonSize, string> = {
  xs: 'h-8 px-3 text-[12px] gap-1.5',
  sm: 'h-9 px-4 text-[13px] gap-2',
  md: 'h-10 px-5 text-[14px] gap-2',
  lg: 'h-12 px-6 text-[15px] gap-2.5',
};

const ICON_SIZE_CLASSES: Record<AospButtonSize, string> = {
  xs: 'w-8 h-8 p-0',
  sm: 'w-9 h-9 p-0',
  md: 'w-10 h-10 p-0',
  lg: 'w-12 h-12 p-0',
};

const FAB_SIZE_CLASSES: Record<AospButtonSize, string> = {
  xs: 'h-10 px-3.5 text-[13px] gap-2',
  sm: 'h-12 px-4 text-[14px] gap-2',
  md: 'h-14 px-5 text-[14px] gap-2.5',
  lg: 'h-16 px-6 text-[15px] gap-3',
};

export const AospButton: React.FC<AospButtonProps> = ({
  variant = 'filled',
  size = 'md',
  selected = false,
  icon,
  trailingIcon,
  className = '',
  style,
  children,
  disabled,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  type = 'button',
  ...rest
}) => {
  const [pressed, setPressed] = useState(false);

  const isFab = variant === 'fab';
  const isIcon = variant === 'icon';

  const baseRadius = isFab
    ? pressed
      ? 'calc(12px * var(--m3e-shape-scale, 1))'
      : 'calc(16px * var(--m3e-shape-scale, 1))'
    : pressed
      ? 'calc(8px * var(--m3e-shape-scale, 1))'
      : selected
        ? 'calc(12px * var(--m3e-shape-scale, 1))'
        : '9999px';

  const sizeCls = isFab
    ? FAB_SIZE_CLASSES[size]
    : isIcon
      ? ICON_SIZE_CLASSES[size]
      : SIZE_CLASSES[size];

  let variantStyle: React.CSSProperties = {};
  if (variant === 'filled') {
    variantStyle = {
      backgroundColor: 'var(--md-sys-color-primary)',
      color: 'var(--m3e-on-filled, var(--md-sys-color-on-primary))',
    };
  } else if (variant === 'tonal') {
    variantStyle = selected
      ? {
          backgroundColor: 'var(--md-sys-color-primary)',
          color: 'var(--m3e-on-filled, var(--md-sys-color-on-primary))',
        }
      : {
          backgroundColor: 'var(--md-sys-color-secondary-container)',
          color: 'var(--md-sys-color-on-secondary-container)',
        };
  } else if (variant === 'outlined') {
    variantStyle = selected
      ? {
          backgroundColor: 'var(--md-sys-color-secondary-container)',
          color: 'var(--md-sys-color-on-secondary-container)',
          border: '1px solid var(--md-sys-color-primary)',
        }
      : {
          backgroundColor: 'transparent',
          color: 'var(--md-sys-color-on-surface)',
          border: '1px solid var(--md-sys-color-outline-variant)',
        };
  } else if (variant === 'elevated') {
    variantStyle = {
      backgroundColor: 'var(--md-sys-color-surface-container-low)',
      color: 'var(--md-sys-color-primary)',
      boxShadow: 'var(--md-sys-elevation-1)',
    };
  } else if (variant === 'text') {
    variantStyle = {
      backgroundColor: 'transparent',
      color: 'var(--md-sys-color-primary)',
    };
  } else if (variant === 'icon') {
    variantStyle = selected
      ? {
          backgroundColor: 'var(--md-sys-color-primary)',
          color: 'var(--m3e-on-filled, var(--md-sys-color-on-primary))',
        }
      : {
          backgroundColor: 'var(--md-sys-color-surface-container-high)',
          color: 'var(--md-sys-color-on-surface-variant)',
          border: '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 55%, transparent)',
        };
  } else if (variant === 'fab') {
    variantStyle = {
      backgroundColor: 'var(--md-sys-color-primary-container)',
      color: 'var(--md-sys-color-on-primary-container)',
      boxShadow: 'var(--md-sys-elevation-3)',
    };
  }

  return (
    <button
      type={type}
      disabled={disabled}
      className={`aosp-btn aosp-ripple relative inline-flex items-center justify-center font-medium select-none overflow-hidden cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${sizeCls} ${className}`}
      style={{
        borderRadius: baseRadius,
        transition:
          'border-radius calc(220ms * var(--m3e-motion-scale, 1)) cubic-bezier(0.05, 0.7, 0.1, 1), transform calc(180ms * var(--m3e-motion-scale, 1)) cubic-bezier(0.05, 0.7, 0.1, 1), background-color 180ms ease, color 180ms ease, box-shadow 180ms ease',
        transform: pressed && !disabled ? 'scale(0.97)' : 'scale(1)',
        ...variantStyle,
        ...style,
      }}
      onPointerDown={(e) => {
        if (!disabled) setPressed(true);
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
      <span
        aria-hidden="true"
        className="aosp-state-layer pointer-events-none absolute inset-0"
      />
      {icon && <span className="relative z-1 inline-flex items-center shrink-0">{icon}</span>}
      {children != null && <span className="relative z-1 inline-flex items-center gap-1.5 truncate">{children}</span>}
      {trailingIcon && (
        <span className="relative z-1 inline-flex items-center shrink-0">{trailingIcon}</span>
      )}
    </button>
  );
};
