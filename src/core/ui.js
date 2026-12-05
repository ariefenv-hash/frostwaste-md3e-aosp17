/* ui.js —— 响应式 UI 状态桥（替代原字符串拼接 DOM 模板）
   只维持轻量 HUD 快照、日志、Toast、选中槽位与模态订阅；
   所有界面、开关、滑块、对话框全部交由 React + AOSP 17 M3E 组件库渲染。 */
(function () {
  const FW = (window.FW = window.FW || {});
  const { CFG, Data, Audio } = FW;

  let sel = { frame: 0, slot: 'c' };
  let tab = 'assemble';
  let lastHud = 0;
  let toastSeq = 1;
  const logs = [];
  const toasts = [];
  const listeners = new Set();

  let hudSnap = {
    time: 0,
    timeFmt: '00:00',
    kills: 0,
    bossDown: 0,
    score: 0,
    best: 0,
    crystals: 0,
    biome: '猎户臂外缘',
    pos: '0, 0',
    hp: 100,
    hpMax: 100,
    shield: 0,
    shieldMax: CFG.PLAYER.shieldMax,
    dashCd: 0,
    dashCdMax: CFG.PLAYER.dashCd,
    nextBossFmt: '01:15',
    nextBossProg: 0,
    bossPending: 0,
    lastConversion: '',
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
    const next = Math.max(0, game.nextBossAt - game.time);
    hudSnap = {
      time: game.time,
      timeFmt: fmt(game.time),
      kills: game.kills,
      bossDown: game.bossDown,
      score: CFG.score(game.time, game.kills, game.bossDown),
      best: game.best,
      crystals: game.crystals,
      biome: FW.World && FW.World.biomeAt ? FW.World.biomeAt(p.x, p.y).name : '星域',
      pos: Math.round(p.x) + ', ' + Math.round(p.y),
      hp: Math.ceil(p.hp),
      hpMax: p.hpMax,
      shield: Math.ceil(p.shield),
      shieldMax: CFG.PLAYER.shieldMax,
      dashCd: p.dashCd,
      dashCdMax: CFG.PLAYER.dashCd,
      nextBossFmt: game.bossQueue.length ? '待登场 ' + game.bossQueue.length + ' 位' : fmt(next),
      nextBossProg: 1 - Math.min(1, next / CFG.BOSS_INTERVAL),
      bossPending: game.bossQueue.length,
      lastConversion: game.lastConversion || '',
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
      paused: !!g.paused,
      hasSave: g.hasSave ? g.hasSave() : false,
      newBest: !!g.newBest,
      muted: !!(Audio && Audio.muted),
      hud: hudSnap,
      logs: logs.slice(),
      toasts: toasts.slice(),
      sel: { ...sel },
      tab,
      game: g,
    };
  }

  function init() {
    notify();
  }

  FW.UI = {
    init,
    hud,
    toast,
    pushLog,
    renderOverlay,
    fmt,
    getSnapshot,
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
    setSlot(frameId, slotKey) {
      sel = { frame: frameId, slot: slotKey };
      tab = 'assemble';
      if (Audio) Audio.play('ui');
      notify();
    },
    equipPart(uid) {
      const game = FW.Game;
      if (!game) return;
      const f = game.frames[sel.frame];
      if (!f) return;
      const r = Data.assign(game.frames, f, sel.slot, uid, game.inv);
      if (r.ok) {
        if (r.swapped) {
          toast('已与 框#' + (r.withFrame.id + 1) + ' 交换部件', 'swap');
          pushLog('框#' + (f.id + 1) + ' ⇄ 框#' + (r.withFrame.id + 1) + ' 互换；阈值与段数已重算', 'swap');
        } else {
          toast('已装入 框#' + (f.id + 1), 'ok');
          pushLog('框#' + (f.id + 1) + ' 换装 ' + Data.label(Data.byUid(game.inv, uid)) + '，规则已重算', 'ok');
        }
      } else {
        toast(r.reason || '无法编排');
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
    start() {
      const game = FW.Game;
      if (!game) return;
      if (Audio) { Audio.unlock(); Audio.play('ui'); }
      game.newGame();
      notify();
    },
    continueGame() {
      const game = FW.Game;
      if (!game) return;
      if (Audio) { Audio.unlock(); Audio.play('ui'); }
      game.resumeSave();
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
      sel = { frame: 0, slot: 'c' };
      tab = 'assemble';
      logs.length = 0;
      notify();
    },
  };
})();
