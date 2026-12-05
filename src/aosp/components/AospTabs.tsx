import React from 'react';

export interface AospTabItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
}

export interface AospTabsProps<T extends string = string> {
  items: AospTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function AospTabs<T extends string = string>({
  items,
  value,
  onChange,
  className = '',
}: AospTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={`flex items-center gap-1.5 overflow-x-auto pb-1 ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className="aosp-ripple relative inline-flex items-center gap-2 px-3.5 h-9 rounded-full text-[13px] font-medium whitespace-nowrap cursor-pointer shrink-0 transition-all duration-150"
            style={{
              backgroundColor: active
                ? 'var(--md-sys-color-secondary-container)'
                : 'transparent',
              color: active
                ? 'var(--md-sys-color-on-secondary-container)'
                : 'var(--md-sys-color-on-surface-variant)',
            }}
          >
            {item.icon && <span className="inline-flex shrink-0">{item.icon}</span>}
            <span>{item.label}</span>
            {item.badge != null && (
              <span
                className="text-[11px] font-semibold tabular-nums px-1.5 py-0.2 rounded-full"
                style={{
                  backgroundColor: active
                    ? 'var(--md-sys-color-primary)'
                    : 'var(--md-sys-color-surface-container-highest)',
                  color: active
                    ? 'var(--m3e-on-filled, var(--md-sys-color-on-primary))'
                    : 'var(--md-sys-color-on-surface-variant)',
                }}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
