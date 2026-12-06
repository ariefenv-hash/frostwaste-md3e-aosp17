import React, { useEffect, useState } from 'react';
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
  Lock,
  Dices,
  Edit3,
  MessageSquare,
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
  const { modal, hasSave, muted, newBest, victory, game, meta, endlessUnlocked, clearedVol1, shipName, shipMotto, dynamicTitle, dialogue, nodeTransition } = snapshot;
  const FW = (window as any).FW || {};
  const CFG = FW.CFG;
  const UI = FW.UI;

  const [editingShip, setEditingShip] = useState(false);
  const [draftName, setDraftName] = useState(shipName || '一苇号');
  const [draftMotto, setDraftMotto] = useState(shipMotto || '一苇渡星海');
  const [showBootDesc, setShowBootDesc] = useState(false);

  useEffect(() => {
    if (shipName) setDraftName(shipName);
    if (shipMotto) setDraftMotto(shipMotto);
  }, [shipName, shipMotto]);

  if (!modal || modal === 'settings' || !CFG || !UI) return null;

  const pickRandomShipName = (bankIdx?: number) => {
    const banks: any[] = CFG.SHIP_NAME_BANKS || [];
    if (!banks.length) return;
    const bank = bankIdx != null ? banks[bankIdx % banks.length] : banks[Math.floor(Math.random() * banks.length)];
    const names: string[] = bank?.names || ['一苇号'];
    setDraftName(names[Math.floor(Math.random() * names.length)]);
  };

  const confirmShipIdentity = () => {
    const res = UI.setShipIdentity?.(draftName, draftMotto);
    if (res && res.ok) setEditingShip(false);
  };

  /* ---------------- START MODAL ---------------- */
  if (modal === 'start') {
    const poemLines: string[] = Array.isArray(CFG.HERO_POEM)
      ? CFG.HERO_POEM
      : ['孤舟横星墟，断句作锋镝。', '五行相生灭，长夜自此明。'];
    const clearedStages = clearedVol1 ?? Object.keys(meta?.stagesCleared || {}).length;
    const solvedPuzzles = Object.keys(meta?.puzzlesSolved || {}).length;
    const bootLog = CFG.BOOT_LOG || { banner: 'Ex fragmentis, lex. —— 自断简而成律。', subtitle: '', body: '' };
    const lockCopy = CFG.ENDLESS_LOCK_COPY || { quote: '“Intra claustra, nulla infinitas. —— 尚在藩篱之内，何谈无尽星海。”', hint: '' };
    const needsNaming = !shipName || editingShip;

    return (
      <AospDialog
        open
        maxWidth={740}
        closeOnScrim={false}
        showCloseButton={false}
      >
        <div className="flex flex-col items-center text-center py-1">
          <A17PatchEmblem size={82} className="mb-2" />
          <div
            className="text-[11px] font-mono-code tracking-[0.16em]"
            style={{ color: 'var(--md-sys-color-primary)' }}
          >
            {bootLog.banner}
          </div>
          <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight mt-0.5">
            {CFG.NAME}
          </h1>

          {/* Compact Boot Log Accordion */}
          <div className="mt-1.5 flex items-center gap-2 text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
            <span>{bootLog.subtitle}</span>
            <button
              type="button"
              onClick={() => setShowBootDesc(v => !v)}
              className="underline cursor-pointer whitespace-nowrap"
              style={{ color: 'var(--md-sys-color-primary)' }}
            >
              {showBootDesc ? '收起背景引文' : '展开启航日志'}
            </button>
          </div>
          {showBootDesc && (
            <AospCard variant="filled" className="w-full max-w-xl text-left p-3 mt-2 text-[12px] leading-relaxed">
              <div style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>{bootLog.body}</div>
            </AospCard>
          )}

          {/* Hero Five-Character Poem */}
          <div
            className="mt-2.5 px-4 py-2.5 w-full max-w-lg"
            style={{
              borderRadius: 'calc(16px * var(--m3e-shape-scale, 1))',
              backgroundColor: 'var(--md-sys-color-surface-container-highest)',
              border: '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 50%, transparent)',
            }}
          >
            {poemLines.map((line, i) => (
              <div
                key={i}
                className="font-display text-[20px] sm:text-[24px] font-bold tracking-[0.14em] leading-snug"
                style={{
                  color: i === 0 ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-on-surface)',
                }}
              >
                {line}
              </div>
            ))}
          </div>

          {/* Ship Naming Ritual (执律烙印) */}
          {needsNaming ? (
            <AospCard variant="tonal" className="w-full text-left p-3.5 sm:p-4 mt-3.5 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] font-semibold" style={{ color: 'var(--md-sys-color-primary)' }}>
                    执律烙印 · 领航舰命名仪式
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                    择一舰号与航铭，刻入本地航志与星门认证协议
                  </div>
                </div>
                {shipName && (
                  <AospButton variant="text" size="xs" onClick={() => setEditingShip(false)}>
                    取消修改
                  </AospButton>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={draftName}
                  maxLength={18}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="输入舰名（如：一苇号）"
                  className="flex-1 min-w-[160px] px-3 py-2 text-[13px] font-semibold focus:outline-none"
                  style={{
                    borderRadius: 'calc(10px * var(--m3e-shape-scale, 1))',
                    backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                    border: '1px solid color-mix(in srgb, var(--md-sys-color-primary) 45%, transparent)',
                    color: 'var(--md-sys-color-on-surface)',
                  }}
                />
                <AospButton
                  variant="outlined"
                  size="sm"
                  icon={<Dices size={14} />}
                  onClick={() => pickRandomShipName()}
                >
                  随机舰名
                </AospButton>
                <AospButton variant="filled" size="sm" onClick={confirmShipIdentity}>
                  镌刻烙印
                </AospButton>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>预置名库：</span>
                {(CFG.SHIP_NAME_BANKS || []).map((bank: any, bi: number) => (
                  <button
                    key={bank.id}
                    type="button"
                    onClick={() => pickRandomShipName(bi)}
                    className="px-2 py-0.5 cursor-pointer whitespace-nowrap"
                    style={{
                      borderRadius: '8px',
                      backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                      color: 'var(--md-sys-color-on-surface)',
                    }}
                  >
                    {bank.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>航铭：</span>
                {(CFG.SHIP_MOTTOS || []).map((mt: string) => {
                  const active = draftMotto === mt;
                  return (
                    <button
                      key={mt}
                      type="button"
                      onClick={() => setDraftMotto(mt)}
                      className="px-2 py-0.5 cursor-pointer whitespace-nowrap"
                      style={{
                        borderRadius: '8px',
                        backgroundColor: active ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-surface-container-highest)',
                        color: active ? 'var(--m3e-on-filled, var(--md-sys-color-on-primary))' : 'var(--md-sys-color-on-surface)',
                      }}
                    >
                      {mt}
                    </button>
                  );
                })}
              </div>
            </AospCard>
          ) : (
            <div
              className="mt-3 px-3.5 py-2 w-full max-w-xl flex flex-wrap items-center justify-between gap-2 text-[12px]"
              style={{
                borderRadius: 'calc(12px * var(--m3e-shape-scale, 1))',
                backgroundColor: 'var(--md-sys-color-surface-container-high)',
                border: '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 45%, transparent)',
              }}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold" style={{ color: 'var(--md-sys-color-primary)' }}>
                  现役旗舰「{shipName}」
                </span>
                {dynamicTitle && (
                  <span
                    className="px-2 py-0.5 text-[11px] font-medium whitespace-nowrap"
                    style={{
                      borderRadius: '6px',
                      backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                      color: 'var(--md-sys-color-tertiary)',
                    }}
                  >
                    {dynamicTitle}
                  </span>
                )}
                <span style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>· {shipMotto}</span>
              </div>
              <button
                type="button"
                onClick={() => setEditingShip(true)}
                className="inline-flex items-center gap-1 text-[11px] cursor-pointer whitespace-nowrap"
                style={{ color: 'var(--md-sys-color-primary)' }}
              >
                <Edit3 size={12} />
                更名
              </button>
            </div>
          )}

          {/* Primary Play Modes (Vol 1 Campaign + Endless Gate) */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-3.5 w-full">
            <AospButton
              variant={endlessUnlocked ? 'tonal' : 'filled'}
              size="lg"
              icon={<Compass size={17} />}
              onClick={() => UI.openModal('campaign')}
            >
              第一星卷 · 闯关星章 ({clearedStages}/6)
            </AospButton>
            <AospButton
              variant={endlessUnlocked ? 'filled' : 'outlined'}
              size="lg"
              icon={endlessUnlocked ? <ArrowRight size={17} /> : <Lock size={16} />}
              onClick={() => {
                if (endlessUnlocked) {
                  UI.start({ mode: 'endless' });
                } else {
                  UI.toast(`【封环界壁未破 · 无尽漂流暂锁】（进度：${clearedStages} / 6 章）`);
                  UI.openModal('campaign');
                }
              }}
            >
              {endlessUnlocked ? '开始无尽漂流' : `无尽漂流 (暂锁 ${clearedStages}/6)`}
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

          {!endlessUnlocked && (
            <div
              className="mt-2 px-3 py-1.5 w-full max-w-xl text-[11px]"
              style={{
                borderRadius: '10px',
                backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                color: 'var(--md-sys-color-on-surface-variant)',
              }}
            >
              <span className="font-semibold" style={{ color: 'var(--md-sys-color-tertiary)' }}>
                【封环界壁未破 · 无尽漂流暂锁】
              </span>{' '}
              {lockCopy.quote}
            </div>
          )}

          {/* Hub Sub-Systems Row */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-3 w-full">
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
            className="mt-3 text-[12px] font-mono-code tabular-nums"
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
            {nodeTransition && (
              <AospButton
                variant="filled"
                size="sm"
                icon={<ArrowRight size={14} />}
                onClick={() => UI.nextNode?.()}
              >
                启航下一航段
              </AospButton>
            )}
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
            {!nodeTransition && (
              <AospButton
                variant="filled"
                size="sm"
                icon={<ArrowRight size={15} />}
                onClick={() => UI.closeModal()}
              >
                回到星域
              </AospButton>
            )}
          </div>
        }
      >
        <RuleAssembler snapshot={snapshot} />
      </AospDialog>
    );
  }

  /* ---------------- HUB MODALS ---------------- */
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

    return (
      <AospDialog
        open
        maxWidth={640}
        closeOnScrim={false}
        showCloseButton={false}
      >
        <div className="flex flex-col items-center text-center py-2">
          <A17PatchEmblem size={82} animate={false} className="mb-2" />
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
          <h1 className="font-display text-[30px] font-bold mt-1 font-mono-code">
            {victory && stageDef ? `${stageDef.title} 通关` : `总分 ${score}`}
          </h1>
          <div className="text-[12px] mt-1 flex flex-wrap items-center justify-center gap-1.5" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
            <span>执律舰「{shipName || '无名孤舟'}」</span>
            {dynamicTitle && (
              <span
                className="px-1.5 py-0.5 text-[11px] font-medium"
                style={{
                  borderRadius: '6px',
                  backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                  color: 'var(--md-sys-color-tertiary)',
                }}
              >
                {dynamicTitle}
              </span>
            )}
            <span>· {shipMotto || '一苇渡星海'}</span>
            <span>·</span>
            <span>{victory ? `航志分 ${score}` : newBest ? '新纪录已刻录' : `最佳 ${game.best || 0}`}</span>
          </div>

          {victory && stageDef?.clueReward && (
            <AospCard variant="tonal" className="w-full text-left p-3.5 mt-3.5">
              <div className="font-mono-code text-[11px]" style={{ color: 'var(--md-sys-color-primary)' }}>
                {stageDef.clueReward.freq} · 航图诗碑破译
              </div>
              <div className="font-display text-[15px] font-bold mt-1">
                {stageDef.clueReward.verse}
              </div>
              <div className="text-[11px] mt-1" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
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
