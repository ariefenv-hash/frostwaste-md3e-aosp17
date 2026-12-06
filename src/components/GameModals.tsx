import React from 'react';
import {
  Sparkles,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  ArrowRight,
  RotateCcw,
  Layers,
  Compass,
  BookOpen,
  ClipboardCheck,
  KeyRound,
  Trophy,
  Flag,
  Home,
  Rocket,
} from 'lucide-react';
import {
  A16PatchEmblem,
  A17PatchEmblem,
  AospButton,
  AospCard,
  AospDialog,
} from '../aosp';
import { RuleAssembler } from './RuleAssembler';
import { HubModals, type HubSection } from './HubModals';

export interface GameModalsProps {
  snapshot: any;
}

const HUB_SECTIONS: HubSection[] = ['quickstart', 'campaign', 'meta', 'codex', 'quests', 'puzzle'];

export const GameModals: React.FC<GameModalsProps> = ({ snapshot }) => {
  const { modal, hasSave, muted, newBest, victory, game, meta } = snapshot;
  const FW = (window as any).FW || {};
  const CFG = FW.CFG;
  const UI = FW.UI;

  if (!modal || modal === 'settings' || !CFG || !UI) return null;

  /* ---------------- START MODAL ---------------- */
  if (modal === 'start') {
    const poemLines: string[] = Array.isArray(CFG.HERO_POEM)
      ? CFG.HERO_POEM
      : ['孤舟横星墟，断句作锋镝。', '五行相生灭，长夜自此明。'];
    const clearedStages = Object.keys(meta?.stagesCleared || {}).length;
    const solvedPuzzles = Object.keys(meta?.puzzlesSolved || {}).length;

    return (
      <AospDialog
        open
        maxWidth={720}
        closeOnScrim={false}
        showCloseButton={false}
      >
        <div className="flex flex-col items-center text-center py-1">
          <A17PatchEmblem size={88} className="mb-2.5" />
          <div
            className="text-[11px] font-mono-code tracking-[0.18em] uppercase"
            style={{ color: 'var(--md-sys-color-primary)' }}
          >
            {CFG.SUB} · 五言铸律 · MATERIAL YOU
          </div>
          <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight mt-0.5">
            {CFG.NAME}
          </h1>

          {/* Hero Five-Character Poem */}
          <div
            className="mt-3 px-4 py-2.5 w-full max-w-lg"
            style={{
              borderRadius: 'calc(16px * var(--m3e-shape-scale, 1))',
              backgroundColor: 'var(--md-sys-color-surface-container-highest)',
              border:
                '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 50%, transparent)',
            }}
          >
            {poemLines.map((line, i) => (
              <div
                key={i}
                className="font-display text-[21px] sm:text-[26px] font-bold tracking-[0.14em] leading-snug"
                style={{
                  color: i === 0 ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-on-surface)',
                }}
              >
                {line}
              </div>
            ))}
          </div>

          <AospCard variant="filled" className="w-full text-left p-3.5 sm:p-4 mt-4 flex flex-col gap-1.5 text-[12px] sm:text-[13px]">
            <div>
              <span className="font-semibold" style={{ color: 'var(--md-sys-color-primary)' }}>
                1. 活体多块律令
              </span>{' '}
              · 单框自由编排「条件 + 逻辑分支 + 多枚成语/元素 + 主/副五言诗 + 段数」，单框初始 8 槽无上限，局内还可拓宽并行规则框上限。
            </div>
            <div>
              <span className="font-semibold" style={{ color: 'var(--md-sys-color-primary)' }}>
                2. 五行共鸣与高倍率谐振
              </span>{' '}
              · 霜·烬·雷·汐·曜异相交汇必触发超导/爆裂/耀斑等反应，并配合多维百分比谐振卡持续放大暴击、反应与充能倍率。
            </div>
            <div>
              <span className="font-semibold" style={{ color: 'var(--md-sys-color-primary)' }}>
                3. 闯关星章 · 长契 · 道具 · 秘钥解密
              </span>{' '}
              · 推进五大星章累积永久「星徽」，解锁开局并行框、槽位扩容与主动战术道具。
            </div>
            <div
              className="pt-1.5 mt-1 text-[11px] font-mono-code"
              style={{
                color: 'var(--md-sys-color-on-surface-variant)',
                borderTop:
                  '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 45%, transparent)',
              }}
            >
              操作：WASD / 方向键移动 · 空格 跃迁 · E 编排 · 1/2/3 道具 · M 静音 · 左下触控摇杆
            </div>
          </AospCard>

          {/* Primary Play Modes */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-4 w-full">
            <AospButton
              variant="filled"
              size="lg"
              icon={<ArrowRight size={17} />}
              onClick={() => UI.start({ mode: 'endless' })}
            >
              开始无尽漂流
            </AospButton>
            <AospButton
              variant="tonal"
              size="lg"
              icon={<Compass size={17} />}
              onClick={() => UI.openModal('campaign')}
            >
              闯关星章 ({clearedStages}/{CFG.STAGES.length})
            </AospButton>
            {hasSave && (
              <AospButton
                variant="tonal"
                size="lg"
                onClick={() => UI.continueGame()}
              >
                继续上一局
              </AospButton>
            )}
          </div>

          {/* Hub Sub-Systems Row */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-2.5 w-full">
            <AospButton
              variant="tonal"
              size="sm"
              icon={<Rocket size={14} />}
              onClick={() => UI.openModal('quickstart')}
            >
              快速上手
            </AospButton>
            <AospButton
              variant="outlined"
              size="sm"
              icon={<Trophy size={14} />}
              onClick={() => UI.openModal('meta')}
            >
              长期养成 ({meta?.emblems ?? 0} 星徽)
            </AospButton>
            <AospButton
              variant="outlined"
              size="sm"
              icon={<BookOpen size={14} />}
              onClick={() => UI.openModal('codex')}
            >
              设定集
            </AospButton>
            <AospButton
              variant="outlined"
              size="sm"
              icon={<ClipboardCheck size={14} />}
              onClick={() => UI.openModal('quests')}
            >
              任务悬赏
            </AospButton>
            <AospButton
              variant="outlined"
              size="sm"
              icon={<KeyRound size={14} />}
              onClick={() => UI.openModal('puzzle')}
            >
              秘钥解密 ({solvedPuzzles}/4)
            </AospButton>
            <AospButton
              variant="outlined"
              size="sm"
              icon={<SlidersHorizontal size={14} />}
              onClick={() => UI.openSettings()}
            >
              主题与存档
            </AospButton>
            <AospButton
              variant="icon"
              size="sm"
              aria-label={muted ? '开启音效' : '静音'}
              icon={muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              onClick={() => UI.toggleMute()}
            />
          </div>

          <div
            className="mt-3.5 text-[12px] font-mono-code"
            style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
          >
            本地最高航志分 <b style={{ color: 'var(--md-sys-color-on-surface)' }}>{game.best || 0}</b>
            {' · '}
            永久星徽 <b style={{ color: 'var(--md-sys-color-tertiary)' }}>{meta?.emblems ?? 0}</b>
          </div>
        </div>
      </AospDialog>
    );
  }

  /* ---------------- ASSEMBLE / SHOP / QUICK THEME MODAL ---------------- */
  if (modal === 'assemble') {
    return (
      <AospDialog
        open
        maxWidth={1000}
        onClose={() => UI.closeModal()}
        showCloseButton={false}
        icon={<Layers size={18} />}
        title="规则编排与星尘补给"
        subtitle="支持点击或拖拽装配 · 编排期间世界完全暂停"
        headerActions={
          <div className="flex flex-wrap items-center gap-2">
            <AospButton
              variant="outlined"
              size="sm"
              icon={<Rocket size={14} />}
              onClick={() => UI.openModal('quickstart')}
            >
              快速上手
            </AospButton>
            <AospButton
              variant="outlined"
              size="sm"
              icon={<Flag size={14} />}
              onClick={() => UI.quickSettle()}
            >
              直接结算
            </AospButton>
            <AospButton
              variant="tonal"
              size="sm"
              icon={<SlidersHorizontal size={15} />}
              onClick={() => UI.openSettings()}
            >
              设置
            </AospButton>
            <AospButton
              variant="filled"
              size="sm"
              icon={<ArrowRight size={15} />}
              onClick={() => UI.closeModal()}
            >
              回到星域
            </AospButton>
          </div>
        }
      >
        <RuleAssembler snapshot={snapshot} />
      </AospDialog>
    );
  }

  /* ---------------- HUB MODALS (QUICKSTART / CAMPAIGN / META / CODEX / QUESTS / PUZZLE) ---------------- */
  if (HUB_SECTIONS.includes(modal as HubSection)) {
    return <HubModals snapshot={snapshot} section={modal as HubSection} />;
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
        subtitle={`${game.rewardReason || '阶段奖励'} · 百分比谐振 / 并行扩容 / 五言诗律`}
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

    return (
      <AospDialog
        open
        maxWidth={600}
        closeOnScrim={false}
        showCloseButton={false}
      >
        <div className="flex flex-col items-center text-center py-2">
          <A17PatchEmblem size={84} animate={false} className="mb-2" />
          <div
            className="text-[11px] font-mono-code tracking-[0.16em]"
            style={{ color: victory ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-tertiary)' }}
          >
            {victory
              ? 'STAGE CLEARED · 星章制霸'
              : newBest
                ? 'NEW PERSONAL RECORD'
                : 'ORBITAL LOG CLOSED · 航段结算'}
          </div>
          <h1 className="font-display text-[32px] font-bold mt-1 font-mono-code">
            {victory && stageDef ? `${stageDef.title} 通关` : `总分 ${score}`}
          </h1>
          <p className="text-[13px] mt-1" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
            {victory
              ? `航志总分 ${score} · 永久星徽储备已入账`
              : newBest
                ? '新的本地最高航志纪录已写入'
                : `本地最佳纪录：${game.best || 0}`}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full mt-4">
            <AospCard variant="filled" className="p-3">
              <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                生存时长
              </div>
              <div className="font-mono-code text-[15px] font-semibold mt-0.5">
                {UI.fmt(game.time || 0)}
              </div>
            </AospCard>
            <AospCard variant="filled" className="p-3">
              <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                击坠 / 星核
              </div>
              <div className="font-mono-code text-[15px] font-semibold mt-0.5">
                {game.kills || 0} / {game.bossDown || 0}
              </div>
            </AospCard>
            <AospCard variant="filled" className="p-3">
              <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                元素共鸣
              </div>
              <div className="font-mono-code text-[15px] font-semibold mt-0.5">
                {game.reactions || 0} 次
              </div>
            </AospCard>
            <AospCard variant="tonal" className="p-3">
              <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                本次获赠星徽
              </div>
              <div
                className="font-mono-code text-[15px] font-semibold mt-0.5"
                style={{ color: 'var(--md-sys-color-tertiary)' }}
              >
                +{game.earnedEmblems || 0}
              </div>
            </AospCard>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
            <AospButton
              variant="filled"
              size="lg"
              icon={<RotateCcw size={16} />}
              onClick={() => UI.start({ mode: game.mode || 'endless', stageId: game.stageId || null })}
            >
              再来一局
            </AospButton>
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
