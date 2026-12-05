import React from 'react';
import {
  Sparkles,
  RefreshCw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  ArrowRight,
  RotateCcw,
  ShoppingBag,
  Layers,
  Palette,
} from 'lucide-react';
import {
  A16OrbitEmblem,
  A17PatchEmblem,
  AospButton,
  AospButtonGroup,
  AospCard,
  AospColorOptionTile,
  AospDialog,
  AospSlider,
  AospSwitch,
  useAospTheme,
} from '../aosp';

export interface GameModalsProps {
  snapshot: any;
}

export const GameModals: React.FC<GameModalsProps> = ({ snapshot }) => {
  const { modal, hasSave, muted, newBest, sel, tab, game } = snapshot;
  const theme = useAospTheme();
  const FW = (window as any).FW || {};
  const CFG = FW.CFG;
  const Data = FW.Data;
  const UI = FW.UI;
  const Theme = FW.Theme;
  const Monet = FW.Monet;

  if (!modal || modal === 'settings' || !CFG || !Data || !UI) return null;

  /* ---------------- START MODAL ---------------- */
  if (modal === 'start') {
    return (
      <AospDialog
        open
        maxWidth={640}
        closeOnScrim={false}
        showCloseButton={false}
      >
        <div className="flex flex-col items-center text-center py-2">
          <A17PatchEmblem size={96} className="mb-3" />
          <div
            className="text-[11px] font-mono-code tracking-[0.18em] uppercase"
            style={{ color: 'var(--md-sys-color-primary)' }}
          >
            {CFG.SUB} · 无限星域 · MATERIAL YOU
          </div>
          <h1 className="font-display text-[30px] sm:text-[36px] font-bold tracking-tight mt-1">
            {CFG.NAME}
          </h1>
          <p
            className="text-[14px] mt-1.5 max-w-md"
            style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
          >
            冷调星域与遗迹之间，你装的不是固定技能，而是可自由重组的规则语法。
          </p>

          <AospCard variant="filled" className="w-full text-left p-4 mt-5 flex flex-col gap-2 text-[13px]">
            <div>
              <span className="font-semibold" style={{ color: 'var(--md-sys-color-primary)' }}>
                1. 自然语言规则框
              </span>{' '}
              · 每个框运转一句「当 条件 时，触发 效果 N 次」，多框并行。
            </div>
            <div>
              <span className="font-semibold" style={{ color: 'var(--md-sys-color-primary)' }}>
                2. 唯一部件互换
              </span>{' '}
              · 选中已装备于其它框的部件会直接互换，编排期间世界完全暂停。
            </div>
            <div>
              <span className="font-semibold" style={{ color: 'var(--md-sys-color-primary)' }}>
                3. 品质共振放大
              </span>{' '}
              · 部件品质同时影响触发阈值、释放段数与效果强度，框满奖励自动转化为遗物部件。
            </div>
            <div
              className="pt-1.5 mt-1 text-[12px] font-mono-code"
              style={{
                color: 'var(--md-sys-color-on-surface-variant)',
                borderTop:
                  '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 45%, transparent)',
              }}
            >
              操作：WASD / 方向键 · 空格 跃迁无敌帧 · E 编排 · M 静音 · 触屏左摇杆移动
            </div>
          </AospCard>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5 w-full">
            <AospButton
              variant="filled"
              size="lg"
              icon={<ArrowRight size={17} />}
              onClick={() => UI.start()}
            >
              开始新的一局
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
            <AospButton
              variant="outlined"
              size="lg"
              icon={<SlidersHorizontal size={16} />}
              onClick={() => UI.openSettings()}
            >
              主题与存档
            </AospButton>
            <AospButton
              variant="icon"
              size="lg"
              aria-label={muted ? '开启音效' : '静音'}
              icon={muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              onClick={() => UI.toggleMute()}
            />
          </div>

          <div
            className="mt-4 text-[12px] font-mono-code"
            style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
          >
            本地最高航志分 <b style={{ color: 'var(--md-sys-color-on-surface)' }}>{game.best || 0}</b>
          </div>
        </div>
      </AospDialog>
    );
  }

  /* ---------------- ASSEMBLE / SHOP / QUICK THEME MODAL ---------------- */
  if (modal === 'assemble') {
    const frames = game.frames || [];
    const inv = game.inv || { parts: [], map: new Map() };
    const curFrame = frames[sel.frame] || frames[0];
    const wantKind = ({ c: 'cond', e: 'effect', n: 'count' } as Record<string, string>)[sel.slot] || 'cond';
    const filteredParts = inv.parts.filter((p: any) => p.kind === wantKind);
    const seedEntries = Theme ? Object.entries(Theme.PRESETS) : [];
    const stylesList = Monet ? Object.keys(Monet.THEME_STYLE_SPECS) : [];

    return (
      <AospDialog
        open
        maxWidth={960}
        onClose={() => UI.closeModal()}
        showCloseButton={false}
        icon={<Layers size={18} />}
        title="规则编排与补给"
        subtitle="编排期间世界完全暂停 · 关闭后从原状态继续"
        headerActions={
          <div className="flex items-center gap-2">
            <AospButton
              variant="tonal"
              size="sm"
              icon={<SlidersHorizontal size={15} />}
              onClick={() => UI.openSettings()}
            >
              完整设置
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
        <div className="mb-4">
          <AospButtonGroup
            value={tab}
            onChange={(v) => UI.setTab(v)}
            options={[
              { value: 'assemble', label: '航律框编排', icon: <Layers size={15} /> },
              { value: 'shop', label: `补给站 (${game.crystals || 0} 星尘)`, icon: <ShoppingBag size={15} /> },
              { value: 'theme', label: '主题快调', icon: <Palette size={15} /> },
            ]}
          />
        </div>

        {tab === 'assemble' && curFrame && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Frames list */}
            <div className="lg:col-span-6 flex flex-col gap-2.5">
              {frames.map((f: any) => {
                const c = f.cache;
                const isActiveFrame = sel.frame === f.id;
                const slotBtn = (slotKey: 'c' | 'e' | 'n', label: string, tierCol?: string, tierText?: string) => {
                  const isSelSlot = isActiveFrame && sel.slot === slotKey;
                  return (
                    <button
                      type="button"
                      onClick={() => UI.setSlot(f.id, slotKey)}
                      className="aosp-ripple inline-flex items-center gap-1 px-2.5 py-1 text-[13px] font-medium cursor-pointer transition-all"
                      style={{
                        borderRadius: 'calc(10px * var(--m3e-shape-scale, 1))',
                        backgroundColor: isSelSlot
                          ? 'var(--md-sys-color-primary)'
                          : 'var(--md-sys-color-surface-container-highest)',
                        color: isSelSlot
                          ? 'var(--m3e-on-filled, var(--md-sys-color-on-primary))'
                          : 'var(--md-sys-color-on-surface)',
                        border: isSelSlot
                          ? '1.5px solid var(--md-sys-color-primary)'
                          : '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 55%, transparent)',
                      }}
                    >
                      <span>{label}</span>
                      {tierText && !isSelSlot && (
                        <span className="text-[11px]" style={{ color: tierCol }}>
                          ·{tierText}
                        </span>
                      )}
                    </button>
                  );
                };

                const pc = Data.byUid(inv, f.c);
                const pe = Data.byUid(inv, f.e);
                return (
                  <AospCard
                    key={f.id}
                    variant={isActiveFrame ? 'tonal' : 'filled'}
                    selected={isActiveFrame}
                    className="p-3.5"
                  >
                    <div className="flex items-center justify-between text-[12px] mb-2">
                      <span className="font-semibold" style={{ color: 'var(--md-sys-color-primary)' }}>
                        航律框 #{f.id + 1}
                      </span>
                      <span
                        className="font-mono-code text-[11px]"
                        style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                      >
                        clock {f.clock.toFixed(1)} · tally {f.tally}
                        {f.lock?.segLeft ? ` · 释放 ${f.lock.segLeft}` : ''}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[13px] leading-relaxed">
                      <span>当</span>
                      {slotBtn('c', Data.label(pc), pc ? Data.tierColor(pc) : undefined, pc ? Data.tierName(pc) : undefined)}
                      <span>时，触发</span>
                      {slotBtn('e', Data.label(pe), pe ? Data.tierColor(pe) : undefined, pe ? Data.tierName(pe) : undefined)}
                      {slotBtn('n', c && c.ready ? String(c.segments) : '—')}
                      <span>次。</span>
                    </div>

                    {c && c.ready ? (
                      <div
                        className="mt-2.5 pt-2 text-[11px] font-mono-code flex flex-wrap gap-x-3 gap-y-1"
                        style={{
                          color: 'var(--md-sys-color-on-surface-variant)',
                          borderTop:
                            '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 35%, transparent)',
                        }}
                      >
                        <span>
                          阈值 <b style={{ color: 'var(--md-sys-color-on-surface)' }}>{c.threshold}{c.cond.kind === 'clock' ? '秒' : '次'}</b>
                        </span>
                        <span>
                          强度 <b style={{ color: 'var(--md-sys-color-on-surface)' }}>{c.effect.ratio ? `${(c.power * 100).toFixed(0)}%` : c.power.toFixed(1)}</b>
                        </span>
                        <span>
                          共鸣 <b style={{ color: 'var(--md-sys-color-tertiary)' }}>×{c.amp.toFixed(2)}</b>
                        </span>
                        <span>已触发 {f.fires} 次</span>
                      </div>
                    ) : (
                      <div
                        className="mt-2 text-[11px]"
                        style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                      >
                        空槽位：点击上方占位词以装配部件
                      </div>
                    )}
                  </AospCard>
                );
              })}
            </div>

            {/* Part Picker */}
            <div className="lg:col-span-6 flex flex-col gap-3">
              <AospCard variant="outlined" className="p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div>
                    <div className="text-[14px] font-semibold">
                      框 #{curFrame.id + 1} · 更换「
                      {({ c: '触发条件', e: '战斗效果', n: '触发次数' } as Record<string, string>)[sel.slot]}
                      」
                    </div>
                    <div
                      className="text-[11px] mt-0.5"
                      style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                    >
                      点击句子任意槽位可切换 · 选中已装备部件直接两框互换
                    </div>
                  </div>
                  <span
                    className="font-mono-code text-[11px]"
                    style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                  >
                    库存 {inv.parts.length}/{CFG.INV_LIMIT}
                  </span>
                </div>

                <div className="mb-3">
                  <AospButtonGroup
                    size="sm"
                    value={sel.slot}
                    onChange={(v) => UI.setSlot(curFrame.id, v)}
                    options={[
                      { value: 'c', label: '条件' },
                      { value: 'e', label: '效果' },
                      { value: 'n', label: '次数' },
                    ]}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto aosp-scroll pr-0.5">
                  {filteredParts.map((p: any) => {
                    const owner = Data.ownerText(frames, p.uid);
                    const owned = owner !== '库存';
                    const isHere = curFrame[sel.slot] === p.uid;
                    return (
                      <button
                        key={p.uid}
                        type="button"
                        disabled={isHere}
                        onClick={() => UI.equipPart(p.uid)}
                        className="aosp-ripple text-left p-2.5 cursor-pointer disabled:opacity-55 disabled:cursor-default transition-all"
                        style={{
                          borderRadius: 'calc(12px * var(--m3e-shape-scale, 1))',
                          backgroundColor: isHere
                            ? 'var(--md-sys-color-primary-container)'
                            : 'var(--md-sys-color-surface-container-high)',
                          border: isHere
                            ? '1.5px solid var(--md-sys-color-primary)'
                            : '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 50%, transparent)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold" style={{ color: Data.tierColor(p) }}>
                            {Data.label(p)}
                          </span>
                          <span className="font-mono-code text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                            {Data.tierName(p)} · q{CFG.tier(p.tier).q.toFixed(2)}
                          </span>
                        </div>
                        <div
                          className="text-[11px] mt-1 line-clamp-1"
                          style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                        >
                          {isHere ? '当前槽位已装配' : owned ? `已装于 ${owner} · 点击互换` : `库存 · ${Data.desc(p)}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </AospCard>
            </div>
          </div>
        )}

        {tab === 'shop' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3 text-[13px]">
                <span>
                  持有星尘{' '}
                  <b className="font-mono-code" style={{ color: 'var(--md-sys-color-tertiary)' }}>
                    {game.crystals || 0}
                  </b>
                </span>
                <span style={{ color: 'var(--md-sys-color-outline)' }}>·</span>
                <span style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                  已刷新 {game.refreshCount || 0} 次 (×{(1 + CFG.BALANCE.refreshRate * (game.refreshCount || 0)).toFixed(2)})
                </span>
              </div>
              <AospButton
                variant="tonal"
                size="sm"
                icon={<RefreshCw size={14} />}
                onClick={() => UI.refreshShop()}
              >
                刷新 ({game.refreshPrice ? game.refreshPrice() : 8} 星尘)
              </AospButton>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(game.shop || []).map((it: any, idx: number) => {
                const afford = (game.crystals || 0) >= it.price;
                return (
                  <AospCard key={idx} variant="filled" className="p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <div
                        className="text-[11px] font-mono-code"
                        style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                      >
                        {it.kindLabel}
                      </div>
                      <div className="text-[15px] font-semibold mt-0.5" style={{ color: it.color }}>
                        {it.label}
                      </div>
                      <div
                        className="text-[12px] mt-1 leading-relaxed"
                        style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                      >
                        {it.desc}
                      </div>
                    </div>
                    <AospButton
                      variant={afford ? 'filled' : 'outlined'}
                      size="sm"
                      disabled={!afford}
                      onClick={() => UI.buyItem(idx)}
                      className="w-full"
                    >
                      {it.price} 星尘购买
                    </AospButton>
                  </AospCard>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'theme' && Theme && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <AospCard variant="filled" className="p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="text-[14px] font-semibold">Material You 种子与四象限预览</div>
                <span className="font-mono-code text-[12px]" style={{ color: 'var(--md-sys-color-primary)' }}>
                  {theme.seedHex}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {seedEntries.map(([key, meta]: [string, any]) => {
                  const hex = meta.hex || (key === 'custom' && theme.customHex) || theme.seedHex;
                  const pv = Theme.preview(hex, theme.style, theme.dark);
                  const cols: [string, string, string, string] = pv
                    ? pv.active
                    : [theme.seedHex, theme.seedHex, '#667788', '#334455'];
                  return (
                    <AospColorOptionTile
                      key={key}
                      colors={cols}
                      label={meta.label}
                      selected={theme.seed === key}
                      size={44}
                      onClick={() => Theme.set({ seed: key }, true)}
                    />
                  );
                })}
              </div>
              <div>
                <div className="text-[12px] mb-1" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                  HCT 色相旋转 ({Math.round(theme.hueShift)}°)
                </div>
                <AospSlider
                  value={Math.round(theme.hueShift)}
                  min={0}
                  max={359}
                  step={1}
                  formatValue={(v) => `${v}°`}
                  onChange={(v) => Theme.setHueShift(v)}
                />
              </div>
            </AospCard>

            <AospCard variant="filled" className="p-4 flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-3">
                <div className="text-[14px] font-semibold">配色算法与系统开关</div>
                <AospButtonGroup
                  size="sm"
                  value={theme.style}
                  onChange={(v) => Theme.set({ style: v }, true)}
                  options={stylesList.map((k) => ({
                    value: k,
                    label: Theme.STYLE_SHORT[k] || k,
                  }))}
                />
                <div className="flex items-center justify-between py-1">
                  <span className="text-[13px]">深色表面 (Tone 6 / 98)</span>
                  <AospSwitch
                    checked={theme.dark}
                    onChange={(v) => Theme.set({ dark: v, followSystem: false }, true)}
                  />
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-[13px]">Monochrome 单色主题</span>
                  <AospSwitch
                    checked={theme.monochrome}
                    onChange={(v) => Theme.set({ monochrome: v }, true)}
                  />
                </div>
              </div>
              <AospButton
                variant="tonal"
                size="sm"
                icon={<SlidersHorizontal size={15} />}
                onClick={() => UI.openSettings()}
              >
                打开壁纸取色 / 动效缩放 / 存档导入导出
              </AospButton>
            </AospCard>
          </div>
        )}
      </AospDialog>
    );
  }

  /* ---------------- REWARD PICKER MODAL ---------------- */
  if (modal === 'reward') {
    return (
      <AospDialog
        open
        maxWidth={780}
        closeOnScrim={false}
        showCloseButton={false}
        icon={<A16OrbitEmblem size={24} />}
        title="遗物匣开启 · 三选一"
        subtitle={`${game.rewardReason || '阶段奖励'} · 任何奖励永不作废`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-1">
          {(game.rewardOptions || []).map((o: any, idx: number) => (
            <AospCard key={idx} variant="tonal" className="p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono-code" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                  <Sparkles size={13} style={{ color: o.color || 'var(--md-sys-color-primary)' }} />
                  {o.kindLabel}
                </div>
                <div className="text-[17px] font-semibold mt-1" style={{ color: o.color }}>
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
                variant="filled"
                size="md"
                className="w-full"
                onClick={() => UI.pickReward(idx)}
              >
                领取
              </AospButton>
            </AospCard>
          ))}
        </div>
      </AospDialog>
    );
  }

  /* ---------------- GAME OVER MODAL ---------------- */
  if (modal === 'over') {
    const score = CFG.score(game.time || 0, game.kills || 0, game.bossDown || 0);
    return (
      <AospDialog
        open
        maxWidth={560}
        closeOnScrim={false}
        showCloseButton={false}
      >
        <div className="flex flex-col items-center text-center py-2">
          <A17PatchEmblem size={84} animate={false} className="mb-2" />
          <div
            className="text-[11px] font-mono-code tracking-[0.16em]"
            style={{ color: 'var(--md-sys-color-tertiary)' }}
          >
            {newBest ? 'NEW PERSONAL RECORD' : 'ORBITAL LOG CLOSED'}
          </div>
          <h1 className="font-display text-[34px] font-bold mt-1 font-mono-code">
            总分 {score}
          </h1>
          <p className="text-[13px] mt-1" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
            {newBest ? '新的本地最高航志纪录已写入' : `本地最佳纪录：${game.best || 0}`}
          </p>

          <div className="grid grid-cols-3 gap-2.5 w-full mt-4">
            <AospCard variant="filled" className="p-3">
              <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                生存时长
              </div>
              <div className="font-mono-code text-[16px] font-semibold mt-0.5">
                {UI.fmt(game.time || 0)}
              </div>
            </AospCard>
            <AospCard variant="filled" className="p-3">
              <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                击坠敌人
              </div>
              <div className="font-mono-code text-[16px] font-semibold mt-0.5">
                {game.kills || 0}
              </div>
            </AospCard>
            <AospCard variant="filled" className="p-3">
              <div className="text-[11px]" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                星核伏诛
              </div>
              <div className="font-mono-code text-[16px] font-semibold mt-0.5">
                {game.bossDown || 0}
              </div>
            </AospCard>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
            <AospButton
              variant="filled"
              size="lg"
              icon={<RotateCcw size={16} />}
              onClick={() => UI.start()}
            >
              再来一局
            </AospButton>
            <AospButton
              variant="outlined"
              size="lg"
              icon={<SlidersHorizontal size={16} />}
              onClick={() => UI.openSettings()}
            >
              个性化设置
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
