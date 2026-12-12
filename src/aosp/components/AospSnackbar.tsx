import React from 'react';
import { AOSP_SHAPE_TOKENS, useAospTheme } from '../tokens/aospTokens';

export interface SnackbarItem {
  id: number;
  message: string;
}

export const AospSnackbarStack: React.FC<{ items: SnackbarItem[] }> = ({ items }) => {
  const theme = useAospTheme();
  if (!items.length) return null;
  return (
    <div
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[70] flex flex-col items-center gap-2 pointer-events-none px-4 w-full max-w-md"
      aria-live="polite"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className={`px-4 py-2.5 text-[13px] font-medium shadow-lg text-center${theme.foldToast ? ' toast-fold' : ''}`}
          style={{
            borderRadius: `calc(${AOSP_SHAPE_TOKENS.CornerMedium}px * var(--m3e-shape-scale, 1))`,
            backgroundColor: 'var(--md-sys-color-inverse-surface)',
            color: 'var(--md-sys-color-inverse-on-surface)',
            boxShadow: 'var(--md-sys-elevation-3)',
            animation: 'aospDialogIn 200ms cubic-bezier(0.05, 0.7, 0.1, 1) forwards',
          }}
        >
          {item.message}
        </div>
      ))}
    </div>
  );
};
