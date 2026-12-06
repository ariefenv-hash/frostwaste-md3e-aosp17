/* effects.js —— 升级版多块规则与元素共鸣引擎：
   - 支持逻辑分支 (branch)：若血量/近敌/印记/末段/有盾则改写或增幅执行流，支持 ELSE 走副效果
   - 支持多重成语/元素算子叠加 (mods)：风声鹤唳动态加速、破釜沉舟残血暴涨、一气呵成递增段伤、画龙点睛末段暴击、移花接木吸血转盾
   - 支持全部五言单句诗律令效果 (寒星落九天/惊雷裂苍穹/孤舟横野渡/余烬燃荒原/长风破万里/霜月照归途) */
(function () {
  const FW = (window.FW = window.FW || {});
  const { CFG, Audio, Data } = FW;
  function CV() { return (FW.Theme && FW.Theme.canvas) || {}; }

  function fire(game, f) {
    const c = f.cache;
    if (!c || !c.ready) return;
    f.fires++;
    f.lock.total = c.segments;
    f.lock.segLeft = Math.min(44, f.lock.segLeft + c.segments);
    f.lock.timer = 0;
    f.lock.pulse = 1;
    Audio.play('rule');
    const Ent = FW.Ent;
    const elemColor = c.primaryElement ? c.primaryElement.color : (CV().ringRule || '#C1A5F2');
    Ent.ring(game, game.player.x, game.player.y,
      { r0:8, r1:52, life:0.32, color: elemColor, width:2, soft:true });
    game.ruleLog(f, c.segments);
  }

  function emit(game, event, payload) {
    for (const f of game.frames) {
      const c = f.cache;
      if (!c || !c.ready) continue;
      if (c.cond.kind !== 'event' || c.cond.event !== event) continue;
      f.tally++;
      let guard = 0;
      while (f.tally >= c.threshold && guard++ < 8) {
        f.tally -= c.threshold;
        fire(game, f);
      }
    }
    void payload;
  }

  function countNearEnemies(game, radius) {
    const p = game.player;
    const r2 = radius * radius;
    let cnt = 0;
    for (const e of game.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - p.y;
      if (dx * dx + dy * dy < r2) cnt++;
    }
    return cnt;
  }

  function tick(game, dt) {
    const p = game.player;
    const nearCount = countNearEnemies(game, CFG.NEAR_RADIUS);
    game.nearAcc += dt;
    while (game.nearAcc >= CFG.NEAR_TICK) {
      game.nearAcc -= CFG.NEAR_TICK;
      if (nearCount > 0) emit(game, 'near', { nearCount });
    }

    const stageMult = (game.stageMod && game.stageMod.chargeMul) ? game.stageMod.chargeMul : 1;
    const playerChargeMult = 1 + ((p && p.chargeBonus) || 0) + ((p && p.pct && p.pct.chargeRate) || 0);

    for (const f of game.frames) {
      const c = f.cache;
      if (!c || !c.ready) continue;
      if (c.cond.kind === 'clock') {
        const craneBonus = c.modifiers && c.modifiers.nearSpeedup
          ? Math.min(0.60, nearCount * c.modifiers.nearSpeedup)
          : 0;
        const elemBonus = (game.stageMod && game.stageMod.frostVoltBoost && (c.elements.includes('frost') || c.elements.includes('volt')))
          ? 0.15 : 0;
        f.clock += dt * (1 + craneBonus + elemBonus) * stageMult * playerChargeMult;
        let guard = 0;
        while (f.clock >= c.threshold && guard++ < 8) {
          f.clock -= c.threshold;
          fire(game, f);
        }
      }
      const L = f.lock;
      if (L.segLeft > 0) {
        L.timer += dt;
        let guard = 0;
        while (L.timer >= CFG.FRAME_SEG_DELAY && L.segLeft > 0 && guard++ < 12) {
          L.timer -= CFG.FRAME_SEG_DELAY;
          L.segLeft--;
          exec(game, f, L.total - L.segLeft, L.total);
        }
      }
    }
    void p;
  }

  function execEffect(game, f, effectDef, rawPower, modState, elementId, elemList) {
    const Ent = FW.Ent;
    const p = game.player;
    const E = effectDef;
    const elemColor = (elementId && CFG.element(elementId)?.color) || CV().bulletRule || '#F0B47A';

    const target = Ent.nearestEnemy(game, p.x, p.y);
    let ax = p.aimX, ay = p.aimY;
    if (target) {
      const d = Math.hypot(target.x - p.x, target.y - p.y) || 1;
      ax = (target.x - p.x) / d; ay = (target.y - p.y) / d;
    }

    const radMul = 1 + (modState.radiusBonus || 0);
    const spdMul = 1 + (modState.speedBonus || 0);
    const dmgOpt = {
      color: elemColor,
      element: elementId || E.element || null,
      shieldLeech: modState.shieldLeech || 0,
      elemList,
    };

    switch (E.id) {
      case 'volley': {
        const shots = (E.shots || 5) + (modState.extraShots || 0);
        for (let i = 0; i < shots; i++) {
          const a = Math.atan2(ay, ax) + (i - (shots - 1) / 2) * E.spread;
          Ent.bullet(game, p.x, p.y, Math.cos(a), Math.sin(a),
            CFG.PLAYER.bulletSpeed * E.speedMul * spdMul, rawPower * E.per,
            {
              pierce: E.pierce + (modState.pierceBonus || 0),
              r: 4, color: elemColor, rule: true,
              element: dmgOpt.element,
              rangeDamageBonus: modState.rangeDamageBonus || 0,
              shieldLeech: dmgOpt.shieldLeech,
              originX: p.x, originY: p.y,
            });
        }
        break;
      }
      case 'nova': {
        const R = Math.min(E.rCap * radMul, (E.rBase + rawPower * E.rPer) * radMul);
        Ent.ring(game, p.x, p.y, { r0:12, r1:R, life:0.42, color: elemColor, width:3 });
        for (const e of game.enemies) {
          const dx = e.x - p.x, dy = e.y - p.y;
          if (dx*dx + dy*dy < R*R) Ent.damageEnemy(game, e, rawPower, dmgOpt);
        }
        Ent.shake(game, 2);
        break;
      }
      case 'chain':
      case 'verse_volt': {
        let cur = target, from = { x:p.x, y:p.y };
        const hit = new Set();
        const jumps = (E.jumps || 3) + (modState.extraShots ? 1 : 0);
        for (let i = 0; i < jumps && cur; i++) {
          hit.add(cur);
          game.chains.push({ x1:from.x, y1:from.y, x2:cur.x, y2:cur.y, life:0.28, max:0.28, color: elemColor });
          const jDmg = rawPower * Math.max(0.45, 1 - i * (E.falloff || 0.12));
          Ent.damageEnemy(game, cur, jDmg, dmgOpt);
          if (E.id === 'verse_volt') {
            Ent.ring(game, cur.x, cur.y, { r0:4, r1:46 * radMul, life:0.28, color: elemColor, width:2 });
          }
          from = { x:cur.x, y:cur.y };
          let nxt = null, bd = (E.jumpRange * radMul) ** 2;
          for (const e of game.enemies) {
            if (e.dead || hit.has(e)) continue;
            const dx = e.x - from.x, dy = e.y - from.y, d2 = dx*dx + dy*dy;
            if (d2 < bd) { bd = d2; nxt = e; }
          }
          cur = nxt;
        }
        break;
      }
      case 'heal': {
        const before = p.hp;
        p.hp = Math.min(p.hpMax, p.hp + rawPower);
        if (p.hp === before) {
          Ent.grantShield(game, rawPower * (E.shieldRatio || 0.5));
        }
        Ent.floatText(game, p.x, p.y - 26, '+' + Math.round(rawPower), CV().heal || '#8CE0A8');
        break;
      }
      case 'shield': {
        const added = Ent.grantShield(game, rawPower);
        if (added <= 0.5) p.hp = Math.min(p.hpMax, p.hp + rawPower * (E.healRatio || 0.4));
        break;
      }
      case 'pull': {
        const R = Math.min(E.rCap * radMul, (E.rBase + rawPower * E.rPer) * radMul);
        Ent.ring(game, p.x, p.y, { r0:R, r1:20, life:0.5, color: elemColor, width:2 });
        for (const e of game.enemies) {
          const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
          if (d < R) {
            e.x += dx / d * rawPower * E.pullPer; e.y += dy / d * rawPower * E.pullPer;
            e.slow = Math.max(e.slow || 0, E.slow);
            Ent.applyElement(game, e, dmgOpt.element, rawPower * 0.35);
          }
        }
        break;
      }
      case 'mine': {
        game.mines.push({
          x:p.x, y:p.y, fuse:E.fuse, fuseMax:E.fuse,
          r:Math.min(E.rCap * radMul, (E.rBase + rawPower * E.rPer) * radMul),
          dmg:rawPower * E.dmgMul,
          element: dmgOpt.element, color: elemColor,
        });
        break;
      }
      case 'haste': {
        p.hasteAmt = Math.min(E.cap, Math.max(p.hasteAmt, rawPower));
        p.hasteT = E.tBase + rawPower * E.tPer;
        break;
      }
      case 'verse_frost': {
        const strikes = (E.strikes || 3) + (modState.extraShots ? 1 : 0);
        const R = Math.min(E.rCap * radMul, (E.rBase + rawPower * E.rPer) * radMul);
        for (let i = 0; i < strikes; i++) {
          const cand = game.enemies.length
            ? game.enemies[Math.floor(game.rng.next() * game.enemies.length)]
            : null;
          const cx = cand ? cand.x + (game.rng.next() - 0.5) * 40 : p.x + Math.cos(i * 2.1) * 90;
          const cy = cand ? cand.y + (game.rng.next() - 0.5) * 40 : p.y + Math.sin(i * 2.1) * 90;
          Ent.ring(game, cx, cy, { r0:6, r1:R, life:0.42, color: elemColor, width:2.5 });
          for (const e of game.enemies) {
            const dx = e.x - cx, dy = e.y - cy;
            if (dx*dx + dy*dy < R*R) {
              e.slow = Math.max(e.slow || 0, 2.4);
              Ent.damageEnemy(game, e, rawPower * 0.92, dmgOpt);
            }
          }
        }
        break;
      }
      case 'verse_tide': {
        const R = Math.min(E.rCap * radMul, (E.rBase + rawPower * E.rPer) * radMul);
        Ent.ring(game, p.x, p.y, { r0:14, r1:R, life:0.46, color: elemColor, width:3 });
        for (const e of game.enemies) {
          const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
          if (d < R) {
            e.knockX += (dx / d) * 145;
            e.knockY += (dy / d) * 145;
            Ent.damageEnemy(game, e, rawPower * 0.88, dmgOpt);
          }
        }
        Ent.grantShield(game, E.shieldGain || 5);
        break;
      }
      case 'verse_ember': {
        const cnt = (E.meteors || 4) + (modState.extraShots ? 1 : 0);
        const R = Math.min(E.rCap * radMul, (E.rBase + rawPower * E.rPer) * radMul);
        for (let i = 0; i < cnt; i++) {
          const a = Math.atan2(ay, ax) + (i / cnt) * Math.PI * 2;
          const dist = 75 + game.rng.next() * 70;
          const zx = p.x + Math.cos(a) * dist, zy = p.y + Math.sin(a) * dist;
          Ent.ring(game, zx, zy, { r0:4, r1:R, life:0.35, color: elemColor, width:2 });
          if (game.zones && game.zones.length < 24) {
            game.zones.push({ x:zx, y:zy, r:R, life:2.8, max:2.8, tick:0, dmg:rawPower * 0.42, element:dmgOpt.element, color:elemColor });
          }
          for (const e of game.enemies) {
            const dx = e.x - zx, dy = e.y - zy;
            if (dx*dx + dy*dy < R*R) Ent.damageEnemy(game, e, rawPower * 0.72, dmgOpt);
          }
        }
        break;
      }
      case 'verse_astral': {
        const shots = 1 + (modState.extraShots ? 2 : 0);
        for (let i = 0; i < shots; i++) {
          const a = Math.atan2(ay, ax) + (i - (shots - 1) / 2) * 0.14;
          Ent.bullet(game, p.x, p.y, Math.cos(a), Math.sin(a),
            CFG.PLAYER.bulletSpeed * E.speedMul * spdMul, rawPower * E.dmgMul,
            {
              pierce: (E.pierce || 4) + (modState.pierceBonus || 0),
              r: 6.5, color: elemColor, rule: true,
              element: dmgOpt.element,
              rangeDamageBonus: (modState.rangeDamageBonus || 0) + 0.15,
              shieldLeech: dmgOpt.shieldLeech,
              originX: p.x, originY: p.y,
            });
        }
        break;
      }
      case 'verse_moon': {
        const R = Math.min(E.rCap * radMul, (E.rBase + rawPower * E.rPer) * radMul);
        Ent.ring(game, p.x, p.y, { r0:10, r1:R, life:0.45, color: elemColor, width:2.5 });
        for (const e of game.enemies) {
          const dx = e.x - p.x, dy = e.y - p.y;
          if (dx*dx + dy*dy < R*R) Ent.damageEnemy(game, e, rawPower * 0.85, dmgOpt);
        }
        p.hp = Math.min(p.hpMax, p.hp + (E.healGain || 6));
        Ent.grantShield(game, E.shieldGain || 4);
        break;
      }
      case 'verse_nova_star': {
        const bolts = (E.shots || 6) + (modState.extraShots || 0);
        const cands = game.enemies.filter(e => !e.dead).slice(0, bolts);
        for (let i = 0; i < bolts; i++) {
          const tgt = cands[i % Math.max(1, cands.length)];
          const ang = tgt
            ? Math.atan2(tgt.y - p.y, tgt.x - p.x) + (i >= cands.length ? (i - cands.length) * 0.15 : 0)
            : Math.atan2(ay, ax) + (i / bolts) * Math.PI * 2;
          Ent.bullet(game, p.x, p.y, Math.cos(ang), Math.sin(ang),
            CFG.PLAYER.bulletSpeed * (E.speedMul || 1.25) * spdMul, rawPower * (E.per || 0.55),
            {
              pierce: (E.pierce || 2) + (modState.pierceBonus || 0),
              r: 4.5, color: elemColor, rule: true,
              element: dmgOpt.element,
              rangeDamageBonus: modState.rangeDamageBonus || 0,
              shieldLeech: dmgOpt.shieldLeech,
              originX: p.x, originY: p.y,
            });
        }
        break;
      }
      case 'verse_frost_blade': {
        const R = Math.min(E.rCap * radMul, (E.rBase + rawPower * E.rPer) * radMul);
        const aimAng = Math.atan2(ay, ax);
        Ent.ring(game, p.x + Math.cos(aimAng) * R * 0.25, p.y + Math.sin(aimAng) * R * 0.25,
          { r0:18, r1:R, life:0.38, color: elemColor, width:3.5 });
        for (const e of game.enemies) {
          if (e.dead) continue;
          const dx = e.x - p.x, dy = e.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < R) {
            const angDiff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aimAng), Math.cos(Math.atan2(dy, dx) - aimAng)));
            if (angDiff <= Math.PI * 0.62 || dist < 44) {
              e.slow = Math.max(e.slow || 0, 3.0);
              Ent.damageEnemy(game, e, rawPower * 1.05, dmgOpt);
            }
          }
        }
        break;
      }
      case 'verse_volt_cage': {
        const R = Math.min(E.rCap * radMul, (E.rBase + rawPower * E.rPer) * radMul);
        const tx = target ? target.x : p.x + ax * 110;
        const ty = target ? target.y : p.y + ay * 110;
        Ent.ring(game, tx, ty, { r0:10, r1:R, life:0.42, color: elemColor, width:2.5 });
        if (game.zones && game.zones.length < 28) {
          game.zones.push({ x:tx, y:ty, r:R, life:3.2, max:3.2, tick:0, dmg:rawPower * 0.45, element:dmgOpt.element || 'volt', color:elemColor });
        }
        for (const e of game.enemies) {
          if (!e.dead && (e.x - tx) ** 2 + (e.y - ty) ** 2 < R * R) {
            Ent.damageEnemy(game, e, rawPower * 0.72, dmgOpt);
          }
        }
        break;
      }
      case 'verse_ember_halo': {
        const R = Math.min(E.rCap * radMul, (E.rBase + rawPower * E.rPer) * radMul);
        Ent.ring(game, p.x, p.y, { r0:10, r1:R, life:0.42, color: elemColor, width:3 });
        p.hasteAmt = Math.min(0.9, Math.max(p.hasteAmt || 0, 0.25));
        p.hasteT = Math.max(p.hasteT || 0, 1.5);
        for (const e of game.enemies) {
          const dx = e.x - p.x, dy = e.y - p.y, dist = Math.hypot(dx, dy) || 1;
          if (dist < R) {
            e.knockX += (dx / dist) * 115;
            e.knockY += (dy / dist) * 115;
            Ent.damageEnemy(game, e, rawPower * 0.92, dmgOpt);
          }
        }
        break;
      }
      default: break;
    }
    void f;
  }

  function exec(game, f, segIdx, totalSegs) {
    const Ent = FW.Ent;
    const c = f.cache, p = game.player;
    const M = c.modifiers || {};
    let P = c.power * (1 + ((p && p.pct && p.pct.rulePower) || 0));

    Audio.play('seg');
    const elemColor = c.primaryElement ? c.primaryElement.color : (c.qe >= 1.9 ? (CV().bulletRule || '#F0B47A') : (CV().ring || '#8FD3E8'));
    Ent.ring(game, p.x, p.y, { r0:4, r1:26 + segIdx * 2, life:0.22, color: elemColor, width:1.5, soft:true });
    Ent.fx(game, p.x, p.y, { vx:(Math.random()-0.5)*120, vy:(Math.random()-0.5)*120,
      life:0.3, r:2.4, color: elemColor });

    // Idiom: 浴火重生 (segment heal)
    if (M.healOnSeg && M.healOnSeg > 0) {
      p.hp = Math.min(p.hpMax, p.hp + M.healOnSeg);
    }

    // Idiom: 一气呵成 (per segment ramp)
    if (M.rampPerSeg && segIdx > 1) {
      P *= 1 + (segIdx - 1) * M.rampPerSeg;
    }
    // Idiom: 破釜沉舟 (low hp boost)
    if (M.lowHpBoost && p.hp / Math.max(1, p.hpMax) <= 0.55) {
      P *= 1 + M.lowHpBoost;
    }
    // Idiom: 画龙点睛 (finisher segment crit)
    const isLast = segIdx >= (totalSegs || c.segments);
    const modLocal = { ...M };
    if (isLast && M.finisherMul && M.finisherMul > 1) {
      P *= M.finisherMul;
      modLocal.pierceBonus = (modLocal.pierceBonus || 0) + 2;
      Ent.ring(game, p.x, p.y, { r0:10, r1:65, life:0.26, color:'#FFD678', width:2 });
      emit(game, 'crit', { source: 'finisher', frame: f });
    }

    // Rotate through frame's stacked elements on multi-segment fire so single-frame combos react!
    const elems = c.elements && c.elements.length ? c.elements : [];
    const activeElem = elems.length ? elems[(segIdx - 1) % elems.length] : null;

    // Logic Branch Execution (IF / ELSE)
    const br = c.branch;
    let runPrimary = true;
    let triggerAlt = false;
    let altScale = 0.78;

    if (br) {
      switch (br.id) {
        case 'if_lowhp':
          if (p.hp / Math.max(1, p.hpMax) < 0.55) P *= 1.55;
          else Ent.grantShield(game, 6);
          break;
        case 'if_crowd': {
          const nearCnt = countNearEnemies(game, CFG.NEAR_RADIUS);
          if (nearCnt >= 3) {
            modLocal.radiusBonus = (modLocal.radiusBonus || 0) + 0.45;
            triggerAlt = true;
          } else {
            P *= 1.30;
          }
          break;
        }
        case 'if_elem': {
          const t = Ent.nearestEnemy(game, p.x, p.y);
          if (t && t.elem) P *= 1.45;
          else P *= 1.05;
          break;
        }
        case 'if_alt':
          if (isLast) {
            P *= 1.9;
            modLocal.pierceBonus = (modLocal.pierceBonus || 0) + 2;
            triggerAlt = true;
          }
          break;
        case 'if_else_guard':
          if (p.shield > 0.5) {
            P *= 1.35;
          } else {
            if (c.altEffect) {
              runPrimary = false;
              triggerAlt = true;
            } else {
              Ent.grantShield(game, 14);
            }
          }
          break;
        case 'if_boss': {
          const t = Ent.nearestEnemy(game, p.x, p.y);
          if (t && (t.boss || t.hpMax >= 80)) {
            P *= 1.65;
            modLocal.pierceBonus = (modLocal.pierceBonus || 0) + 3;
          } else {
            modLocal.radiusBonus = (modLocal.radiusBonus || 0) + 0.35;
          }
          break;
        }
        case 'if_moving': {
          const spdNow = Math.hypot(p.vx || 0, p.vy || 0);
          if (spdNow > p.speed * 0.45 || p.dashT > 0) {
            P *= 1.35;
            modLocal.speedBonus = (modLocal.speedBonus || 0) + 0.40;
          } else {
            Ent.grantShield(game, 5);
            if (c.altEffect) triggerAlt = true;
          }
          break;
        }
        case 'if_chain_alt':
          if (c.altEffect) {
            P *= 0.85;
            altScale = 0.85;
            triggerAlt = true;
          } else {
            P *= 1.25;
          }
          break;
        default: break;
      }
    } else if (isLast && c.altEffect) {
      triggerAlt = true;
    }

    if (runPrimary) {
      execEffect(game, f, c.effect, P, modLocal, activeElem, elems);
    }
    if (triggerAlt && c.altEffect) {
      execEffect(game, f, c.altEffect, P * altScale, modLocal, elems[1] || activeElem, elems);
    }

    void Data;
  }

  FW.Effects = { emit, tick, fire, exec };
})();
