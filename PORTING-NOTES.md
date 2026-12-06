# 按 AOSP 17 原码补齐记录

基准：`android-17.0.0_r1`（tag `94b4c163`）。真源仓：`ariefenv-hash/md3e-aosp-sources`
（`A17_SOURCES.tsv` / `aosp17/`，103 文件逐文件 sha256）。

## 一、判定为「偷工减料」的四类

1. **动效没按源码**：包内 `aospTokens.ts` 已逐值移植 `AOSP_EXPRESSIVE_MOTION` /
   `AOSP_STANDARD_MOTION` 与 `stepAospSpring`（SpringSimulation.kt 求解器），`motion.js`
   亦有 AndroidX SpringForce 同源求解器；但组件层 8 处装饰性过渡仍用自创过冲曲线
   `cubic-bezier(0.2,1.2|1.3,0.4,1)`（y>1 会越过终点），与「平滑不突兀」和
   AOSP 真源都不符 → 统一换成 Compose Expressive emphasized decelerate。
2. **声明与实现不符**：`theme.js` 头部写「状态层涟漪用 CSS radial-gradient 近似
   RippleShader（噪声/星斑未移植）」「取色用分块哈希近似 QuantizerWsmeans+Score」，
   而实际 `ripple.js` 是 WebGL2 逐字真移植、`hct.js`/`dynamic-color.js` 是真量化管线。
   → 声明改正，并把永远不会生效的 `spawnRipple` 空壳（`.m3-ripple` 全库无样式定义）删掉。
3. **模板残留**：AI Studio 全栈脚手架（Gemini / express / dotenv / tsx / DISABLE_HMR /
   react-example）与项目零引用依赖混在工程里 → 按用户指令排除。
4. **部署缺口**：`vite.config.ts` 无 base，`index.html` 绝对路径 `/src/main.tsx` 在
   Pages 子路径下会 404 → 补 `base: './'`（Vite 构建期改写，源码入口不动）。

## 二、明确未动

- **版本**：`vite ^8.3.0`、`typescript ^7.0.2`、`esbuild ^0.25.0`、`react ^19.0.1`、
  `@tailwindcss/vite ^4.3.3`、Capacitor 插件版本全部原样。用户侧安装/构建正常。
- **阴影**：按「可一定程度保留」只做单层极淡化，未退役、未叠加渐变。
- **渐变**：未新增。游戏画布暗角 `radialGradient` 与 2D 降级粒子渐变属渲染层，原样保留。
- **AOSP17 真源资产**：tokens、13 组件、EasterEgg 四代矢量、landroid 常量、RippleShader、
  HCT/Monet、敌人可见性、黑字、存档、字体、APK 配置，全部零改写。

## 三、官方 Web 版取舍的处置

上一轮核对稿里的 Web conversion table（`1.67` / `1.21` 过冲曲线）在本仓**不落地**：
它是浏览器端「用曲线模拟弹簧」的等效近似，按全局基准铁律降为实现旁证。
本仓弹簧真值仍以 `AOSP_EXPRESSIVE_MOTION` 的 stiffness/dampingRatio 为准。

## 白屏根因修复（实测抓到）

CI 产物在手机 390 / 桌面 1280 无头 Chromium 下 `#root` 为空、canvas 0、按钮 0，
控制台 `Cannot read properties of null (reading 'contrast')`。

链路：`useAospTheme()` 在组件初始化期调 `readThemeSnapshot()` →
`T.contrastText()` → `T.canvas.contrast`；而 `T.canvas` 只在 `T.build()` 里赋值，
`FW.boot()` 又在 React `useEffect` 之后才执行 → 首帧必崩。

修复：`theme.js` 的 `contrastText()` 对 `T.canvas` 做空值防御并返回占位对比度，
`aospTokens.ts` 的 `readThemeSnapshot()` 再包一层安全取值。修复后两档视口正常渲染。


## 四象限拼盘考证（AOSP android-17.0.0_r1 真源）

结论：**几何上最多 4 色，但动态色方案默认只显示 3 色，不是移植丢了第四色。**

- `ColorOptionIconView.kt` 类注释：`a quadrant circle that can show at most 4 different colors`；
  `bindColor` 接收浅/深各 4 个颜色，`onDraw` 按左上/右上/左下/右下画 4 个象限。
- `ColorProviderUtil.getColorPreview()`（L180-208）把壁纸来源分派到
  `getLightThreeColorPreview` / `getDarkThreeColorPreview`（L218-240），方法名自带 ThreeColor：
  `intArrayOf(accent1.s600, accent1.s600, withLStar(accent2.s500,85f), accent3.s300)`，
  前两项完全相同 → 上半圆合并 → 视觉 3 色。
