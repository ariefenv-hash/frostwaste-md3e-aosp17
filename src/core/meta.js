/* meta.js —— 长期发展体系、闯关星章、随身战术道具、长契/悬赏任务与星域解密引擎 */
(function () {
  const FW = (window.FW = window.FW || {});
  const { CFG, Audio } = FW;

  const TALENTS = [
    { id:'startFrame', name:'初航并行框架', max:1, costs:[26],
      desc:'开局直接携带 +1 条可运转航律框（由 2 框增至 3 框）。',
      effectText:(lv)=> lv > 0 ? '当前：开局 3 个航律框' : '下级：开局直接拥有 3 个航律框' },
    { id:'slotCap', name:'语法槽扩容矩阵', max:3, costs:[16, 28, 42],
      desc:'永久提升所有航律框的初始块容量 (+1/级)，局内升级可继续无限叠加扩容，理论无上限。',
      effectText:(lv)=> `当前：初始单框 ${CFG.BALANCE.slotCapBase + lv} 槽（局内升级无上限）` },
    { id:'hullLv', name:'纳米甲板加固', max:5, costs:[10, 16, 24, 34, 46],
      desc:'每级永久增加开局耐久上限 +16，并自带 +6 初始偏导护盾。',
      effectText:(lv)=> `当前：+${lv * 16} 耐久上限，开局 +${lv * 6} 护盾` },
    { id:'crystalLv', name:'磁能星尘储备', max:4, costs:[10, 16, 24, 34],
      desc:'每级开局多带 +10 星尘晶，并提高掉落磁吸拾取半径 +14%。',
      effectText:(lv)=> `当前：开局 +${lv * 10} 星尘，拾取半径 +${lv * 14}%` },
    { id:'reactLv', name:'五行反应催化剂', max:4, costs:[14, 22, 34, 48],
      desc:'每级永久提升全部元素共鸣反应伤害 +12%。',
      effectText:(lv)=> `当前：元素反应倍率 ×${(1 + lv * 0.12).toFixed(2)}` },
    { id:'startItem', name:'随身战术匣拓展', max:2, costs:[14, 28],
      desc:'扩大战术道具携行上限（1→2→3 格），且每级开局额外赠送 1 件主动道具。',
      effectText:(lv)=> `当前：道具栏 ${1 + lv} 格，开局自带 ${1 + lv} 件道具` },
  ];

  const LONG_QUESTS = [
    { id:'lq_kills_50',  title:'清扫外环航道', desc:'累计击坠 50 名深空敌影', target:50,  stat:'totalKills', reward:16 },
    { id:'lq_kills_250', title:'星域清道夫',   desc:'累计击坠 250 名深空敌影', target:250, stat:'totalKills', reward:28 },
    { id:'lq_react_12',  title:'元素初鸣',     desc:'累计触发 12 次跨元素反应', target:12,  stat:'totalReactions', reward:20 },
    { id:'lq_react_60',  title:'五行共振大师', desc:'累计触发 60 次跨元素反应', target:60,  stat:'totalReactions', reward:36 },
    { id:'lq_boss_2',    title:'星核讨伐者',   desc:'累计击败 2 位星核首领',   target:2,   stat:'totalBosses', reward:24 },
    { id:'lq_stage_1',   title:'突破碎岩前哨', desc:'在闯关模式通关第 1 星章', target:1,   stat:'stagesCount', reward:22 },
    { id:'lq_puzzle_2',  title:'秘钥破译者',   desc:'在解密密室破解 2 座机关', target:2,   stat:'puzzlesCount', reward:26 },
  ];

  const RUN_BOUNTIES = [
    { id:'rb_combo',  title:'四块语法编排', desc:'使任意 1 个航律框同时装入至少 4 枚部件（含成语/分支/副效果）', crystals:28, emblems:5 },
    { id:'rb_react6', title:'六重元素震荡', desc:'单局累计触发 6 次跨元素反应', crystals:34, emblems:6 },
    { id:'rb_time60', title:'一分钟巡航',   desc:'单局生存时长达到 60 秒', crystals:30, emblems:5 },
    { id:'rb_boss1',  title:'初斩星核',     desc:'单局击败至少 1 位星核首领', crystals:42, emblems:8 },
  ];

  const LORE_CHRONICLES = [
    { id:'lore_1', title:'卷一 · 星墟编年与「活体语法」', unlockBy:'默认解锁',
      body:'旧联邦崩解于第 17 次轨道大迁徙之后，残留的自动化母舰无法再解析传统弹道指令，唯独对「因果句式」保有最高优先级响应。于是流亡的领航员不再安装固定火炮，而是收集零散的条件片语、四字古语与五言残诗，当场编织会随战局自我演化的作战律令。' },
    { id:'lore_2', title:'卷二 · 五行微粒与元素共鸣律', unlockBy:'默认解锁',
      body:'星墟真空中浮游着五种高能相态微粒：凝滞万物的「寒霜」、焚尽铁甲的「余烬」、折跃阻滞的「紫电」、聚拢回护的「沧汐」与贯通破防的「太曜」。两种相异元素在同一目标身上交汇时会瞬间坍缩：霜雷触发超导碎甲，霜烬爆发寒热爆震，雷汐构成感电导流，烬曜点燃日冕耀斑，汐曜激荡月潮回响。' },
    { id:'lore_3', title:'卷三 · Android 17 星象仪遗迹', unlockBy:'默认解锁',
      body:'深空坐标系以一枚旋转的 Cinnamon Bun 旋涡靶标为原点。每片扇区漂浮的 Sputnik 双天线阵列与纹理行星，仍在忠实执行古旧内核里的开普勒调度律。' },
    { id:'lore_4', title:'卷四 · 遗诏殿的五言诗碑', unlockBy:'破解任意解密或通关星章解锁',
      body:'先驱者离开前，在余晖环群的每一座着陆信标内刻下一句五言诗。「寒星落九天」「惊雷裂苍穹」「孤舟横野渡」……它们不是修辞，而是经过极限压缩的共振频段密钥。' },
  ];

  function defaultState() {
    return {
      v: 1,
      emblems: 18,
      totalRuns: 0,
      totalKills: 0,
      totalReactions: 0,
      totalBosses: 0,
      bestScore: 0,
      talents: { startFrame:0, slotCap:0, hullLv:0, crystalLv:0, reactLv:0, startItem:0 },
      stagesCleared: {},
      questsClaimed: {},
      puzzlesSolved: {},
    };
  }

  let state = defaultState();

  function load() {
    try {
      const raw = localStorage.getItem(CFG.META_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          state = Object.assign(defaultState(), parsed);
          state.talents = Object.assign(defaultState().talents, parsed.talents || {});
          state.stagesCleared = parsed.stagesCleared || {};
          state.questsClaimed = parsed.questsClaimed || {};
          state.puzzlesSolved = parsed.puzzlesSolved || {};
        }
      }
    } catch (e) {}
    return state;
  }

  function save() {
    if (FW.saveWriteLock && FW.saveWriteLock.active) return;
    try { localStorage.setItem(CFG.META_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function getTalentLv(id) { return (state.talents && state.talents[id]) || 0; }

  function upgradeTalent(id) {
    const def = TALENTS.find(t => t.id === id);
    if (!def) return { ok:false, reason:'未知天赋' };
    const lv = getTalentLv(id);
    if (lv >= def.max) return { ok:false, reason:'已达最高等级' };
    const cost = def.costs[lv];
    if (state.emblems < cost) return { ok:false, reason:'星徽不足' };
    state.emblems -= cost;
    state.talents[id] = lv + 1;
    save();
    if (Audio) Audio.play('reward');
    return { ok:true, lv: lv + 1 };
  }

  function statValue(key) {
    if (key === 'stagesCount') return Object.keys(state.stagesCleared || {}).length;
    if (key === 'puzzlesCount') return Object.keys(state.puzzlesSolved || {}).length;
    return Number(state[key] || 0);
  }

  function claimQuest(id) {
    const q = LONG_QUESTS.find(x => x.id === id);
    if (!q) return { ok:false };
    if (state.questsClaimed[id]) return { ok:false, reason:'已领取' };
    if (statValue(q.stat) < q.target) return { ok:false, reason:'尚未达成目标' };
    state.questsClaimed[id] = true;
    state.emblems += q.reward;
    save();
    if (Audio) Audio.play('reward');
    return { ok:true, reward: q.reward };
  }

  function solvePuzzle(id, reward) {
    const firstTime = !state.puzzlesSolved[id];
    state.puzzlesSolved[id] = true;
    if (firstTime) {
      state.emblems += (reward || 16);
      save();
      if (Audio) Audio.play('reward');
    }
    return { firstTime, reward: firstTime ? (reward || 16) : 0 };
  }

  function recordRunEnd(game, victory) {
    if (!game) return { earnedEmblems: 0 };
    const sc = CFG.score(game.time || 0, game.kills || 0, game.bossDown || 0);
    state.totalRuns += 1;
    state.totalKills += (game.kills || 0);
    state.totalReactions += (game.reactions || 0);
    state.totalBosses += (game.bossDown || 0);
    state.bestScore = Math.max(state.bestScore || 0, sc);

    let earned = Math.max(2, Math.floor((game.time || 0) / 18) + (game.bossDown || 0) * 5 + Math.floor((game.reactions || 0) / 4));
    if (game.mode === 'campaign' && game.stageId && victory) {
      const st = CFG.stageDef(game.stageId);
      const prev = state.stagesCleared[game.stageId];
      const stars = (game.player && game.player.hp >= game.player.hpMax * 0.65 ? 3 : (game.player && game.player.hp >= game.player.hpMax * 0.30 ? 2 : 1));
      if (!prev && st) earned += st.rewardEmblems;
      else if (st) earned += Math.round(st.rewardEmblems * 0.35);
      state.stagesCleared[game.stageId] = {
        stars: Math.max(prev ? prev.stars : 0, stars),
        bestTime: Math.round(game.time || 0),
        bestScore: Math.max(prev ? prev.bestScore : 0, sc),
      };
    }
    state.emblems += earned;
    save();
    return { earnedEmblems: earned };
  }

  load();

  FW.Meta = {
    TALENTS,
    LONG_QUESTS,
    RUN_BOUNTIES,
    LORE_CHRONICLES,
    get state() { return state; },
    load,
    save,
    getTalentLv,
    upgradeTalent,
    statValue,
    claimQuest,
    solvePuzzle,
    recordRunEnd,
    startFrameBonus: () => getTalentLv('startFrame'),
    slotCapBonus:    () => getTalentLv('slotCap'),
    hullHpBonus:     () => getTalentLv('hullLv') * 16,
    hullShieldBonus: () => getTalentLv('hullLv') * 6,
    crystalBonus:    () => getTalentLv('crystalLv') * 10,
    pickupBonusMul:  () => 1 + getTalentLv('crystalLv') * 0.14,
    reactionBonusMul:() => 1 + getTalentLv('reactLv') * 0.12,
    itemSlotCap:     () => 1 + getTalentLv('startItem'),
    setStateRaw(next) {
      if (next && typeof next === 'object') {
        state = Object.assign(defaultState(), next);
        save();
      }
    },
  };
})();
