/* world.js —— 星域：无边界、确定性、零贴图、AOSP 17 landroid 矢量星图。
   二次转化自 AOSP 17 packages/EasterEgg (Universe.kt / Assets.kt / VisibleUniverse.kt)：
   恒星—行星纹理（texture_planet17 / bands / offset_circles）—开普勒轨道—Android 16 彗弧—Sputnik 信标。
   所有填充与描边严格由 Monet HCT 画布色板驱动，视口外自动裁剪。 */
(function () {
  const FW = (window.FW = window.FW || {});
  const { CFG, RNG } = FW;
  const { hash3, chunkOf } = RNG;
  const cache = new Map();
  const TAU = Math.PI * 2;

  function A(hex, a) {
    if (!FW.HCT) return hex;
    const n = FW.HCT.argbFromHex(hex);
    return 'rgba(' + FW.HCT.redFromArgb(n) + ',' + FW.HCT.greenFromArgb(n) + ','
      + FW.HCT.blueFromArgb(n) + ',' + a + ')';
  }

  function getChunk(cx, cy) {
    const key = cx + ',' + cy;
    let c = cache.get(key);
    if (c) return c;
    const seed = CFG.WORLD_SEED;
    const bi = Math.floor(hash3(cx, cy, 1, seed) * CFG.BIOMES.length);
    const biome = CFG.BIOMES[bi];
    const n = Math.min(CFG.WORLD_DECO_PER_CHUNK, biome.density + Math.floor(hash3(cx, cy, 2, seed) * 4));
    const decos = [];
    for (let i = 0; i < n; i++) {
      const j = i * 11 + 3;
      decos.push({
        x: hash3(cx, cy, j, seed) * CFG.CHUNK,
        y: hash3(cx, cy, j + 1, seed) * CFG.CHUNK,
        size: 10 + hash3(cx, cy, j + 2, seed) * 26,
        rot: hash3(cx, cy, j + 3, seed) * TAU,
        tone: hash3(cx, cy, j + 4, seed),
        tall: hash3(cx, cy, j + 5, seed) > 0.62,
        texIdx: Math.floor(hash3(cx, cy, j + 6, seed) * 8), // AOSP Assets.kt 10 纹理中的 8 个默认变体
      });
    }
    // 恒星场：每分块一组确定性星点 + 少量 4 向星芒星
    const stars = [];
    const sc = 28 + Math.floor(hash3(cx, cy, 71, seed) * 22);
    for (let i = 0; i < sc; i++) {
      const k = i * 7 + 101;
      stars.push({
        x: hash3(cx, cy, k, seed) * CFG.CHUNK,
        y: hash3(cx, cy, k + 1, seed) * CFG.CHUNK,
        r: 0.55 + hash3(cx, cy, k + 2, seed) * 1.65,
        a: 0.20 + hash3(cx, cy, k + 3, seed) * 0.65,
        flare: hash3(cx, cy, k + 4, seed) > 0.88,
      });
    }
    // 主星 + 开普勒行星轨道 + 纹理行星（Universe.kt）
    const starR = 7 + hash3(cx, cy, 211, seed) * 15;
    const orbitR = starR * 2.4 + hash3(cx, cy, 213, seed) * 92;
    const planetAngle = hash3(cx, cy, 215, seed) * TAU;
    const planetR = 7 + hash3(cx, cy, 216, seed) * 10;
    const planetTex = Math.floor(hash3(cx, cy, 218, seed) * 6);
    const hasFlag = (cx === 0 && cy === 0) || hash3(cx, cy, 220, seed) > 0.78;
    c = {
      cx, cy, bi, decos, stars, starR, orbitR,
      starX: CFG.CHUNK * (0.28 + hash3(cx, cy, 217, seed) * 0.44),
      starY: CFG.CHUNK * (0.28 + hash3(cx, cy, 219, seed) * 0.44),
      planetAngle, planetR, planetTex, hasFlag,
    };
    cache.set(key, c);
    if (cache.size > 220) cache.delete(cache.keys().next().value);
    return c;
  }

  function visual(bi) {
    const c = FW.Theme && FW.Theme.canvas;
    return (c && c.biomes && c.biomes[bi]) || CFG.BIOMES[bi];
  }
  function canvas() { return (FW.Theme && FW.Theme.canvas) || {}; }
  function biomeAt(x, y) {
    const bi = getChunk(chunkOf(x, CFG.CHUNK), chunkOf(y, CFG.CHUNK)).bi;
    return visual(bi);
  }

  /* 六种 Android 15/16/17 彩蛋星域地标：
     planet(17纹理行星) / orbit(16彗弧轨道) / station(15 Sputnik探针) /
     nebula(17旋涡星云) / beacon(着陆旗标信标) / comet(16掠空彗迹) */
  function drawDeco(ctx, d, biome, sx, sy) {
    const s = d.size, t = d.tone;
    const cv = canvas();
    const V = FW.AospVectors;
    const edge = cv.decoEdge || 'rgba(160,210,225,0.28)';

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(d.rot);
    ctx.globalAlpha = 0.44 + t * 0.36;
    ctx.fillStyle = biome.deco;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.1;

    switch (biome.shape) {
      case 'orbit': {
        // Android 16 轨道环 + 纹理星球
        const r = s * 0.44;
        if (V && V.drawClippedPlanetTexture) {
          V.drawClippedPlanetTexture(ctx, 0, 0, r, d.texIdx, biome.deco, A(cv.groundBase || '#0D141C', 0.42), d.rot);
        } else {
          ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
        }
        ctx.strokeStyle = A(cv.origin || biome.deco, 0.55);
        ctx.beginPath(); ctx.ellipse(0, 0, s * 0.96, s * 0.30, 0.25, 0, TAU); ctx.stroke();
        if (V && V.a16OrbitArc) {
          ctx.save();
          ctx.scale(s * 0.9, s * 0.9);
          ctx.fillStyle = A(cv.tertiary || biome.deco, 0.55);
          ctx.fill(V.a16OrbitArc);
          ctx.restore();
        }
        break;
      }
      case 'station': {
        // Android 15/16 Sputnik 探针 + 双天线 + 对称太阳能翼 + 脉冲信标波
        const pulse = FW.reduced ? 0 : (((FW.Game && FW.Game.time) || 0) * 0.55 + t) % 1;
        if (V && V.drawSputnikBeacon) {
          V.drawSputnikBeacon(ctx, s, biome.deco, edge, pulse);
        } else {
          ctx.fillRect(-s * 0.88, -s * 0.12, s * 0.56, s * 0.24);
          ctx.fillRect(s * 0.32, -s * 0.12, s * 0.56, s * 0.24);
          ctx.beginPath(); ctx.arc(0, 0, s * 0.26, 0, TAU); ctx.fill();
        }
        break;
      }
      case 'nebula': {
        // Android 17 Cinnamon Bun 旋涡云团
        for (let k = 3; k >= 1; k--) {
          ctx.globalAlpha = (0.09 + t * 0.08) * (4 - k) / 3;
          ctx.beginPath(); ctx.arc(0, 0, s * 0.38 * k, 0, TAU); ctx.fill();
        }
        if (V && V.a17Spiral) {
          ctx.globalAlpha = 0.45 + t * 0.25;
          ctx.save();
          ctx.scale(s * 0.72, s * 0.72);
          ctx.strokeStyle = biome.deco;
          ctx.lineWidth = 0.16;
          ctx.lineCap = 'round';
          ctx.stroke(V.a17Spiral);
          ctx.restore();
        }
        break;
      }
      case 'beacon': {
        // Landroid 着陆信标 + 旗帜
        ctx.fillStyle = biome.deco;
        ctx.fillRect(-s * 0.07, -s * (d.tall ? 1.2 : 0.75), s * 0.14, s * (d.tall ? 1.6 : 1.05));
        ctx.beginPath(); ctx.arc(0, -s * (d.tall ? 1.2 : 0.75), s * 0.18, 0, TAU); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -s * (d.tall ? 1.15 : 0.70));
        ctx.lineTo(s * 0.48, -s * (d.tall ? 0.96 : 0.52));
        ctx.lineTo(0, -s * (d.tall ? 0.76 : 0.32));
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'comet': {
        // Android 16 弧线彗迹
        if (V && V.a16OrbitArc) {
          ctx.save();
          ctx.scale(s * 1.1, s * 1.1);
          ctx.fillStyle = biome.deco;
          ctx.fill(V.a16OrbitArc);
          ctx.restore();
          ctx.beginPath(); ctx.arc(s * 0.52, -s * 0.22, s * 0.18, 0, TAU); ctx.fill();
        } else {
          ctx.strokeStyle = biome.deco; ctx.lineWidth = 2 + t * 2;
          ctx.beginPath(); ctx.moveTo(-s * 1.1, s * 0.35); ctx.lineTo(s * 0.25, -s * 0.12); ctx.stroke();
          ctx.beginPath(); ctx.arc(s * 0.25, -s * 0.12, s * 0.20, 0, TAU); ctx.fill();
        }
        break;
      }
      default: {
        // planet：AOSP 17 texture_planet17 纹理盘 + 晨昏阴影
        const r = s * 0.54;
        if (V && V.drawClippedPlanetTexture) {
          V.drawClippedPlanetTexture(ctx, 0, 0, r, d.texIdx, biome.deco, A(cv.groundBase || '#080F17', 0.45), d.rot);
        } else {
          ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
        }
        ctx.globalAlpha *= 0.38;
        ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.lineTo(0, r); ctx.closePath();
        ctx.fillStyle = cv.groundBase || '#080F17'; ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawGround(ctx, cam, vw, vh) {
    const C = CFG.CHUNK;
    const x0 = chunkOf(cam.x - vw / 2 - C, C), x1 = chunkOf(cam.x + vw / 2 + C, C);
    const y0 = chunkOf(cam.y - vh / 2 - C, C), y1 = chunkOf(cam.y + vh / 2 + C, C);
    const ox = vw / 2 - cam.x, oy = vh / 2 - cam.y;
    const cv = canvas();
    const V = FW.AospVectors;
    const nowSec = (FW.Game && FW.Game.time) || 0;

    ctx.fillStyle = cv.groundBase || '#06131B';
    ctx.fillRect(0, 0, vw, vh);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const ch = getChunk(cx, cy), b = visual(ch.bi);
        const sx = cx * C + ox, sy = cy * C + oy;
        ctx.fillStyle = b.ground;
        ctx.fillRect(sx, sy, C + 1, C + 1);
        ctx.setLineDash([2, 10]);
        ctx.strokeStyle = cv.gridEdge || A(b.grid, 0.20);
        ctx.lineWidth = 1;
        for (let k = 1; k < 4; k++) {
          const p = k * C / 4;
          ctx.beginPath();
          ctx.moveTo(sx + p, sy); ctx.lineTo(sx + p, sy + C);
          ctx.moveTo(sx, sy + p); ctx.lineTo(sx + C, sy + p);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.strokeRect(sx + 0.5, sy + 0.5, C, C);

        /* 背景恒星场（含星芒点） */
        ctx.fillStyle = cv.onSurface || '#DCEFF5';
        ctx.strokeStyle = cv.onSurface || '#DCEFF5';
        ctx.lineWidth = 0.8;
        for (const s of ch.stars) {
          ctx.globalAlpha = s.a;
          const px = sx + s.x, py = sy + s.y;
          ctx.beginPath(); ctx.arc(px, py, s.r, 0, TAU); ctx.fill();
          if (s.flare) {
            const fl = s.r * 3.1;
            ctx.beginPath();
            ctx.moveTo(px - fl, py); ctx.lineTo(px + fl, py);
            ctx.moveTo(px, py - fl); ctx.lineTo(px, py + fl);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;

        /* 主星 + 开普勒轨道环 + A17 纹理行星（Universe.kt） */
        const hx = sx + ch.starX, hy = sy + ch.starY;
        ctx.strokeStyle = A(b.grid, 0.48); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(hx, hy, ch.orbitR, 0, TAU); ctx.stroke();

        // 主星外环（A17 结晶虚环）
        ctx.fillStyle = b.deco;
        ctx.beginPath(); ctx.arc(hx, hy, ch.starR, 0, TAU); ctx.fill();
        ctx.strokeStyle = cv.outline || A(b.grid, 0.5);
        ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.arc(hx, hy, ch.starR + 5, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);

        // 轨道行星（带 AOSP texture_planet17 / Saturnian 倾斜星环 / 伴月 / 着陆旗）
        const pa = ch.planetAngle + (FW.reduced ? 0 : nowSec * 0.045);
        const plx = hx + Math.cos(pa) * ch.orbitR;
        const ply = hy + Math.sin(pa) * ch.orbitR;
        const hasRing = ch.planetTex % 2 === 0;
        if (V && V.drawClippedPlanetTexture) {
          V.drawClippedPlanetTexture(
            ctx,
            plx,
            ply,
            ch.planetR,
            ch.planetTex,
            A(b.deco, 0.84),
            A(cv.groundBase || '#0D141C', 0.44),
            pa * 0.5,
            undefined,
            hasRing ? A(cv.origin || b.deco, 0.48) : null,
            0.28 + (ch.cx % 3) * 0.14
          );
          if (ch.hasFlag && V.drawLandingFlag) {
            V.drawLandingFlag(ctx, plx, ply, ch.planetR, -Math.PI * 0.35, cv.origin || '#61DD82');
          }
        } else {
          ctx.fillStyle = A(b.deco, 0.82);
          ctx.beginPath(); ctx.arc(plx, ply, ch.planetR, 0, TAU); ctx.fill();
        }

        // 伴月与微轨（Android 15/17 多体卫星）
        const moonOrbit = ch.planetR * 2.15;
        const moonA = pa * -2.2 + ch.planetTex;
        ctx.save();
        ctx.strokeStyle = A(b.grid, 0.28);
        ctx.lineWidth = 0.8;
        ctx.setLineDash([2, 4]);
        ctx.beginPath(); ctx.arc(plx, ply, moonOrbit, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = A(cv.onSurface || '#DCEFF5', 0.72);
        ctx.beginPath();
        ctx.arc(plx + Math.cos(moonA) * moonOrbit, ply + Math.sin(moonA) * moonOrbit, Math.max(1.8, ch.planetR * 0.22), 0, TAU);
        ctx.fill();
        ctx.restore();

        for (const d of ch.decos) drawDeco(ctx, d, b, sx + d.x, sy + d.y);
      }
    }

    /* 航志原点：Android 14–17 结晶星象仪坐标环 + 极轴刻度 */
    const zx = ox, zy = oy;
    if (zx > -90 && zx < vw + 90 && zy > -90 && zy < vh + 90) {
      ctx.save();
      ctx.translate(zx, zy);
      ctx.strokeStyle = A(cv.origin || '#34A853', 0.55); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.stroke();
      ctx.strokeStyle = A(cv.origin || '#34A853', 0.24); ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 12; i++) {
        const ra = (i / 12) * TAU;
        const rIn = i % 3 === 0 ? 15 : 29;
        const rOut = i % 3 === 0 ? 27 : 34;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ra) * rIn, Math.sin(ra) * rIn);
        ctx.lineTo(Math.cos(ra) * rOut, Math.sin(ra) * rOut);
        ctx.stroke();
      }
      if (V && V.a17Spiral) {
        ctx.save();
        ctx.scale(11, 11);
        ctx.strokeStyle = A(cv.origin || '#61DD82', 0.52);
        ctx.lineWidth = 0.14;
        ctx.lineCap = 'round';
        ctx.stroke(V.a17Spiral);
        ctx.restore();
      }
      ctx.restore();
    }

    /* 扁平态上下收边雾带 */
    ctx.fillStyle = A(cv.surfaceContainerLowest || '#06131B', 0.34);
    ctx.fillRect(0, 0, vw, Math.round(vh * 0.09));
    ctx.fillRect(0, Math.round(vh * 0.91), vw, Math.round(vh * 0.09));
  }

  function drawMinimap(ctx, x, y, w, h, game) {
    const R = CFG.MINIMAP_CHUNKS, C = CFG.CHUNK;
    const span = (2 * R + 1) * C, sc = Math.min(w, h) / span;
    const pcx = chunkOf(game.player.x, C), pcy = chunkOf(game.player.y, C);
    const V = FW.AospVectors;

    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = canvas().minimapBg || 'rgba(6,19,27,0.88)'; ctx.fillRect(x, y, w, h);
    const cx0 = x + w / 2 - (game.player.x - pcx * C) * sc;
    const cy0 = y + h / 2 - (game.player.y - pcy * C) * sc;
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        const ch = getChunk(pcx + dx, pcy + dy), b = visual(ch.bi);
        const bx = cx0 + dx * C * sc, by = cy0 + dy * C * sc;
        ctx.fillStyle = b.ground; ctx.fillRect(bx, by, C * sc + 1, C * sc + 1);
        ctx.strokeStyle = b.grid; ctx.lineWidth = 1; ctx.strokeRect(bx, by, C * sc, C * sc);
        ctx.fillStyle = b.deco;
        ctx.beginPath(); ctx.arc(bx + ch.starX * sc, by + ch.starY * sc, Math.max(1.5, ch.starR * sc), 0, TAU); ctx.fill();
      }
    }
    for (const d of game.drops) {
      ctx.fillStyle = canvas().crystal || '#00838F';
      ctx.fillRect(x + w / 2 + (d.x - game.player.x) * sc - 1.5, y + h / 2 + (d.y - game.player.y) * sc - 1.5, 3, 3);
    }
    for (const e of game.enemies) {
      const px = x + w / 2 + (e.x - game.player.x) * sc, py = y + h / 2 + (e.y - game.player.y) * sc;
      ctx.fillStyle = e.boss ? (canvas().boss || '#00838F') : (e.color || canvas().minimapEnemy || '#FFB4AB');
      const mr = e.boss ? 4.2 : (e.family === 'structure' ? 2.6 : 2);
      ctx.beginPath(); ctx.arc(px, py, mr, 0, TAU); ctx.fill();
    }

    /* 飞船标记：使用 AOSP 17 spaceshipPath 朝向当前瞄准/航向 */
    const aimAng = Math.atan2(game.player.aimY || 0, game.player.aimX || 1);
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.strokeStyle = A(canvas().minimapPlayer || '#7FD4E8', 0.45);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.stroke();
    ctx.rotate(aimAng);
    if (V && V.spaceship) {
      ctx.scale(0.55, 0.55);
      ctx.fillStyle = canvas().minimapPlayer || '#7FD4E8';
      ctx.fill(V.spaceship);
    } else {
      ctx.fillStyle = canvas().minimapPlayer || '#7FD4E8';
      ctx.beginPath();
      ctx.moveTo(6, 0); ctx.lineTo(-5, 4); ctx.lineTo(-3, 0); ctx.lineTo(-5, -4);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = A(canvas().outline || '#8ECDD8', 0.35); ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.restore();
  }

  FW.World = { getChunk, biomeAt, drawGround, drawMinimap, clearCache() { cache.clear(); } };
})();