- `isColorPickerUpdateEnabled` 分支走 `getLight/DarkOneOrTwoColorPreview`（L286-310），
  数组 `[c0,c1,c0,c1]` 对角重复 → 视觉 1~2 色；MONOCHROMATIC 另有单色预览。
- 本仓 `src/theme/styles.js` 的 `buildSchemePreviewColors` 返回 4 值且前两项同源，
  与 A17 真源逐值一致。按全局基准铁律（AOSP 17 唯一真源，官方 Web 版已有取舍），**不改拼盘**。

复现物：`ariefenv-hash/md3e-aosp-sources` 的 `aosp17/apps_ThemePicker/...` 下
`ColorOptionIconView.kt` / `ColorProviderUtil.kt` / `ColorOptionImpl.kt` /
`ColorOptionIconViewModel.kt` / `ColorOptionIconBinder.kt`。


---

## 第 2 轮返工（另一个实例迭代版回灌后的全量纠偏）

来源：用户再次上传 `frostwaste-md3e-aosp17 (1).zip.txt`（去后缀后 71 条目，
`testzip()` 无损坏）。该版本由另一实例扩展了 React 组件层：新增
`HubModals.tsx`（933 行）、`RuleAssembler.tsx`（757 行）、`meta.js`（长期星徽）、
`AospStretchList.tsx`，并把 `App.tsx` / HUD / 设置页 / 游戏核心 30 余文件一并改写。

**功能全量保留**，但比对 `main@8eeb5cc2`（上一轮已按 AOSP17 补齐版）后发现
多处已修问题卷土重来，本轮逐项改回，未做「改良」，一律按原码/真源回抄：

| 退化项 | 本轮处置 |
|---|---|
| `.env.example` / `metadata.json` / `bun.lock` / `package.json` 的 `react-example` + 7 个零引用依赖 / `vite.config.ts` 的 `DISABLE_HMR` 与 `copy-unbundled-src-assets` / `.gitignore` 的 `!.env.example` | 模板 3 文件删除；配置按上一轮修正版回抄，版本号一个未动 |
| `.github/workflows/deploy-pages.yml`、`README.md`、`PORTING-NOTES.md` 丢失（「只剩不带点文件」） | 三份全部回灌，Pages 自动部署链恢复 |
| `vite.config.ts` 无 `base: './'` | 回灌，Pages 子路径不再 404 |
| 10 处自创过冲 `cubic-bezier(0.2,1.2/1.3/1.35/1.15,…)`（Button/ButtonGroup/Card/Dialog/Slider×2/Snackbar/`#stickKnob`） | 全部改 `cubic-bezier(0.05,0.7,0.1,1)` 单调收束 |
| `aospDialogIn` 65% 回弹 `translateY(-2px) scale(1.008)` | 改 `from translateY(12px)` → `to 0`，无缩放无过冲 |
| `theme.js` 头部退回「CSS radial-gradient 近似 / 分块哈希近似」声明，并重新加回 `spawnRipple` 空壳与 `else spawnRipple` 降级 | 声明改 AOSP17 真源；删空壳，涟漪唯一驱动 `FW.Ripple`（WebGL2 真移植） |
| `theme.js` 与 `aospTokens.ts` 双双删掉 `T.canvas` 空值防御 → 首帧白屏回归 | 两处防御回灌 |
| `--md-sys-elevation-*` 加重成多层复古阴影；新增全局 `button:focus-visible` 亮框 | 阴影回退极淡单层（可一定程度保留）；焦点环只留 `.aosp-btn:focus-visible` |
| `.aosp-btn:active` 状态层 `0.12`、开关 halo `0.14`（非真值） | 按 StateTokens 改 `0.10` / `0.08` |
| `AospSwitch.tsx` 注释仍写 16dp 三态（实现已是 24/24/28） | 注释改 24/24/28，注明 16dp 是未启用的真源变体 |
| 设置页与装配页拼盘 fallback 写死 `#667788` / `#334455` 自造色 | 改 `aospPreviewFallback()`：c0==c1 同源，c2/c3 由同一 HCT 种子派生 |

**未动**：新增的全部玩法/组件功能、AOSP17 真源资产、依赖版本、游戏数值；
**未新增**任何渐变色（UI 层扫描 0 命中，画布暗角与 2D 降级粒子属渲染层，保留）。

全量闸：模板残留 0、自创过冲 0、CSS 渐变 0、近似空壳 0、16dp 变体注释 0、
`node --check` 全部 .js 通过。


---

## 第 3 轮 · 触底拉伸按原码校准

用户反馈「触底拉伸比原版夸张许多」。核实：`AospStretchList.tsx` 是新版包**新增**的组件
（176 行），不在第 2 轮的退化清单里，故第 2 轮原样保留 —— 属漏网项。

对照 `graphite-workshop-v3` 的 `Md3StretchContainer(mode='scroll')`
（其 `EdgeEffect.ts` 为 `android-17.0.0_r1` TYPE_STRETCH 逐值移植），差异：

