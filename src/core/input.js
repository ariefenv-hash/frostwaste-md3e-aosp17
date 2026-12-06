/* main.js —— 输入层与启动入口。键盘 + 触屏虚拟摇杆；reduced-motion 只收敛粒子与闪光。 */
(function () {
  const FW = (window.FW = window.FW || {});
  const Input = { moveX: 0, moveY: 0, keys: {}, joy: { active:false, id:null, dx:0, dy:0 } };
  FW.Input = Input;

  function keysToMove() {
    if (Input.joy.active) return;
    const k = Input.keys;
    let x = 0, y = 0;
    if (k.a || k.arrowleft)  x -= 1;
    if (k.d || k.arrowright) x += 1;
    if (k.w || k.arrowup)    y -= 1;
    if (k.s || k.arrowdown)  y += 1;
    Input.moveX = x; Input.moveY = y;
    if ((x !== 0 || y !== 0) && FW.Game && FW.Game.cancelAutopilotFromInput) {
      FW.Game.cancelAutopilotFromInput();
    }
  }

  function isTextTarget(target) {
    if (!target || !target.tagName) return false;
    const tag = target.tagName.toLowerCase();
    return tag === 'textarea' || tag === 'input' || target.isContentEditable;
  }

  let keysBound = false;
  function bindKeys() {
    if (keysBound) return;
    keysBound = true;
    window.addEventListener('keydown', e => {
      if (isTextTarget(e.target)) return;
      const k = e.key.toLowerCase();
      if ([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) e.preventDefault();
      if (Input.keys[k]) return;
      Input.keys[k] = true;
      keysToMove();
      const G = FW.Game;
      if (k === 'e') {
        FW.Audio.unlock();
        if (!G.over && (G.modal === null || G.modal === 'assemble')) G.openModal('assemble');
      } else if (k === ' ' || k === 'shift') {
        if (!G.modal && !G.over) { FW.Audio.unlock(); FW.Ent.doDash(G); }
      } else if (k === '1' || k === '2' || k === '3') {
        if (!G.modal && !G.over && G.useItem) { FW.Audio.unlock(); G.useItem(Number(k) - 1); }
      } else if (k === 'm') {
        FW.Audio.setMuted(!FW.Audio.muted);
        if (FW.UI) FW.UI.renderOverlay(G);
      } else if (k === 'r' && G.over) {
        G.newGame({ mode: G.mode, stageId: G.stageId });
      } else if (k === 'escape' && G.modal && G.modal !== 'start' && G.modal !== 'over' && G.modal !== 'reward' && G.modal !== 'dialogue' && G.modal !== 'node_clear') {
        G.closeModal();
      }
    });
    window.addEventListener('keyup', e => {
      Input.keys[e.key.toLowerCase()] = false;
      keysToMove();
    });
    window.addEventListener('blur', () => {
      Input.keys = {}; Input.joy.active = false;
      Input.moveX = 0; Input.moveY = 0;
      const knob = document.getElementById('stickKnob');
      if (knob) knob.style.transform = 'translate(-50%,-50%)';
    });
  }

  function bindTouch() {
    const zone = document.getElementById('stick');
    const knob = document.getElementById('stickKnob');
    if (zone && knob && !zone.dataset.bound) {
      zone.dataset.bound = '1';
      const R = 52;
      function center() {
        const r = zone.getBoundingClientRect();
        return { x: r.left + r.width/2, y: r.top + r.height/2 };
      }
      function move(e) {
        const c = center();
        let dx = e.clientX - c.x, dy = e.clientY - c.y;
        const d = Math.hypot(dx, dy);
        if (d > R) { dx = dx / d * R; dy = dy / d * R; }
        knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
        Input.joy.dx = dx / R; Input.joy.dy = dy / R;
        Input.moveX = Input.joy.dx; Input.moveY = Input.joy.dy;
        if (Math.hypot(Input.moveX, Input.moveY) > 0.08 && FW.Game && FW.Game.cancelAutopilotFromInput) {
          FW.Game.cancelAutopilotFromInput();
        }
      }
      zone.addEventListener('pointerdown', e => {
        e.preventDefault();
        FW.Audio.unlock();
        Input.joy.active = true; Input.joy.id = e.pointerId;
        try { zone.setPointerCapture(e.pointerId); } catch (err) {}
        move(e);
      });
      zone.addEventListener('pointermove', e => {
        if (!Input.joy.active || e.pointerId !== Input.joy.id) return;
        e.preventDefault(); move(e);
      });
      function end(e) {
        if (e.pointerId !== Input.joy.id) return;
        Input.joy.active = false; Input.joy.id = null;
        Input.joy.dx = 0; Input.joy.dy = 0;
        Input.moveX = 0; Input.moveY = 0;
        knob.style.transform = 'translate(-50%,-50%)';
        keysToMove();
      }
      zone.addEventListener('pointerup', end);
      zone.addEventListener('pointercancel', end);
    }
    const cv = document.getElementById('game');
    if (cv && !cv.dataset.dashTapBound) {
      cv.dataset.dashTapBound = '1';
      let lastTap = 0;
      cv.addEventListener('pointerdown', () => {
        const now = performance.now();
        if (now - lastTap < 280) { FW.Ent.doDash(FW.Game); lastTap = 0; }
        else lastTap = now;
      });
    }
  }

  function bindMotion() {
    const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const apply = () => {
      const ov = FW.Theme && FW.Theme.state && FW.Theme.state.reducedOverride;
      FW.reduced = !!((mq && mq.matches) || ov);
      document.body.classList.toggle('reduced', FW.reduced);
    };
    apply();
    if (mq) {
      if (mq.addEventListener) mq.addEventListener('change', apply);
      else if (mq.addListener) mq.addListener(apply);
    }
  }

  let booted = false;
  function boot() {
    if (booted) return;
    if (!document.getElementById('game')) return;
    booted = true;
    FW.reduced = false;
    bindMotion();
    FW.Theme.init();
    if (FW.Theme.state) {
      FW.Audio.setVolume(FW.Theme.state.audioVolume ?? 0.8);
      if (FW.Theme.state.muted) FW.Audio.setMuted(true);
    }
    bindKeys();
    bindTouch();
    window.addEventListener('resize', () => FW.Game.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => FW.Game.resize(), 180));
    FW.Game.init();
  }

  FW.boot = boot;
  FW.bindTouch = bindTouch;
  FW.syncReducedMotion = bindMotion;
})();
