/* entities.js —— 角色、敌人、星核、弹体、掉落、粒子与全程序化绘制。
   近似声明：① 所有碰撞用「圆心距 < 半径和」近似，不做多边形精确相交；
   ② 高速弹体每帧只做单步端点检测，未做连续扫掠，极快时可能漏判；
   ③ 群体让位用邻域线性斥力近似避障，不是真实寻路/刚体分离；
   ④ 粒子用寿命线性衰减近似发光与消散，不模拟物理；
   ⑤ 敌人生成位置用视口外圆环近似「无限远处走来」，不是真实地图边界。 */
(function () {
  const FW = (window.FW = window.FW || {});
  const { CFG, RNG, Audio, Effects, Data } = FW;
  const { clamp } = RNG;

  const TAU = Math.PI * 2;

  function makePlayer() {
    const P = CFG.PLAYER;
    return {
      x: 0, y: 0, vx: 0, vy: 0,
      hp: P.hp, hpMax: P.hpMax, shield: 0, radius: P.radius,
      speed: P.speed, fireInterval: P.fireInterval, bulletDmg: P.bulletDmg, bulletSpeed: P.bulletSpeed,
      dashT: 0, dashCd: 0, iframe: 0, dashX: 1, dashY: 0,
      hasteT: 0, hasteAmt: 0, fireAcc: 0, aimX: 1, aimY: 0,
      statLv: { hp:0, speed:0, dmg:0, rate:0, charge:0, pickup:0 },
      chargeBonus: 0, pickupBonus: 0, moveDistAcc: 0,
      pct: {
        rulePower: 0, reactDmg: 0, critRate: 0, critDmg: 0,
        chargeRate: 0, fireRate: 0, bulletDmg: 0, shieldEff: 0,
        dashCdr: 0, crystalGain: 0, moveSpeed: 0,
      },
      trail: [],
    };
  }

  function fx(game, x, y, o) {
    // 减少动效时只保留极少量粒子，不产生闪光与屏震。
    if (FW.reduced && Math.random() > 0.12) return;
    if (game.particles.length > 420) return;
    game.particles.push({
      x, y, vx: o.vx || 0, vy: o.vy || 0,
      life: o.life || 0.45, max: o.life || 0.45,
      r: o.r || 2.5, color: o.color || '#a8e6ff', grav: o.grav || 0,
    });
  }
  function ring(game, x, y, o) {
    if (FW.reduced && o.soft) return;
    game.rings.push({ x, y, r0:o.r0 || 6, r1:o.r1 || 80, life:o.life || 0.4,
      max:o.life || 0.4, color:o.color || '#8fd3e8', width:o.width || 2, soft:!!o.soft });
  }
  function floatText(game, x, y, text, color) {
    if (game.floats.length > 60) return;
    game.floats.push({ x, y, text, color: color || '#dcefff', life:0.7, max:0.7 });
  }
  function shake(game, v) { if (!FW.reduced) game.shake = Math.max(game.shake, v); }
  function flash(game, v) { if (!FW.reduced) game.flash = Math.max(game.flash, v); }

  function nearestEnemy(game, x, y, maxR) {
    let best = null, bd = (maxR || Infinity) ** 2;
    for (const e of game.enemies) {
      if (e.dead) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  /* 可见性兜底：任何取色（含上传壁纸 / 系统主题色）都不允许出现「黑敌人」。
     以地面色为基准按 WCAG 对比度求解，< 4.5:1 就沿同色相把 tone 拉到可达值，
     仍不行则退回中性高 tone。这是渲染层的最后一道闸，不信任上游色板。 */
  function visibleEnemyColor(hex) {
    const H = FW.HCT, ground = CV().groundBase || '#090F10';
    if (!H || !H.contrastRatioHex || !hex) return hex;
    try {
      if (H.contrastRatioHex(ground, hex) >= 4.5) return hex;
      const h = H.Hct.fromInt(H.argbFromHex(hex));
      const goDark = h.tone >= 50;   // 地面很暗时该往亮走，地面很亮时该往暗走
      for (let k = 1; k <= 12; k++) {
        const tone = goDark ? Math.max(3, h.tone - 7 * k) : Math.min(98, h.tone + 7 * k);
        const cand = H.hexFromArgb(H.solveHctToInt(h.hue, Math.min(h.chroma, 36), tone));
        if (H.contrastRatioHex(ground, cand) >= 4.5) return cand;
      }
      return H.hexFromArgb(H.solveHctToInt(h.hue, 0, goDark ? 6 : 96));
    } catch (err) { return hex; }
  }

  function spawnEnemy(game, def, x, y, opt) {
    opt = opt || {};
    const s = CFG.scale(game.time);
    const boss = !!opt.boss;
    const hp = boss ? opt.hp : Math.round(def.hp * s.hp);
    const e = {
      def, boss, name: boss ? opt.name : def.name,
      x, y, vx:0, vy:0, r: boss ? 34 : def.r,
      hp, hpMax: hp,
      speed: (boss ? CFG.BOSS_SPEED : def.speed) * (boss ? Math.min(CFG.BALANCE.bossSpdCap, s.spd) : s.spd),
      dmg: (boss ? CFG.BOSS_DMG : def.dmg) * s.dmg,
      shard: boss ? CFG.BALANCE.bossShard : def.shard,
      color: boss ? (CV().boss || '#F0B47A')
        : visibleEnemyColor((CV().enemy && CV().enemy[Math.max(0, CFG.ENEMIES.indexOf(def))]) || def.color),
      shape: boss ? 'crown' : def.shape,
      family: boss ? 'core' : (def.family || 'drift'),
      glyph: boss ? 'crown' : (def.glyph || def.shape),
      motion: boss ? 'pulse' : (def.motion || 'spin'),
      label: boss ? '星核' : (def.label || def.name),
      born: game.time, phase: game.rng.next() * TAU,
      ranged: !!def.ranged, range: def.range || 0,
      shootCd: game.rng.range(CFG.BALANCE.archerInitCdMin, CFG.BALANCE.archerInitCdMax),
      waveAcc: 0, slow: 0, knockX:0, knockY:0, hitFlash:0, dead:false, bossK: opt.bossK || 0,
    };
    game.enemies.push(e);
    return e;
  }

  function spawnRingPos(game) {
    // 椭圆环：按视口宽高分别外扩，让敌人从屏幕边缘外一点进场（近似「无限远处走来」）
    const a = game.rng.next() * TAU;
    const B = CFG.BALANCE;
    const rx = game.view.w / 2 + B.spawnEdgeMin + game.rng.next() * B.spawnEdgeVar;
    const ry = game.view.h / 2 + B.spawnEdgeMin + game.rng.next() * B.spawnEdgeVar;
    return { x: game.player.x + Math.cos(a) * rx, y: game.player.y + Math.sin(a) * ry };
  }

  function spawnBoss(game, k) {
    const p = spawnRingPos(game);
    const e = spawnEnemy(game, CFG.ENEMIES[0], p.x, p.y, {
      boss:true, hp: CFG.bossHp(k, game.time), name: CFG.bossName(k), bossK:k,
    });
    game.bossAlive++;
    ring(game, p.x, p.y, { r0:10, r1:220, life:0.9, color:'#f0b47a', width:3 });
    flash(game, 0.32); shake(game, 8);
    Audio.play('boss');
    Effects.emit(game, 'boss', { boss:e, k });
    game.addLog('星核「' + e.name + '」自标林现身', 'boss');
    game.toast('星核登场 · ' + e.name);
    return e;
  }

  function grantShield(game, amt) {
    const p = game.player;
    const effMul = 1 + ((p.pct && p.pct.shieldEff) || 0);
    const maxCap = Math.round(CFG.PLAYER.shieldMax * (1 + ((p.pct && p.pct.shieldEff) || 0) * 0.68));
    const before = p.shield;
    p.shield = Math.min(maxCap, p.shield + amt * effMul);
    const added = p.shield - before;
    if (added > 0.3) Effects.emit(game, 'shield', { delta: added });
    return added;
  }

  function applyElement(game, e, elementId, baseDmg) {
    if (!e || e.dead || !elementId) return;
    const elem = CFG.element(elementId);
    if (!elem) return;

    // Status effects
    if (elementId === 'frost') {
      e.slow = Math.max(e.slow || 0, 2.2);
    } else if (elementId === 'ember') {
      e.burnT = 2.4;
      e.burnAcc = 0;
      e.burnDps = Math.max(e.burnDps || 0, Math.max(3, baseDmg * 0.42));
    } else if (elementId === 'volt') {
      e.stunT = Math.max(e.stunT || 0, 0.25);
    } else if (elementId === 'tide') {
      const dx = game.player.x - e.x, dy = game.player.y - e.y, d = Math.hypot(dx, dy) || 1;
      if (d > 50 && d < 260) { e.x += (dx / d) * 10; e.y += (dy / d) * 10; }
      grantShield(game, 1.4);
    }

    // Elemental reaction check
    if (e.elem && e.elem !== elementId && (e.reactCd || 0) <= 0) {
      const rx = CFG.reactionBetween(e.elem, elementId);
      e.elem = null;
      e.elemT = 0;
      e.reactCd = 0.40;
      if (rx) {
        game.reactions = (game.reactions || 0) + 1;
        const metaBonus = (FW.Meta && FW.Meta.reactionBonusMul) ? FW.Meta.reactionBonusMul() : 1;
        const stageBonus = (game.stageMod && game.stageMod.reactMul) ? game.stageMod.reactMul : 1;
        const pctReactBonus = 1 + ((game.player.pct && game.player.pct.reactDmg) || 0);
        const rxDmg = Math.max(8, baseDmg) * rx.mult * metaBonus * stageBonus * pctReactBonus;

        ring(game, e.x, e.y, { r0:6, r1:88, life:0.38, color:rx.color, width:2.5 });
        floatText(game, e.x, e.y - e.r - 16, rx.name + '!', rx.color);
        Effects.emit(game, 'react', { reaction: rx, enemy: e });

        if (rx.id === 'superconduct') {
          e.fragileT = 4.0;
          for (const o of game.enemies) {
            if (!o.dead && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 92 * 92) {
              o.fragileT = 4.0;
              damageEnemy(game, o, rxDmg * 0.65, { color: rx.color });
            }
          }
        } else if (rx.id === 'thermalshock') {
          for (const o of game.enemies) {
            if (!o.dead && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 105 * 105) {
              damageEnemy(game, o, rxDmg * 0.85, { color: rx.color });
            }
          }
        } else if (rx.id === 'electrocharge') {
          let jumps = 0;
          for (const o of game.enemies) {
            if (o !== e && !o.dead && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 160 * 160) {
              game.chains.push({ x1:e.x, y1:e.y, x2:o.x, y2:o.y, life:0.25, max:0.25, color: rx.color });
              damageEnemy(game, o, rxDmg * 0.62, { color: rx.color });
              if (++jumps >= 3) break;
            }
          }
          grantShield(game, 5);
        } else if (rx.id === 'solarflare') {
          e.knockX += (e.x - game.player.x) * 0.6;
          e.knockY += (e.y - game.player.y) * 0.6;
          damageEnemy(game, e, rxDmg, { color: rx.color });
        } else if (rx.id === 'lunarburst') {
          for (const f of game.frames) {
            if (f.cache && f.cache.ready && f.cache.cond.kind === 'clock') f.clock += 0.4;
          }
          game.player.hp = Math.min(game.player.hpMax, game.player.hp + 5);
          damageEnemy(game, e, rxDmg * 0.72, { color: rx.color });
        } else {
          damageEnemy(game, e, rxDmg * 0.75, { color: rx.color });
        }
      }
      return;
    }

    e.elem = elementId;
    e.elemT = 4.5;
  }

  function bullet(game, x, y, dx, dy, speed, dmg, opt) {
    opt = opt || {};
    game.bullets.push({
      x, y, vx: dx * speed, vy: dy * speed, dmg,
      r: opt.r || 4, pierce: opt.pierce || 0, life: opt.life || 1.5,
      color: opt.color || '#a8e6ff', rule: !!opt.rule, hits: new Set(),
      element: opt.element || null,
      rangeDamageBonus: opt.rangeDamageBonus || 0,
      shieldLeech: opt.shieldLeech || 0,
      originX: opt.originX || x,
      originY: opt.originY || y,
    });
  }

  function damageEnemy(game, e, dmg, opt) {
    if (e.dead) return;
    opt = opt || {};
    let finalDmg = dmg;
    if (e.fragileT > 0) finalDmg *= 1.30;
    const pct = game.player && game.player.pct ? game.player.pct : {};
    const critChance = (pct.critRate || 0) + (opt.element === 'astral' ? 0.22 : 0);
    if (critChance > 0 && game.rng.next() < critChance) {
      finalDmg *= 1.55 + (pct.critDmg || 0);
      Effects.emit(game, 'crit', { enemy: e });
    }
    e.hp -= finalDmg;
    e.hitFlash = 0.20;
    if (opt.shieldLeech > 0) grantShield(game, Math.min(8, finalDmg * opt.shieldLeech));
    fx(game, e.x, e.y, { vx:(Math.random()-0.5)*90, vy:(Math.random()-0.5)*90,
      life:0.3, r:2.2, color: opt.color || '#cdefff' });
    if (!FW.reduced) floatText(game, e.x, e.y - e.r - 4, String(Math.round(finalDmg)), opt.color || '#dcefff');
    if (opt.element && e.hp > 0) applyElement(game, e, opt.element, finalDmg);
    if (e.hp <= 0) killEnemy(game, e);
  }

  function killEnemy(game, e) {
    if (e.dead) return;
    e.dead = true;
    game.kills++;
    Audio.play('kill');
    ring(game, e.x, e.y, { r0:4, r1:e.boss ? 180 : 46, life:e.boss ? 0.7 : 0.35,
      color:e.boss ? '#f0b47a' : (e.color || '#8fd3e8'), width:e.boss ? 3 : 1.5 });
    shake(game, e.boss ? 9 : 1.6);
    // 星尘必掉：任何一次击败都有实际收益
    const B = CFG.BALANCE;
    game.drops.push({ x:e.x, y:e.y, kind:'crystal', value:e.shard, life:B.dropLife, t:0 });
    const partRate = B.dropPartBase + Math.min(B.dropPartBonusCap, game.time / B.dropPartBonusTime);
    if (e.boss || game.rng.next() < partRate) {
      const part = Data.randomPart(game.rng, game.time, {
        tier: e.boss ? clamp(CFG.MAX_TIER - 1 + (game.rng.next() < 0.5 ? 1 : 0), 0, CFG.MAX_TIER) : undefined,
        minTier: e.boss ? 2 : 0,
      });
      game.drops.push({ x:e.x + 16, y:e.y - 10, kind:'part', part, life:B.dropLife, t:0 });
    }
    if (game.rng.next() < B.dropHealRate)
      game.drops.push({ x:e.x - 14, y:e.y + 10, kind:'heal', value:B.dropHealValue, life:B.dropLife, t:0 });
    Effects.emit(game, 'kill', { enemy:e });
    if (e.boss) {
      game.bossDown++;
      game.bossAlive = Math.max(0, game.bossAlive - 1);
      game.crystals += CFG.BALANCE.bossCrystal;
      game.addLog('击败星核「' + e.name + '」 +' + CFG.SCORE.boss + ' 分 / +' + CFG.BALANCE.bossCrystal + ' 星尘', 'boss');
      game.toast('星核伏诛 · 遗物匣开启');
      game.offerReward('boss');
    }
    game.rewardKills++;
    if (game.rewardKills >= CFG.REWARD_KILL_STEP) {
      game.rewardKills = 0;
      game.offerReward('kills');
    }
  }

  function hurtPlayer(game, dmg) {
    const p = game.player;
    if (p.iframe > 0 || game.over) return false;
    let d = dmg;
    if (p.shield > 0) {
      const a = Math.min(p.shield, d);
      p.shield -= a; d -= a;
      Effects.emit(game, 'shield', { delta: -a });
      ring(game, p.x, p.y, { r0:p.radius, r1:p.radius + 22, life:0.25, color:'#7fd4e8' });
    }
    if (d > 0) {
      p.hp -= d;
      Effects.emit(game, 'hurt', { dmg:d });
      Audio.play('hurt');
      flash(game, 0.22); shake(game, 5);
      floatText(game, p.x, p.y - 22, '-' + Math.round(d), '#f08a8a');
      if (p.hp <= 0) { p.hp = 0; game.gameOver(); }
    }
    return true;
  }

  function doDash(game) {
    const p = game.player;
    if (p.dashCd > 0 || game.over) return false;
    let mx = FW.Input.moveX, my = FW.Input.moveY;
    if (Math.abs(mx) + Math.abs(my) < 0.1) { mx = p.aimX; my = p.aimY; }
    const m = Math.hypot(mx, my) || 1;
    p.dashX = mx / m; p.dashY = my / m;
    p.dashT = CFG.PLAYER.dashTime;
    p.iframe = CFG.PLAYER.dashIFrames;
    p.dashCd = CFG.PLAYER.dashCd * Math.max(0.35, 1 - ((p.pct && p.pct.dashCdr) || 0));
    Audio.play('dash');
    for (let i = 0; i < 10; i++) fx(game, p.x, p.y, {
      vx:-p.dashX * 140 + (Math.random()-0.5)*60, vy:-p.dashY * 140 + (Math.random()-0.5)*60,
      life:0.35, r:3, color:'#a8e6ff' });
    return true;
  }

  function update(game, dt) {
    const p = game.player, P = CFG.PLAYER;
    /* ---- 玩家 ---- */
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.iframe = Math.max(0, p.iframe - dt);
    p.hasteT = Math.max(0, p.hasteT - dt);
    if (p.hasteT <= 0) p.hasteAmt = 0;
    const haste = 1 + p.hasteAmt;
    const moveMul = 1 + ((p.pct && p.pct.moveSpeed) || 0);
    if (p.dashT > 0) {
      p.dashT -= dt;
      p.vx = p.dashX * P.dashSpeed; p.vy = p.dashY * P.dashSpeed;
      if (p.dashT <= 0) Effects.emit(game, 'dash', {});
    } else {
      let mx = FW.Input.moveX, my = FW.Input.moveY;
      const m = Math.hypot(mx, my);
      if (m > 1) { mx /= m; my /= m; }
      p.vx = mx * p.speed * haste * moveMul; p.vy = my * p.speed * haste * moveMul;
    }
    const prevX = p.x, prevY = p.y;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.moveDistAcc = (p.moveDistAcc || 0) + Math.hypot(p.x - prevX, p.y - prevY);
    while (p.moveDistAcc >= 55) {
      p.moveDistAcc -= 55;
      Effects.emit(game, 'move', {});
    }
    if (!FW.reduced && (Math.abs(p.vx) + Math.abs(p.vy)) > 40) {
      p.trail.push({ x:p.x, y:p.y, life:0.24, max:0.24 });
      if (p.trail.length > 14) p.trail.shift();
    }
    for (const t of p.trail) t.life -= dt;
    p.trail = p.trail.filter(t => t.life > 0);

    /* ---- 自动瞄准与普攻 ---- */
    const target = nearestEnemy(game, p.x, p.y);
    if (target) {
      const dx = target.x - p.x, dy = target.y - p.y, d = Math.hypot(dx, dy) || 1;
      p.aimX = dx / d; p.aimY = dy / d;
      p.fireAcc += dt * haste * (1 + ((p.pct && p.pct.fireRate) || 0));
      if (p.fireAcc >= p.fireInterval) {
        p.fireAcc = 0;
        const dmgShot = p.bulletDmg * (1 + ((p.pct && p.pct.bulletDmg) || 0));
        bullet(game, p.x + p.aimX * 14, p.y + p.aimY * 14, p.aimX, p.aimY,
               p.bulletSpeed, dmgShot, { pierce:0, color:'#bfe9ff' });
        Audio.play('shot');
      }
    } else p.fireAcc = Math.min(p.fireAcc, p.fireInterval);

    /* ---- 敌人生成（同一条时间轴 + 关卡系数） ---- */
    const stMod = game.stageMod || {};
    const s = CFG.scale(game.time);
    game.spawnAcc += dt * s.rate * (stMod.spawnMul || 1);
    const list = CFG.unlocked(game.time);
    const weights = list.map(e => e.weight);
    while (game.spawnAcc >= 1) {
      game.spawnAcc -= 1;
      if (game.enemies.length > CFG.BALANCE.enemyCap) break;
      const pos = spawnRingPos(game);
      const spawned = spawnEnemy(game, list[RNG.pickWeighted(weights, game.rng)], pos.x, pos.y);
      if (stMod.enemyHpMul) { spawned.hp *= stMod.enemyHpMul; spawned.hpMax = spawned.hp; }
      if (stMod.enemySpdMul) spawned.speed *= stMod.enemySpdMul;
    }

    /* ---- 星核按固定间隔依次登场（场上无星核时放出队列） ---- */
    const bossInt = stMod.bossInterval || CFG.BOSS_INTERVAL;
    while (game.time >= game.nextBossAt) {
      game.bossK++;
      game.bossQueue.push(game.bossK);
      game.nextBossAt += bossInt;
    }
    if (game.bossAlive === 0 && game.bossQueue.length) {
      const bk = game.bossQueue.shift();
      const be = spawnBoss(game, bk);
      if (be && stMod.bossHpMul) { be.hp = Math.round(be.hp * stMod.bossHpMul); be.hpMax = be.hp; }
    }

    /* ---- 敌人 AI ---- */
    for (const e of game.enemies) {
      if (e.dead) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.slow = Math.max(0, e.slow - dt);
      e.stunT = Math.max(0, (e.stunT || 0) - dt);
      e.fragileT = Math.max(0, (e.fragileT || 0) - dt);
      e.reactCd = Math.max(0, (e.reactCd || 0) - dt);
      if (e.elemT > 0) { e.elemT -= dt; if (e.elemT <= 0) e.elem = null; }
      if (e.burnT > 0) {
        e.burnT -= dt;
        e.burnAcc = (e.burnAcc || 0) + dt;
        if (e.burnAcc >= 0.5) {
          e.burnAcc -= 0.5;
          damageEnemy(game, e, e.burnDps * 0.5, { color:'#FF9A62' });
          if (e.dead) continue;
        }
      }
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      const nx = dx / d, ny = dy / d;
      const sp = e.stunT > 0 ? 0 : e.speed * (e.slow > 0 ? 0.58 : 1);
      let wx = nx, wy = ny;
      if (e.ranged) {
        const D = e.def;
        const want = e.range * D.keepRatio;
        wx = d > want ? nx : -nx * 0.6;
        wy = d > want ? ny : -ny * 0.6;
        e.shootCd -= dt;
        if (e.shootCd <= 0 && d < e.range * D.rangeMul) {
          e.shootCd = D.shootCd;
          game.ebullets.push({ x:e.x, y:e.y, vx:nx*D.bulletSpeed, vy:ny*D.bulletSpeed,
            dmg:e.dmg*D.bulletDmgMul, r:5, life:D.bulletLife });
        }
      }
      if (e.boss) {
        e.waveAcc += dt;
        if (e.waveAcc > 4.5) {
          e.waveAcc = 0;
          ring(game, e.x, e.y, { r0:20, r1:210, life:0.55, color:'#f0b47a', width:3 });
          if (d < 210) hurtPlayer(game, e.dmg * 0.8);
        }
      }
      e.vx = wx * sp + e.knockX; e.vy = wy * sp + e.knockY;
      e.knockX *= 0.86; e.knockY *= 0.86;
      e.x += e.vx * dt; e.y += e.vy * dt;
      // 圆形近似碰撞；接触后给双方一点分离位移，避免贴脸堆叠（非精确刚体）
      if (d < e.r + p.radius) {
        if (hurtPlayer(game, e.dmg)) {
          e.x -= nx * 12; e.y -= ny * 12;
          p.x += nx * 8; p.y += ny * 8;
        }
      }
    }
    // 群体让位：对近距离同类施加线性斥力，近似拥挤让位（只抽样邻域，O(n²) 有上限）
    const es = game.enemies;
    for (let i = 0; i < es.length; i++) {
      const a = es[i]; if (a.dead) continue;
      for (let j = i + 1; j < Math.min(es.length, i + 12); j++) {
        const b = es[j]; if (b.dead) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const rr = a.r + b.r + 4;
        const d2 = dx*dx + dy*dy;
        if (d2 > 0.01 && d2 < rr*rr) {
          const d = Math.sqrt(d2), f = (rr - d) / rr * 26 * dt;
          a.x -= dx/d*f; a.y -= dy/d*f; b.x += dx/d*f; b.y += dy/d*f;
        }
      }
    }
    game.enemies = game.enemies.filter(e => !e.dead);

    /* ---- 我方弹体 ---- */
    for (const b of game.bullets) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const e of game.enemies) {
        if (e.dead || b.hits.has(e)) continue;
        const dx = e.x - b.x, dy = e.y - b.y;
        if (dx*dx + dy*dy < (e.r + b.r) ** 2) {
          b.hits.add(e);
          let hitDmg = b.dmg;
          if (b.rangeDamageBonus > 0) {
            const distFromOrig = Math.min(340, Math.hypot(b.x - (b.originX || p.x), b.y - (b.originY || p.y)));
            hitDmg *= 1 + (distFromOrig / 340) * b.rangeDamageBonus;
          }
          damageEnemy(game, e, hitDmg, {
            color: b.color || (b.rule ? '#f0b47a' : '#cdefff'),
            element: b.element,
            shieldLeech: b.shieldLeech || 0,
          });
          Effects.emit(game, 'hit', { enemy:e, dmg:hitDmg, rule:b.rule });
          Audio.play('hit');
          if (b.pierce-- <= 0) { b.life = 0; break; }
        }
      }
    }
    game.bullets = game.bullets.filter(b => b.life > 0);

    /* ---- 敌方弹体 ---- */
    for (const b of game.ebullets) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      const dx = p.x - b.x, dy = p.y - b.y;
      if (dx*dx + dy*dy < (p.radius + b.r) ** 2) { hurtPlayer(game, b.dmg); b.life = 0; }
    }
    game.ebullets = game.ebullets.filter(b => b.life > 0);

    /* ---- 持续元素灼烧区 (余烬燃荒原) ---- */
    if (game.zones && game.zones.length) {
      for (const z of game.zones) {
        z.life -= dt;
        z.tick += dt;
        if (z.tick >= 0.45) {
          z.tick -= 0.45;
          for (const e of game.enemies) {
            if (!e.dead && (e.x - z.x) ** 2 + (e.y - z.y) ** 2 < z.r * z.r) {
              if (z.element === 'volt') e.stunT = Math.max(e.stunT || 0, 0.28);
              damageEnemy(game, e, z.dmg, { color: z.color || '#FF9A62', element: z.element || 'ember' });
            }
          }
        }
      }
      game.zones = game.zones.filter(z => z.life > 0);
    }

    /* ---- 地雷 ---- */
    for (const m of game.mines) {
      m.fuse -= dt;
      if (m.fuse <= 0) {
        m.done = true;
        ring(game, m.x, m.y, { r0:8, r1:m.r, life:0.4, color: m.color || '#f0b47a', width:3 });
        for (const e of game.enemies) {
          const dx = e.x - m.x, dy = e.y - m.y;
          if (dx*dx + dy*dy < m.r * m.r) damageEnemy(game, e, m.dmg, { color: m.color || '#f0b47a', element: m.element || 'ember' });
        }
        shake(game, 3);
      }
    }
    game.mines = game.mines.filter(m => !m.done);

    /* ---- 掉落吸附与拾取 ---- */
    const metaPickMul = (FW.Meta && FW.Meta.pickupBonusMul) ? FW.Meta.pickupBonusMul() : 1;
    const pctCry = (p.pct && p.pct.crystalGain) || 0;
    const pickupR = (CFG.PLAYER.pickupR + (p.pickupBonus || 0)) * (1 + pctCry * 0.55) * metaPickMul;
    for (const d of game.drops) {
      d.t += dt; d.life -= dt;
      const dx = p.x - d.x, dy = p.y - d.y, dist = Math.hypot(dx, dy) || 1;
      if (dist < pickupR * 2.4) {
        const pull = 150 * dt / Math.max(0.4, dist / 60);
        d.x += dx / dist * pull * 3; d.y += dy / dist * pull * 3;
      }
      if (dist < pickupR) {
        d.life = 0;
        if (d.kind === 'crystal') { game.crystals += Math.max(1, Math.round(d.value * (1 + pctCry))); Audio.play('pickup'); }
        else if (d.kind === 'heal') {
          const before = p.hp;
          p.hp = Math.min(p.hpMax, p.hp + d.value);
          if (p.hp === before) { game.crystals += CFG.BALANCE.healFullCrystal; }  // 满血也不空手
          Audio.play('pickup');
        } else if (d.kind === 'part') {
          // 库存满则转星尘，任何一次获取都有实际收益
          if (Data.addPart(game.inv, d.part)) {
            game.addLog('拾得 ' + Data.tierName(d.part) + '·' + Data.label(d.part), 'part');
          } else {
            game.crystals += CFG.BALANCE.partFullCrystal;
            game.addLog('部件库已满 → 转化 +' + CFG.BALANCE.partFullCrystal + ' 星尘', 'part');
          }
          Audio.play('reward');
        }
      }
    }
    game.drops = game.drops.filter(d => d.life > 0);

    /* ---- 特效寿命 ---- */
    for (const q of game.particles) { q.life -= dt; q.x += q.vx*dt; q.y += q.vy*dt; q.vx *= 0.94; q.vy *= 0.94; q.vy += q.grav*dt; }
    game.particles = game.particles.filter(q => q.life > 0);
    for (const r of game.rings) r.life -= dt;
    game.rings = game.rings.filter(r => r.life > 0);
    for (const c of game.chains) c.life -= dt;
    game.chains = game.chains.filter(c => c.life > 0);
    for (const f of game.floats) { f.life -= dt; f.y -= 26 * dt; }
    game.floats = game.floats.filter(f => f.life > 0);
    game.shake = Math.max(0, game.shake - dt * 22);
    game.flash = Math.max(0, game.flash - dt * 1.8);
    for (const f of game.frames) f.lock.pulse = Math.max(0, f.lock.pulse - dt * 3);
  }

  /* ---------------- 绘制 ---------------- */
  function poly(ctx, x, y, r, sides, rot) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + i / sides * TAU;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  /* 画布色板：形状与几何照常程序化绘制，颜色全部由 Monet HCT 主题派生 */
  function CV() { return (FW.Theme && FW.Theme.canvas) || {}; }
  function A(hex, a) {
    if (!FW.HCT) return hex;
    const n = FW.HCT.argbFromHex(hex || '#FFFFFF');
    return 'rgba(' + FW.HCT.redFromArgb(n) + ',' + FW.HCT.greenFromArgb(n) + ','
      + FW.HCT.blueFromArgb(n) + ',' + a + ')';
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x+r, y); ctx.lineTo(x+w-r, y); ctx.quadraticCurveTo(x+w, y, x+w, y+r);
    ctx.lineTo(x+w, y+h-r); ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
    ctx.lineTo(x+r, y+h); ctx.quadraticCurveTo(x, y+h, x, y+h-r);
    ctx.lineTo(x, y+r); ctx.quadraticCurveTo(x, y, x+r, y); ctx.closePath();
  }

  /* ★ 矢量重绘：按 Android 15/16/17 彩蛋图标体系绘制内部纹样与轮廓 */
  function enemyGlyph(ctx, shape, r, rot, cv, base, flash) {
    const ink = flash ? '#FFFFFF' : (cv.enemyRim || cv.playerEdge || '#DCEFFF');
    const V = FW.AospVectors;
    ctx.strokeStyle = A(ink, 0.68); ctx.fillStyle = A(ink, 0.78); ctx.lineWidth = Math.max(1, r * 0.09);
    switch (shape) {
      case 'diamond': { // 游离体：Android 17 旋涡风暴核心
        if (V && V.a17Spiral) {
          ctx.save(); ctx.scale(r * 0.62, r * 0.62);
          ctx.lineWidth = 0.16; ctx.lineCap = 'round';
          ctx.stroke(V.a17Spiral);
          ctx.restore();
        } else {
          poly(ctx, 0, 0, r * 0.42, 4, Math.PI / 4); ctx.stroke();
        }
        break;
      }
      case 'hex': { // 岩芯卫：Android 17 结晶六面体内核 + 裂隙刻线
        poly(ctx, 0, 0, r * 0.56, 6, 0); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-r * 0.46, -r * 0.15); ctx.lineTo(-r * 0.08, 0); ctx.lineTo(-r * 0.24, r * 0.40);
        ctx.moveTo(r * 0.46, -r * 0.10); ctx.lineTo(r * 0.12, r * 0.06);
        ctx.stroke();
        ctx.fillRect(-r * 0.10, -r * 0.10, r * 0.20, r * 0.20);
        break;
      }
      case 'tri': { // 掠影体：Android 16 彗弧双翼 + Sputnik 双目
        if (V && V.a16OrbitArc) {
          ctx.save(); ctx.scale(r * 0.72, r * 0.72);
          ctx.fill(V.a16OrbitArc);
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(-r * 0.16, -r * 0.04, r * 0.10, 0, TAU);
        ctx.arc(r * 0.16, -r * 0.04, r * 0.10, 0, TAU);
        ctx.fill();
        break;
      }
      case 'square': { // 远程哨艇：Android 15/16 Sputnik 胶囊头 + 十字雷达
        if (V && V.a15Dome) {
          ctx.save(); ctx.scale(r * 0.85, r * 0.85);
          ctx.stroke(V.a15Dome);
          ctx.restore();
        } else {
          ctx.strokeRect(-r * 0.50, -r * 0.50, r, r);
        }
        ctx.beginPath();
        ctx.moveTo(-r * 0.20, -r * 0.36); ctx.lineTo(-r * 0.44, -r * 0.68);
        ctx.moveTo(r * 0.20, -r * 0.36); ctx.lineTo(r * 0.44, -r * 0.68);
        ctx.stroke();
        break;
      }
      case 'oct': { // 巨构体：Android 17 结晶八角环 + 四向铆钉
        poly(ctx, 0, 0, r * 0.66, 8, Math.PI / 8); ctx.stroke();
        poly(ctx, 0, 0, r * 0.34, 8, 0); ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76, r * 0.09, 0, TAU);
          ctx.fill();
        }
        break;
      }
      case 'crown': { // 星核 Boss：Android 17 纹理行星核 + Cinnamon Bun 旋涡 + 结晶分片外冠
        if (V && V.drawClippedPlanetTexture) {
          V.drawClippedPlanetTexture(ctx, 0, 0, r * 0.72, 0, A(base, 0.85), A(ink, 0.35), 0);
        } else {
          ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, TAU); ctx.stroke();
        }
        if (V && V.a17Spiral) {
          ctx.save(); ctx.scale(r * 0.56, r * 0.56);
          ctx.strokeStyle = ink; ctx.lineWidth = 0.17; ctx.lineCap = 'round';
          ctx.stroke(V.a17Spiral);
          ctx.restore();
        }
        break;
      }
      case 'mote': { // 浮游群：MaterialShapes 星瓣孢子 + 中心核
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * TAU;
          ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, r * 0.12, 0, TAU); ctx.fill();
        }
        ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, TAU); ctx.stroke();
        break;
      }
      case 'comet': { // 彗迹体：Android 16 掠空彗弧
        if (V && V.a16OrbitArc) {
          ctx.save(); ctx.scale(r * 0.92, r * 0.92);
          ctx.fill(V.a16OrbitArc);
          ctx.restore();
        }
        ctx.beginPath(); ctx.arc(r * 0.22, -r * 0.10, r * 0.20, 0, TAU); ctx.fill();
        break;
      }
      case 'relay': { // 中继棱：Android 15 Sputnik 双极卫星信标
        if (V && V.drawSputnikBeacon) {
          V.drawSputnikBeacon(ctx, r * 0.78, ink, ink, 0);
        } else {
          poly(ctx, 0, 0, r * 0.56, 6, Math.PI / 6); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.56); ctx.lineTo(0, -r * 0.92);
          ctx.moveTo(-r * 0.22, -r * 0.92); ctx.lineTo(r * 0.22, -r * 0.92);
          ctx.stroke();
          ctx.beginPath(); ctx.arc(0, -r * 0.94, r * 0.09, 0, TAU); ctx.fill();
        }
        break;
      }
      case 'lancer': { // 突进艇：AOSP landroid 飞船轮廓小艇 + 舱盖视窗
        if (V && V.spaceship) {
          ctx.save(); ctx.scale(r * 0.075, r * 0.075);
          ctx.strokeStyle = ink; ctx.lineWidth = 2.0;
          ctx.stroke(V.spaceship);
          if (V.spaceshipVisor) {
            ctx.fillStyle = ink;
            ctx.fill(V.spaceshipVisor);
          }
          ctx.restore();
        } else {
          ctx.beginPath(); ctx.moveTo(r * 0.74, 0); ctx.lineTo(-r * 0.18, -r * 0.52);
          ctx.lineTo(-r * 0.04, 0); ctx.lineTo(-r * 0.18, r * 0.52); ctx.closePath(); ctx.stroke();
        }
        break;
      }
      case 'wraith': { // 回声群：三重同心相位弧 + 旋涡中心点
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(0, 0, r * (0.34 + i * 0.20), -Math.PI * 0.72 + i * 0.22, Math.PI * 0.28 + i * 0.22);
          ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(0, 0, r * 0.14, 0, TAU); ctx.fill();
        break;
      }
      default: break;
    }
    void rot; void base;
  }

  /* ===== Path2D 形状缓存 ===== */
  const shapeCache = new Map();
  let shapeThemeKey = '';

  function polyInto(pth, x, y, r, sides, rot) {
    for (let i = 0; i < sides; i++) {
      const a = rot + i / sides * TAU;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) pth.moveTo(px, py); else pth.lineTo(px, py);
    }
    pth.closePath();
  }

  function shapeFor(e) {
    const cv = CV(), H = FW.Theme;
    const rim = cv.enemyRim || '#F5F8F8';
    const themeKey = H ? [H.state.style, H.state.dark, H.seedHex].join('/') : 'none';
    if (themeKey !== shapeThemeKey) { shapeCache.clear(); shapeThemeKey = themeKey; }
    const key = [e.glyph, e.color, Math.round(e.r), rim, e.boss ? 1 : 0].join('|');
    const hit = shapeCache.get(key);
    if (hit) return hit;

    const r = e.r;
    const main = new Path2D();
    let tip = null;
    if (e.glyph === 'square') {
      main.rect(-r * 0.78, -r * 0.78, r * 1.56, r * 1.56);
    } else if (e.glyph === 'crown') {
      main.arc(0, 0, r * 0.88, 0, TAU);
      tip = new Path2D();
      // 星核外围结晶分片环（参考 android17_patch_adaptive_foreground.xml）
      for (let i = 0; i < 10; i++) {
        const a0 = i / 10 * TAU;
        const a1 = (i + 0.68) / 10 * TAU;
        const am = (a0 + a1) * 0.5;
        const rIn = r * 0.96, rOut = r * 1.32;
        tip.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
        tip.lineTo(Math.cos(a0) * rOut, Math.sin(a0) * rOut);
        tip.lineTo(Math.cos(am) * (rOut + r * 0.14), Math.sin(am) * (rOut + r * 0.14));
        tip.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
        tip.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
        tip.closePath();
      }
    } else {
      const sides = {
        hex: 6, tri: 3, oct: 8, diamond: 4, mote: 6, comet: 5,
        relay: 6, lancer: 3, wraith: 8,
      }[e.glyph] || 4;
      polyInto(main, 0, 0, r, sides, 0);
    }

    const s = {
      main, tip, rim,
      glowFill: A(e.color, e.boss ? 0.18 : 0.13),
      stroke: A(rim, e.boss ? 0.98 : 0.90),
      rimDash: A(rim, 0.50),
      lineWidth: e.boss ? 2.4 : 1.6,
    };
    shapeCache.set(key, s);
    if (shapeCache.size > 64) shapeCache.delete(shapeCache.keys().next().value);
    return s;
  }

  function drawEnemy(ctx, e, t) {
    const cv = CV(), r = e.r, flash = e.hitFlash > 0;
    const shape = shapeFor(e);
    const rim = shape.rim;

    ctx.translate(e.x, e.y);

    let ang = 0;
    if (e.motion === 'spin' || e.motion === 'orbit') ang = t * 0.55 + e.phase;
    else if (e.motion === 'bank') ang = Math.sin(t * 4 + e.phase) * 0.18;
    else if (e.motion === 'trail' || e.glyph === 'lancer') {
      const sp = Math.hypot(e.vx || 0, e.vy || 0);
      if (sp > 6) ang = Math.atan2(e.vy, e.vx);
    }
    const pulse = e.motion === 'pulse' ? 1 + Math.sin(t * 3 + e.phase) * 0.05 : 1;
    const flick = e.motion === 'flicker' ? 0.80 + 0.20 * Math.sin(t * 7 + e.phase) : 1;
    ctx.rotate(ang); ctx.scale(pulse, pulse);
    ctx.globalAlpha = flick;

    ctx.fillStyle = shape.glowFill;
    ctx.beginPath(); ctx.arc(0, 0, r * (e.boss ? 2.05 : 1.75), 0, TAU); ctx.fill();
    ctx.fillStyle = A(cv.surfaceContainerLowest || '#090F10', 0.42);
    ctx.beginPath(); ctx.ellipse(0, r * 0.82, r * 0.86, r * 0.24, 0, 0, TAU); ctx.fill();

    if (shape.tip) {
      ctx.fillStyle = A(cv.bossGlow || e.color, 0.48);
      ctx.fill(shape.tip);
      ctx.strokeStyle = shape.stroke; ctx.lineWidth = 1.4;
      ctx.stroke(shape.tip);
    }
    ctx.fillStyle = e.color;
    ctx.fill(shape.main);
    ctx.strokeStyle = shape.stroke; ctx.lineWidth = shape.lineWidth;
    ctx.stroke(shape.main);
    enemyGlyph(ctx, e.glyph, r, 0, cv, e.color, false);

    ctx.strokeStyle = shape.rimDash; ctx.lineWidth = 1;
    ctx.setLineDash([r * 0.20, r * 0.26]);
    ctx.beginPath(); ctx.arc(0, 0, r * 1.30, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);

    ctx.globalAlpha = 1;
    ctx.scale(1 / pulse, 1 / pulse); ctx.rotate(-ang);

    if (!FW.reduced) {
      const a = 0.32 + 0.22 * Math.sin(t * 2.4 + e.phase);
      ctx.strokeStyle = A(rim, a); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.30, 0, TAU); ctx.stroke();
    }

    if (e.motion === 'orbit' && !FW.reduced) {
      const oc = cv.enemyFamily ? (cv.enemyFamily[e.family] || rim) : rim;
      for (let i = 0; i < 2; i++) {
        const a = t * 1.1 + e.phase + i * Math.PI;
        ctx.fillStyle = A(oc, 0.92);
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.52, Math.sin(a) * r * 1.52, r * 0.13, 0, TAU); ctx.fill();
      }
    }
    if ((e.motion === 'trail' || e.glyph === 'lancer') && !FW.reduced) {
      const sp = Math.hypot(e.vx || 0, e.vy || 0) || 1;
      const dx = (e.vx || 0) / sp, dy = (e.vy || 0) / sp;
      for (let i = 1; i <= 3; i++) {
        ctx.fillStyle = A(cv.enemyTrail || e.color, 0.34 / i);
        ctx.beginPath(); ctx.arc(-dx * r * (0.9 + i * 0.5), -dy * r * (0.9 + i * 0.5), r * 0.22 / i, 0, TAU); ctx.fill();
      }
    }

    if (e.boss) {
      ctx.rotate(t * 0.28);
      ctx.strokeStyle = A(cv.bossGlow || cv.boss, 0.45); ctx.lineWidth = 1.4;
      ctx.setLineDash([r * 0.22, r * 0.30]);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.66, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = A(cv.boss, 0.32); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.38, 0, TAU); ctx.stroke();
      ctx.rotate(-t * 0.28);
      if (e.waveAcc > 3.6) {
        const k = (e.waveAcc - 3.6) / 0.9;
        ctx.strokeStyle = A(cv.boss, 0.18 + 0.4 * k); ctx.lineWidth = 2 + 2 * k;
        ctx.beginPath(); ctx.arc(0, 0, r * (1.1 + k * 2.4), 0, TAU); ctx.stroke();
      }
    }

    if (!e.boss && e.hp / e.hpMax < 0.35) {
      ctx.strokeStyle = A(rim, 0.35 + 0.35 * Math.abs(Math.sin(t * 6 + e.phase)));
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.46, 0, TAU); ctx.stroke();
    }

    if (e.elem) {
      const elDef = CFG.element(e.elem);
      if (elDef) {
        ctx.strokeStyle = A(elDef.color, 0.78);
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.62, 0, TAU * Math.min(1, (e.elemT || 1) / 4.5)); ctx.stroke();
      }
    }

    if (flash) {
      ctx.strokeStyle = A('#FFFFFF', 0.85); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.22, 0, TAU); ctx.stroke();
      ctx.fillStyle = A('#FFFFFF', 0.28);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, TAU); ctx.fill();
    }
    ctx.translate(-e.x, -e.y);
    drawHpBar(ctx, e);
  }

  function drawHpBar(ctx, e) {
    if (!e.boss && e.hp >= e.hpMax) return;
    const cv = CV();
    const w = e.boss ? 96 : Math.max(26, e.r * 2.5);
    const h = e.boss ? 6 : 4;
    const y = e.y - e.r - (e.boss ? 24 : 11);
    const x = e.x - w / 2;
    ctx.fillStyle = A(cv.surfaceContainerLowest || '#0D0C11', 0.88);
    roundRectPath(ctx, x - 1, y - 1, w + 2, h + 2, (h + 2) / 2); ctx.fill();
    const frac = Math.max(0, e.hp / e.hpMax);
    if (frac > 0) {
      ctx.fillStyle = e.boss ? (cv.boss || '#F0B47A') : (cv.hp || '#F2B8B5');
      roundRectPath(ctx, x, y, Math.max(h, w * frac), h, h / 2); ctx.fill();
    }
    if (e.boss) {
      ctx.strokeStyle = A(cv.onSurface || '#E5E1E9', 0.35); ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + w * i / 4, y); ctx.lineTo(x + w * i / 4, y + h); ctx.stroke(); }
      ctx.font = '600 11px system-ui, sans-serif'; ctx.textAlign = 'center';
      const tw = ctx.measureText(e.name).width + 14;
      ctx.fillStyle = A(cv.surfaceContainerHigh || '#2A2931', 0.92);
      roundRectPath(ctx, e.x - tw / 2, y - 19, tw, 15, 7); ctx.fill();
      ctx.fillStyle = cv.onSurface || '#E5E1E9';
      ctx.fillText(e.name, e.x, y - 8);
    }
  }

  function draw(ctx, game) {
    const { w, h, cam } = game.view;
    const ox = w / 2 - cam.x, oy = h / 2 - cam.y;
    const p = game.player;
    const V = FW.AospVectors;

    for (const r of game.rings) {
      const k = 1 - r.life / r.max;
      ctx.globalAlpha = (1 - k) * (r.soft ? 0.5 : 0.9);
      ctx.strokeStyle = r.color; ctx.lineWidth = r.width * (1 - k * 0.5);
      ctx.beginPath(); ctx.arc(r.x + ox, r.y + oy, r.r0 + (r.r1 - r.r0) * k, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const c of game.chains) {
      ctx.globalAlpha = Math.min(1, c.life / c.max * 1.6);
      ctx.strokeStyle = c.color || CV().bullet || '#BFE9FF'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(c.x1 + ox, c.y1 + oy); ctx.lineTo(c.x2 + ox, c.y2 + oy); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    if (game.zones && game.zones.length) {
      for (const z of game.zones) {
        const k = Math.max(0.2, z.life / z.max);
        ctx.fillStyle = A(z.color || '#FF9A62', 0.14 * k);
        ctx.beginPath(); ctx.arc(z.x + ox, z.y + oy, z.r, 0, TAU); ctx.fill();
        ctx.strokeStyle = A(z.color || '#FF9A62', 0.45 * k); ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    for (const m of game.mines) {
      const k = 1 - m.fuse / m.fuseMax;
      ctx.strokeStyle = A(m.color || CV().bulletRule || '#F0B47A', 0.35 + 0.5 * k); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(m.x + ox, m.y + oy, 6 + k * 5, 0, TAU); ctx.stroke();
    }

    for (const d of game.drops) {
      const bob = Math.sin(d.t * 4) * 3;
      ctx.save(); ctx.translate(d.x + ox, d.y + oy + bob);
      const c = CV();
      const col = d.kind === 'part' ? (c.part || '#C1A5F2') : d.kind === 'heal' ? (c.heal || '#8CE0A8') : (c.crystal || '#F0B47A');
      ctx.fillStyle = col; ctx.globalAlpha = Math.min(1, d.life / 3);
      ctx.rotate(d.t * 1.5);
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(5, 0); ctx.lineTo(0, 6); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
      if (d.kind === 'part') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.restore();
    }

    /* AOSP landroid 飞船航迹丝带（Track） */
    if (p.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < p.trail.length; i++) {
        const a0 = p.trail[i - 1], a1 = p.trail[i];
        const frac = a1.life / a1.max;
        ctx.globalAlpha = frac * 0.42;
        ctx.strokeStyle = CV().playerGlow || '#8FD3E8';
        ctx.lineWidth = Math.max(1.2, frac * 5.2);
        ctx.beginPath();
        ctx.moveTo(a0.x + ox, a0.y + oy);
        ctx.lineTo(a1.x + ox, a1.y + oy);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    ctx.save(); ctx.translate(ox, oy);
    for (const e of game.enemies) drawEnemy(ctx, e, game.time);
    ctx.restore();

    if (!FW.reduced) {
      const now = game.time;
      for (const e of game.enemies) {
        const age = now - (e.born === undefined ? now : e.born);
        if (age > 1.6) continue;
        const sx = e.x + ox, sy = e.y + oy;
        if (sx >= 0 && sx <= w && sy >= 0 && sy <= h) continue;
        const cx = Math.max(22, Math.min(w - 22, sx));
        const cy = Math.max(22, Math.min(h - 22, sy));
        const dir = Math.atan2(sy - h / 2, sx - w / 2);
        ctx.translate(cx, cy); ctx.rotate(dir);
        ctx.globalAlpha = (1 - age / 1.6) * 0.8;
        ctx.strokeStyle = CV().enemyRim || '#F5F8F8'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(9, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6);
        ctx.closePath(); ctx.stroke();
        ctx.rotate(-dir); ctx.translate(-cx, -cy);
      }
      ctx.globalAlpha = 1;
    }

    for (const b of game.ebullets) {
      ctx.fillStyle = CV().danger || '#D2707A';
      ctx.beginPath(); ctx.arc(b.x + ox, b.y + oy, b.r, 0, TAU); ctx.fill();
    }
    for (const b of game.bullets) {
      ctx.strokeStyle = b.rule ? (CV().bulletRule || '#F0B47A') : (CV().bullet || '#BFE9FF'); ctx.lineWidth = b.r;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x + ox, b.y + oy);
      ctx.lineTo(b.x + ox - b.vx * 0.024, b.y + oy - b.vy * 0.024);
      ctx.stroke();
    }

    /* ★ 玩家飞船：100% 采用 Android 14–17 Assets.kt 完整宇宙飞船（胶囊艇身 + 侧翼推进囊 + 透明舱盖 + 尾焰 + 着陆架 + 鼻锥遥测弧） */
    const cv = CV();
    const blink = p.iframe > 0 && Math.floor(game.time * 18) % 2 === 0;
    const shipScale = (p.radius / 8.5);
    const moving = Math.hypot(p.vx, p.vy) > 28;
    const legsOut = p.dashT > 0 || game.time < 2.4;

    ctx.save(); ctx.translate(p.x + ox, p.y + oy);
    if (!FW.reduced) {
      ctx.fillStyle = A(cv.playerGlow || '#E0E0FF', 0.16);
      ctx.beginPath(); ctx.arc(0, 0, p.radius * 2.2, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = blink ? 0.45 : 1;
    ctx.rotate(Math.atan2(p.aimY, p.aimX));

    if (V && V.drawSpaceshipFull) {
      const thrustScale =
        p.dashT > 0
          ? 1.5
          : moving
            ? 0.92 + 0.32 * Math.sin(game.time * 36)
            : 0.36 + 0.12 * Math.sin(game.time * 12);
      V.drawSpaceshipFull(ctx, shipScale, {
        hullColor: cv.player || '#34A853',
        edgeColor: A(cv.playerEdge || '#FFFFFF', 0.92),
        visorColor: A(cv.playerGlow || '#DCEFFF', 0.88),
        legColor: A(cv.onPrimary || '#FFFFFF', 0.88),
        thrustColor: p.dashT > 0 ? (cv.tertiary || '#61DD82') : (cv.playerGlow || '#FFE082'),
        reticleColor: A(cv.playerGlow || '#8FD3E8', 0.52),
        thrustScale,
        legsOut,
        showReticle: !FW.reduced,
      });
    } else {
      ctx.scale(shipScale, shipScale);
      ctx.fillStyle = cv.player || '#34A853';
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    if (p.shield > 0) {
      const k = Math.min(1, p.shield / CFG.PLAYER.shieldMax);
      const sr = p.radius + 9;
      ctx.strokeStyle = A(cv.shield || '#4F46E5', 0.35 + 0.40 * k); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x + ox, p.y + oy, sr, 0, TAU); ctx.stroke();
      ctx.strokeStyle = A(cv.shield || '#4F46E5', 0.20); ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(p.x + ox, p.y + oy, sr + 4, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (p.hasteT > 0) {
      ctx.strokeStyle = A(cv.tertiary || '#D18CB0', 0.55); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x + ox, p.y + oy, p.radius + 13 + Math.sin(game.time * 8) * 2, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x + ox, p.y + oy, p.radius + 17 - Math.sin(game.time * 8) * 2, 0, TAU); ctx.stroke();
    }

    for (const q of game.particles) {
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      ctx.beginPath(); ctx.arc(q.x + ox, q.y + oy, q.r * (q.life / q.max), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of game.floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.fillStyle = f.color; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x + ox, f.y + oy);
    }
    ctx.globalAlpha = 1;
    if (game.flash > 0) {
      ctx.fillStyle = A(CV().danger || '#DC7878', game.flash * 0.32);
      ctx.fillRect(0, 0, w, h);
    }
  }

  FW.Ent = {
    makePlayer, spawnEnemy, spawnBoss, spawnRingPos, nearestEnemy, bullet,
    damageEnemy, killEnemy, hurtPlayer, doDash, update, draw,
    grantShield, applyElement,
    fx, ring, floatText, shake, flash,
  };
})();
