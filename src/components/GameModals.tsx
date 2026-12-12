import React from 'react';
import {
  Sparkles,
  Volume2,
  VolumeX,
  ArrowRight,
  RotateCcw,
  Layers,
  Compass,
  Trophy,
  Home,
  MessageSquare,
} from 'lucide-react';
import {
  A16PatchEmblem,
  A17PatchEmblem,
  AospButton,
  AospCard,
  AospDialog,
} from '../aosp';
import { NavShell } from './NavShell';

export interface GameModalsProps {
  snapshot: any;
}

const NAV_SHELL_MODALS = new Set([
  'start',
  'hub',
  'campaign',
  'assemble',
  'shop',
  'codex',
  'meta',
  'theme',
  'quickstart',
  'quests',
  'puzzle',
]);

export const GameModals: React.FC<GameModalsProps> = ({ snapshot }) => {
  const {
    modal,
    muted,
    newBest,
    victory,
    game,
    shipName,
    shipMotto,
    dynamicTitle,
    dialogue,
    nodeTransition,
  } = snapshot;
  const FW = (window as any).FW || {};
  const CFG = FW.CFG;
  const UI = FW.UI;

  if (!modal || modal === 'settings' || !CFG || !UI) return null;

  /* ---------------- UNIFIED 7-ITEM NAV SHELL ---------------- */
  if (NAV_SHELL_MODALS.has(modal)) {
    return <NavShell snapshot={snapshot} />;
  }



  /* ---------------- DIALOGUE MODAL (STASIS THEATER) ---------------- */
  if (modal === 'dialogue' && dialogue) {
    return (
      <AospDialog
        open
        maxWidth={600}
        closeOnScrim={false}
        showCloseButton={false}
        icon={<MessageSquare size={18} />}
        title={dialogue.speaker || '深空通信'}
        subtitle={dialogue.title || '静滞通讯场'}
      >
        <div className="flex flex-col gap-3 py-1">
          <AospCard variant="filled" className="p-4 flex flex-col gap-2 text-[13px] leading-relaxed">
            {(dialogue.lines || []).map((ln: string, i: number) => (
              <p key={i} style={{ color: i === 0 ? 'var(--md-sys-color-on-surface)' : 'var(--md-sys-color-on-surface-variant)' }}>
                {ln}
              </p>
            ))}
          </AospCard>
          <div className="flex flex-wrap justify-end gap-2">
            {(dialogue.choices || [{ label: '继续执行航程' }]).map((ch: any, idx: number) => (
              <AospButton
                key={idx}
                variant="filled"
                size="md"
                icon={<ArrowRight size={15} />}
                onClick={() => UI.dismissDialogue?.(idx)}
              >
                {ch.label}
              </AospButton>
            ))}
          </div>
        </div>
      </AospDialog>
    );
  }

  /* ---------------- NODE TRANSIT MODAL (B+ VOYAGE REST) ---------------- */
  if (modal === 'node_clear' && nodeTransition) {
    return (
      <AospDialog
        open
        maxWidth={620}
        closeOnScrim={false}
        showCloseButton={false}
        icon={<Compass size={18} />}
        title={`航段肃清 · ${nodeTransition.prevLabel}`}
        subtitle={`${nodeTransition.chapterTitle} · 章内全部航律框、扩容与词条全程继承`}
      >
        <div className="flex flex-col gap-3.5 py-1">
          <AospCard variant="tonal" className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <span>过境整备补给已到账：</span>
            <span className="font-mono-code font-semibold tabular-nums" style={{ color: 'var(--md-sys-color-tertiary)' }}>
              +{nodeTransition.bonusCrystals} 星尘 · +{nodeTransition.healAmt} 耐久 · +15 护盾
            </span>
          </AospCard>

          <AospCard variant="filled" className="p-4 flex flex-col gap-1.5">
            <div className="font-mono-code text-[11px]" style={{ color: 'var(--md-sys-color-primary)' }}>
              下一航段 ({nodeTransition.progress})
            </div>
            <div className="text-[16px] font-semibold">{nodeTransition.nextLabel}</div>
            <div className="text-[12px] leading-relaxed" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
              航段目标：{nodeTransition.nextObjective}
            </div>
          </AospCard>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <AospButton
              variant="tonal"
              size="md"
              icon={<Layers size={15} />}
              onClick={() => UI.openAssemble('assemble')}
            >
              整备规则 / 补给站 (E)
            </AospButton>
            <AospButton
              variant="filled"
              size="md"
              icon={<ArrowRight size={15} />}
              onClick={() => UI.nextNode?.()}
            >
              启航下一航段
            </AospButton>
          </div>
        </div>
      </AospDialog>
    );
  }



  /* ---------------- REWARD PICKER MODAL ---------------- */
  if (modal === 'reward') {
    return (
      <AospDialog
        open
        maxWidth={840}
        closeOnScrim={false}
        showCloseButton={false}
        icon={<A16PatchEmblem size={24} />}
        title="遗物匣开启 · 三选一"
        subtitle={`${game.rewardReason || '阶段奖励'} · 百分比谐振 / 并行扩容 / 多格律诗律`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-1">
          {(game.rewardOptions || []).map((o: any, idx: number) => {
            const isPct = o.styleTag === 'pct' || o.styleTag === 'pct_dual' || o.styleTag === 'overclock';
            const isArch = o.styleTag === 'arch';
            const isSpecial = isPct || isArch || o.styleTag === 'mystery' || o.styleTag === 'synergy';
            return (
              <AospCard
                key={idx}
                variant={isSpecial ? 'tonal' : 'filled'}
                className="p-4 flex flex-col justify-between gap-4"
                style={{
                  border: isPct
                    ? `1.5px solid color-mix(in srgb, ${o.color || 'var(--md-sys-color-primary)'} 60%, transparent)`
                    : isArch
                      ? '1.5px solid color-mix(in srgb, var(--md-sys-color-primary) 55%, transparent)'
                      : undefined,
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="flex items-center gap-1.5 text-[11px] font-mono-code"
                      style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                    >
                      <Sparkles size={13} style={{ color: o.color || 'var(--md-sys-color-primary)' }} />
                      <span>{o.kindLabel}</span>
                    </div>
                  </div>

                  {o.badge && (
                    <div
                      className="font-mono-code text-[22px] sm:text-[24px] font-bold tabular-nums leading-none mt-2"
                      style={{ color: o.color || 'var(--md-sys-color-primary)' }}
                    >
                      {o.badge}
                    </div>
                  )}

                  <div className="text-[16px] font-semibold mt-1.5" style={{ color: o.badge ? 'var(--md-sys-color-on-surface)' : o.color }}>
                    {o.label}
                  </div>
                  <div
                    className="text-[12px] mt-2 leading-relaxed"
                    style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                  >
                    {o.desc}
                  </div>
                </div>
                <AospButton
                  variant={isPct || isArch ? 'filled' : 'tonal'}
                  size="md"
                  className="w-full"
                  onClick={() => UI.pickReward(idx)}
                >
                  {o.styleTag === 'overclock' ? '缔结超频' : '收入囊中'}
                </AospButton>
              </AospCard>
            );
          })}
        </div>
      </AospDialog>
    );
  }

  /* ---------------- GAME OVER / SETTLEMENT MODAL ---------------- */
  if (modal === 'over') {
    const score = CFG.score(game.time || 0, game.kills || 0, game.bossDown || 0);
    const stageDef = game.stageId ? CFG.stageDef(game.stageId) : null;
    const isCh6Win = Boolean(victory && stageDef?.id === 'stage_6');
    const steles = CFG.SETTLEMENT_STELES || {};
    const steleKey = isCh6Win
      ? 'portae_patent'
      : newBest || victory
        ? 'iter_perpetuum'
        : game.mode === 'endless'
          ? 'ultra_limen'
          : 'ex_fragmentis';
    const stele = steles[steleKey] || {
      latin: 'EX FRAGMENTIS',
      title: '残简回收 · 蓄势再起',
      verse: '断简残篇皆火种，归港重编待明朝。',
      accentRole: 'tertiary',
    };
    const steleColor =
      stele.accentRole === 'primary'
        ? 'var(--md-sys-color-primary)'
        : 'var(--md-sys-color-tertiary)';

    return (
      <AospDialog
        open
        maxWidth={660}
        closeOnScrim={false}
        showCloseButton={false}
      >
        <div className="flex flex-col items-center text-center py-2 font-body-role">
          <A17PatchEmblem size={82} animate={false} className="mb-2" />
          <div
            className="text-[11px] font-insignia tracking-[0.18em]"
            style={{ color: steleColor }}
          >
            {stele.latin} · {stele.title}
          </div>
          <h1 className="font-stele fv-settle text-[30px] sm:text-[34px] font-bold mt-1">
            {victory && stageDef ? `${stageDef.title} 通关` : `总分 ${score}`}
          </h1>

          {/* Monumental Settlement Stele */}
          <AospCard
            variant="filled"
            className="w-full p-3.5 mt-2.5 text-center"
            style={{
              border: `1px solid color-mix(in srgb, ${steleColor} 45%, transparent)`,
            }}
          >
            <div className="font-stele fv-settle text-[17px] sm:text-[19px]" style={{ color: steleColor }}>
              「{stele.verse}」
            </div>
            <div className="font-archive text-[11px] mt-1" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
              {victory
                ? 'STAGE CLEARED · 星章制霸勒石'
                : newBest
                  ? 'NEW RECORD · 航志新碑已铭刻'
                  : 'ORBITAL STELE · 本航程残简已归档'}
            </div>
          </AospCard>

          <div className="text-[12px] mt-2.5 flex flex-wrap items-center justify-center gap-1.5" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
            <span>执律舰「{shipName || '无名孤舟'}」</span>
            {dynamicTitle && (
              <span
                className="font-insignia px-1.5 py-0.5 text-[11px] font-medium"
                style={{
                  borderRadius: '6px',
                  backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                  color: 'var(--md-sys-color-tertiary)',
                }}
              >
                {dynamicTitle}
              </span>
            )}
            <span className="font-archive">· {shipMotto || '一苇渡星海'}</span>
            <span>·</span>
            <span className="font-insignia tabular-nums">
              {victory ? `航志分 ${score}` : newBest ? '新纪录已刻录' : `最佳 ${game.best || 0}`}
            </span>
          </div>

          {victory && stageDef?.clueReward && (
            <AospCard variant="tonal" className="w-full text-left p-3.5 mt-3.5">
              <div className="font-insignia text-[11px]" style={{ color: 'var(--md-sys-color-primary)' }}>
                {stageDef.clueReward.freq} · 航图诗碑破译
              </div>
              <div className="font-display text-[15px] font-bold mt-1">
                {stageDef.clueReward.verse}
              </div>
              <div className="font-archive text-[11px] mt-1" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                {stageDef.clueReward.note}
              </div>
            </AospCard>
          )}

          {isCh6Win && (
            <AospCard variant="filled" className="w-full text-left p-3.5 mt-2.5" style={{ border: '1px solid var(--md-sys-color-tertiary)' }}>
              <div className="text-[13px] font-semibold" style={{ color: 'var(--md-sys-color-tertiary)' }}>
                第一星卷《初航断句 · 封环之内》全章破关！
              </div>
              <div className="text-[12px] mt-1" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                静默封环已冲破——【无尽漂流】正式解锁，并可随时开启 A16 自动巡航；第二星卷《悬臂之外》前哨航标已标定！
              </div>
            </AospCard>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full mt-4">
            <AospCard variant="filled" className="p-3">
              <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                生存时长
              </div>
              <div className="font-mono-code text-[15px] font-semibold mt-0.5 tabular-nums">
                {UI.fmt(game.time || 0)}
              </div>
            </AospCard>
            <AospCard variant="filled" className="p-3">
              <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                击坠 / 星核
              </div>
              <div className="font-mono-code text-[15px] font-semibold mt-0.5 tabular-nums">
                {game.kills || 0} / {game.bossDown || 0}
              </div>
            </AospCard>
            <AospCard variant="filled" className="p-3">
              <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                元素共鸣
              </div>
              <div className="font-mono-code text-[15px] font-semibold mt-0.5 tabular-nums">
                {game.reactions || 0} 次
              </div>
            </AospCard>
            <AospCard variant="tonal" className="p-3">
              <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                本次获赠星徽
              </div>
              <div
                className="font-mono-code text-[15px] font-semibold mt-0.5 tabular-nums"
                style={{ color: 'var(--md-sys-color-tertiary)' }}
              >
                +{game.earnedEmblems || 0}
              </div>
            </AospCard>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
            {isCh6Win ? (
              <AospButton
                variant="filled"
                size="lg"
                icon={<ArrowRight size={16} />}
                onClick={() => UI.start({ mode: 'endless' })}
              >
                驶入无尽漂流
              </AospButton>
            ) : (
              <AospButton
                variant="filled"
                size="lg"
                icon={<RotateCcw size={16} />}
                onClick={() => UI.start({ mode: game.mode || 'campaign', stageId: game.stageId || 'stage_1' })}
              >
                再来一局
              </AospButton>
            )}
            <AospButton
              variant="tonal"
              size="lg"
              icon={<Home size={16} />}
              onClick={() => UI.returnToStart()}
            >
              返回主枢
            </AospButton>
            <AospButton
              variant="outlined"
              size="lg"
              icon={<Trophy size={16} />}
              onClick={() => UI.openModal('meta')}
            >
              长期养成
            </AospButton>
            <AospButton
              variant="icon"
              size="lg"
              aria-label={muted ? '开启音效' : '静音'}
              icon={muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
              onClick={() => UI.toggleMute()}
            />
          </div>
        </div>
      </AospDialog>
    );
  }

  return null;
};
