/* game.js —— 主状态机：单一 time 轴派生、无尽/闯关双模式、多块语法商店与槽位扩容、主动道具、悬赏、直接结算。 */
(function () {
  const FW = (window.FW = window.FW || {});
  const { CFG, RNG, Audio, Data, World, Ent, Effects, UI, Meta } = FW;

  const G = {
    time: 0, started: false, over: false, victory: false, paused: true, modal: 'start',
    mode: 'endless', stageId: null, stageTargetTime: 0, stageMod: null, stageBossSpawned: false,
    best: 0, newBest: false, earnedEmblems: 0,
    rng: RNG.make(1),
    player: FW.Ent.makePlayer(), inv: null, frames: [], maxFrames: CFG.MAX_FRAMES,
    enemies: [], bullets: [], ebullets: [], drops: [], mines: [], zones: [],
    particles: [], floats: [], rings: [], chains: [],
    crystals: 0, kills: 0, bossDown: 0, bossK: 0, bossAlive: 0, reactions: 0,
    nextBossAt: CFG.BOSS_INTERVAL, bossQueue: [], rewardKills: 0, rewardPending: [],
    spawnAcc: 0, nearAcc: 0, saveAcc: 0,
    shake: 0, flash: 0,
    shop: [], refreshCount: 0,
    items: [],
    bountiesClaimed: {},
    rewardOptions: [], rewardReason: '', lastConversion: '',
    view: { w: 800, h: 600, cam: { x:0, y:0 } },
    cam: { x:0, y:0 },
    ctx: null, canvas: null, lastTs: 0, dpr: 1,
    lastRuleLog: -9,
  };
  FW.Game = G;

  /* ---------------- 存档 ---------------- */
  function readBest() {
    try { return parseInt(localStorage.getItem(CFG.BEST_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  }
  function writeBest(v) { try { localStorage.setItem(CFG.BEST_KEY, String(v)); } catch (e) {} }
  G.hasSave = function () { try { return !!localStorage.getItem(CFG.SAVE_KEY); } catch (e) { return false; } };
  function clearSave() {
    if (FW.saveWriteLock && FW.saveWriteLock.active) return;
    try { localStorage.removeItem(CFG.SAVE_KEY); } catch (e) {}
  }

  G.save = function () {
    if (!G.started || G.over) return;
    const p = G.player;
    const snap = {
      v: 2, time: G.time, rngState: G.rng.state,
      mode: G.mode, stageId: G.stageId, stageTargetTime: G.stageTargetTime,
      stageBossSpawned: G.stageBossSpawned,
      maxFrames: G.maxFrames || CFG.MAX_FRAMES,
      kills: G.kills, bossDown: G.bossDown, bossK: G.bossK, reactions: G.reactions,
      nextBossAt: G.nextBossAt, bossQueue: G.bossQueue.slice(), rewardKills: G.rewardKills,
      crystals: G.crystals, refreshCount: G.refreshCount,
      spawnAcc: G.spawnAcc, nearAcc: G.nearAcc,
      bountiesClaimed: { ...G.bountiesClaimed },
      items: (G.items || []).map(it => ({ id: it.def.id, cd: it.cd })),
      player: {
        x:p.x, y:p.y, hp:p.hp, hpMax:p.hpMax, shield:p.shield, speed:p.speed,
        fireInterval:p.fireInterval, bulletDmg:p.bulletDmg, dashCd:p.dashCd,
        chargeBonus:p.chargeBonus || 0, pickupBonus:p.pickupBonus || 0,
        aimX:p.aimX, aimY:p.aimY, statLv:Object.assign({}, p.statLv),
        pct: Object.assign({}, p.pct || {}),
      },
      inv: Data.serialize(G.frames, G.inv),
      shop: G.shop.map(s => ({
        kind:s.kind, kindLabel:s.kindLabel, label:s.label, desc:s.desc, price:s.price,
        color:s.color, delta:s.delta, statKey:s.statKey, itemId:s.itemId,
        badge:s.badge, styleTag:s.styleTag, pctKey:s.pctKey, pctDelta:s.pctDelta,
        pctItems:s.pctItems, contract:s.contract,
        part:s.part, packParts:s.packParts, sold:!!s.sold,
      })),
    };
    if (FW.saveWriteLock && FW.saveWriteLock.active) return;
    try { localStorage.setItem(CFG.SAVE_KEY, JSON.stringify(snap)); } catch (e) {}
  };

  function computeStageMod(mode, stageId) {
    if (mode !== 'campaign' || !stageId) return null;
    const st = CFG.stageDef(stageId);
    if (!st) return null;
    return {
      spawnMul: st.spawnMul || 1,
      bossHpMul: st.bossHpMul || 1,
      reactMul: stageId === 'stage_2' ? 1.25 : 1,
      frostVoltBoost: stageId === 'stage_3',
      enemySpdMul: stageId === 'stage_3' ? 1.10 : 1,
      enemyHpMul: stageId === 'stage_4' ? 1.18 : 1,
      bossInterval: stageId === 'stage_5' ? 55 : Math.max(45, Math.round(st.duration * 0.72)),
    };
  }

  G.resumeSave = function () {
    let s;
    try { s = JSON.parse(localStorage.getItem(CFG.SAVE_KEY) || 'null'); } catch (e) { s = null; }
    if (!s || (s.v !== 1 && s.v !== 2)) { G.newGame(); return; }
    resetLists();
    G.rng = RNG.make(1); G.rng.state = s.rngState || 1;
    G.time = s.time || 0;
    G.mode = s.mode || 'endless';
    G.stageId = s.stageId || null;
    G.stageTargetTime = s.stageTargetTime || 0;
    G.stageBossSpawned = !!s.stageBossSpawned;
    G.stageMod = computeStageMod(G.mode, G.stageId);
    G.kills = s.kills || 0; G.bossDown = s.bossDown || 0; G.bossK = s.bossK || 0;
    G.reactions = s.reactions || 0;
    G.nextBossAt = s.nextBossAt || CFG.BOSS_INTERVAL;
    G.bossQueue = (s.bossQueue || []).slice(); G.rewardKills = s.rewardKills || 0;
    G.crystals = s.crystals || 0; G.refreshCount = s.refreshCount || 0;
    G.spawnAcc = s.spawnAcc || 0; G.nearAcc = s.nearAcc || 0;
    G.bountiesClaimed = s.bountiesClaimed || {};
    const d = Data.deserialize(s.inv);
    G.inv = d.inv; G.frames = d.frames;
    G.maxFrames = Math.max(CFG.MAX_FRAMES, s.maxFrames || G.frames.length || CFG.MAX_FRAMES);
    G.player = Ent.makePlayer();
    const savedPlayer = s.player || {};
    Object.assign(G.player, savedPlayer);
    G.player.statLv = Object.assign({ hp:0, speed:0, dmg:0, rate:0, charge:0, pickup:0 }, savedPlayer.statLv || {});
    G.player.pct = Object.assign(Ent.makePlayer().pct, savedPlayer.pct || {});
    G.player.chargeBonus = savedPlayer.chargeBonus || 0;
    G.player.pickupBonus = savedPlayer.pickupBonus || 0;
    G.items = (s.items || []).map(it => {
      const def = CFG.itemDef(it.id);
      return def ? { def, cd: it.cd || 0 } : null;
    }).filter(Boolean);
    if (!G.items.length) seedStarterItems();
    G.shop = (s.shop || []).filter(x => !x.sold);
    if (!G.shop.length) buildShop();
    G.bossAlive = 0; G.rewardPending.length = 0;
    G.lastConversion = ''; G.over = false; G.victory = false; G.newBest = false; G.earnedEmblems = 0;
    G.started = true; G.modal = null; G.paused = false;
    G.cam.x = G.player.x; G.cam.y = G.player.y;
    UI.reset(); UI.renderOverlay(G); UI.hud(G, true);
    UI.pushLog('续玩成功 · 时间 ' + UI.fmt(G.time) + '，航段状态原样恢复', 'ok');
    Audio.unlock();
  };

  function resetLists() {
    for (const k of ['enemies','bullets','ebullets','drops','mines','zones','particles','floats','rings','chains'])
      G[k] = [];
    G.shake = 0; G.flash = 0; G.saveAcc = 0;
  }

  function seedStarterItems() {
    G.items = [];
    const cap = Meta ? Meta.itemSlotCap() : 1;
    for (let i = 0; i < cap; i++) {
      const def = CFG.ITEMS[i % CFG.ITEMS.length];
      G.items.push({ def, cd: 0 });
    }
  }

  G.newGame = function (opt) {
    opt = opt || {};
    resetLists();
    G.rng = RNG.make((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) | 0);
    G.mode = opt.mode === 'campaign' ? 'campaign' : 'endless';
    G.stageId = G.mode === 'campaign' ? (opt.stageId || CFG.STAGES[0].id) : null;
    const st = G.stageId ? CFG.stageDef(G.stageId) : null;
    G.stageTargetTime = st ? st.duration : 0;
    G.stageBossSpawned = false;
    G.stageMod = computeStageMod(G.mode, G.stageId);

    G.time = 0; G.kills = 0; G.bossDown = 0; G.bossK = 0; G.bossAlive = 0; G.reactions = 0;
    G.nextBossAt = (G.stageMod && G.stageMod.bossInterval) ? G.stageMod.bossInterval : CFG.BOSS_INTERVAL;
    G.bossQueue = []; G.rewardKills = 0; G.rewardPending = [];
    G.crystals = CFG.BALANCE.startCrystals + (Meta ? Meta.crystalBonus() : 0);
    G.refreshCount = 0; G.spawnAcc = 0; G.nearAcc = 0; G.saveAcc = 0;
    G.bountiesClaimed = {};
    G.lastConversion = ''; G.newBest = false; G.over = false; G.victory = false; G.earnedEmblems = 0;

    G.maxFrames = CFG.MAX_FRAMES;
    G.inv = Data.newInventory(G.rng, 0);
    G.frames = Data.newFrames(G.inv);
    G.player = Ent.makePlayer();
    if (Meta) {
      G.player.hpMax += Meta.hullHpBonus();
      G.player.hp = G.player.hpMax;
      G.player.shield = Meta.hullShieldBonus();
    }
    seedStarterItems();
    G.cam.x = 0; G.cam.y = 0;
    buildShop();
    G.started = true; G.modal = null; G.paused = false;
    UI.reset(); UI.renderOverlay(G); UI.hud(G, true);
    UI.pushLog(st ? `开启星章「${st.title}」 · 目标 ${UI.fmt(st.duration)} 并讨伐星核` : '驶入无限星域 · 按 E 自由组合多块语法', 'ok');
    Audio.unlock();
    G.save();
  };

  /* ---------------- 随身主动道具 ---------------- */
  G.useItem = function (idx) {
    if (!G.started || G.over || G.modal) return false;
    const it = G.items && G.items[idx];
    if (!it || it.cd > 0) return false;
    const p = G.player, d = it.def;
    it.cd = d.cd;
    Audio.play('rule');

    switch (d.id) {
      case 'frost_box': {
        Ent.ring(gameOrG(), p.x, p.y, { r0:12, r1:240, life:0.55, color:d.color, width:3 });
        for (const e of G.enemies) {
          if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 240 * 240) {
            e.slow = Math.max(e.slow || 0, 3.2);
            e.stunT = Math.max(e.stunT || 0, 1.4);
            Ent.damageEnemy(G, e, 24, { color: d.color, element: 'frost' });
          }
        }
        break;
      }
      case 'volt_talisman': {
        let hit = 0;
        for (const e of G.enemies) {
          if (e.dead) continue;
          if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 340 * 340) {
            G.chains.push({ x1:p.x, y1:p.y, x2:e.x, y2:e.y, life:0.35, max:0.35, color: d.color });
            Ent.damageEnemy(G, e, 36, { color: d.color, element: 'volt' });
            if (++hit >= 6) break;
          }
        }
        break;
      }
      case 'clock_calibrator': {
        for (const f of G.frames) {
          if (f.cache && f.cache.ready) Effects.fire(G, f);
        }
        UI.toast('太初校准 · 全部航律框同步齐发！', 'ok');
        break;
      }
      case 'aegis_orb': {
        Ent.grantShield(G, 32);
        p.iframe = Math.max(p.iframe, 1.2);
        Ent.ring(G, p.x, p.y, { r0:10, r1:150, life:0.45, color: d.color, width:3 });
        for (const e of G.enemies) {
          const dx = e.x - p.x, dy = e.y - p.y, dist = Math.hypot(dx, dy) || 1;
          if (dist < 150) { e.knockX += (dx / dist) * 180; e.knockY += (dy / dist) * 180; }
        }
        break;
      }
      case 'ember_flask': {
        Ent.ring(G, p.x, p.y, { r0:10, r1:170, life:0.45, color: d.color, width:2.5 });
        for (const e of G.enemies) {
          if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 170 * 170) {
            Ent.damageEnemy(G, e, 34, { color: d.color, element: 'ember' });
          }
        }
        for (const dr of G.drops) {
          const dx = p.x - dr.x, dy = p.y - dr.y, dist = Math.hypot(dx, dy) || 1;
          if (dist < 560) { dr.x += (dx / dist) * (dist * 0.88); dr.y += (dy / dist) * (dist * 0.88); }
        }
        break;
      }
      case 'tide_mirror': {
        Ent.ring(G, p.x, p.y, { r0:280, r1:24, life:0.50, color:d.color, width:3 });
        for (const e of G.enemies) {
          const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy) || 1;
          if (dist < 300) {
            e.x += (dx / dist) * Math.min(dist * 0.45, 70);
            e.y += (dy / dist) * Math.min(dist * 0.45, 70);
            e.slow = Math.max(e.slow || 0, 2.2);
            Ent.damageEnemy(G, e, 18, { color: d.color, element: 'tide' });
          }
        }
        p.hp = Math.min(p.hpMax, p.hp + 18);
        Ent.grantShield(G, 16);
        break;
      }
      case 'astral_prism': {
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          Ent.bullet(G, p.x, p.y, Math.cos(ang), Math.sin(ang),
            CFG.PLAYER.bulletSpeed * 1.35, 32,
            { pierce: 4, r: 5.5, color: d.color, rule: true, element: 'astral', originX: p.x, originY: p.y });
        }
        p.dashCd = 0;
        UI.toast('太曜棱镜齐射 · 跃迁冷却重置！', 'ok');
        break;
      }
      case 'reaction_core': {
        Ent.ring(G, p.x, p.y, { r0:14, r1:340, life:0.55, color:d.color, width:3 });
        let triggered = 0;
        for (const e of G.enemies) {
          if (e.dead) continue;
          if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 340 * 340) {
            const catalyst = e.elem ? (e.elem === 'astral' ? 'ember' : 'astral') : 'ember';
            e.reactCd = 0;
            Ent.damageEnemy(G, e, 28, { color: d.color, element: catalyst });
            triggered++;
          }
        }
        UI.toast(`五行触媒爆发 · 引动 ${triggered} 个共鸣节点`, 'ok');
        break;
      }
      default: break;
    }
    Effects.emit(G, 'item', { item: d });
    UI.pushLog('启用战术道具「' + d.name + '」', 'rule');
    UI.hud(G, true);
    return true;
  };
  function gameOrG() { return G; }

  /* ---------------- 本局悬赏检测 ---------------- */
  G.checkBountyReady = function (id) {
    if (id === 'rb_combo') return G.frames.some(f => Data.usedSlots(f) >= 4);
    if (id === 'rb_react6') return (G.reactions || 0) >= 6;
    if (id === 'rb_time60') return G.time >= 60;
    if (id === 'rb_boss1') return G.bossDown >= 1;
    return false;
  };

  G.claimBounty = function (id) {
    if (!G.started || G.bountiesClaimed[id]) return false;
    if (!G.checkBountyReady(id)) return false;
    const b = Meta && Meta.RUN_BOUNTIES.find(x => x.id === id);
    if (!b) return false;
    G.bountiesClaimed[id] = true;
    G.crystals += b.crystals;
    if (Meta) { Meta.state.emblems += b.emblems; Meta.save(); }
    Audio.play('reward');
    UI.toast(`悬赏完成「${b.title}」：+${b.crystals} 星尘 / +${b.emblems} 星徽`, 'ok');
    UI.hud(G, true);
    return true;
  };

  /* ---------------- 模态与暂停 ---------------- */
  G.openModal = function (name) {
    if (G.over && name !== 'over' && name !== 'settings') return;
    if (G.modal === name && name !== 'start') { G.closeModal(); return; }
    G.modal = name; G.paused = true;
    Audio.play('ui'); UI.renderOverlay(G); UI.hud(G, true);
  };
  G.closeModal = function () {
    if (!G.started) G.modal = 'start';
    else if (G.over) G.modal = 'over';
    else G.modal = null;
    G.paused = !G.started || G.over || !!G.modal;
    UI.renderOverlay(G);
    if (G.rewardPending.length && !G.over && !G.modal) {
      const r = G.rewardPending.shift();
      G.offerReward(r);
    }
  };

  /* ---------------- 日志 ---------------- */
  G.addLog = (text, cls) => UI.pushLog(text, cls);
  G.toast = (text, cls) => UI.toast(text, cls);
  G.ruleLog = function (f, seg) {
    if (G.time - G.lastRuleLog < 1.4) return;
    G.lastRuleLog = G.time;
    UI.pushLog('框#' + (f.id+1) + ' → ' + f.cache.effect.label + ' ×' + seg + ' 段释放', 'rule');
  };

  /* ---------------- 商店 ---------------- */
  G.refreshPrice = () => CFG.BALANCE.refreshBase + CFG.BALANCE.refreshStep * G.refreshCount;

  function buildShop() {
    const t = G.time, r = G.refreshCount;
    const items = [];
    const B = CFG.BALANCE;
    const elemList = Object.keys(CFG.ELEMENTS);
    const maxF = G.maxFrames || CFG.MAX_FRAMES;

    // 5 rich part cards: guarantee 1 Poetic Verse + 1 Idiom/Branch + 3 varied parts
    const versePart = Data.randomPart(G.rng, t, { kind: 'effect', isVerse: true });
    const idiomOrBranch = G.rng.next() < 0.72
      ? Data.randomPart(G.rng, t, { kind: 'mod', isIdiom: true })
      : Data.randomPart(G.rng, t, { kind: 'branch' });
    const partCards = [versePart, idiomOrBranch];
    while (partCards.length < B.shopPartCount) {
      partCards.push(Data.randomPart(G.rng, t));
    }
    for (const p of partCards) {
      const el = Data.elementOfPart(p);
      items.push({
        kind:'part', part:p, styleTag:'part',
        badge: Data.tierName(p),
        kindLabel: (p.kind === 'effect' && CFG.effect(p.id)?.isVerse ? '五言诗律' : p.kind === 'mod' && CFG.mod(p.id)?.isIdiom ? '四字成语' : '部件') + ' · ' + Data.kindLabel(p.kind),
        label: Data.tierName(p) + '·' + Data.label(p) + (el ? ' [' + el.name + ']' : ''),
        desc: Data.desc(p) + ' — ' + Data.attrNote(p),
        price: CFG.shopPrice('part', p.tier, t, r), color: el ? el.color : Data.tierColor(p),
      });
    }

    // Percentage Enhancement Card (Single stat high-impact %)
    const pctSpec = G.rng.pick(CFG.PCT_UPGRADES);
    items.push({
      kind:'pct_boost', styleTag:'pct',
      pctKey: pctSpec.key, pctDelta: pctSpec.delta, badge: pctSpec.badge,
      kindLabel: `百分比谐振 · ${pctSpec.sub}`,
      label: `${pctSpec.name} (${pctSpec.badge})`,
      desc: pctSpec.desc,
      price: CFG.shopPrice('pctBoost', 1, t, r),
      color: pctSpec.color,
    });

    // Dual-Percentage Overclock Pack
    const dualSpec = G.rng.pick(CFG.PCT_DUAL_PACKS);
    items.push({
      kind:'pct_dual', styleTag:'pct_dual',
      pctItems: dualSpec.items, badge: dualSpec.badge,
      kindLabel: '双维百分比超频',
      label: dualSpec.name,
      desc: dualSpec.desc,
      price: CFG.shopPrice('pctDual', 1, t, r),
      color: dualSpec.color,
    });

    // Element Synergy Dual Pack card
    const synElemId = G.rng.pick(elemList);
    const synElem = CFG.element(synElemId);
    const synTier = RNG.clamp(RNG.pickWeighted(CFG.dropWeights(t), G.rng), 1, CFG.MAX_TIER);
    const synMod = Data.randomPart(G.rng, t, { kind: 'mod', element: synElemId, tier: synTier });
    const synEff = Data.randomPart(G.rng, t, { kind: 'effect', element: synElemId, tier: synTier });
    items.push({
      kind:'pack_synergy', packParts:[synMod, synEff], styleTag:'synergy',
      badge: `${synElem.glyph}×2`,
      kindLabel:'元素流派双卡组',
      label: `${synElem.label}共鸣套组 (${Data.label(synMod)}+${Data.label(synEff)})`,
      desc: `一次性收入「${Data.tierName(synMod)}·${Data.label(synMod)}」与「${Data.tierName(synEff)}·${Data.label(synEff)}」，立即成型的单元素反应核心。`,
      price: Math.round(CFG.shopPrice('part', synTier, t, r) * 1.65),
      color: synElem.color,
    });

    // Forge Tier-Up Card
    items.push({
      kind:'forge_upgrade', styleTag:'arch', badge:'+1 阶',
      kindLabel:'律令锻造', label:'在框部件升阶 +1',
      desc:'立即使一条已装备的航律部件品质跃升 +1 阶（最高遗物）；若全满则转化为 ' + B.spill.forge + ' 星尘。',
      price: CFG.shopPrice('stat', 2, t, r), color:'#FFD678',
    });

    const curCap = G.frames[0] ? (G.frames[0].slotCap || B.slotCapBase) : B.slotCapBase;
    items.push({ kind:'slotCap', delta:1, styleTag:'arch', badge:'+1 槽',
      kindLabel:'语法槽扩容', label:'单框块上限 +1',
      desc:'为全部航律框永久增加 +1 规则块槽位（当前 ' + curCap + ' 槽，无硬性上限），可自由叠放更多成语、逻辑分支与副效果。',
      price: CFG.shopPrice('slotCap', 1, t, r), color:'#7FE3F5' });

    // Concurrent Running Frame Expansion Card (frame_cap) OR new active frame
    if (G.rng.next() < 0.58 || G.frames.length >= maxF) {
      items.push({
        kind:'frame_cap', delta:1, styleTag:'arch', badge:'+1 并行',
        kindLabel:'并轨架构扩容', label:'同时运行规则上限 +1',
        desc:`将同时运转的航律框上限自 ${maxF} 拓至 ${maxF + 1}，并立即激活 1 条新并行规则框（理论无硬上限）！`,
        price: CFG.shopPrice('frameCap', 1, t, r), color:'#C1A5F2',
      });
    } else {
      items.push({ kind:'frame', styleTag:'arch', badge:'+1 框',
        kindLabel:'航律框', label:'新增一条规则',
        desc:`多一个同时运转的框（当前 ${G.frames.length}/${maxF}）；已满自动转化为遗物部件。`,
        price: CFG.shopPrice('frame', B.shopFrameTier, t, r), color:'#c1a5f2' });
    }

    // Mystery Relic Crate
    items.push({
      kind:'relic_crate', styleTag:'mystery', badge:'随机组合',
      kindLabel:'先驱秘匣', label:'未封缄的星墟盲盒',
      desc:'立即开启并开出随机高阶诗律/成语、百分比增幅及额外星尘补给的惊喜组合。',
      price: CFG.shopPrice('crate', 1, t, r), color:'#FFD678',
    });

    items.push({ kind:'heal', styleTag:'supply', badge:`+${B.shopHeal}`,
      kindLabel:'补给', label:'回响药剂',
      desc:'恢复 ' + B.shopHeal + ' 生命并附加 ' + B.shopShield + ' 护盾；已满则转星尘。',
      price: CFG.shopPrice('heal', 0, t, r), color:'#8ce0a8' });

    const keys = ['hp','speed','dmg','rate','charge','pickup'];
    const key = G.rng.pick(keys);
    items.push({ kind:'stat', statKey:key, styleTag:'supply', badge:'铭刻',
      kindLabel:'属性铭刻', label: statLabel(key),
      desc:'永久提升角色本局基础属性（最多 ' + B.statMaxLv + ' 级，满级转星尘）。',
      price: CFG.shopPrice('stat', B.shopStatTier, t, r), color:'#f0b47a' });

    const itemDef = G.rng.pick(CFG.ITEMS);
    items.push({ kind:'item', itemId:itemDef.id, styleTag:'tactic', badge:`${itemDef.cd}s`,
      kindLabel:'战术道具', label:itemDef.name,
      desc:itemDef.desc, price: CFG.shopPrice('item', 0, t, r), color:itemDef.color });
    G.shop = items;
  }

  G.refreshShop = function (free) {
    if (!free) {
      const c = G.refreshPrice();
      if (G.crystals < c) { UI.toast('星尘不足，无法刷新'); return; }
      G.crystals -= c; G.refreshCount++;
      Audio.play('ui');
    }
    buildShop();
    UI.pushLog('商店刷新 · 第 ' + G.refreshCount + ' 次', 'shop');
  };

  function statLabel(k) {
    const B = CFG.BALANCE;
    return ({
      hp:'生命上限 +' + B.statHp,
      speed:'移动速度 +' + B.statSpeed,
      dmg:'光子束伤害 +' + B.statDmg,
      rate:'射击间隔 -' + B.statRate + 's',
      charge:'规则充能速率 +' + Math.round(B.statCharge * 100) + '%',
      pickup:'星尘拾取范围 +' + B.statPickup + 'px',
    })[k] || k;
  }

  G.buy = function (i) {
    const it = G.shop[i];
    if (!it || it.sold) return;
    if (G.crystals < it.price) { UI.toast('星尘不足'); return; }
    G.crystals -= it.price;
    it.sold = true;
    grant({
      kind: it.kind, delta: it.delta, part: it.part, packParts: it.packParts,
      statKey: it.statKey, itemId: it.itemId,
      pctKey: it.pctKey, pctDelta: it.pctDelta, pctItems: it.pctItems,
      contract: it.contract, badge: it.badge,
      label: it.label, kindLabel: it.kindLabel, fromShop: it.kind === 'heal',
    }, '购买 ' + it.label);
    G.shop = G.shop.filter(x => !x.sold);
    if (!G.shop.length) buildShop();
    Audio.play('reward');
  };

  /* ---------------- 奖励（三选一卡池 · 高多样性与高百分比占比） ---------------- */
  function rewardPool(reason) {
    const isBoss = reason === 'boss';
    // Slot 1: Architecture / Concurrent Rule Limit / Slot Capacity
    const archPool = isBoss
      ? ['slotCap_and_frame', 'frame_cap', 'slotCap_pack', 'forge_upgrade']
      : ['frame_cap', 'slotCap_and_frame', 'slotCap', 'frame', 'forge_upgrade'];
    const k1 = G.rng.pick(archPool);

    // Slot 2: High-rate Percentage Scaling & Overclock styles
    const pctPool = ['pct_boost', 'pct_boost', 'pct_dual', 'pct_dual', 'overclock_contract'];
    const k2 = G.rng.pick(pctPool);

    // Slot 3: Cultural Verse / Idiom / Synergy / Second Percentage / Relic Crate
    const varietyPool = [
      'verse_card', 'idiom_card', 'pack_synergy',
      'pct_boost', 'pct_dual', 'relic_crate',
      'item', 'heal', 'crystal',
    ];
    let k3 = G.rng.pick(varietyPool);
    if (k3 === k2 && varietyPool.length > 1) {
      k3 = varietyPool[(varietyPool.indexOf(k3) + 1) % varietyPool.length];
    }

    return [makeReward(k1), makeReward(k2), makeReward(k3)];
  }

  function makeReward(kind) {
    const t = G.time;
    const B = CFG.BALANCE;
    const maxF = G.maxFrames || CFG.MAX_FRAMES;
    const curCap = G.frames[0] ? (G.frames[0].slotCap || B.slotCapBase) : B.slotCapBase;

    switch (kind) {
      case 'frame_cap': {
        return {
          kind:'frame_cap', delta:1, styleTag:'arch', badge:`${maxF}→${maxF + 1} 并行`,
          kindLabel:'并轨架构 · 规则并发扩容',
          label:`同时运行规则上限 +1 ＆ 激活新框`,
          color:'#C1A5F2',
          desc:`永久提升可同时运转的航律框上限（${maxF} → ${maxF + 1}，无硬上限），并立即增设一条并行规则框加入协同运转！`,
        };
      }
      case 'slotCap_and_frame': {
        return {
          kind:'slotCap_and_frame', delta:1, styleTag:'arch', badge:'+1槽 & +1并行',
          kindLabel:'双轨构型 · 槽位＆并行',
          label:`全框 +1 槽 ＆ 并行上限 +1`,
          color:'#7FE3F5',
          desc:`所有航律框块容量 +1（${curCap} → ${curCap + 1} 槽），同时并行规则框上限 +1（${maxF} → ${maxF + 1}）并自动开启新框！`,
        };
      }
      case 'slotCap':
      case 'slotCap2': {
        const delta = kind === 'slotCap2' ? 2 : 1;
        return { kind:'slotCap', delta, styleTag:'arch', badge:`+${delta} 槽`,
          kindLabel:'语法扩展', label:'全部航律框槽位 +' + delta, color:'#7FE3F5',
          desc:'拓展单框可同时装配的规则块容量（当前 ' + curCap + ' → ' + (curCap + delta) + ' 槽，理论无上限）！' };
      }
      case 'slotCap_pack': {
        const bonusPart = Data.randomPart(G.rng, t, { kind: G.rng.next() < 0.6 ? 'mod' : 'branch', minTier: 2 });
        return { kind:'slotCap_pack', delta:2, part:bonusPart, styleTag:'arch', badge:'+2 槽 + 词条',
          kindLabel:'星核秘典 · 扩容包',
          label:'全槽 +2 ＆ ' + Data.tierName(bonusPart) + '·' + Data.label(bonusPart), color:'#7FE3F5',
          desc:'全部航律框容量 +2 槽（无上限），同时获赠「' + Data.label(bonusPart) + '」：' + Data.desc(bonusPart) };
      }
      case 'pct_boost': {
        const spec = G.rng.pick(CFG.PCT_UPGRADES);
        return {
          kind:'pct_boost', pctKey: spec.key, pctDelta: spec.delta, styleTag:'pct',
          badge: spec.badge,
          kindLabel: `百分比谐振 · ${spec.sub}`,
          label: spec.name,
          color: spec.color,
          desc: spec.desc,
        };
      }
      case 'pct_dual': {
        const dual = G.rng.pick(CFG.PCT_DUAL_PACKS);
        return {
          kind:'pct_dual', pctItems: dual.items, styleTag:'pct_dual',
          badge: dual.badge,
          kindLabel: '双维百分比超频卡',
          label: dual.name,
          color: dual.color,
          desc: dual.desc,
        };
      }
      case 'overclock_contract': {
        return {
          kind:'overclock_contract', styleTag:'overclock', badge:'+36% / +12%',
          kindLabel: '超频契约 · 激进增益',
          label: '星核逆熵超频',
          color: '#FF9A62',
          desc: '全规则效度暴涨 +36% 且全域暴击率 +12%，代价是本舰当前耐久轻微折损 12 点（最低保留 25 生命）。',
        };
      }
      case 'relic_crate': {
        return {
          kind:'relic_crate', styleTag:'mystery', badge:'随机大礼',
          kindLabel: '先驱秘匣盲盒',
          label: '启封遗落诗律补给匣',
          color: '#FFD678',
          desc: '立即开出 1 枚精良以上五言诗/成语词条 + 1 项随机百分比增幅（+12%~+18%）+ 14 枚星尘晶！',
        };
      }
      case 'pack_synergy': {
        const elemId = G.rng.pick(Object.keys(CFG.ELEMENTS));
        const elem = CFG.element(elemId);
        const tier = RNG.clamp(RNG.pickWeighted(CFG.dropWeights(t), G.rng), 1, CFG.MAX_TIER);
        const modP = Data.randomPart(G.rng, t, { kind: 'mod', element: elemId, tier });
        const effP = Data.randomPart(G.rng, t, { kind: 'effect', element: elemId, tier });
        return {
          kind:'pack_synergy', packParts:[modP, effP], styleTag:'synergy', badge:`${elem.glyph}×2`,
          kindLabel:'元素共鸣双卡',
          label: `${elem.label}双子：${Data.label(modP)} + ${Data.label(effP)}`,
          color: elem.color,
          desc: `一次收入「${Data.tierName(modP)}·${Data.label(modP)}」与「${Data.tierName(effP)}·${Data.label(effP)}」，加速跨元素反应循环。`,
        };
      }
      case 'forge_upgrade':
        return { kind:'forge_upgrade', styleTag:'arch', badge:'+1 阶',
          kindLabel:'律令锻造', label:'在框部件锻造升阶 +1', color:'#FFD678',
          desc:'精选当前已装配的一枚低于遗物阶的语法部件直接升阶 +1，显著强化整条规则共鸣系数！' };
      case 'verse_card': {
        const vp = Data.randomPart(G.rng, t, { kind:'effect', isVerse:true, minTier: 1 });
        const el = Data.elementOfPart(vp);
        return { kind:'part', part:vp, styleTag:'verse', badge:'五言诗律',
          kindLabel:'五言诗律',
          label: Data.tierName(vp) + '·' + Data.label(vp),
          color: el ? el.color : Data.tierColor(vp),
          desc: Data.desc(vp) + ' — ' + Data.attrNote(vp) };
      }
      case 'idiom_card': {
        const ip = G.rng.next() < 0.7
          ? Data.randomPart(G.rng, t, { kind:'mod', isIdiom:true, minTier: 1 })
          : Data.randomPart(G.rng, t, { kind:'branch', minTier: 1 });
        const el = Data.elementOfPart(ip);
        return { kind:'part', part:ip, styleTag:'verse', badge: ip.kind === 'branch' ? '逻辑门' : '成语算子',
          kindLabel: ip.kind === 'branch' ? '逻辑分支门' : '四字成语算子',
          label: Data.tierName(ip) + '·' + Data.label(ip),
          color: el ? el.color : Data.tierColor(ip),
          desc: Data.desc(ip) + ' — ' + Data.attrNote(ip) };
      }
      case 'item': {
        const itemDef = G.rng.pick(CFG.ITEMS);
        return { kind:'item', itemId:itemDef.id, styleTag:'tactic', badge:`${itemDef.cd}s`,
          kindLabel:'战术道具', label:itemDef.name,
          color:itemDef.color, desc:itemDef.desc };
      }
      case 'frame':
        return { kind, styleTag:'arch', badge:`#${G.frames.length + 1}`,
          kindLabel:'新航律框', label:'第 ' + (G.frames.length+1) + ' 条规则', color:'#c1a5f2',
          desc: G.frames.length < maxF
            ? '新增一个与其他框同时运转的规则框（当前 ' + G.frames.length + '/' + maxF + '）'
            : '框位已满 → 自动转化为一件「遗物」品质诗律或效果部件' };
      case 'part': {
        const p = Data.randomPart(G.rng, t, { tier: RNG.pickWeighted(CFG.dropWeights(t), G.rng) });
        return { kind, styleTag:'part', badge:Data.tierName(p), kindLabel: Data.kindLabel(p.kind), part:p, label: Data.tierName(p) + '·' + Data.label(p),
          color: Data.tierColor(p), desc: Data.desc(p) + ' — ' + Data.attrNote(p) };
      }
      case 'heal':
        return { kind, styleTag:'supply', badge:`+${B.rewardHeal}`, kindLabel:'补给', label:'回响修复 +' + B.rewardHeal, color:'#8ce0a8',
          desc:'恢复 ' + B.rewardHeal + ' 生命与 ' + B.rewardShield + ' 护盾；已满自动转星尘' };
      case 'stat': {
        const key = G.rng.pick(['hp','speed','dmg','rate','charge','pickup']);
        return { kind, styleTag:'supply', badge:'铭刻', kindLabel:'属性铭刻', statKey:key, label:statLabel(key), color:'#f0b47a',
          desc:'提升角色本局基础战斗属性（支持充能效率与拾取范围）' };
      }
      default:
        return { kind:'crystal', styleTag:'supply', badge:`+${B.rewardCrystal}`, kindLabel:'星尘', label:'+' + B.rewardCrystal + ' 星尘晶',
          color:'#f0b47a', desc:'可直接用于补给站购买成语、五言诗、百分比谐振与扩容' };
    }
  }

  G.offerReward = function (reason) {
    if (G.over) return;
    if (G.modal) { G.rewardPending.push(reason); return; }
    G.rewardReason = reason === 'boss' ? '星核伏诛' : '累计击败 ' + CFG.REWARD_KILL_STEP + ' 名敌人';
    G.rewardOptions = rewardPool(reason);
    G.openModal('reward');
  };

  G.pickReward = function (i) {
    const o = G.rewardOptions[i];
    if (!o) return;
    grant(o, '遗物匣');
    G.modal = null; G.paused = G.over;
    UI.renderOverlay(G); UI.hud(G, true);
    if (G.rewardPending.length && !G.over) G.offerReward(G.rewardPending.shift());
  };

  function applyPctDelta(P, key, delta) {
    if (!P.pct) P.pct = {};
    P.pct[key] = (P.pct[key] || 0) + delta;
    if (key === 'critDmg') {
      P.pct.critRate = (P.pct.critRate || 0) + 0.04;
    }
    if (key === 'shieldEff') {
      Ent.grantShield(G, 10);
    }
  }

  function grant(o, why) {
    const P = G.player, B = CFG.BALANCE;
    switch (o.kind) {
      case 'frame_cap': {
        const delta = o.delta || 1;
        G.maxFrames = (G.maxFrames || CFG.MAX_FRAMES) + delta;
        const f = Data.addFrame(G.frames, G.inv, G.maxFrames);
        if (f) {
          UI.toast(`并发上限 → ${G.maxFrames} 框 · 已开启 框#${f.id + 1}`, 'ok');
          UI.pushLog(`${why}：同时运转规则上限拓至 ${G.maxFrames}，并新增框 #${f.id + 1}`, 'ok');
        } else {
          UI.toast(`并发上限提升至 ${G.maxFrames} 框`, 'ok');
        }
        Audio.play('reward');
        break;
      }
      case 'slotCap_and_frame': {
        Data.addSlotCap(G.frames, G.inv, o.delta || 1);
        G.maxFrames = (G.maxFrames || CFG.MAX_FRAMES) + 1;
        const f = Data.addFrame(G.frames, G.inv, G.maxFrames);
        const newCap = G.frames[0] ? G.frames[0].slotCap : B.slotCapBase;
        UI.toast(`双轨扩容 · ${newCap} 槽位 ＆ ${G.maxFrames} 并行框！`, 'ok');
        UI.pushLog(`${why}：全框 ${newCap} 槽位且并发上限→${G.maxFrames}${f ? '，激活框#' + (f.id + 1) : ''}`, 'ok');
        Audio.play('reward');
        break;
      }
      case 'pct_boost': {
        const key = o.pctKey || 'rulePower';
        const delta = o.pctDelta || 0.16;
        applyPctDelta(P, key, delta);
        const totalPct = Math.round((P.pct[key] || 0) * 100);
        UI.toast(`谐振生效 · ${o.label} (累计 ${key === 'dashCdr' ? '-' : '+'}${totalPct}%)`, 'ok');
        UI.pushLog(`${why}：${o.label} ${o.badge || ''}（累计 ${totalPct}%）`, 'ok');
        Audio.play('reward');
        break;
      }
      case 'pct_dual': {
        const list = o.pctItems || [];
        for (const item of list) applyPctDelta(P, item.key, item.delta);
        UI.toast(`双维超频生效 · ${o.label}`, 'ok');
        UI.pushLog(`${why}：获得双维百分比增幅「${o.label}」`, 'ok');
        Audio.play('reward');
        break;
      }
      case 'overclock_contract': {
        applyPctDelta(P, 'rulePower', 0.36);
        applyPctDelta(P, 'critRate', 0.12);
        if (P.hp > 25) P.hp = Math.max(25, P.hp - 12);
        UI.toast('超频契约缔结 · 规则效度 +36% & 暴率 +12%', 'ok');
        UI.pushLog(`${why}：缔结星核逆熵超频，规则伤害+36% ＆ 暴击+12%`, 'rule');
        Audio.play('reward');
        break;
      }
      case 'relic_crate': {
        const bp = G.rng.next() < 0.5
          ? Data.randomPart(G.rng, G.time, { kind:'effect', isVerse:true, minTier: 2 })
          : Data.randomPart(G.rng, G.time, { kind:'mod', isIdiom:true, minTier: 2 });
        const spec = G.rng.pick(CFG.PCT_UPGRADES);
        applyPctDelta(P, spec.key, Math.round(spec.delta * 75) / 100);
        G.crystals += 14;
        const added = Data.addPart(G.inv, bp);
        if (!added) G.crystals += B.spill.part;
        UI.toast(`秘匣开启：${Data.label(bp)} + ${spec.name} + 14 星尘`, 'ok');
        UI.pushLog(`${why}：盲盒开出「${Data.tierName(bp)}·${Data.label(bp)}」、${spec.name}与 14 星尘`, 'part');
        Audio.play('reward');
        break;
      }
      case 'slotCap': {
        const delta = o.delta || 1;
        Data.addSlotCap(G.frames, G.inv, delta);
        const newCap = G.frames[0] ? G.frames[0].slotCap : B.slotCapBase;
        UI.toast('语法扩容 · 全部航律框 +' + delta + ' 槽 (当前 ' + newCap + ' 槽)', 'ok');
        UI.pushLog(why + '：航律框容量已拓至 ' + newCap + ' 槽（无上限）', 'ok');
        Audio.play('reward');
        break;
      }
      case 'slotCap_pack': {
        const delta = o.delta || 2;
        Data.addSlotCap(G.frames, G.inv, delta);
        const newCap = G.frames[0] ? G.frames[0].slotCap : B.slotCapBase;
        const bp = o.part || Data.randomPart(G.rng, G.time, { kind: 'mod', isIdiom: true, minTier: 2 });
        const added = Data.addPart(G.inv, bp);
        if (!added) G.crystals += B.spill.part;
        UI.toast('扩容 +' + delta + ' 槽 ＆ 获赠 ' + Data.label(bp), 'ok');
        UI.pushLog(why + '：容拓至 ' + newCap + ' 槽，并获赠「' + Data.label(bp) + '」', 'ok');
        Audio.play('reward');
        break;
      }
      case 'pack_synergy': {
        const parts = o.packParts || [];
        let addedCnt = 0, spillCnt = 0;
        for (const p of parts) {
          if (Data.addPart(G.inv, p)) addedCnt++;
          else spillCnt++;
        }
        if (spillCnt > 0) {
          G.crystals += Math.round((B.spill.pack / 2) * spillCnt);
        }
        UI.toast(`收入元素双子套件（入库 ${addedCnt} 件）`, 'ok');
        UI.pushLog(why + '：获得元素协同组合 ' + parts.map(Data.label).join(' + '), 'part');
        Audio.play('reward');
        break;
      }
      case 'forge_upgrade': {
        const candidates = [];
        for (const f of G.frames) {
          const uids = [f.c, f.branch, ...(f.mods || []), f.e, f.altE, f.n].filter(Boolean);
          for (const u of uids) {
            const p = Data.byUid(G.inv, u);
            if (p && p.tier < CFG.MAX_TIER) candidates.push(p);
          }
        }
        if (candidates.length) {
          candidates.sort((a, b) => a.tier - b.tier);
          const pick = G.rng.pick(candidates.slice(0, Math.max(1, Math.ceil(candidates.length / 2))));
          pick.tier = Math.min(CFG.MAX_TIER, pick.tier + 1);
          Data.recalcAll(G.frames, G.inv);
          UI.toast(`锻造升阶 · 「${Data.label(pick)}」跃升至 ${Data.tierName(pick)}！`, 'ok');
          UI.pushLog(why + `：${Data.label(pick)} 升阶为 ${Data.tierName(pick)}`, 'ok');
        } else {
          G.crystals += B.spill.forge;
          G.lastConversion = '在框部件均达遗物阶 → 转化为 +' + B.spill.forge + ' 星尘晶';
          UI.toast(G.lastConversion, 'swap');
        }
        Audio.play('reward');
        break;
      }
      case 'item': {
        const def = CFG.itemDef(o.itemId) || CFG.ITEMS[0];
        const cap = Meta ? Meta.itemSlotCap() : 1;
        if (G.items.length < cap) {
          G.items.push({ def, cd: 0 });
        } else {
          G.items[G.items.length - 1] = { def, cd: 0 };
        }
        UI.toast('装备战术道具 · ' + def.name, 'ok');
        UI.pushLog(why + '：获得道具「' + def.name + '」', 'ok');
        Audio.play('reward');
        break;
      }
      case 'frame': {
        const f = Data.addFrame(G.frames, G.inv, G.maxFrames);
        if (f) {
          UI.toast('框 #' + (f.id+1) + ' 已加入，规则同时运转', 'ok');
          UI.pushLog(why + '：新增框 #' + (f.id+1), 'ok');
        } else {
          const p = Data.makePart('effect', G.rng.pick(CFG.EFFECTS).id, CFG.MAX_TIER);
          if (Data.addPart(G.inv, p)) {
            G.lastConversion = '并发框已满 → 转化为「遗物·' + Data.label(p) + '」效果部件';
          } else {
            G.crystals += B.spill.frame;
            G.lastConversion = '并发框与库均满 → 转化为 +' + B.spill.frame + ' 星尘晶';
          }
          UI.toast('并发框已满 → 已转化遗物部件', 'swap');
          UI.pushLog(G.lastConversion, 'swap');
        }
        Audio.play('reward');
        break;
      }
      case 'part': {
        const p = o.part || Data.randomPart(G.rng, G.time);
        if (Data.addPart(G.inv, p)) {
          UI.toast('获得 · ' + Data.tierName(p) + '·' + Data.label(p), 'ok');
          UI.pushLog(why + '：获得 ' + Data.tierName(p) + '·' + Data.label(p), 'part');
        } else {
          G.crystals += B.spill.part;
          G.lastConversion = '部件库已满 → 转化为 +' + B.spill.part + ' 星尘晶';
          UI.toast(G.lastConversion, 'swap');
        }
        Audio.play('reward');
        break;
      }
      case 'heal': {
        const before = P.hp + P.shield;
        P.hp = Math.min(P.hpMax, P.hp + (o.fromShop ? B.shopHeal : B.rewardHeal));
        Ent.grantShield(G, o.fromShop ? B.shopShield : B.rewardShield);
        if (P.hp + P.shield === before) {
          G.crystals += B.spill.heal;
          G.lastConversion = '生命护盾均满 → 转化为 +' + B.spill.heal + ' 星尘晶';
          UI.toast(G.lastConversion, 'swap');
        } else {
          UI.toast('生命与护盾已恢复', 'ok');
        }
        break;
      }
      case 'stat': {
        const k = o.statKey || G.rng.pick(['hp','speed','dmg','rate','charge','pickup']);
        if ((P.statLv[k] || 0) >= B.statMaxLv) {
          G.crystals += B.spill.stat;
          G.lastConversion = statLabel(k) + ' 已满级 → 转化为 +' + B.spill.stat + ' 星尘晶';
          UI.toast(G.lastConversion, 'swap');
        } else {
          P.statLv[k] = (P.statLv[k] || 0) + 1;
          if (k === 'hp') { P.hpMax += B.statHp; P.hp += B.statHp; }
          if (k === 'speed') P.speed += B.statSpeed;
          if (k === 'dmg') P.bulletDmg += B.statDmg;
          if (k === 'rate') P.fireInterval = Math.max(B.statRateMin, P.fireInterval - B.statRate);
          if (k === 'charge') P.chargeBonus = (P.chargeBonus || 0) + B.statCharge;
          if (k === 'pickup') P.pickupBonus = (P.pickupBonus || 0) + B.statPickup;
          UI.toast('铭刻生效 · ' + statLabel(k), 'ok');
        }
        break;
      }
      default: {
        const v = o.kind === 'crystal' ? B.rewardCrystal : B.spill.part;
        G.crystals += v;
        UI.toast('+' + v + ' 星尘晶', 'ok');
      }
    }
  }

  /* ---------------- 结束 / 直接结算与计分 ---------------- */
  G.gameOver = function (victory) {
    if (G.over) return;
    G.over = true; G.victory = !!victory; G.paused = true;
    // Auto-claim any completed run bounties before closing
    if (Meta) {
      for (const b of Meta.RUN_BOUNTIES) {
        if (!G.bountiesClaimed[b.id] && G.checkBountyReady(b.id)) {
          G.bountiesClaimed[b.id] = true;
          Meta.state.emblems += b.emblems;
        }
      }
      const res = Meta.recordRunEnd(G, !!victory);
      G.earnedEmblems = res.earnedEmblems || 0;
    }
    const sc = CFG.score(G.time, G.kills, G.bossDown);
    G.newBest = sc > G.best;
    if (G.newBest) { G.best = sc; writeBest(sc); }
    clearSave();
    Audio.play(victory ? 'reward' : 'over');
    G.modal = 'over';
    UI.renderOverlay(G); UI.hud(G, true);
    UI.pushLog((victory ? '星章制霸' : '航段结算') + ' · 总分 ' + sc, 'boss');
  };

  /* ---------------- 尺寸与主循环 ---------------- */
  G.resize = function () {
    const c = G.canvas; if (!c) return;
    G.dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth, h = window.innerHeight;
    c.width = Math.round(w * G.dpr); c.height = Math.round(h * G.dpr);
    c.style.width = w + 'px'; c.style.height = h + 'px';
    G.view.w = w; G.view.h = h; G.view.cam = G.cam;
  };

  function render() {
    const ctx = G.ctx; if (!ctx) return;
    const { w, h } = G.view;
    ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (G.shake > 0) ctx.translate((Math.random()-0.5)*G.shake, (Math.random()-0.5)*G.shake);
    World.drawGround(ctx, G.cam, w, h, G);
    if (G.started) Ent.draw(ctx, G);
    ctx.restore();
    const vg = ctx.createRadialGradient(w/2, h/2, Math.min(w,h)*0.34, w/2, h/2, Math.max(w,h)*0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, (FW.Theme && FW.Theme.canvas && FW.Theme.canvas.vignette) || 'rgba(2,7,12,0.62)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    if (G.modal && G.started && G.modal !== 'over' && G.modal !== 'start') {
      const sc = FW.Theme && FW.Theme.tokens;
      ctx.fillStyle = sc ? FW.HCT.hexWithAlpha(sc.surfaceContainerLowest, 0.72) : 'rgba(6,13,20,0.55)';
      ctx.fillRect(0, 0, w, h);
    }
  }

  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - G.lastTs) / 1000 || 0));
    G.lastTs = ts;
    if (G.started && !G.over && !G.modal) {
      G.paused = false;
      G.time += dt;
      for (const it of G.items) { if (it.cd > 0) it.cd = Math.max(0, it.cd - dt); }
      Ent.update(G, dt);
      Effects.tick(G, dt);

      // Campaign Victory Condition
      if (G.mode === 'campaign' && G.stageTargetTime > 0 && G.time >= G.stageTargetTime && G.bossDown >= 1 && G.bossAlive === 0) {
        G.gameOver(true);
      }

      G.saveAcc += dt;
      if (G.saveAcc >= 5) { G.saveAcc = 0; G.save(); }
      const k = 0.14;
      G.cam.x += (G.player.x - G.cam.x) * k;
      G.cam.y += (G.player.y - G.cam.y) * k;
    } else G.paused = true;
    render();
    UI.hud(G);
    requestAnimationFrame(loop);
  }

  G.init = function () {
    G.canvas = document.getElementById('game');
    G.ctx = G.canvas.getContext('2d');
    G.best = readBest();
    G.resize();
    UI.init(G);
    UI.renderOverlay(G);
    UI.hud(G, true);
    requestAnimationFrame(ts => { G.lastTs = ts; requestAnimationFrame(loop); });
  };

  void Effects; void World; void RNG;
})();
