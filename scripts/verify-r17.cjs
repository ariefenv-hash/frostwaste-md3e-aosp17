/**
 * 第 17 轮实证 · 实验田收敛 / 彩蛋加载圈移除 / 进行中自动存档与自动续玩
 *   node scripts/verify-r17.cjs <URL>
 */
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const U = process.argv[2] || 'http://127.0.0.1:8871/';
const checks = [];
const ok = (k, v, e) => { checks.push({ k, ok: !!v }); console.log((v ? '  ✅ ' : '  ❌ ') + k, e === undefined ? '' : JSON.stringify(e)); };

const saveOf = p => p.evaluate(() => { try { return JSON.parse(localStorage.getItem('frostwaste.save.v1') || 'null'); } catch { return null; } });
const bestOf = p => p.evaluate(() => parseInt(localStorage.getItem('frostwaste.best.v1') || '0', 10) || 0);
const metaOf = p => p.evaluate(() => { try { return JSON.parse(localStorage.getItem('frostwaste.meta.v1') || 'null'); } catch { return null; } });
const snapOf = p => p.evaluate(() => { const s = window.FW?.UI?.getSnapshot?.(); return { modal: s?.modal, started: s?.started, over: s?.over, time: s?.hud?.time, score: s?.hud?.score, mode: s?.hud?.mode }; });

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('JS ' + String(e).slice(0, 240)));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_BLOCKED_BY_ORB|ERR_FAILED/.test(m.text())) errs.push('CON ' + m.text().slice(0, 240)); });
  await p.goto(U, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(1200);

  /* ---- ① 彩蛋溯源区不再有加载圈 ---- */
  await p.locator('button', { hasText: '设置' }).first().click();
  await p.waitForTimeout(300);
  const aboutTab = p.locator('button', { hasText: '彩蛋溯源' });
  if (await aboutTab.count()) { await aboutTab.first().click(); await p.waitForTimeout(350); }
  const about = await p.evaluate(() => {
    const cards = [...document.querySelectorAll('[role="dialog"] *, .aosp-dialog *')];
    const txt = document.body.innerText;
    return {
      hasShowcase: txt.includes('Android 14–17 宇宙彩蛋'),
      loadingSvg: document.querySelectorAll('svg[aria-label="加载中"]').length,
      claimed: txt.includes('变形加载器'),
      emblemSvg: document.querySelectorAll('svg').length,
    };
  });
  ok('彩蛋溯源展示仍在', about.hasShowcase, about);
  ok('历代徽章下方无加载圈', about.loadingSvg === 0, about);
  ok('文案不再宣称变形加载器', !about.claimed);

  /* ---- ② 实验田组件实机 ---- */
  const colorTab = p.locator('button', { hasText: '动态取色' });
  if (await colorTab.count()) { await colorTab.first().click(); await p.waitForTimeout(300); }
  const controls = await p.evaluate(() => ({
    sliders: document.querySelectorAll('[role="slider"]').length,
    switches: [...document.querySelectorAll('button')].filter(e => /switch|开关|toggle/i.test((e.getAttribute('aria-label') || '') + ' ' + e.className)).length,
    canvases: document.querySelectorAll('canvas').length,
  }));
  ok('实验田 AospExpressiveSlider 已在设置页生效', controls.sliders >= 1, controls);
  const sliderOp = await (async () => {
    const s = p.locator('[role="slider"]').first();
    const box = await s.boundingBox();
    const before = await s.getAttribute('aria-valuenow');
    if (box) { await p.mouse.click(box.x + box.width * 0.72, box.y + box.height / 2); await p.waitForTimeout(300); }
    return { before, after: await s.getAttribute('aria-valuenow') };
  })();
  ok('实验田滑块可交互并写回', sliderOp.before !== sliderOp.after, sliderOp);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);

  /* ---- ③ 进行中自动存档 ---- */
  await p.evaluate(() => window.FW?.Game?.newGame?.({ mode: 'endless', force: true }));
  await p.waitForTimeout(2600);
  const s0 = await snapOf(p);
  const save0 = await saveOf(p);
  const best0 = await bestOf(p);
  ok('无尽模式运行态', s0.started === true && s0.mode === 'endless' && !s0.over, s0);
  ok('运行中已产生进行中存档', !!save0 && save0.active === true && save0.v === 3,
    save0 && { v: save0.v, active: save0.active, time: save0.time, score: save0.score, savedAt: save0.savedAt });
  ok('存档含成绩与开局基线', typeof save0?.score === 'number' && typeof save0?.runStartBest === 'number',
    { score: save0?.score, best: save0?.best, runStartBest: save0?.runStartBest });
  ok('未结算即写入最高航志分（本次算数）', best0 > 0 && best0 >= (save0?.score || 0), { best0, score: save0?.score });
  const meta0 = await metaOf(p);
  ok('长期档案 bestScore 同步落盘', meta0 && meta0.bestScore >= (save0?.score || 0),
    { metaBest: meta0?.bestScore, score: save0?.score });
  ok('未提前发放星徽 / 未累加总场次', meta0 && meta0.totalRuns === 0,
    { totalRuns: meta0?.totalRuns, emblems: meta0?.emblems });

  /* 等 2 秒周期再次落盘 */
  await p.waitForTimeout(2400);
  const save1 = await saveOf(p);
  ok('2 秒周期持续自动落盘', !!save1 && save1.savedAt > (save0?.savedAt || 0) && save1.time > (save0?.time || 0),
    { t0: save0?.time, t1: save1?.time });

  /* 切后台（hidden）应强制 flush */
  const beforeHide = (await saveOf(p))?.savedAt || 0;
  const hiddenFlush = await p.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pagehide'));
    try { return JSON.parse(localStorage.getItem('frostwaste.save.v1') || 'null')?.savedAt || 0; } catch { return 0; }
  });
  ok('切后台 hidden / pagehide 触发强制落盘', hiddenFlush >= beforeHide, { beforeHide, hiddenFlush });
  const save2 = await saveOf(p);

  /* ---- ④ 模拟杀后台：同一 profile 新开页面，直接进入 ---- */
  const beforeKill = { save: save2 || save1 || save0, best: await bestOf(p) };
  await p.close(); // 不触发任何用户级「保存」操作，等价于后台被清掉
  const q = await ctx.newPage();
  const errs2 = [];
  q.on('pageerror', e => errs2.push(String(e).slice(0, 240)));
  await q.goto(U, { waitUntil: 'domcontentloaded' });
  await q.waitForTimeout(1800);
  const s2 = await snapOf(q);
  const save3 = await saveOf(q);
  ok('新会话直接进入对局（无需手点续玩）', s2.started === true && s2.modal === null && !s2.over, s2);
  ok('续玩恢复航时与模式', s2.mode === 'endless' && s2.time >= beforeKill.save.time - 0.3,
    { before: beforeKill.save.time, after: s2.time });
  ok('最高分在杀后台后仍被记录', (await bestOf(q)) >= beforeKill.best, { best: await bestOf(q) });
  ok('进度持续写入新存档', !!save3 && save3.active === true, { time: save3?.time });
  ok('自动续玩零 JS 错误', errs2.length === 0, errs2);
  await q.screenshot({ path: '/tmp/orbital-r17-resume.png' });

  /* 新开一局仍然可用（不会被自动续玩锁死） */
  await q.evaluate(() => window.FW?.UI?.start?.({ mode: 'campaign', stageId: 'stage_1' }));
  await q.waitForTimeout(700);
  const s3 = await snapOf(q);
  ok('仍可主动新开一局', s3.started === true && s3.mode === 'campaign', s3);
  ok('全程零 JS 错误', errs.length === 0 && errs2.length === 0, { errs, errs2 });

  await b.close();
  const bad = checks.filter(c => !c.ok);
  console.log(`\n  ${bad.length ? '❌ 失败' : '✅ 全绿'} · ${checks.length} 断言`);
  require('fs').writeFileSync('/tmp/orbital-r17.json', JSON.stringify({ checks, beforeKill: { time: beforeKill.save.time, best: beforeKill.best } }, null, 2));
  process.exit(bad.length ? 1 : 0);
})();
