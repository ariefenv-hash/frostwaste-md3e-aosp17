/* config.js —— 所有可调数值、枚举表、元素反应、四字成语与五言诗律令、派生公式的唯一来源。
   其它模块只读 FW.CFG，禁止另写同类魔数。 */
(function () {
  const FW = (window.FW = window.FW || {});

  const TIERS = [
    { name: '粗劣', q: 0.72, color: '#8b98a5' },
    { name: '寻常', q: 1.00, color: '#a9c4d2' },
    { name: '精良', q: 1.42, color: '#7fd4e8' },
    { name: '卓绝', q: 1.95, color: '#c1a5f2' },
    { name: '遗物', q: 2.60, color: '#f0b47a' },
  ];

  /* 五大元素体系 + 诗意铭文与直观属性说明 */
  const ELEMENTS = {
    frost:  { id:'frost',  name:'霜', label:'寒霜', glyph:'❄', color:'#7FE3F5',
      motto:'凛雪封轨，万象俱寂',
      summary:'命中使敌人迟缓 35%（持续 2.2s）并附着「霜印」',
      synergy:'配「雷」触发超导碎甲（破防+30%易伤）；配「烬」触发寒热爆裂。' },
    ember:  { id:'ember',  name:'烬', label:'余烬', glyph:'炎', color:'#FF9A62',
      motto:'星火燎原，灼铁成灰',
      summary:'点燃目标，2.4s 内持续造成 45% 基础灼烧伤害并附着「烬印」',
      synergy:'配「霜」触发寒热爆裂；配「曜」触发耀斑日冕（高额范围灼穿）。' },
    volt:   { id:'volt',   name:'雷', label:'紫电', glyph:'电', color:'#C9A7FF',
      motto:'雷霆瞬逝，百骸皆痹',
      summary:'命中引动短距电弧并造成 0.35s 麻痹顿挫，附着「雷印」',
      synergy:'配「汐」触发感电导流（连跳回盾）；配「霜」触发超导碎甲。' },
    tide:   { id:'tide',   name:'汐', label:'沧汐', glyph:'汐', color:'#66DFB8',
      motto:'潮汐往复，纳川成盾',
      summary:'微弱牵引周围敌人聚拢，并每次回复 2.5 点偏导护盾，附着「汐印」',
      synergy:'配「雷」触发感电导流；配「曜」触发月潮回响（加速全框冷却）。' },
    astral: { id:'astral', name:'曜', label:'太曜', glyph:'曜', color:'#FFD678',
      motto:'曜芒穿阵，破壁无阻',
      summary:'无视部分抗性，暴击率 +20%（1.55× 暴伤）并附着「曜印」',
      synergy:'配「汐」触发月潮回响；配「烬」触发耀斑日冕。' },
  };

  /* 跨元素组合共鸣表（任意双元素相遇必有反应，5 组签名配对额外强化） */
  const REACTIONS = [
    { pair:['frost','volt'],  id:'superconduct', name:'超导碎甲', color:'#9CE8FF', mult:1.45,
      desc:'霜雷相搏：寒电激波击碎敌甲晶格，4 秒内全源受击增伤 +30%。' },
    { pair:['frost','ember'], id:'thermalshock', name:'寒热爆裂', color:'#FFB08A', mult:1.68,
      desc:'冰火对冲：极冷骤遇星焰引发真空震荡爆轰，席卷大范围敌群。' },
    { pair:['volt','tide'],   id:'electrocharge', name:'感电导流', color:'#80F2D8', mult:1.25,
      desc:'雷汐贯流：电弧借潮汐连跳 3 次，每次导电皆回充 5 点偏导护盾。' },
    { pair:['ember','astral'],id:'solarflare',   name:'耀斑日冕', color:'#FFE07D', mult:1.78,
      desc:'烬曜焚空：日冕星焰横扫并强力击退环伺敌阵，破甲兼灼穿。' },
    { pair:['tide','astral'], id:'lunarburst',   name:'月潮回响', color:'#B4DCFF', mult:1.30,
      desc:'汐曜同辉：星潮谐振为全部航律框推进 0.4s 充能，并修复 5 点舰体。' },
  ];

  const CONDS = [
    { id: 'timer',  label: '每隔片刻',   kind: 'clock', base: 3.2, unit: '秒', desc: '框自身计时器累加', attr:'稳定性最高，适合配合大威力诗句或周期回盾。' },
    { id: 'hit',    label: '光束命中',   kind: 'event', event: 'hit',    base: 6, unit: '次', desc: '每次光子束命中敌人', attr:'普攻射速越快触发越密，配「齐射/星罗棋布」滚雪球极快。' },
    { id: 'kill',   label: '清除目标',   kind: 'event', event: 'kill',   base: 3, unit: '次', desc: '每击败一名敌人', attr:'清杂高频永动机，适合搭配范围清场效果。' },
    { id: 'dash',   label: '跃迁收步',   kind: 'event', event: 'dash',   base: 2, unit: '次', desc: '每次冲刺无敌帧结束', attr:'主动控制爆发时机，跃迁后立刻倾泻火力或铺设信标。' },
    { id: 'hurt',   label: '实伤承受',   kind: 'event', event: 'hurt',   base: 2, unit: '次', desc: '生命值真的减少才计数', attr:'护盾吸收不算数；建议配修复、护盾或「破釜沉舟」。' },
    { id: 'near',   label: '目标环伺',   kind: 'event', event: 'near',   base: 4, unit: '次', desc: '半径内有敌人时每 0.25 秒计一次', attr:'近身防卫核心，敌人贴脸时自动高频反制。' },
    { id: 'boss',   label: '星核现身',   kind: 'event', event: 'boss',   base: 1, unit: '次', desc: '每位星核登场时', attr:'Boss 战开场先手必杀，配合高倍段数瞬发重击。' },
    { id: 'react',  label: '元素反应',   kind: 'event', event: 'react',  base: 2, unit: '次', desc: '任意两种不同元素碰撞触发反应时', attr:'双元素联动引擎！不同框挂不同元素即可互推连发。' },
    { id: 'shield', label: '护盾生灭',   kind: 'event', event: 'shield', base: 2, unit: '次', desc: '护盾获得或受击消耗时', attr:'配「移花接木 / 偏导护盾」构成自循环反伤装甲。' },
    { id: 'crit',   label: '星芒暴击',   kind: 'event', event: 'crit',   base: 4, unit: '次', desc: '太曜暴击、画龙末段或超导破防命中时', attr:'暴击链核心触发器，适合与「太曜附魔 / 画龙点睛」相互循环。' },
    { id: 'move',   label: '星域巡航',   kind: 'event', event: 'move',   base: 6, unit: '程', desc: '每累计航行一段距离自动计 1 程', attr:'高速走位流派引擎，越积极风筝机动释放越勤快。' },
    { id: 'item',   label: '道具共振',   kind: 'event', event: 'item',   base: 1, unit: '次', desc: '每次启用随身战术道具 (1/2/3) 时', attr:'主动开启的瞬间立即伴随本框满额连发，打造瞬间核爆连携。' },
  ];

  /* 逻辑分支 / 判断算子（PROGRAMMABLE BRANCH BLOCKS） */
  const BRANCHES = [
    { id:'if_lowhp', label:'若血量<半则狂飙', short:'若残血则×1.55',
      desc:'当生命 < 55% 时主效果强度 ×1.55；否则稳健触发主效果并额外 +6 护盾。',
      attr:'残血翻盘或半血控血神技：满血时送护盾，危急时伤害暴增 55%。' },
    { id:'if_crowd', label:'若近敌≥3则群爆', short:'若群聚则扩域',
      desc:'190px 内敌人 ≥3 名时触发范围 ×1.45 并追加一次环形震荡；否则主效果集火伤害 +30%。',
      attr:'自动识别单挑与群战：人多扩范围，人少变单体增伤。' },
    { id:'if_elem',  label:'若带印记则引爆', short:'若附印则聚爆',
      desc:'若最近目标已带元素印记，则引爆印记额外造成 45% 伤害；否则优先额外施加双倍印记时长。',
      attr:'消除「纯挂元素没输出」的痛点，让规则框自带先上印记后引爆节奏。' },
    { id:'if_alt',   label:'若末段则越阶暴击', short:'末段收尾×1.9',
      desc:'本轮最后一段释放时暴击倍率提升至 ×1.9 且必带穿透；若装有副效果则同时触发副效果。',
      attr:'与高连段次数块（4~6 段）或「一气呵成」搭配收益极大。' },
    { id:'if_else_guard', label:'若满盾强攻否则护主', short:'有盾强攻/无盾回盾',
      desc:'拥有护盾时主效果伤害 +35%；若当前护盾为 0，改为先释放副效果（若未装副效果则回 14 护盾）。',
      attr:'真正的 IF-ELSE 分支门：无盾保命、有盾全力倾泻。' },
    { id:'if_boss', label:'若遇强敌则贯破', short:'强敌×1.65/杂兵扩域',
      desc:'若最近目标为星核 Boss 或巨构体 (血量≥80)，伤害 ×1.65 且穿透 +3；否则范围效果扩大 +35%。',
      attr:'对单攻坚与日常清杂自动切换，专治后期大肉盾与 Boss。' },
    { id:'if_moving', label:'若高速巡航则连射', short:'巡航加速/悬停回盾',
      desc:'航速全开或跃迁期间主效果强度 ×1.35 且弹速 +40%；原地悬停时每段回复 +5 护盾并兼放副效。',
      attr:'游击时极致倾泻，驻守时化身铁壁堡垒。' },
    { id:'if_chain_alt', label:'双律并行真门', short:'主副效果每段齐发',
      desc:'每段同时以 85% 强度并列释放主效果与副效果（需装有副效果，否则主效果伤害 +25%）。',
      attr:'打破单段限制的豪华复合门，把两首诗或两个技能绑进同一个连段里！' },
  ];

  /* 四字成语 & 元素附魔修饰算子（MODS —— 单框可组合多个！） */
  const MODS = [
    { id:'mod_frost',  label:'凝霜附魔', isIdiom:false, element:'frost',  powerMul:1.08,
      desc:'为本框效果赋予「寒霜」元素，命中减速并挂霜印。',
      attr:'纯粹的元素入口，能稳定开启超导/寒热等反应链。' },
    { id:'mod_ember',  label:'燃烬附魔', isIdiom:false, element:'ember',  powerMul:1.10,
      desc:'为本框效果赋予「余烬」元素，附带持续灼烧伤害。',
      attr:'补足持续伤害，对高血岩芯与星核极具杀伤力。' },
    { id:'mod_volt',   label:'紫电附魔', isIdiom:false, element:'volt',   powerMul:1.08,
      desc:'为本框效果赋予「紫电」元素，命中触发小电弧麻痹。',
      attr:'打断高速敌人突进节奏，配汐/霜反应极强。' },
    { id:'mod_tide',   label:'沧汐附魔', isIdiom:false, element:'tide',   powerMul:1.05,
      desc:'为本框效果赋予「沧汐」元素，微小聚怪并每次回盾。',
      attr:'攻防一体，自带吸附拉扯与护盾续航。' },
    { id:'mod_astral', label:'太曜附魔', isIdiom:false, element:'astral', powerMul:1.12,
      desc:'为本框效果赋予「太曜」元素，提高穿透与 20% 暴击。',
      attr:'物理/星芒向直伤增幅，配曜印反应回转冷却。' },

    /* 四字成语创造算子 */
    { id:'idiom_flash', label:'电光石火', isIdiom:true, element:'volt', thrMul:0.76, speedBonus:0.35, powerMul:1.05,
      desc:'触发阈值 -24%，弹体速度 +35%，并附带微弱「雷」感。',
      attr:'全面提速触发频率，让慢速大招变成高速机关炮。' },
    { id:'idiom_cauldron', label:'破釜沉舟', isIdiom:true, element:'ember', lowHpBoost:0.55, powerMul:1.12,
      desc:'生命值越低伤害越高，低于 55% 时最终强度暴涨 +55%，附「烬」印。',
      attr:'极限输出成语，配合护盾体系可在半血线稳定吃满加成。' },
    { id:'idiom_stars', label:'星罗棋布', isIdiom:true, element:'astral', extraShots:2, radiusBonus:0.25, powerMul:0.96,
      desc:'弹幕/脉冲类效果额外分裂 +2 枚环绕副弹，范围类技能半径 +25%。',
      attr:'清场范围与弹道数量翻倍，微幅下调单发倍率但总伤大增。' },
    { id:'idiom_dragon', label:'画龙点睛', isIdiom:true, element:'astral', finisherMul:1.85, powerMul:1.06,
      desc:'每轮连段最后一段必暴击，伤害 ×1.85 并炸开星曜穿透环。',
      attr:'高段数连发绝配，压轴一击专门收割精英与星核。' },
    { id:'idiom_graft', label:'移花接木', isIdiom:true, element:'tide', shieldLeech:0.18, powerMul:1.04,
      desc:'将本框造成伤害的 18% 转为偏导护盾（单段至多 +8），附「汐」印。',
      attr:'把进攻框直接变成永动护盾源，完美联动「护盾生灭」条件。' },
    { id:'idiom_crane', label:'风声鹤唳', isIdiom:true, element:'frost', nearSpeedup:0.10, powerMul:1.08,
      desc:'周围 190px 内每多 1 名敌人，本框充能加快 10%（上限 +60%），附「霜」印。',
      attr:'越被包围放得越快，专治密集尸潮与高波次压力。' },
    { id:'idiom_flow', label:'一气呵成', isIdiom:true, element:null, rampPerSeg:0.15, segBonus:1,
      desc:'释放段数 +1，且本轮中第 k 段伤害递增 +(k-1)×15%。',
      attr:'段数越长总伤害呈梯形飙升，6 段末尾伤害接近翻倍！' },
    { id:'idiom_willow', label:'百步穿杨', isIdiom:true, element:'astral', rangeDamageBonus:0.40, pierceBonus:2,
      desc:'弹道穿透 +2，目标距离越远伤害越高（最远 +40%）。',
      attr:'远程狙击与「长风破万里」最佳搭档，穿透整条敌阵。' },
    { id:'idiom_bounce', label:'连珠妙语', isIdiom:true, element:'tide', extraShots:1, pierceBonus:2, thrMul:0.90, powerMul:1.04,
      desc:'额外弹道 +1，穿透 +2，触发阈值 -10%，附「汐」印。',
      attr:'弹幕兼备穿透与高频回转，能顺畅挂起大面积沧汐护盾。' },
    { id:'idiom_thunder', label:'雷厉风行', isIdiom:true, element:'volt', speedBonus:0.45, thrMul:0.82, powerMul:1.08,
      desc:'触发阈值 -18%，弹速 +45%，基础强度 +8%，附「雷」印。',
      attr:'极致提速的雷系引擎，与电光石火叠加可实现连珠滚雷。' },
    { id:'idiom_mirror', label:'镜花水月', isIdiom:true, element:'frost', radiusBonus:0.30, shieldLeech:0.14, powerMul:1.02,
      desc:'技能范围 +30%，造成伤害的 14% 转为偏导护盾，附「霜」印。',
      attr:'把范围霜爆变为大范围冻场兼吸盾神技。' },
    { id:'idiom_phoenix', label:'浴火重生', isIdiom:true, element:'ember', lowHpBoost:0.35, healOnSeg:2.5, powerMul:1.12,
      desc:'每次规则段释放回复 2.5 点生命（半血以下增伤 +35%），附「烬」印。',
      attr:'输出框自带持续回血续航，残血时愈战愈勇。' },
    { id:'idiom_orbit', label:'众星捧月', isIdiom:true, element:'astral', extraShots:2, radiusBonus:0.30, powerMul:1.05,
      desc:'副弹幕/落雷数量 +2，范围效果扩大 +30%，附「曜」印。',
      attr:'扩大轰炸覆盖面，暴击与群伤密度显著攀升。' },
    { id:'idiom_edge', label:'剑走偏锋', isIdiom:true, element:null, thrMul:0.70, segBonus:2, powerMul:0.90,
      desc:'触发阈值骤降 -30% 且释放段数 +2（单段倍率微调至 90%）。',
      attr:'极限高频率刷屏核心，把所有按次数/命中算子的威力翻倍激发！' },
  ];

  /* 效果表：8 项基础战术效果 + 10 项五言单句诗律令效果（自带元素与属性解说） */
  const EFFECTS = [
    { id:'volley', label:'光子齐射', base:12, desc:'朝瞄准方向扇形射出光子束',
      attr:'扇形 5 发弹幕，触发「命中」条件最快的基础武器框。',
      shots:5, per:0.45, spread:0.14, speedMul:1.05, pierce:1 },
    { id:'nova',   label:'引力脉冲', base:18, desc:'以自身为心爆发环形空爆',
      attr:'360° 无死角护身波，半径随强度增长（上限 280px）。',
      rBase:72, rPer:2.2, rCap:280 },
    { id:'chain',  label:'链式牵引', base:10, element:'volt', desc:'在敌人之间弹射紫电链',
      attr:'自带「雷」属性，自动追索邻近目标弹跳 3 次。',
      jumps:3, falloff:0.15, jumpRange:260 },
    { id:'heal',   label:'回响修复', base:8,  element:'tide', desc:'恢复生命值，满血溢出半数转护盾',
      attr:'稳定续航核心，自带微弱「汐」脉。', shieldRatio:0.5 },
    { id:'shield', label:'偏导护盾', base:10, element:'tide', desc:'获得可吸收伤害的护盾，满盾转治疗',
      attr:'先吃伤害后扣血，能稳定阻止敌人打断低血节奏。', healRatio:0.4 },
    { id:'pull',   label:'引力漩涡', base:14, element:'tide', desc:'牵引并减速周围敌人',
      attr:'自带「汐」属性聚怪技，将分散敌人拉在一起吃范围爆破。',
      rBase:100, rPer:3, rCap:320, pullPer:1.4, slow:1.3 },
    { id:'mine',   label:'延时信标', base:22, element:'ember', desc:'脚下埋下延时爆裂符文',
      attr:'单发倍率最高（1.5×），自带「烬」焰引爆。',
      fuse:1.05, rBase:64, rPer:1.6, rCap:210, dmgMul:1.5 },
    { id:'haste',  label:'曲率微跃', base:0.22, ratio:true, desc:'短时提升移速与普攻射速',
      attr:'按百分比提高走位灵活性与普攻命中计数频率。',
      cap:0.9, tBase:2.5, tPer:2 },

    /* ★ 五言单句律令效果（POETIC VERSE CORES） */
    { id:'verse_frost', label:'寒星落九天', isVerse:true, element:'frost', base:20,
      desc:'【五言律令·霜】召坠 3 枚九天星陨冰锥砸击近敌区，造成范围冰霜重创并强力减速。',
      attr:'兼顾高额点爆与 2.4 秒强减速，是触发「超导」「寒热」的黄金先手。',
      rBase:74, rPer:1.5, rCap:195, strikes:3 },
    { id:'verse_volt', label:'惊雷裂苍穹', isVerse:true, element:'volt', base:16,
      desc:'【五言律令·雷】降下苍穹裂电，在 5 名敌人间折跃贯雷并触发小范围感电冲击。',
      attr:'比「链式牵引」多 2 跳且自带落雷溅射，群怪密度越高越凶悍。',
      jumps:5, falloff:0.10, jumpRange:290 },
    { id:'verse_tide', label:'孤舟横野渡', isVerse:true, element:'tide', base:15,
      desc:'【五言律令·汐】周身荡开沧溟潮汐弦波，震退贴脸敌人、聚拢掉落并恢复 5 点护盾。',
      attr:'既能弹开险境贴身怪，又能同步回盾与清伤，攻防全能。',
      rBase:115, rPer:2.4, rCap:300, shieldGain:5 },
    { id:'verse_ember', label:'余烬燃荒原', isVerse:true, element:'ember', base:19,
      desc:'【五言律令·烬】向四方散射 4 团荒原火陨，落地留存灼烧区域持续焚毁经过的敌人。',
      attr:'持久阵地灼烧，配「引力漩涡」聚怪可将伤害拉满。',
      meteors:4, rBase:58, rPer:1.2, rCap:150 },
    { id:'verse_astral', label:'长风破万里', isVerse:true, element:'astral', base:21,
      desc:'【五言律令·曜】射出贯通万里的太曜长枪，极高初速 +4 穿透并必带 25% 破甲暴击。',
      attr:'穿透直线清列神器，对「星核」Boss 与后排远程哨艇克制明显。',
      pierce:4, speedMul:1.45, dmgMul:1.28 },
    { id:'verse_moon', label:'霜月照归途', isVerse:true, element:'frost', base:14,
      desc:'【五言律令·双相】唤出冰月双环护体清敌，同时为舰体恢复 6 点耐久与 4 点护盾。',
      attr:'输出兼顾双回复（血+盾），容错率极高的常驻护航诗句。',
      rBase:96, rPer:1.8, rCap:240, healGain:6, shieldGain:4 },
    { id:'verse_nova_star', label:'星落万象明', isVerse:true, element:'astral', base:15,
      desc:'【五言律令·曜】周天齐射 6 枚星曜光矢自动锁定附近敌阵，弹道自带 +2 穿透。',
      attr:'多目标散射兼穿透，快速触发「光束命中」与「星芒暴击」。',
      shots:6, pierce:2, speedMul:1.28, per:0.55 },
    { id:'verse_frost_blade', label:'冰心裁月魄', isVerse:true, element:'frost', base:22,
      desc:'【五言律令·霜】朝前方斩出一记半月寒魄刀芒，对大范围敌群高额爆发并强力凝滞 3 秒。',
      attr:'超大扇形斩击面，专克前方涌来的高速突进艇与孢子潮。',
      rBase:132, rPer:2.5, rCap:310 },
    { id:'verse_volt_cage', label:'紫电锁天枢', isVerse:true, element:'volt', base:18,
      desc:'【五言律令·雷】在敌群核心展开一座 3.2 秒持续紫电天枢雷阵，周期性麻痹电击。',
      attr:'脱手阵地型雷场，自动不断给周围怪重新挂上「雷印」激活反应。',
      rBase:78, rPer:1.6, rCap:200 },
    { id:'verse_ember_halo', label:'赤焰踏风行', isVerse:true, element:'ember', base:17,
      desc:'【五言律令·烬】喷射赤焰推进环击退近敌，同时令本船获得 1.5 秒 +25% 巡航加速。',
      attr:'跑打一体诗句，放技能的同时加速拉扯风筝并留火印。',
      rBase:94, rPer:2.0, rCap:250 },
  ];

  const BIOMES = [
    { name:'猎户臂外缘', ground:'#101b25', grid:'#1a2936', deco:'#3c5a6b', density:6, shape:'planet',
      lore:'帝国折跃航道的最外缘星带，漂浮着早期勘探舰遗留的冰晶标桩与零散行星。' },
    { name:'碎岩带', ground:'#141d26', grid:'#202e39', deco:'#556571', density:9, shape:'orbit',
      lore:'古星体撕裂后形成的环形碎砾海，岩芯卫群常伪装成陨铁潜伏在轨道阴影中。' },
    { name:'沉默阵列', ground:'#0e1a24', grid:'#1b2c38', deco:'#4b6b7c', density:7, shape:'station',
      lore:'失落纪元留下的 Sputnik 监听中继群，天线至今仍以规律脉冲播报未知密文。' },
    { name:'引力裂隙', ground:'#0c1a26', grid:'#173444', deco:'#3f7f92', density:5, shape:'nebula',
      lore:'空间曲率极度扭曲的涡旋星云，五行微粒在此激荡碰撞，元素反应尤为活跃。' },
    { name:'余晖环群', ground:'#171b22', grid:'#272c34', deco:'#6b6257', density:8, shape:'beacon',
      lore:'最后一批先遣队员竖起着陆信标的坟场，每一面旗标下都埋着半段未写完的诗句。' },
    { name:'静默星湖', ground:'#0b1c28', grid:'#1e3d4d', deco:'#6fa9bd', density:4, shape:'comet',
      lore:'极低温的液氦尘埃湖区，彗迹体划过时会在真空中凝结出短暂发光的冰羽。' },
  ];

  const ENEMIES = [
    { id:'wisp',     name:'游离体',   unlock:0,   hp:26,  speed:52, dmg:7,  r:11, color:'#8fd3e8', shape:'diamond', weight:1.00, shard:1,
      family:'drift',     glyph:'diamond', motion:'pulse',  label:'NGC 浮游群', desc:'最基础的星尘凝聚体，成群推进但脆如薄冰。' },
    { id:'mote',     name:'浮游群',   unlock:20,  hp:18,  speed:70, dmg:5,  r:8,  color:'#a9e8dd', shape:'mote',    weight:1.10, shard:1,
      family:'drift',     glyph:'mote',    motion:'flicker',label:'磁层孢子', desc:'高速闪烁的轻质孢子群，擅长利用数量耗尽护盾。' },
    { id:'golem',    name:'岩芯卫',   unlock:45,  hp:70,  speed:34, dmg:12, r:16, color:'#82919c', shape:'hex',     weight:0.80, shard:2,
      family:'structure', glyph:'hex',     motion:'spin',   label:'岩芯蠕群', desc:'厚重晶石护甲构体，宜用「太曜」破防或持续灼烧化解。' },
    { id:'comet',    name:'彗迹体',   unlock:75,  hp:30,  speed:100,dmg:8,  r:10, color:'#c6d8f0', shape:'comet',   weight:0.85, shard:2,
      family:'drift',     glyph:'comet',   motion:'trail',  label:'冰晶环碎屑', desc:'疾驰而来的高速冰核，跃迁或「寒霜/紫电」可打断其扑击。' },
    { id:'bat',      name:'掠影体',   unlock:100, hp:34,  speed:88, dmg:9,  r:9,  color:'#a9b8e8', shape:'tri',     weight:0.90, shard:1,
      family:'raider',    glyph:'tri',     motion:'bank',   label:'磁感游体', desc:'成对侧倾包抄的轻型掠食构体，近身极易触发「目标环伺」。' },
    { id:'relay',    name:'中继棱',   unlock:135, hp:58,  speed:38, dmg:10, r:14, color:'#b6c8b0', shape:'relay',   weight:0.70, shard:3,
      family:'structure', glyph:'relay',   motion:'orbit',  label:'沉默阵列节点', desc:'围绕母星缓慢自转的阵列核心，掉落更高品质语法零件。' },
    { id:'archer',   name:'远程哨艇', unlock:170, hp:52,  speed:42, dmg:11, r:13, color:'#c6a98a', shape:'square',  weight:0.70, shard:3, ranged:true, range:260,
      shootCd:1.7, bulletSpeed:230, bulletDmgMul:0.7, bulletLife:2.6, keepRatio:0.8, rangeMul:1.3,
      family:'raider',    glyph:'square',  motion:'orbit',  label:'轨道哨艇', desc:'保持安全距离齐射红光弹丸的远程威胁，可用「长风破万里」穿透狙杀。' },
    { id:'lancer',   name:'突进艇',   unlock:210, hp:44,  speed:96, dmg:13, r:11, color:'#e0b7a6', shape:'lancer',  weight:0.60, shard:3,
      family:'raider',    glyph:'lancer',  motion:'bank',   label:'曲率突进体', desc:'锐角构型的高速冲锋舰，冲刺伤害较高。' },
    { id:'colossus', name:'巨构体',   unlock:250, hp:150, speed:28, dmg:18, r:22, color:'#6f8fa6', shape:'oct',     weight:0.45, shard:5,
      family:'structure', glyph:'oct',     motion:'pulse',  label:'巨构轨道体', desc:'重型八角堡垒单位，建议搭配「超导碎甲」削减抗性。' },
    { id:'wraith',   name:'回声群',   unlock:300, hp:90,  speed:60, dmg:15, r:18, color:'#c8b6e8', shape:'wraith',  weight:0.40, shard:4,
      family:'raider',    glyph:'wraith',  motion:'flicker',label:'深空回声群', desc:'相位频闪的深空残响体，群体密集推进的后期精锐。' },
  ];
  const FAMILIES = {
    drift:     { label:'星尘漂移族', code:'DRIFT' },
    structure: { label:'岩芯构体族', code:'STRUCT' },
    raider:    { label:'掠影哨艇族', code:'RAIDER' },
  };

  /* 主动随身道具 */
  const ITEMS = [
    { id:'frost_box', name:'凝霜星匣', element:'frost', cd:14, color:'#7FE3F5',
      desc:'周身 240px 释放极寒冻结震荡，冻结敌群 2.8s 并全数挂上「霜印」。' },
    { id:'volt_talisman', name:'九霄引雷符', element:'volt', cd:12, color:'#C9A7FF',
      desc:'对视野内至多 6 名敌军落下紫电天雷，自带「雷印」可瞬间引爆大范围超导。' },
    { id:'clock_calibrator', name:'太初校准仪', element:'astral', cd:18, color:'#FFD678',
      desc:'立即将所有已就绪的航律框同时充能并强制发射 1 轮！' },
    { id:'aegis_orb', name:'护航自律盾', element:'tide', cd:15, color:'#66DFB8',
      desc:'立即获得 +32 偏导护盾与 1.2s 无敌屏障，并弹开贴脸敌群。' },
    { id:'ember_flask', name:'星尘焚焰瓶', element:'ember', cd:11, color:'#FF9A62',
      desc:'投掷星火爆弹并吸附全图 550px 内的全部掉落星尘与部件。' },
    { id:'tide_mirror', name:'沧溟镜像仪', element:'tide', cd:15, color:'#66DFB8',
      desc:'牵引 300px 内所有敌人向中心聚拢并减速，同时回复 +18 耐久与 +16 护盾。' },
    { id:'astral_prism', name:'太曜棱镜阵', element:'astral', cd:13, color:'#FFD678',
      desc:'向八方射出 8 道高穿透太曜光枪，并立即刷新「跃迁」冷却时间。' },
    { id:'reaction_core', name:'五行触媒芯', element:'ember', cd:14, color:'#FFAE8C',
      desc:'催化 340px 内所有携带元素印记的敌人直接爆发强力跨元素连环共鸣！' },
  ];

  /* 闯关模式章节定义 */
  const STAGES = [
    { id:'stage_1', order:1, title:'第一章 · 碎岩前哨', subtitle:'初入碎岩带，以基础语法击退环带守望者',
      biomeIndex:1, duration:65, bossHpMul:0.78, spawnMul:0.95, rewardEmblems:18,
      anomaly:'标准引力场 · 无额外减益',
      verse:'寒星落荒墟，初试断句锋。',
      unlockHint:'通关解锁第二星章与「电光石火」初始图鉴' },
    { id:'stage_2', order:2, title:'第二章 · 沉默脉冲阵', subtitle:'Sputnik 阵列区频繁扰动，善用「元素反应」破局',
      biomeIndex:2, duration:80, bossHpMul:1.00, spawnMul:1.10, rewardEmblems:26,
      anomaly:'阵列增幅：所有元素反应伤害额外 +25%',
      verse:'孤舟横野渡，紫电破沉钟。',
      unlockHint:'通关解锁「星罗棋布」开局助力池' },
    { id:'stage_3', order:3, title:'第三章 · 霜雷交界带', subtitle:'双极能量激荡，高密度游体与哨艇来袭',
      biomeIndex:5, duration:95, bossHpMul:1.18, spawnMul:1.22, rewardEmblems:36,
      anomaly:'双相共鸣：霜与雷效果充能效率 +15%，敌人速度 +10%',
      verse:'寒星落九天，惊雷裂苍穹。',
      unlockHint:'通关解锁高阶语法槽容量强化资格' },
    { id:'stage_4', order:4, title:'第四章 · 余烬引力裂隙', subtitle:'曲率裂隙深处，巨构体与突进艇联合封锁',
      biomeIndex:3, duration:110, bossHpMul:1.38, spawnMul:1.32, rewardEmblems:48,
      anomaly:'曲率湍流：跃迁冷却加快 20%，敌方血量 +18%',
      verse:'余烬燃荒原，长风破万里。',
      unlockHint:'通关解锁终章权限' },
    { id:'stage_5', order:5, title:'终章 · 深空遗诏殿', subtitle:'直面终极星核群与回声洪流，见证星墟真言',
      biomeIndex:4, duration:130, bossHpMul:1.65, spawnMul:1.45, rewardEmblems:70,
      anomaly:'终极试炼：每 55 秒降临星核，通关授予「星墟御律者」徽记',
      verse:'五行相生灭，长夜自此明。',
      unlockHint:'全章制霸，永久提升星徽掉落' },
  ];

  /* 百分比谐振增幅卡池（高出现率 · 多种样式与数值维度） */
  const PCT_UPGRADES = [
    { key:'rulePower',   delta:0.18, badge:'+18%', name:'律令谐振增幅', sub:'规则效度', color:'#7FE3F5',
      desc:'全航律框规则伤害与诗律/护盾/修复效度永久提升 +18%。' },
    { key:'reactDmg',    delta:0.28, badge:'+28%', name:'五行坍缩触媒', sub:'反应倍率', color:'#FFB08A',
      desc:'所有跨元素共鸣反应（超导/爆裂/导流/耀斑/月潮）伤害提升 +28%。' },
    { key:'critRate',    delta:0.10, badge:'+10%', name:'星芒暴击校准', sub:'全域暴率', color:'#FFD678',
      desc:'全源攻击（主炮与规则）附加 +10% 暴击率，暴击时联动触发「星芒暴击」。' },
    { key:'critDmg',     delta:0.32, badge:'+32%', name:'裂隙暴伤超乘', sub:'暴击倍率', color:'#FFE07D',
      desc:'暴击伤害倍率增加 +32%，并额外附加 +4% 全域暴击率。' },
    { key:'chargeRate',  delta:0.16, badge:'+16%', name:'时序时钟超频', sub:'充能速率', color:'#9CE8FF',
      desc:'全框时间周期类触发器与充能流逝效率加快 +16%。' },
    { key:'fireRate',    delta:0.20, badge:'+20%', name:'光子齐射调频', sub:'主炮射速', color:'#C9A7FF',
      desc:'舰首光子主炮射速提升 +20%，飞速驱动「光束命中」条件链。' },
    { key:'bulletDmg',   delta:0.24, badge:'+24%', name:'高能聚束棱镜', sub:'主炮威能', color:'#A8E6FF',
      desc:'普攻光子束基础伤害永久提升 +24%。' },
    { key:'shieldEff',   delta:0.22, badge:'+22%', name:'偏导矩阵扩容', sub:'护盾折算', color:'#66DFB8',
      desc:'所有来源获取的偏导护盾提升 +22%，且护盾上限同步扩增 +15%。' },
    { key:'dashCdr',     delta:0.18, badge:'-18%', name:'曲率脉冲电容', sub:'跃迁缩减', color:'#80F2D8',
      desc:'主动跃迁冲刺冷却时间缩短 18%，提升躲避机动与「跃迁收步」频率。' },
    { key:'crystalGain', delta:0.28, badge:'+28%', name:'星尘富集磁网', sub:'资源采集', color:'#F0B47A',
      desc:'拾取星尘晶数量额外 +28%，同时扩大掉落物磁吸范围 +15%。' },
    { key:'moveSpeed',   delta:0.15, badge:'+15%', name:'矢量尾焰推力', sub:'引擎航速', color:'#8CE0A8',
      desc:'飞船巡航航速提升 +15%，加快风筝节奏与「星域巡航」计数。' },
  ];

  const PCT_DUAL_PACKS = [
    { id:'dual_fire',   name:'双核火力协奏', badge:'+14%×2', color:'#FF9A62',
      items:[{ key:'rulePower', delta:0.14 }, { key:'fireRate', delta:0.14 }],
      desc:'同时赋予 规则效度 +14% 与 主炮射速 +14%，文武律令双线共振。' },
    { id:'dual_react',  name:'太曜元素轰鸣', badge:'+22%/+8%', color:'#FFD678',
      items:[{ key:'reactDmg', delta:0.22 }, { key:'critRate', delta:0.08 }],
      desc:'同时赋予 元素反应伤害 +22% 与 全域暴击率 +8%，引爆双相共鸣链。' },
    { id:'dual_orbit',  name:'曲率矢量护航', badge:'+13%/-15%', color:'#66DFB8',
      items:[{ key:'moveSpeed', delta:0.13 }, { key:'dashCdr', delta:0.15 }],
      desc:'同时赋予 巡航移速 +13% 与 跃迁冷却 -15%，打造灵动风筝飞船。' },
    { id:'dual_aegis',  name:'汐盾生灭闭环', badge:'+20%/+14%', color:'#7FE3F5',
      items:[{ key:'shieldEff', delta:0.20 }, { key:'chargeRate', delta:0.14 }],
      desc:'同时赋予 护盾折算效力 +20% 与 规则充能 +14%，稳固铁壁反击流。' },
    { id:'dual_wealth', name:'先驱丰饶协议', badge:'+24%/+18%', color:'#F0B47A',
      items:[{ key:'crystalGain', delta:0.24 }, { key:'bulletDmg', delta:0.18 }],
      desc:'同时赋予 星尘采集 +24% 与 主炮伤害 +18%，商店购物快人一步。' },
  ];

  /* 快速上手交互流派试算预设 */
  const QUICK_PRESETS = [
    {
      id: 'qp_superconduct',
      title: '霜雷超导流（破甲群爆）',
      tag: '新人稳健首选',
      cond: '每隔片刻',
      branch: '若带印记则引爆',
      mods: ['电光石火 (雷)', '凝霜附魔 (霜)'],
      effect: '寒星落九天',
      altEffect: '惊雷裂苍穹',
      segments: '3 段',
      reaction: '霜 × 雷 = 超导碎甲 (+30% 易伤)',
      color: '#7FE3F5',
      playstyle: '周期性降下冰陨先铺「霜印」，电光石火加速冷却并在连段交替释放「紫电」，无需手忙脚乱即可全自动打出破甲易伤爆炸！',
    },
    {
      id: 'qp_pierce',
      title: '长风破阵流（直线贯通）',
      tag: 'Boss 攻坚特化',
      cond: '光束命中',
      branch: '若遇强敌则贯破',
      mods: ['百步穿杨 (曜)', '一气呵成'],
      effect: '长风破万里',
      altEffect: '星落万象明',
      segments: '4 段',
      reaction: '太曜暴击触发「星芒暴击」循环',
      color: '#FFD678',
      playstyle: '主炮命中自动堆满计数，随后以每段递增 +15% 的倍率连射高穿透太曜长枪，直接贯穿杂兵潮直取后排哨艇与星核本体。',
    },
    {
      id: 'qp_shield',
      title: '汐盾永动流（护盾反伤）',
      tag: '高压生存反打',
      cond: '护盾生灭',
      branch: '若满盾强攻否则护主',
      mods: ['移花接木 (汐)', '连珠妙语 (汐)'],
      effect: '孤舟横野渡',
      altEffect: '偏导护盾',
      segments: '2 段',
      reaction: '配雷/曜框触发感电导流 / 月潮回响',
      color: '#66DFB8',
      playstyle: '利用「移花接木」将伤害转为偏导护盾，无盾危急时分支门自动切副效果回盾，有盾时则强化 35% 震退清场。',
    },
  ];

  /* 平衡数值集中区 */
  const BALANCE = {
    enemyCap: 155,
    dropPartBase: 0.16, dropPartBonusCap: 0.20, dropPartBonusTime: 1800,
    dropHealRate: 0.10, dropHealValue: 10, dropLife: 26,
    bossShard: 24, bossCrystal: 30,
    partFullCrystal: 8, healFullCrystal: 3,
    spawnEdgeMin: 45, spawnEdgeVar: 110,
    bossSpdCap: 1.5, archerInitCdMin: 0.6, archerInitCdMax: 1.8,
    shopPartCount: 5, shopFrameTier: 2, shopStatTier: 1,
    priceTimeRate: 0.0018, refreshRate: 0.12,
    refreshBase: 8, refreshStep: 6,
    startCrystals: 14,
    rewardHeal: 35, rewardShield: 15, shopHeal: 40, shopShield: 12,
    rewardCrystal: 36, statMaxLv: 8,
    statHp: 14, statSpeed: 12, statDmg: 2, statRate: 0.025, statRateMin: 0.16,
    statCharge: 0.10, statPickup: 32,
    slotCapBase: 8, slotCapMax: Infinity,
    spill: { frame:22, part:12, heal:10, stat:16, healFull:10, slotCap:24, forge:24, pack:28, frameCap:32 },
  };

  const CFG = {
    NAME: '星墟 · 轨道航志',
    SUB: 'ORBITAL DRIFT',
    HERO_POEM: [
      '孤舟横星墟，断句作锋镝。',
      '五行相生灭，长夜自此明。',
    ],
    SAVE_KEY: 'frostwaste.save.v1',
    BEST_KEY: 'frostwaste.best.v1',
    META_KEY: 'frostwaste.meta.v1',
    THEME: { KEY: 'frostwaste.theme.v1' },
    WORLD_SEED: 0x5f3a91c7,

    CANVAS: {
      dark: { biome: [
        { groundRole:'neutral',   groundTone:5,  gridRole:'neutral',   gridTone:16, decoRole:'primary',   decoTone:34 },
        { groundRole:'neutral',   groundTone:7,  gridRole:'neutral',   gridTone:19, decoRole:'secondary', decoTone:36 },
        { groundRole:'neutral',   groundTone:4,  gridRole:'neutral',   gridTone:14, decoRole:'tertiary',  decoTone:32 },
        { groundRole:'primary',   groundTone:8,  gridRole:'primary',   gridTone:21, decoRole:'tertiary',  decoTone:39 },
        { groundRole:'neutral',   groundTone:8,  gridRole:'neutral',   gridTone:20, decoRole:'secondary', decoTone:30 },
        { groundRole:'primary',   groundTone:7,  gridRole:'primary',   gridTone:23, decoRole:'primary',   decoTone:42 },
      ] },
      light: { biome: [
        { groundRole:'neutral',   groundTone:96, gridRole:'neutral',   gridTone:86, decoRole:'primary',   decoTone:55 },
        { groundRole:'neutral',   groundTone:94, gridRole:'neutral',   gridTone:84, decoRole:'secondary', decoTone:58 },
        { groundRole:'neutral',   groundTone:97, gridRole:'neutral',   gridTone:88, decoRole:'tertiary',  decoTone:52 },
        { groundRole:'primary',   groundTone:93, gridRole:'primary',   gridTone:82, decoRole:'tertiary',  decoTone:60 },
        { groundRole:'neutral',   groundTone:93, gridRole:'neutral',   gridTone:83, decoRole:'secondary', decoTone:54 },
        { groundRole:'primary',   groundTone:94, gridRole:'primary',   gridTone:80, decoRole:'primary',   decoTone:62 },
      ] },
    },

    TIERS, ELEMENTS, REACTIONS, CONDS, BRANCHES, MODS, EFFECTS, BIOMES, ENEMIES, FAMILIES, ITEMS, STAGES, BALANCE,
    PCT_UPGRADES, PCT_DUAL_PACKS, QUICK_PRESETS,
    MAX_TIER: TIERS.length - 1,
    COUNT_BASES: [1, 2, 3, 4, 5, 6],

    CHUNK: 640,
    MINIMAP_CHUNKS: 2,
    WORLD_DECO_PER_CHUNK: 9,

    MAX_FRAMES: 6,
    START_FRAMES: 2,
    INV_LIMIT: 120,
    FRAME_SEG_DELAY: 0.11,
    NEAR_RADIUS: 190,
    NEAR_TICK: 0.25,
    REWARD_KILL_STEP: 12,
    BOSS_INTERVAL: 75,
    BOSS_BASE_HP: 360,
    BOSS_STEP: 0.35,
    BOSS_SPEED: 38,
    BOSS_DMG: 20,
    BOSS_NAMES: ['环带守望者', '裂隙之喉', '暗物质巨影', '无名的信标', '深空遗诏'],

    PLAYER: {
      hp: 100, hpMax: 100, speed: 190, radius: 12,
      fireInterval: 0.42, bulletDmg: 9, bulletSpeed: 430,
      dashSpeed: 660, dashTime: 0.18, dashIFrames: 0.34, dashCd: 2.4,
      pickupR: 38, shieldMax: 85,
    },

    SCORE: { time: 2, kill: 12, boss: 450 },

    QUALITY: {
      ampLinear: 0.12, ampCross: 0.22,
      thrExp: 0.35, segLinear: 0.28, segExp: 0.5, costPow: 1.15, countCostMul: 0.8,
    },
    SHOP_BASE: { part: 18, frame: 115, heal: 22, stat: 40, slotCap: 68, item: 34, frameCap: 96, pctBoost: 36, pctDual: 54, crate: 46 },
    DROP_EARLY: [0.54, 0.30, 0.11, 0.04, 0.01],
    DROP_LATE:  [0.05, 0.18, 0.30, 0.30, 0.17],
    DROP_DRIFT: 420,

    scale(t) {
      return {
        hp:  1 + 0.020 * t + 0.000055 * t * t,
        spd: Math.min(2.1, 1 + 0.0035 * t + 0.000008 * t * t),
        dmg: 1 + 0.014 * t + 0.000035 * t * t,
        rate: Math.min(6.5, 0.9 + 0.010 * t),
      };
    },
    unlocked(t) { return ENEMIES.filter(e => e.unlock <= t); },
    dropWeights(t) {
      const s = Math.max(0, Math.min(1, t / this.DROP_DRIFT));
      return this.DROP_EARLY.map((a, i) => a + (this.DROP_LATE[i] - a) * s);
    },
    partCost(tier, t, refresh) {
      return Math.round(this.SHOP_BASE.part * Math.pow(TIERS[tier].q, this.QUALITY.costPow)
        * (1 + this.BALANCE.priceTimeRate * t) * (1 + this.BALANCE.refreshRate * refresh));
    },
    shopPrice(kind, tier, t, refresh) {
      const q = TIERS[tier].q;
      const base = this.SHOP_BASE[kind] || 40;
      return Math.round(base * Math.pow(q, this.QUALITY.costPow)
        * (1 + this.BALANCE.priceTimeRate * t) * (1 + this.BALANCE.refreshRate * refresh));
    },
    bossHp(k, t) {
      return Math.round(this.BOSS_BASE_HP * this.scale(t).hp * (1 + this.BOSS_STEP * (k - 1)));
    },
    bossName(k) {
      const n = this.BOSS_NAMES[(k - 1) % this.BOSS_NAMES.length];
      return k <= this.BOSS_NAMES.length ? n : n + '·再临' + Math.floor((k - 1) / this.BOSS_NAMES.length);
    },
    cond(id)   { return CONDS.find(c => c.id === id); },
    branch(id) { return BRANCHES.find(b => b.id === id); },
    mod(id)    { return MODS.find(m => m.id === id); },
    effect(id) { return EFFECTS.find(e => e.id === id); },
    element(id){ return ELEMENTS[id] || null; },
    itemDef(id){ return ITEMS.find(x => x.id === id); },
    stageDef(id){ return STAGES.find(s => s.id === id) || null; },
    reactionBetween(a, b) {
      if (!a || !b || a === b) return null;
      const hit = REACTIONS.find(r => (r.pair[0] === a && r.pair[1] === b) || (r.pair[1] === a && r.pair[0] === b));
      if (hit) return hit;
      return { id: 'cross_' + a + '_' + b, pair:[a,b], name:'五行共鸣', color:'#D0E8FF', mult:1.25,
        desc:'任意两种不同元素相遇引发能量震荡（1.25× 额外范围伤）。' };
    },
    tier(i) { return TIERS[Math.max(0, Math.min(TIERS.length - 1, i | 0))]; },
    score(time, kills, bossDown) {
      const s = this.SCORE;
      return Math.floor(time * s.time + kills * s.kill + bossDown * s.boss);
    },
  };

  FW.CFG = CFG;
})();
