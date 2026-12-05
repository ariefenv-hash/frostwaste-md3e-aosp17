import React, { useEffect } from 'react';
import {
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Zap,
  Compass,
  Flag,
  ClipboardCheck,
  Sparkles,
} from 'lucide-react';
import {
  AospButton,
  AospFloatingToolbar,
  AospStretchList,
  AospWavyProgress,
  SpacecraftIcon,
} from '../aosp';

export interface HudOverlayProps {
  snapshot: any;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({ snapshot }) => {
  const { started, modal, hud, logs, muted, game } = snapshot;
  const FW = (window as any).FW || {};
  const Meta = FW.Meta;
  const UI = FW.UI;
  const CFG = FW.CFG;

  useEffect(() => {
    if (FW && FW.bindTouch) FW.bindTouch();
  }, [started, modal]);

  if (!started) return null;

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.hpMax)) * 100));
  const shPct = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.shieldMax)) * 100));
  const dashPct = Math.max(0, Math.min(100, (1 - hud.dashCd / Math.max(0.01, hud.dashCdMax)) * 100));
  const dashReady = hud.dashCd <= 0.01;

  const readyBounties =
    Meta && game?.checkBountyReady
      ? Meta.RUN_BOUNTIES.filter(
          (b: any) => !game.bountiesClaimed?.[b.id] && game.checkBountyReady(b.id)
        ).length
      : 0;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2 sm:p-4">
      {/* Top Telemetry + Quick-Settle Right Cluster */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Left Telemetry Strip */}
        <div
          className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1 px-3.5 py-2"
          style={{
            borderRadius: 'calc(18px * var(--m3e-shape-scale, 1))',
            backgroundColor:
              'color-mix(in srgb, var(--md-sys-color-surface-container-high) 84%, transparent)',
            backdropFilter: 'blur(16px)',
            border:
              '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 48%, transparent)',
            boxShadow: 'var(--md-sys-elevation-1)',
          }}
        >
          {hud.mode === 'campaign' && hud.stageTitle && (
            <>
              <div className="flex items-baseline gap-1.5">
                <span
                  className="text-[12px] font-semibold truncate max-w-[140px]"
                  style={{ color: 'var(--md-sys-color-primary)' }}
                >
                  {hud.stageTitle}
                </span>
                <span className="font-mono-code text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                  / 目标 {UI?.fmt ? UI.fmt(hud.stageTargetTime) : ''}
                </span>
              </div>
              <span aria-hidden="true" style={{ color: 'var(--md-sys-color-outline)' }}>
                ·
              </span>
            </>
          )}
          <div className="flex items-baseline gap-1">
            <span className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
              航时
            </span>
            <span className="font-mono-code text-[14px] sm:text-[15px] font-semibold">
              {hud.timeFmt}
            </span>
          </div>
          <span aria-hidden="true" style={{ color: 'var(--md-sys-color-outline)' }}>
            ·
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
              击坠
            </span>
            <span className="font-mono-code text-[13px] sm:text-[14px] font-semibold">{hud.kills}</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
              反应
            </span>
            <span className="font-mono-code text-[13px] sm:text-[14px] font-semibold">
              {hud.reactions || 0}
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
              星尘
            </span>
            <span
              className="font-mono-code text-[13px] sm:text-[14px] font-semibold"
              style={{ color: 'var(--md-sys-color-tertiary)' }}
            >
              {hud.crystals}
            </span>
          </div>
          <div className="hidden md:flex items-baseline gap-1">
            <span aria-hidden="true" className="mr-1" style={{ color: 'var(--md-sys-color-outline)' }}>
              ·
            </span>
            <span className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
              总分
            </span>
            <span
              className="font-mono-code text-[14px] font-semibold"
              style={{ color: 'var(--md-sys-color-primary)' }}
            >
              {hud.score}
            </span>
          </div>
        </div>

        {/* Top-Right: Biome Tracker + Direct Settle ("直接结算") */}
        <div className="pointer-events-auto flex items-center gap-2 ml-auto">
          <div
            className="hidden sm:flex items-center gap-3 px-3.5 py-2 min-w-[230px]"
            style={{
              borderRadius: 'calc(18px * var(--m3e-shape-scale, 1))',
              backgroundColor:
                'color-mix(in srgb, var(--md-sys-color-surface-container-high) 84%, transparent)',
              backdropFilter: 'blur(16px)',
              border:
                '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 48%, transparent)',
              boxShadow: 'var(--md-sys-elevation-1)',
            }}
          >
            <div className="flex flex-col min-w-[82px]">
              <div className="flex items-center gap-1 text-[12px] font-medium">
                <Compass size={13} style={{ color: 'var(--md-sys-color-primary)' }} />
                <span className="truncate">{hud.biome}</span>
              </div>
              <div
                className="font-mono-code text-[10px] mt-0.5"
                style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
              >
                {hud.pos}
              </div>
            </div>
            <div className="flex-1 min-w-[92px]">
              <div className="flex items-center justify-between text-[11px] mb-0.5">
                <span style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>下位星核</span>
                <span className="font-mono-code font-medium" style={{ color: 'var(--md-sys-color-tertiary)' }}>
                  {hud.nextBossFmt}
                </span>
              </div>
              <AospWavyProgress
                value={hud.nextBossProg}
                color="var(--md-sys-color-tertiary)"
                height={11}
                animate={!modal}
              />
            </div>
          </div>

          <AospButton
            variant="tonal"
            size="sm"
            icon={<Flag size={14} />}
            title="立即结束当前航行并统计收益与星徽"
            onClick={() => UI?.quickSettle?.()}
          >
            直接结算
          </AospButton>
        </div>
      </div>

      {/* Middle Area */}
      <div className="flex-1 flex items-start justify-between gap-3 py-2 overflow-hidden">
        {/* Left: Vitality & Active Multi-Block Rule Frames */}
        <div className="flex flex-col gap-2 w-[196px] sm:w-[252px] max-h-full">
          <div
            className="pointer-events-auto p-2.5 sm:p-3 flex flex-col gap-2 shrink-0"
            style={{
              borderRadius: 'calc(18px * var(--m3e-shape-scale, 1))',
              backgroundColor:
                'color-mix(in srgb, var(--md-sys-color-surface-container-high) 82%, transparent)',
              backdropFilter: 'blur(14px)',
              border:
                '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 45%, transparent)',
            }}
          >
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>舰体耐久</span>
                <span className="font-mono-code font-semibold">
                  {hud.hp} / {hud.hpMax}
                </span>
              </div>
              <div
                className="h-2 rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--md-sys-color-surface-container-highest)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${hpPct}%`,
                    backgroundColor:
                      hpPct < 30 ? 'var(--md-sys-color-error)' : 'var(--md-sys-color-primary)',
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex items-center justify-between text-[10px] mb-1">
                  <span style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>偏导盾</span>
                  <span className="font-mono-code">{hud.shield > 0 ? hud.shield : '—'}</span>
                </div>
                <div
                  className="h-1.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--md-sys-color-surface-container-highest)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{ width: `${shPct}%`, backgroundColor: 'var(--md-sys-color-secondary)' }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] mb-1">
                  <span style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>跃迁</span>
                  <span
                    className="font-mono-code"
                    style={{
                      color: dashReady
                        ? 'var(--md-sys-color-tertiary)'
                        : 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    {dashReady ? '就绪' : `${hud.dashCd.toFixed(1)}s`}
                  </span>
                </div>
                <div
                  className="h-1.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--md-sys-color-surface-container-highest)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-100"
                    style={{ width: `${dashPct}%`, backgroundColor: 'var(--md-sys-color-tertiary)' }}
                  />
                </div>
              </div>
            </div>
          </div>

          <AospStretchList className="pointer-events-auto max-h-[38vh] pr-0.5">
            <div className="flex flex-col gap-1.5">
              {hud.frames.map((f: any) => {
                const elemText = (f.elements || [])
                  .map((id: string) => CFG?.element?.(id)?.name)
                  .filter(Boolean)
                  .join('·');
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => UI?.openAssemble?.('assemble')}
                    className="aosp-ripple text-left px-3 py-2 cursor-pointer transition-transform duration-150 active:scale-[0.98]"
                    style={{
                      borderRadius: 'calc(14px * var(--m3e-shape-scale, 1))',
                      backgroundColor:
                        f.pulse > 0
                          ? 'color-mix(in srgb, var(--md-sys-color-primary-container) 88%, transparent)'
                          : 'color-mix(in srgb, var(--md-sys-color-surface-container) 82%, transparent)',
                      backdropFilter: 'blur(12px)',
                      border:
                        f.pulse > 0
                          ? '1px solid var(--md-sys-color-primary)'
                          : '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 42%, transparent)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[11px] font-medium">
                      <span className="truncate">
                        <span style={{ color: 'var(--md-sys-color-primary)' }}>框#{f.id + 1}</span>
                        {elemText ? ` (${elemText})` : ''} · {f.compact}
                      </span>
                      <span className="font-mono-code text-[10px] shrink-0" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                        {f.used}/{f.cap}
                      </span>
                    </div>
                    {f.ready && (
                      <>
                        <div
                          className="h-1 rounded-full overflow-hidden my-1"
                          style={{ backgroundColor: 'var(--md-sys-color-surface-container-highest)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-100"
                            style={{
                              width: `${Math.min(100, f.prog * 100)}%`,
                              backgroundColor: 'var(--md-sys-color-primary)',
                            }}
                          />
                        </div>
                        <div
                          className="text-[10px] font-mono-code flex items-center justify-between"
                          style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                        >
                          <span>{f.thresholdText}</span>
                          <span>
                            {f.segLeft > 0 ? `释放 ${f.segLeft}` : `${f.fires}次`}
                          </span>
                        </div>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </AospStretchList>
        </div>

        {/* Right: Minimap + Log */}
        <div className="hidden lg:flex flex-col items-end gap-2 w-[216px]">
          <div
            className="pointer-events-auto p-2.5 w-full"
            style={{
              borderRadius: 'calc(18px * var(--m3e-shape-scale, 1))',
              backgroundColor:
                'color-mix(in srgb, var(--md-sys-color-surface-container-high) 82%, transparent)',
              backdropFilter: 'blur(14px)',
              border:
                '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 45%, transparent)',
            }}
          >
            <div className="flex items-center justify-between text-[11px] mb-1.5 px-0.5">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <SpacecraftIcon size={14} />
                星域雷达
              </span>
              <span className="font-mono-code text-[10px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                5×5 分块
              </span>
            </div>
            <canvas
              id="minimap"
              className="w-full h-[136px] block"
              style={{ borderRadius: 'calc(10px * var(--m3e-shape-scale, 1))' }}
            />
          </div>

          {logs.length > 0 && (
            <div
              className="pointer-events-auto p-2.5 w-full max-h-[144px] overflow-y-auto aosp-scroll flex flex-col gap-1"
              style={{
                borderRadius: 'calc(16px * var(--m3e-shape-scale, 1))',
                backgroundColor:
                  'color-mix(in srgb, var(--md-sys-color-surface-container) 78%, transparent)',
                backdropFilter: 'blur(12px)',
                border:
                  '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 40%, transparent)',
              }}
            >
              {logs.slice(0, 5).map((l: any) => (
                <div
                  key={l.id}
                  className="text-[11px] leading-snug"
                  style={{
                    color:
                      l.cls === 'boss'
                        ? 'var(--md-sys-color-tertiary)'
                        : l.cls === 'swap'
                          ? 'var(--md-sys-color-primary)'
                          : 'var(--md-sys-color-on-surface-variant)',
                  }}
                >
                  {l.text}
                </div>
              ))}
            </div>
          )}

          {hud.lastConversion && (
            <div
              className="pointer-events-auto px-3 py-2 text-[11px] leading-snug w-full"
              style={{
                borderRadius: 'calc(14px * var(--m3e-shape-scale, 1))',
                backgroundColor: 'var(--md-sys-color-secondary-container)',
                color: 'var(--md-sys-color-on-secondary-container)',
              }}
            >
              {hud.lastConversion}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls Row: Stick + Floating Toolbar (with Active Items & Quests) */}
      <div className="flex items-end justify-between gap-2 pb-1">
        <div
          id="stick"
          className={`pointer-events-auto relative w-[96px] h-[96px] sm:w-[110px] sm:h-[110px] rounded-full transition-opacity duration-200 shrink-0 ${
            modal ? 'opacity-0 pointer-events-none' : 'opacity-80 sm:opacity-55 hover:opacity-95'
          }`}
          style={{
            backgroundColor:
              'color-mix(in srgb, var(--md-sys-color-surface-container-high) 55%, transparent)',
            border:
              '1.5px solid color-mix(in srgb, var(--md-sys-color-outline) 45%, transparent)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            id="stickKnob"
            className="absolute left-1/2 top-1/2 w-10 h-10 rounded-full shadow-md"
            style={{
              transform: 'translate(-50%, -50%)',
              backgroundColor: 'var(--md-sys-color-primary-container)',
              border: '1.5px solid var(--md-sys-color-primary)',
            }}
          />
        </div>

        <AospFloatingToolbar className="max-w-full overflow-x-auto aosp-scroll">
          <AospButton
            variant="filled"
            size="sm"
            onClick={() => UI?.openAssemble?.('assemble')}
          >
            编排 · E
          </AospButton>

          {(hud.items || []).map((it: any) => {
            const ready = it.cd <= 0.05;
            return (
              <AospButton
                key={it.id + it.idx}
                variant={ready ? 'tonal' : 'outlined'}
                size="sm"
                disabled={!ready}
                title={`${it.name} (按键 ${it.idx + 1}): ${it.desc}`}
                icon={<Sparkles size={13} style={{ color: ready ? it.color : undefined }} />}
                onClick={() => UI?.useItem?.(it.idx)}
              >
                {ready ? `${it.idx + 1}·${it.name.slice(0, 2)}` : `${Math.ceil(it.cd)}s`}
              </AospButton>
            );
          })}

          <AospButton
            variant="tonal"
            size="sm"
            selected={dashReady}
            icon={<Zap size={14} />}
            onClick={() => UI?.doDash?.()}
          >
            {dashReady ? '跃迁' : `${hud.dashCd.toFixed(1)}s`}
          </AospButton>

          <AospButton
            variant={readyBounties > 0 ? 'filled' : 'icon'}
            size="sm"
            aria-label="本局悬赏与长契任务"
            title="本局悬赏与长契任务"
            icon={<ClipboardCheck size={15} />}
            onClick={() => UI?.openModal?.('quests')}
          >
            {readyBounties > 0 ? `可领 ${readyBounties}` : undefined}
          </AospButton>

          <AospButton
            variant="icon"
            size="sm"
            aria-label={muted ? '开启音效' : '静音'}
            title={muted ? '开启音效 (M)' : '静音 (M)'}
            icon={muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            onClick={() => UI?.toggleMute?.()}
          />
          <AospButton
            variant="icon"
            size="sm"
            aria-label="系统与主题设置"
            title="Material You 个性化与存档"
            icon={<SlidersHorizontal size={15} />}
            onClick={() => UI?.openSettings?.()}
          />
        </AospFloatingToolbar>

        <div className="hidden sm:block w-[96px] shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
};
