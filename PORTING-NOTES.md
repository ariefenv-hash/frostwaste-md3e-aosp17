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