| 项 | 原版 scroll 档 | 改前 |
|---|---|---|
| 输入 | `deltaPx / height` | 常数 0.00028 / 0.00075，与高度无关 |
| 曲线 | `dampStretchVector` 非线性压缩 | 线性累加 + 每帧硬追 45%，一拉到底 |
| 视觉上限 | **+5.67%** | **+9.38%** + 2.38px 平移 |
| 位移 | 0（仅 scaleY 锚点） | `translateY = stretch × 28` |
| 回弹 | ω24.657 / ζ0.98 近临界 | `SpringDefaultSpatial {380, 0.8}` 欠阻尼回晃 |
| 静止 | 不写 transform / will-change | 恒写 |

同样 4 次 100px 滚轮：原版 `scaleY=1.0521`(+5.21%)，改前 `1.0938`(+9.38%)，**1.80×**。

**处置**（只改 1 个组件，无架构变更）：引入 AOSP `EDGE_EFFECT` 常量与
`dampStretchVector()`；输入改回 `deltaPx / max(120, clientHeight)`；`maxStretch` 语义
改回真源 `distance` 上限（默认 1）；视觉改回 `1 + |vec|×1.35 + dist×1.35×0.01`，
删掉 `translateY` 与滚动速度项；回弹改 `{stiffness: ω², dampingRatio: 0.98}`；
PULL 跟手直达 / RECEDE 跑弹簧、静止 140ms 抬手；静止不写 transform。

未动：`AospSlider` overDrag（旧版本就有）、其余 70 文件、全部玩法与真源资产。
校验：esbuild 解析 + `node --check` 通过；改后单次滚轮 +2.56%、极限 +5.67%，
与原版逐值一致；ζ=0.98 回弹零过冲。详见 `触底拉伸校准说明.md`。


---

## 第 4 轮 · 多重几何形变加载器按原码校准

用户反馈「多重几何图形形变加在圈做得不标准」。对象：设置页「关于」的
`AospLoadingIndicator`（48dp 圆形容器 + 7 形状依次形变）与 `MaterialShapes.ts`。

真源层级：AOSP17 platform 不含此组件（属 AndroidX / MDC 原生库），故取**原生
Kotlin/Java 源码**（`LoadingIndicator.kt` / `LoadingIndicatorTokens.kt` v41.1.19 /
`LoadingIndicatorDrawingDelegate.java` / `LoadingIndicatorAnimatorDelegate.java` /
`MaterialShapes.java`），非官方 Web 文档、未用 Web 曲线表。

| 项 | 真源 | 改前 |
|---|---|---|
| 形状 | **7** 个含 `Pill`，circular morph | **6** 个，缺 Pill |
| 几何 | MDC 顶点 + CornerRounding 圆角 + `normalize(radial=true)` | 余弦波自造近似，无归一化 |
| Morph | `androidx.graphics.shapes.Morph` 逐角对齐 | 数组下标硬 lerp，起点不一致会打转 |
| 缓动 | `spring(200, 0.6, visThreshold 0.1)` | `1-(1-x)³`，55% 就归 1 |
| 旋转 | `progress×90 + rotationTarget(+90/步) + 360°/4666ms` | `tick×72°/s` 匀速 |
| 缩放 | `calculateScaleFactor × 38/48` | 写死 34 / 42 |

**处置**（3 文件）：`MaterialShapes.ts` 逐值照抄 MDC 形状构造与圆角、径向归一化、
统一角度网格 72 点重采样（Morph = r(θ) 插值）、补 `calculateShapeScaleFactor()` 与 Pill；
`AospLoadingIndicator.tsx` 按 spring(200,0.6) 积分 / 650ms 切形状 / 90° 阶跃 /
4666ms 全局旋转 / coerced progress + bounce 缩放 / reduced 静态帧；
`aospTokens.ts` 补齐 650 / 4666 / 200 / 0.6 / 90 / 360 / 38÷48 / 7 常量。
其余 68 文件、玩法、依赖未动。

校验：esbuild + `node --check` 通过；11 形状 72 点且 r≤1.001；7 段 morph 径向差
0.044–0.265；中间帧最大跳变 5.51px；scaleFactor 0.7082 × 0.7917 = 0.5606。
详见 `形变加载器校准说明.md`。


---

## 第 5 轮 · 上传包新改动整合（模板回归已排除）

用户再次上传 `frostwaste-md3e-aosp17.zip.txt`（73 条目 / 319,798 B）。
逐文件比对：与第 4 轮成果 **58 文件字节一致**（含 4 个校准文件
`MaterialShapes.ts` / `AospLoadingIndicator.tsx` / `AospStretchList.tsx` /
`aospTokens.ts`），说明前 4 轮校准**未退化**；差异集中在 12 文件。

