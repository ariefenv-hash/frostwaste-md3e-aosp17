/* ui.js —— 响应式 UI 状态桥：支持多块可组合规则编排、拖拽装配、道具触发、长期发展与设定集模态调度 */
(function () {
  const FW = (window.FW = window.FW || {});
  const { CFG, Data, Audio, Meta } = FW;

  let sel = { frame: 0, slot: 'c', modIndex: undefined };
  let tab = 'assemble';
  let lastHud = 0;
  let toastSeq = 1;
  const logs = [];
  const toasts = [];
  const listeners = new Set();

  let hudSnap = {
    time: 0,
    timeFmt: '00:00',
    mode: 'endless',
    stageTitle: '',
    stageTargetTime: 0,
    kills: 0,
    bossDown: 0,
    reactions: 0,
    score: 0,
    best: 0,
    crystals: 0,
    emblems: 0,
    biome: '猎户臂外缘',
    pos: '0, 0',
    hp: 100,
    hpMax: 100,
    shield: 0,
    shieldMax: CFG.PLAYER.shieldMax,
    dashCd: 0,
    dashCdMax: CFG.PLAYER.dashCd,
    maxFrames: CFG.MAX_FRAMES,
    pct: {},
    nextBossFmt: '01:15',
    nextBossProg: 0,
    bossPending: 0,
    lastConversion: '',
    items: [],
    frames: [],
  };

  let uiVersion = 0;
  function notify() {
    uiVersion++;
    for (const fn of listeners) {
      try { fn(getSnapshot()); } catch (e) {}
    }
  }

  function fmt(t) {
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function toast(text, cls) {
    const id = toastSeq++;
    toasts.push({ id, message: String(text), cls: cls || '' });
    if (toasts.length > 3) toasts.shift();
    notify();
    setTimeout(() => {
      const idx = toasts.findIndex(t => t.id === id);
      if (idx >= 0) {
        toasts.splice(idx, 1);
        notify();
      }
    }, 2600);
  }

  function pushLog(text, cls) {
    logs.unshift({ id: toastSeq++, text: String(text), cls: cls || '' });
    if (logs.length > 10) logs.pop();
    notify();
  }

  function hud(game, force) {
    if (!game) return;
    const now = performance.now();
    if (!force && now - lastHud < 100) return;
    lastHud = now;

    const p = game.player;
    const pct = p.pct || {};
    const shieldMax = Math.round(CFG.PLAYER.shieldMax * (1 + (pct.shieldEff || 0) * 0.68));
    const dashCdMax = CFG.PLAYER.dashCd * Math.max(0.35, 1 - (pct.dashCdr || 0));
    const bossInt = (game.stageMod && game.stageMod.bossInterval) || CFG.BOSS_INTERVAL;
    const next = Math.max(0, game.nextBossAt - game.time);
    const st = game.stageId ? CFG.stageDef(game.stageId) : null;

    hudSnap = {
      time: game.time,
      timeFmt: fmt(game.time),
      mode: game.mode || 'endless',
      stageTitle: st ? st.title : '',
      stageTargetTime: game.stageTargetTime || 0,
      kills: game.kills,
      bossDown: game.bossDown,
      reactions: game.reactions || 0,
      score: CFG.score(game.time, game.kills, game.bossDown),
      best: game.best,
      crystals: game.crystals,
      emblems: Meta ? Meta.state.emblems : 0,
      biome: FW.World && FW.World.biomeAt ? FW.World.biomeAt(p.x, p.y).name : '星域',
      pos: Math.round(p.x) + ', ' + Math.round(p.y),
      hp: Math.ceil(p.hp),
      hpMax: p.hpMax,
      shield: Math.ceil(p.shield),
      shieldMax,
      dashCd: p.dashCd,
      dashCdMax,
      maxFrames: game.maxFrames || CFG.MAX_FRAMES,
      pct: { ...pct },
      nextBossFmt: game.bossQueue.length ? '待登场 ' + game.bossQueue.length + ' 位' : fmt(next),
      nextBossProg: 1 - Math.min(1, next / bossInt),
      bossPending: game.bossQueue.length,
      lastConversion: game.lastConversion || '',
      items: (game.items || []).map((it, idx) => ({
        idx,
        id: it.def.id,
        name: it.def.name,
        desc: it.def.desc,
        color: it.def.color,
        cd: it.cd,
        cdMax: it.def.cd,
      })),
      frames: game.frames.map(f => {
        const c = f.cache;
        const ready = !!(c && c.ready);
        const prog = ready
          ? (c.cond.kind === 'clock'
              ? Math.min(1, f.clock / c.threshold)
              : Math.min(1, f.tally / c.threshold))
          : 0;
        return {
          id: f.id,
          ready,
          compact: ready ? (c.cond.label + ' → ' + c.effect.label + ' ×' + c.segments) : '空框',
          thresholdText: ready ? ('阈值 ' + c.threshold + (c.cond.kind === 'clock' ? '秒' : '次')) : '',
          segments: ready ? c.segments : 0,
          fires: f.fires,
          segLeft: f.lock ? f.lock.segLeft : 0,
          pulse: f.lock ? f.lock.pulse : 0,
          prog,
          elements: ready ? c.elements : [],
          used: c ? c.used : 0,
          cap: c ? c.cap : f.slotCap,
        };
      }),
    };

    const cv = document.getElementById('minimap');
    if (cv && FW.World && FW.World.drawMinimap) {
      const ctx = cv.getContext('2d');
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth, h = cv.clientHeight;
      if (w > 0 && h > 0) {
        if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
          cv.width = Math.round(w * dpr);
          cv.height = Math.round(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        FW.World.drawMinimap(ctx, 0, 0, w, h, game);
      }
    }

    notify();
  }

  function renderOverlay(game) {
    const g = game || FW.Game;
    const m = g && g.modal;
    document.body.classList.toggle('modal-open', !!m);
    notify();
  }

  function getSnapshot() {
    const g = FW.Game || {};
    return {
      version: uiVersion,
      modal: g.modal || null,
      started: !!g.started,
      over: !!g.over,
      victory: !!g.victory,
      paused: !!g.paused,
      hasSave: g.hasSave ? g.hasSave() : false,
      newBest: !!g.newBest,
      muted: !!(Audio && Audio.muted),
      hud: hudSnap,
      logs: logs.slice(),
      toasts: toasts.slice(),
      sel: { ...sel },
      tab,
      meta: Meta ? { ...Meta.state } : null,
      game: g,
    };
  }

  function init() { notify(); }

  FW.UI = {
    init, hud, toast, pushLog, renderOverlay, fmt, getSnapshot,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    get selected() { return sel; },
    get tab() { return tab; },
    setTab(t) {
      tab = t;
      if (Audio) Audio.play('ui');
      notify();
    },
    setSlot(frameId, slotKey, modIndex) {
      sel = { frame: frameId, slot: slotKey, modIndex };
      tab = 'assemble';
      if (Audio) Audio.play('ui');
      notify();
    },
    equipPart(uid) {
      const game = FW.Game;
      if (!game) return;
      const f = game.frames[sel.frame];
      if (!f) return;
      const r = Data.assign(game.frames, f, sel.slot, uid, game.inv, sel.modIndex);
      if (r.ok) {
        if (r.swapped) {
          toast('已与 框#' + (r.withFrame.id + 1) + ' 交换部件', 'swap');
          pushLog('框#' + (f.id + 1) + ' ⇄ 框#' + (r.withFrame.id + 1) + ' 互换；规则已重算', 'swap');
        } else {
          toast('已装入 框#' + (f.id + 1), 'ok');
        }
      } else {
        toast(r.reason || '无法编排');
      }
      hud(game, true);
      notify();
    },
    dragAssign(uid, frameId, slotKey, modIndex) {
      const game = FW.Game;
      if (!game) return;
      const f = game.frames[frameId];
      if (!f) return;
      const r = Data.assign(game.frames, f, slotKey, uid, game.inv, modIndex);
      if (r.ok) {
        sel = { frame: frameId, slot: slotKey, modIndex };
        toast(r.swapped ? '已拖拽互换部件' : '已拖拽装入 框#' + (f.id + 1), r.swapped ? 'swap' : 'ok');
      } else {
        toast(r.reason || '槽位类型不匹配');
      }
      hud(game, true);
      notify();
    },
    unequipSlot(frameId, slotKey, modIndex) {
      const game = FW.Game;
      if (!game) return;
      const f = game.frames[frameId];
      if (!f) return;
      if (Data.unequipSlot(game.frames, f, slotKey, game.inv, modIndex)) {
        toast('已卸回空闲库存', 'ok');
        sel = { frame: frameId, slot: slotKey, modIndex: undefined };
      }
      hud(game, true);
      notify();
    },
    unequipAllOptional(frameId) {
      const game = FW.Game;
      if (!game) return;
      const f = game.frames[frameId];
      if (!f) return;
      const n = Data.unequipAllOptional(game.frames, f, game.inv);
      if (n > 0) {
        toast('已将 框#' + (f.id + 1) + ' 的 ' + n + ' 枚选装词条卸回库存', 'ok');
        sel = { frame: frameId, slot: 'mod', modIndex: undefined };
      }
      hud(game, true);
      notify();
    },
    buyItem(index) {
      const game = FW.Game;
      if (!game) return;
      game.buy(index);
      hud(game, true);
      notify();
    },
    refreshShop() {
      const game = FW.Game;
      if (!game) return;
      game.refreshShop();
      hud(game, true);
      notify();
    },
    pickReward(index) {
      const game = FW.Game;
      if (!game) return;
      game.pickReward(index);
      notify();
    },
    useItem(idx) {
      const game = FW.Game;
      if (!game) return;
      game.useItem(idx);
      notify();
    },
    quickSettle() {
      const game = FW.Game;
      if (!game || !game.started || game.over) return;
      if (Audio) Audio.unlock();
      game.gameOver(false);
      notify();
    },
    returnToStart() {
      const game = FW.Game;
      if (!game) return;
      game.started = false;
      game.over = false;
      game.paused = true;
      game.modal = 'start';
      renderOverlay(game);
      notify();
    },
    openModal(name) {
      const game = FW.Game;
      if (!game) return;
      if (Audio) Audio.unlock();
      game.openModal(name);
    },
    openAssemble(tabName) {
      const game = FW.Game;
      if (!game || game.over) return;
      if (tabName) tab = tabName;
      if (Audio) Audio.unlock();
      if (game.modal === null || game.modal === 'assemble') {
        game.openModal('assemble');
      } else {
        game.modal = 'assemble';
        game.paused = true;
        renderOverlay(game);
      }
    },
    openSettings() {
      const game = FW.Game;
      if (!game) return;
      if (Audio) Audio.unlock();
      game.openModal('settings');
    },
    closeModal() {
      const game = FW.Game;
      if (!game) return;
      if (Audio) Audio.play('ui');
      game.closeModal();
      notify();
    },
    start(opt) {
      const game = FW.Game;
      if (!game) return;
      if (Audio) { Audio.unlock(); Audio.play('ui'); }
      game.newGame(opt);
      notify();
    },
    continueGame() {
      const game = FW.Game;
      if (!game) return;
      if (Audio) { Audio.unlock(); Audio.play('ui'); }
      game.resumeSave();
      notify();
    },
    upgradeTalent(id) {
      if (!Meta) return;
      const r = Meta.upgradeTalent(id);
      if (r.ok) toast('长期天赋强化成功 (Lv.' + r.lv + ')', 'ok');
      else toast(r.reason || '无法强化');
      if (FW.Game) hud(FW.Game, true);
      notify();
    },
    claimQuest(id) {
      if (!Meta) return;
      const r = Meta.claimQuest(id);
      if (r.ok) toast('已领取长契奖励 +' + r.reward + ' 星徽', 'ok');
      else toast(r.reason || '尚不可领取');
      if (FW.Game) hud(FW.Game, true);
      notify();
    },
    claimBounty(id) {
      const game = FW.Game;
      if (!game || !game.claimBounty) return;
      game.claimBounty(id);
      notify();
    },
    solvePuzzle(id, reward) {
      if (!Meta) return;
      const r = Meta.solvePuzzle(id, reward);
      if (r.firstTime) toast('解密成功！永久获得 +' + r.reward + ' 星徽与典籍解锁', 'ok');
      else toast('验证通过（已完成过该秘钥）', 'ok');
      notify();
    },
    toggleMute() {
      if (!Audio) return;
      Audio.unlock();
      const nextMuted = !Audio.muted;
      Audio.setMuted(nextMuted);
      if (FW.Theme && FW.Theme.state) {
        FW.Theme.set({ muted: nextMuted });
      }
      Audio.play('ui');
      notify();
    },
    doDash() {
      const game = FW.Game;
      if (!game) return;
      if (Audio) Audio.unlock();
      if (FW.Ent) FW.Ent.doDash(game);
      hud(game, true);
    },
    reset() {
      sel = { frame: 0, slot: 'c', modIndex: undefined };
      tab = 'assemble';
      logs.length = 0;
      notify();
    },
  };
})();
