/* game.js —— 主状态机：单一 time 轴派生、无尽/闯关双模式、多块语法商店与槽位扩容、主动道具、悬赏、直接结算。 */
(function () {
  const FW = (window.FW = window.FW || {});
  const { CFG, RNG, Audio, Data, World, Ent, Effects, UI, Meta } = FW;

  const G = {
    time: 0, started: false, over: false, victory: false, paused: true, modal: 'start',
    mode: 'endless', stageId: null, stageTargetTime: 0, stageMod: null, stageBossSpawned: false,
    best: 0, newBest: false, earnedEmblems: 0,
    rng: RNG.make(1),
    player: FW.Ent.makePlayer(), inv: null, frames: [],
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
      kills: G.kills, bossDown: G.bossDown, bossK: G.bossK, reactions: G.reactions,
      nextBossAt: G.nextBossAt, bossQueue: G.bossQueue.slice(), rewardKills: G.rewardKills,
      crystals: G.crystals, refreshCount: G.refreshCount,
      spawnAcc: G.spawnAcc, nearAcc: G.nearAcc,
      bountiesClaimed: { ...G.bountiesClaimed },
      items: (G.items || []).map(it => ({ id: it.def.id, cd: it.cd })),
      player: {
        x:p.x, y:p.y, hp:p.hp, hpMax:p.hpMax, shield:p.shield, speed:p.speed,
        fireInterval:p.fireInterval, bulletDmg:p.bulletDmg, dashCd:p.dashCd,
        aimX:p.aimX, aimY:p.aimY, statLv:Object.assign({}, p.statLv),
      },
      inv: Data.serialize(G.frames, G.inv),
      shop: G.shop.map(s => ({ kind:s.kind, label:s.label, desc:s.desc, price:s.price,
        color:s.color, statKey:s.statKey, itemId:s.itemId, part:s.part, sold:!!s.sold })),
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
    G.player = Ent.makePlayer();
    Object.assign(G.player, s.player || {});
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
      default: break;
    }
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
    for (let i = 0; i < CFG.BALANCE.shopPartCount; i++) {
      const p = Data.randomPart(G.rng, t);
      items.push({
        kind:'part', part:p, kindLabel:'部件 · ' + Data.kindLabel(p.kind),
        label: Data.tierName(p) + '·' + Data.label(p),
        desc: Data.desc(p) + ' — ' + Data.attrNote(p),
        price: CFG.shopPrice('part', p.tier, t, r), color: Data.tierColor(p),
      });
    }
    const B = CFG.BALANCE;
    const curCap = G.frames[0] ? (G.frames[0].slotCap || B.slotCapBase) : B.slotCapBase;
    items.push({ kind:'slotCap', delta:1, kindLabel:'语法槽扩容', label:'单框块上限 +1',
      desc:'为全部航律框永久增加 +1 规则块槽位（当前 ' + curCap + ' 槽，无硬性上限），可自由叠放更多成语、逻辑分支与副效果。',
      price: CFG.shopPrice('slotCap', 1, t, r), color:'#7FE3F5' });
    items.push({ kind:'frame', kindLabel:'航律框', label:'新增一条规则',
      desc:'多一个同时运转的框（当前上限 ' + CFG.MAX_FRAMES + '）；已满自动转化为遗物部件。',
      price: CFG.shopPrice('frame', B.shopFrameTier, t, r), color:'#c1a5f2' });
    items.push({ kind:'heal', kindLabel:'补给', label:'回响药剂',
      desc:'恢复 ' + B.shopHeal + ' 生命并附加 ' + B.shopShield + ' 护盾；已满则转星尘。',
      price: CFG.shopPrice('heal', 0, t, r), color:'#8ce0a8' });
    const keys = ['hp','speed','dmg','rate'];
    const key = G.rng.pick(keys);
    items.push({ kind:'stat', statKey:key, kindLabel:'属性铭刻', label: statLabel(key),
      desc:'永久提升角色本局基础属性（最多 ' + B.statMaxLv + ' 级，满级转星尘）。',
      price: CFG.shopPrice('stat', B.shopStatTier, t, r), color:'#f0b47a' });
    const itemDef = G.rng.pick(CFG.ITEMS);
    items.push({ kind:'item', itemId:itemDef.id, kindLabel:'战术道具', label:itemDef.name,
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
      hp:'生命上限 +' + B.statHp, speed:'移动速度 +' + B.statSpeed,
      dmg:'光子束伤害 +' + B.statDmg, rate:'射击间隔 -' + B.statRate + 's',
    })[k];
  }

  G.buy = function (i) {
    const it = G.shop[i];
    if (!it || it.sold) return;
    if (G.crystals < it.price) { UI.toast('星尘不足'); return; }
    G.crystals -= it.price;
    it.sold = true;
    grant({
      kind: it.kind, part: it.part, statKey: it.statKey, itemId: it.itemId,
      label: it.label, kindLabel: it.kindLabel, fromShop: it.kind === 'heal',
    }, '购买 ' + it.label);
    G.shop = G.shop.filter(x => !x.sold);
    if (!G.shop.length) buildShop();
    Audio.play('reward');
  };

  /* ---------------- 奖励 ---------------- */
  function rewardPool(reason) {
    const isBoss = reason === 'boss';
    const kinds = [isBoss ? 'slotCap2' : 'slotCap', 'frame', 'part', 'part', 'heal', 'stat', 'crystal'];
    const out = [];
    while (out.length < 3 && kinds.length) {
      const k = kinds.splice(G.rng.int(0, kinds.length - 1), 1)[0];
      out.push(makeReward(k));
    }
    return out;
  }

  function makeReward(kind) {
    const t = G.time;
    const curCap = G.frames[0] ? (G.frames[0].slotCap || CFG.BALANCE.slotCapBase) : CFG.BALANCE.slotCapBase;
    switch (kind) {
      case 'slotCap':
      case 'slotCap2': {
        const delta = kind === 'slotCap2' ? 2 : 1;
        return { kind:'slotCap', delta, kindLabel:'语法扩展', label:'全部航律框槽位 +' + delta, color:'#7FE3F5',
          desc:'拓展单框可同时装配的规则块容量（当前 ' + curCap + ' → ' + (curCap + delta) + ' 槽，理论无上限）！' };
      }
      case 'frame':
        return { kind, kindLabel:'新航律框', label:'第 ' + (G.frames.length+1) + ' 条规则', color:'#c1a5f2',
          desc: G.frames.length < CFG.MAX_FRAMES
            ? '新增一个与其他框同时运转的规则框（当前 ' + G.frames.length + '/' + CFG.MAX_FRAMES + '）'
            : '框位已满 → 自动转化为一件「遗物」品质诗律或效果部件' };
      case 'part': {
        const p = Data.randomPart(G.rng, t, { tier: RNG.pickWeighted(CFG.dropWeights(t), G.rng) });
        return { kind, kindLabel: Data.kindLabel(p.kind), part:p, label: Data.tierName(p) + '·' + Data.label(p),
          color: Data.tierColor(p), desc: Data.desc(p) + ' — ' + Data.attrNote(p) };
      }
      case 'heal':
        return { kind, kindLabel:'补给', label:'回响修复 +' + CFG.BALANCE.rewardHeal, color:'#8ce0a8',
          desc:'恢复 ' + CFG.BALANCE.rewardHeal + ' 生命与 ' + CFG.BALANCE.rewardShield + ' 护盾；已满自动转星尘' };
      case 'stat': {
        const key = G.rng.pick(['hp','speed','dmg','rate']);
        return { kind, kindLabel:'属性铭刻', statKey:key, label:statLabel(key), color:'#f0b47a',
          desc:'提升角色本局基础战斗属性' };
      }
      default:
        return { kind:'crystal', kindLabel:'星尘', label:'+' + CFG.BALANCE.rewardCrystal + ' 星尘晶',
          color:'#f0b47a', desc:'可直接用于补给站购买成语、五言诗与槽位扩容' };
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

  function grant(o, why) {
    const P = G.player, B = CFG.BALANCE;
    switch (o.kind) {
      case 'slotCap': {
        const delta = o.delta || 1;
        Data.addSlotCap(G.frames, G.inv, delta);
        const newCap = G.frames[0] ? G.frames[0].slotCap : B.slotCapBase;
        UI.toast('语法扩容 · 全部航律框 +' + delta + ' 槽 (当前 ' + newCap + ' 槽)', 'ok');
        UI.pushLog(why + '：航律框容量已拓至 ' + newCap + ' 槽（无上限）', 'ok');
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
        const f = Data.addFrame(G.frames, G.inv);
        if (f) {
          UI.toast('框 #' + (f.id+1) + ' 已加入，规则同时运转', 'ok');
          UI.pushLog(why + '：新增框 #' + (f.id+1), 'ok');
        } else {
          const p = Data.makePart('effect', G.rng.pick(CFG.EFFECTS).id, CFG.MAX_TIER);
          if (Data.addPart(G.inv, p)) {
            G.lastConversion = '框位已满 → 转化为「遗物·' + Data.label(p) + '」效果部件';
          } else {
            G.crystals += B.spill.frame;
            G.lastConversion = '框位与库均满 → 转化为 +' + B.spill.frame + ' 星尘晶';
          }
          UI.toast('框位已满 → 已转化遗物部件', 'swap');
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
        const k = o.statKey || G.rng.pick(['hp','speed','dmg','rate']);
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