### 一、排除的模板回归（3 文件 + 2 配置 + 1 gitignore）

`.env.example` / `metadata.json` / `bun.lock` 三个独立模板文件删除；
`package.json` 回灌修好版（`react-example` → 仓库名，移除
`@google/genai` / `express` / `dotenv` / `motion` / `tsx` / `autoprefixer` /
`@types/express` 共 7 个零引用依赖，**版本号一个未动**）；
`vite.config.ts` 回灌 320 B 修好版（去掉 `DISABLE_HMR` 与
`copy-unbundled-src-assets` 脚手架块，保留 `base:'./'`）；
`.gitignore` 去掉 `!.env.example`；
`.github/workflows/deploy-pages.yml` 回灌（上传包被平台过滤了点目录，
这正是「只剩不带点文件」的成因）。

### 二、合并的新改动（9 文件 · 功能层，均保留）

| 文件 | 新增 | 内容 |
|---|---|---|
| `src/core/config.js` | +58 行 | 3 个事件触发器（星芒暴击 `crit` / 星域巡航 `move` / 道具共振 `item`）；3 个逻辑分支（若遇强敌则贯破 `if_boss` / 若高速巡航则连射 `if_moving` / 双律并行真门 `if_chain_alt`）；6 枚成语算子（连珠妙语 `idiom_bounce` / 雷厉风行 `idiom_thunder` / 镜花水月 `idiom_mirror` / 浴火重生 `idiom_phoenix` / 众星捧月 `idiom_orbit` / 剑走偏锋 `idiom_edge`）；4 首五言律令（星落万象明 `verse_nova_star`〔motto: 星落万象明，齐矢指苍溟〕 / 冰心裁月魄 `verse_frost_blade`〔motto: 冰心裁月魄，半刃寒九幽〕 / 紫电锁天枢 `verse_volt_cage`〔motto: 紫电锁天枢，千钧镇荒墟〕 / 赤焰踏风行 `verse_ember_halo`〔motto: 赤焰踏风行，逆轨不须停〕）；3 件主动道具（五行触媒芯 `reaction_core` / 太曜棱镜阵 `astral_prism` / 沧溟镜像仪 `tide_mirror`）+ 5 类商店/掉落 case（`forge_upgrade` / `slotCap_pack` / `pack_synergy` / `idiom_card` / `verse_card`）。另注：3 枚主线交互成语算子（`idiom_feint` / `idiom_channel` / `idiom_improv`）单列于第 9 轮第一星卷扩充 |
| `src/core/game.js` | +227 行 | 8 种商店/掉落 case（`tide_mirror` / `astral_prism` / `reaction_core` / `forge_upgrade` / `slotCap_pack` / `pack_synergy` / `idiom_card` / `verse_card`）、存档扩展（`shop` 全字段序列化、`statLv` / `chargeBonus` / `pickupBonus` 回读合并） |
| `src/core/effects.js` | +110 行 | 4 首律令与 3 个逻辑分支的实际释放逻辑、`chargeBonus` 充能倍率接入 |
| `src/core/entities.js` | +16 行 | `astral` 元素暴击、`move` 距离累计事件、`volt` 眩晕、拾取范围加成 |
| `src/core/data.js` | +19 行 | `makePart` 按 `isIdiom` / `isVerse` / `element` 过滤候选池，支持指定类型掉落 |
| `src/components/RuleAssembler.tsx` | +260 行 | 拖拽装配强化：`createPortal` ghost、`findDropTargetAt`、`hoverTarget` 落点高亮、`quickDropTargets` 快捷投放、`dragCleanupRef` 生命周期清理 |
| `src/components/HubModals.tsx` | +47 行 | 图鉴按「逻辑分支门 / 成语算子 / 五言律令」三类分区并动态显示数量 |
| `src/components/SettingsModal.tsx` / `GameModals.tsx` | 各 1 行 | `aospPreviewFallback` 兜底、帮助文案补「单框无限扩容」 |

### 三、一致性校验

- 21 个 JS `node --check`、26 个 TS/TSX esbuild + `node --check` **全过**
- 90 个 config id 中新增 24 个全部在列；7 个新效果/分支与 8 个新道具
  **均有对应 case 实现**
- `Effects.emit` 按 `cond.event` 匹配，`crit/move/item` 三个新事件闭环成立
- 存档链完整：snapshot 含 `chargeBonus/pickupBonus/statLv/shop` 全字段，
  `save-transfer.js` 为整体信封，无需改动
- 全库扫描：过冲曲线 / CSS 渐变 / `spawnRipple` / `0.085` / `sampleScallop` /
  16dp 开关变体 / 拉伸平移 **在源码中 0 命中**（残留命中仅在本文件与 README
  的历史问题描述里）
- AOSP17 铁律、Web 版旁证声明、4 轮校准文件全部原样保留


---

