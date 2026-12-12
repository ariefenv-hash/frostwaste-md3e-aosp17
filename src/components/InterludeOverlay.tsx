import React from 'react';
import { X } from 'lucide-react';

export interface InterludeOverlayProps {
  snapshot: any;
}

export const InterludeOverlay: React.FC<InterludeOverlayProps> = ({ snapshot }) => {
  const { interlude, modal } = snapshot;
  const FW = (window as any).FW || {};
  const UI = FW.UI;

  if (!interlude || modal) return null;

  const toneColorMap: Record<string, string> = {
    flowing: 'var(--md-sys-color-primary)',
    blazing: 'var(--md-sys-color-tertiary)',
    residue: 'var(--md-sys-color-secondary)',
    shatter: 'var(--md-sys-color-tertiary)',
    gate: 'var(--md-sys-color-primary)',
  };
  const accent = toneColorMap[interlude.tone] || 'var(--md-sys-color-primary)';

  return (
    <div
      className="fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none w-[min(92vw,460px)] px-2"
      role="status"
      aria-live="polite"
    >
      <div
        className="pointer-events-auto px-3.5 py-2.5 shadow-lg flex items-start justify-between gap-2.5"
        style={{
          borderRadius: 'calc(16px * var(--m3e-shape-scale, 1))',
          backgroundColor: 'color-mix(in srgb, var(--md-sys-color-surface-container-high) 92%, transparent)',
          border: `1px solid color-mix(in srgb, ${accent} 52%, transparent)`,
          backdropFilter: 'blur(10px)',
        }}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-insignia tracking-[0.14em]" style={{ color: accent }}>
            <span>{interlude.latin}</span>
            <span>·</span>
            <span>{interlude.title}</span>
            {interlude.sub && <span>· {interlude.sub}</span>}
          </div>
          <div className="font-stele text-[14px] sm:text-[15px] mt-0.5 leading-snug" style={{ color: 'var(--md-sys-color-on-surface)' }}>
            「{interlude.verse}」
          </div>
          <div className="font-archive text-[10px] mt-0.5" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
            航律幕间铭文 · 自动淡出不阻断操作
          </div>
        </div>
        <button
          type="button"
          aria-label="收起幕间短刻"
          onClick={() => UI?.dismissInterlude?.()}
          className="w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer hover:opacity-80"
          style={{
            backgroundColor: 'var(--md-sys-color-surface-container-highest)',
            color: 'var(--md-sys-color-on-surface-variant)',
          }}
        >
          <X size={12} />
        </button>
      </div>
    </div>
  );
};