## 第 6 轮 · 按 Android 彩蛋真源提升矢量图质量

用户：「按照安卓彩蛋风格提升矢量图质量」。全局铁律不变：AOSP
`android-17.0.0_r1` 原生 Kotlin / Java / XML / res 唯一真源，官方 Web 版仅旁证。

### 真源取证

| 资源 | 出处 |
|---|---|
| `android14_patch_adaptive_{background,foreground}.xml` · `android14_patch_monochrome.xml` | `platform/frameworks/base/packages/EasterEgg/res/drawable/`（aosp-mirror master 原文） |
| `android15_patch_adaptive_{background,foreground}.xml` · `android15_patch_monochrome.xml` | 同上 |
| `platlogo.xml`（95 条路径：17 星三层 / 星场 / Planet 17 大气带 / ANDROID 字标） | `android17-qpr2-release` `core/res/res/drawable-nodpi/` |
| 10 条行星纹理 | `landroid/Assets.kt`（android17-qpr2-release 提取副本） |
| A17 螺旋 / 17 片结晶外环 / A16 轨道彗弧 / A15 Sputnik head | 既有逐值 pathData（108×108 adaptive icon 坐标） |

### 处置

- **A14 / A15 徽章重绘**：此前是自造三角形 / 虚线圆 / 矩形 / 线条近似。
  新增 `patchDrawables.ts`（XML 逐值解析为节点树，含 group / clip-path /
  `fillType=evenOdd` / `#AARRGGBB` alpha 拆分）与 `PatchVector.tsx`（AOSP
  VectorDrawable → SVG 渲染器，viewport 108×108，空 clip 不裁剪，多 clip 逐层取交）。
  组件按 adaptive icon 三层语义渲染 **背景+前景**，可切 `mono` 单色层 / `fg` 仅前景 /
  `tint` 主题色。设置页「彩蛋溯源」与图鉴的四代徽章同步升级为真源原貌。
- **A17 PlatLogo**：新增 `platlogoPaths.ts` + `A17PlatLogo`（512×512，95 条真源路径），
  设置页彩蛋溯源加入展示。
- **Canvas 几何去近似**：`landroidCanvas.ts` 删除 4 段自造贝塞尔（A17 螺旋 /
  12 片算法结晶 / A16 彗弧 / A15 dome），改为真源 pathData 经
  `Path2D.addPath + DOMMatrix` 归一化到 [-1,1] 单位盒；调用方缩放语义不变。
- **行星纹理全量化**：`landroidPaths.ts` 补齐 `texture_gradient1` /
  `texture_contour1/2/3` 共 4 条（与 qpr2 提取版逐值一致），纹理总数 6 → 10；
  默认变体由 6 增至 8（`world.js` 的 `texIdx` 取模同步），两条超长 contour
  仅登记数据、不进默认绘制，避免每帧长路径回退。
- **飞船**：`spaceshipVisor` 改用 `Assets.kt` 真源常量，不再重复定义。
- **保持**：A16/A17 既有逐值 pathData、全量 A17 控件/动效校准、模板排除、
  依赖版本、扁平无渐变、动态取色，全部未动。

新增 4 文件、修改 5 文件；无自造渐变、无新增依赖。


---

## 第 7 轮 · A16/A17 原生彩蛋图标整合 + 主驾舱形象重装修

用户：「我 16、17 不是也有新彩蛋图标吗？也整合进去，并且主驾舱那个形象，建议重新装点」。
上一轮只做了 A14/A15 的原生 adaptive icon 三层，A16/A17 仍是既有 pathData 自绘 SVG，
本轮补齐四代并重新装修主视觉。

### 真源取证（全局铁律：原生 XML；类原生同源可作旁证）

| 代 | 资源 | 出处 |
|---|---|---|
| A14 / A15 | `android1{4,5}_patch_{adaptive_background,adaptive_foreground,monochrome}.xml` | `aosp-mirror/platform_frameworks_base@master` 原文 |
| **A16 Baklava** | `android16_patch_{adaptive_background,adaptive_foreground,monochrome}.xml` | `aosp-mirror@android-16.0.0_r3` **官方 tag 原文**（73 + 4 + 26 条 path） |
| **A17 Cinnamon Bun** | `android17_patch_{adaptive_background,adaptive_foreground,monochrome}.xml` | `LineageOS/android_frameworks_base@lineage-24.0` **类原生同源副本**（70 + 24 + 5 条 path） |

交叉验证：A16 的 background / foreground 在官方 tag 与 LineageOS 之间**逐字节一致**，
据此确认 LineageOS 的 A17 副本与 AOSP 同源。`aosp-mirror` 的 main / android16-release
分支均无 A17 patch（该镜像停更在 A16），BFSU `--filter=tree:0` 通道返回 405，
故按用户许可采用类原生旁证，并在数据文件头写明层级。

### 处置

- `patchDrawables.ts` 由 6 层扩为 **12 层**（A14/A15/A16/A17 × background / foreground /
  monochrome），全部逐值解析，保留 clip-path、group、`fillType=evenOdd`、
  `#AARRGGBB` alpha 拆分与 stroke 属性。
- 新增 `A16PatchEmblem`；`A17PatchEmblem` 由「自造圆底 + 24 等分刻度 + 自造配色」
  重写为 **A17 原生三层**（深空 `#0D242F` + 17 星花瓣 `#66245A/#B31F7F/#E08DE9`
  +  `#34A853` Planet 17 螺旋）。
- **主驾舱主视觉重新装点**：在主徽章外圈补 `core/res/res/drawable-nodpi/platlogo.xml`
  的 `starfield` 组（17 颗菱形星，512→108 归一化）作舷窗刻度，
  **替换掉自造的 24 等分 DIAL_TICKS**；`PatchSvg` 增 `layerStyle` 支持逐层呈现，
  星环 72s 缓慢旋转，徽章本体保持真源静止构图。`layer='mono' / 'fg'` 可切原生单层。
- 设置页「彩蛋溯源」一排补齐 **A14 / A15 / A16 / A17 四代真源徽章** +
  A17 PlatLogo + 胶囊飞船；图鉴与游戏弹窗的 A16 图标同步换为真源。
- **飞船（主驾舱形象）装点**：`SpacecraftIcon` 与 `drawSpaceshipFull` 统一同源形象，
  按 `landroid/Assets.kt` 真源补双色推进焰、着陆支架关节、侧稳定翼、舱体中线与
  尾部引擎环、面罩内框与高光、瞄准环十字刻度。**几何全部来自真源 pathData，
  只增层次与分色，不改路径、不引入渐变。**

### 保持

10 条 `Assets.kt` 行星纹理、A17 PlatLogo 95 路径、DOMMatrix 归一化、
形变加载器 / 触底拉伸 / 开关 / 拼盘的前 6 轮校准、模板排除、依赖版本、
扁平无渐变、动态取色、存档与玩法，全部未动。

> 主视觉另套用 AOSP `AdaptiveIconDrawable` 的系统圆形遮罩（前景+背景由 launcher
> 以圆形 mask 裁剪），使 108×108 原生 XML 呈现为舷窗圆形；一排四代小徽章保持
> XML 原貌不遮罩，便于核对各代真实构图。遮罩只做裁剪，不改任何 pathData。


---

## 第 8 轮 · 镜像源复核：三家都已同步官方 A17；17 图标去重

用户质疑「镜像源里是不是真的没有同步原版安卓 17，只有部分类原生系统」，
并指出「17 的图标重复了」。两处都按硬证据处理。

### 1）镜像源结论纠正（推翻第 6/7 轮的通行性误判）

对 BFSU / TUNA / USTC 三家的 `platform/manifest.git` 与
`platform/frameworks/base.git` 执行 `git ls-remote` 只读 ref 广告（不传 pack）：

| 镜像 | manifest 命中 | base.git 命中 |
|---|---|---|
| BFSU | 9 条 | 7 条 |
| TUNA | 9 条 | 7 条 |
| USTC | 9 条 | 7 条 |

三家 SHA **完全一致**：`refs/tags/android-17.0.0_r1`（tag 对象
`7a9e46ba…` / peeled `5bc9a7ce…`）、`android-17.0.0_r2`、`android17-qpr2-release`
（`ca5ae5d0…`）、`android17-release`、`android17-security-release`。
**结论：三家镜像都同步了官方 A17，只有 GitHub `aosp-mirror` 停更在 2025-11-12
没有 A17 tag。** 前两轮把「partial clone 在 pack 阶段 I/O 失败 / sparse 405」
误当成「源端没有同步」，属通道问题，不是源端缺失，特此更正。

### 2）官方 r1 原文取到，全部资产升级为硬证据

用 `git fetch --depth 1 --filter=tree:0 origin refs/tags/android-17.0.0_r1`
（只取 commit + 按需 lazy 取 tree/blob）绕开大 pack，从 BFSU 官方 tag 取得：

- `packages/EasterEgg/res/drawable/android17_patch_{adaptive,adaptive_background,
  adaptive_foreground,monochrome}.xml` 4 份 → 与 LineageOS@lineage-24.0 副本
  **逐字节一致**（sha256 相同 992 / 20500 / 5519 / 1974 B）
- A16 四份与 `aosp-mirror@android-16.0.0_r3` 逐字节一致；A14/A15 background
  与 `aosp-mirror@master` 逐字节一致
- `core/res/res/drawable-nodpi/platlogo.xml`（40692 B）→ 95 条 pathData
  与仓内 `platlogoPaths.ts` **顺序逐值一致 95/95**
- `landroid/Assets.kt`（81023 B）→ 10 条纹理 pathData 空白归一后
  **逐值一致 10/10**

因此 12 层 patch XML、95 条 platlogo、10 条纹理**全部是官方 r1 原文**，
类原生副本 / Web 提取版只作交叉验证，不再是「旁证来源」。
四个数据文件的头注释已同步升级标注。

### 3）17 图标去重

设置页「彩蛋溯源」此前 A17 出现 3 次（102px 舷窗主视觉 + 一排 34px
A17 patch + 34px PlatLogo）。现改为：
**主视觉唯一 A17 圆形舷窗**；一排只保留 A14 / A15 / A16 三代徽章 + 胶囊飞船，
删掉两个重复小图标；文案改为「A17 原生舷窗主视觉 · A14–A16 历代徽章」。
四代完整展示仍保留在图鉴页（不同页面，各代各一次，不重复）。
`A17PlatLogo` 组件保留导出，仅从设置页 import 移除。

### 保持

飞船装点、舷窗旋转、形变加载器/触底拉伸/开关/拼盘校准、模板排除、
依赖版本、扁平无渐变、动态取色、存档玩法，全部未动。


---

## 第 9 轮 · 用户上传包整合（功能取新包 / 工程文档部署取线上）

用户上传 `frostwaste-md3e-aosp17.zip.txt`（按二进制还原为 zip，77 条目，
`testzip` OK），要求「解压，排除模板文件，核对不同，整合上传，发错版本了话记得说」。

### 核对结论：**不是发错版本，是与线上分叉的「功能更新 + 模板未清」版**

| 维度 | 用户上传包 | 线上 `fff11c2d` |
|---|---|---|
| 文件数 | 77 | 75 |
| `package.json` name | **react-example**（模板名） | `frostwaste-md3e-aosp17` |
| 模板依赖 | `@google/genai` / `express` / `dotenv` / `motion` + `autoprefixer` / `tsx` / `@types/express` | 无 |
| `vite.config.ts` | 45 行，含 `DISABLE_HMR`、copy-assets 插件、`@` 别名 | 11 行，`base:'./'` 精简版 |
| 模板文件 | `.env.example` / `metadata.json` / `bun.lock` 三份 | 已排除 |
| `README.md` | 156 行早期版 | 355 行（含 1–8 轮记录） |
| Pages workflow | **无** | `.github/workflows/deploy-pages.yml` |
| 业务代码 | **更新**：百分比谐振 `PCT_UPGRADES`、快速上手手册 `QUICK_PRESETS`、`maxFrames`、`badge/styleTag/contract`、HubModals 新增 `quickstart` section | 旧功能版 |
| 矢量层 / PORTING-NOTES | 与线上**逐字节一致**（第 8 轮） | 第 8 轮 |

逐文件：同名 74 个中 **59 逐字节一致 / 15 有差异**；仅用户包多 3 个模板文件，
仅线上多 1 个 workflow。15 个差异里 10 个是业务功能文件（用户包更全），
5 个是工程/文档文件（线上已清理）。因此**不能整包上传**——会把模板残留、
旧 README 和缺失的 Pages workflow 一起带回线上；也不是「发错版本」——
其业务功能确实比线上更新。按「功能取新包、工程/文档/部署取线上」选择性整合。

### 处置

- **取用户包**：`src/App.tsx`、`src/components/{GameModals,HubModals,RuleAssembler}.tsx`、
  `src/core/{config,data,effects,entities,game,meta,ui}.js` 共 10 个业务文件整套替换
  （新玩法配置与调用点必须同批，不能混搭）。
- **沿用线上**：`package.json`（名称/6 依赖）、`vite.config.ts`（精简 + Pages 相对路径）、
  `.gitignore`（去掉 `!.env.example` 例外）、`README.md` / `PORTING-NOTES.md`（1–9 轮记录）、
  `.github/workflows/deploy-pages.yml`。
- **排除**：`.env.example` / `metadata.json` / `bun.lock` 三份模板文件，以及
  `react-example`、`DISABLE_HMR`、`@google/genai` / `express` / `dotenv` / `motion`
  等模板痕迹，一律不进整合包。
- 其余 59 个一致文件（8 个矢量真源、aosp 组件、tokens、theme、local_modules、
  public/fonts、index.html、capacitor.config.json）原样保留。

### 兼容性核对

用户包 3 个 components 仍引用 `A16PatchEmblem` / `A17PatchEmblem`（第 7/8 轮调用点），
`SettingsModal.tsx` 与线上逐字节一致（第 8 轮去重版）；业务代码外部 import 仅
`react` / `react-dom` / `lucide-react` / `@capacitor/core` / `tailwindcss`，
无模板依赖、无 `@/` 别名、无 `/src/assets` 绝对路径 → 可用线上精简工程配置构建。

### 保持

12 层官方 r1 patch XML、95 条 platlogo、10 条 Assets.kt 纹理、四代徽章去重、
主驾舱舷窗与飞船装点、形变加载器/触底拉伸/开关/拼盘校准、扁平无渐变、
动态取色、存档玩法，全部未动。

> 整合期间远端另有一笔并行提交 `87a1fe76`（`docs: 星墟设定汇总（交接版）`），
> 已原样保留进整合包，未覆盖、未删除。


---

## 第 10 轮 · 第一星卷剧情扩充整合与审计整改（本次推送）

来源：用户上传 `frostwaste-md3e-aosp17.zip.txt`（去后缀为 zip，**76 条目** / 389,687 B / sha256 `63602d45…a530a59`，`testzip()` 无损坏）。该包由另一实例按只读审计清单完成整改；本轮在既有 `main`（第 9 轮「功能取新包 / 工程文档部署取线上」）之上**选择性整合**，沿用同一纪律：业务功能取新包、工程文档与部署取线上、绝不整包覆盖。

### 一、功能增量（`src/` 全量取新包）

- 第一星卷《初航断句 · 封环之内》：`VOLUMES` 6 章 25 航段、`VOL. II` 顺延接口、预配置底座、无尽漂流门禁与老档豁免、执律烙印舰名 / 舰铭 / `BOOT_LOG` 冷启动日志、`clueReward` 与编年档案。
- 卡池扩容：成语算子 14 → **17**、律令 10 → **20**（五言 12 / 七言 3 / 词牌 3 / 楚辞 1 / 双语题铭 1）、`CFG.EFFECTS` 28 项、`CFG.CONDS` 12、`CFG.ITEMS` 8、10 组五行跨元素共鸣反应；`meter` 字段进图鉴展示。
- 既有第 9 轮功能（`PCT_UPGRADES` / `QUICK_PRESETS` / `maxFrames` / `quickstart` / `styleTag` / `badge` / `contract` / 升阶卡池）逐项核对全部保留。
- AOSP 17 真源资产（12 层 patch XML、95 条 platlogo、10 条纹理、aosp 组件、tokens、theme、ripple / HCT / Monet、字体、Capacitor 插件）逐字节未动；依赖版本号一个未动。

### 二、审计整改闭环

- 模板三文件不存在；`package.json` 名称 `frostwaste-md3e-aosp17`、7 个零引用依赖已移除；`vite.config.ts` 无 `DISABLE_HMR` / `copy-unbundled-src-assets` 且保留 `base:'./'`；`.gitignore` 无 `!.env.example`。
- 第 5 轮清单按包内真实 label / id 逐名对齐：分支补全为 `若遇强敌则贯破 (if_boss)` / `若高速巡航则连射 (if_moving)` / `双律并行真门 (if_chain_alt)`；6 枚成语与 3 枚主线交互算子拆分；4 首五言律令改回 `赤焰踏风行 (verse_ember_halo)` 并补 motto；道具改为「3 件主动道具 + 5 类商店/掉落 case」。虚构条目名、被误作律令名的 desc 短语、两处分支简称均已更正。
- 轮次编号：本仓第 1~10 轮仅指本项目整合线；`src/theme/{fonts,hct,motion,ripple}.js` 注释中的第 25/29/30/32/37/39 轮来自上游 `md3e-try` 移植线，互不隶属。`src/core/config.js` 的轮次化注释改为中性「第一星卷主线扩充」。
- 全量闸口径统一为「实现层无 16dp 变体启用（说明性注释允许保留）」。

### 三、静态自检与本次修订

- 新增 `scripts/verify-integrity.mjs`（`npm run check`），复用既有 `esbuild` devDependency，**零新增依赖**；接入 `.github/workflows/deploy-pages.yml`（`npm install` 之后、构建之前）。
- 自检覆盖：模板清理与工作流、依赖版本锁定、`CFG` 计数与中文 label 对齐、全量闸（过冲曲线 / CSS 渐变 / `spawnRipple` / `0.085` / 实现层 `16dp` / 拉伸 `translateY`）、21 个 `.js` 与 30 个 `.ts/.tsx` 语法解析。
- 推送前修订：来源包条目数按实际记为 **76**（历史初版 67 / 上一审计包 77，三者区分）；校验脚本里锁死条目数与小节标题的字面串断言改为语义化，避免文档改字即 CI 红；措辞「零外部依赖」改「零新增依赖」；沿用线上已验证的 Node 22 部署链并补 `npm run check`；`package.json` 的 `clean` 去掉早已不存在的 `server.js`。
- `docs/设定汇总.md` / `docs/项目简介.md` 为第 9 轮交接文档，本次**原样保留**（整包覆盖会删除它们）。
- 状态：本轮已推送 `main`，`gh-pages` 由工作流自动重建。
