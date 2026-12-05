# 星墟 · 轨道航志 · ORBITAL DRIFT（AOSP 17 版）

> **基准铁律**：一切参照按 AOSP `android-17.0.0_r1` 的 Kotlin / Java / XML 真源；
> 官方 Web 版（`@material/web`、官网曲线表）已为浏览器做过取舍，**只作旁证**；
> 类原生系统实现可作同源验证，冲突以 AOSP 17 为准。

来源：用户上传 `frostwaste-md3e-aosp17.zip`（67 条目）。本仓为**排除模板 + 按原码补齐**后的版本，
与既有 `frostwaste-md3e` 仓相互独立，未覆盖、未合并。

## 排除的模板

`.env.example`（AI Studio / GEMINI_API_KEY / APP_URL）、`metadata.json`（小程序元数据）、
`bun.lock`（模板锁）；`package.json` 中 7 个 0-import 依赖、`vite.config.ts` 的
`DISABLE_HMR` 与 `copy-unbundled-src-assets` AI Studio 脚手架块一并清理。
**所有保留依赖的版本号一个未动**（Vite 8.3.0 / TypeScript 7.0.2 / esbuild 0.25.0 等原样）。

## 按 AOSP17 补齐的偷工减料

| 项 | 原包 | 补齐后 |
|---|---|---|
| 动效曲线 | 8 处自创 `cubic-bezier(0.2,1.2/1.3,0.4,1)` 过冲 | AOSP `ExpressiveMotionTokens` emphasized decelerate `cubic-bezier(0.05,0.7,0.1,1)`，单调收束 |
| 弹入形态 | `translateY + scale(0.96)` 形状与位移错拍 | 淡入 + 12px 微移，无缩放 |
| 涟漪声明/实现 | 头部仍写「CSS radial-gradient 近似 RippleShader」，且留一套 `spawnRipple` 空壳 fallback（`.m3-ripple` 无样式定义） | 删空壳，全应用唯一走 `ripple.js` 的 WebGL2 真移植；声明改 AOSP17 真源 |
| 取色声明 | 写「分块哈希近似 QuantizerWsmeans+Score」 | 实际 `dynamic-color.js` / `hct.js` 已是真管线，声明改正 |
| 阴影 | 多层叠加复古硬边 | 单层极淡（用户「可一定程度保留」），层级仍以 `surface-container-*` 为主 |
| 渐变 | —— | **未新增任何渐变**；既有画布暗角与 2D 降级粒子保留 |
| base | 无，Pages 子路径会 404 | `base: './'` |

其余 AOSP17 真源资产**原样保留、一字未改**：`aospTokens.ts`（ShapeTokens / Expressive & Standard
MotionTokens / Switch / Slider / ConnectedButtonGroup / FloatingToolbar / WavyProgress / EasterEgg
Colors + SpringSimulation.kt 求解器）、12 个 AOSP 组件、`ripple.js`（450/375/7000ms、2.3、2.1、
MAX_RIPPLES、premultipliedAlpha、dispose 不丢上下文）、`hct.js`、`landroid*` 四代矢量、
`visibleEnemyColor` 可见性兜底、`on-*` 去色相黑字、存档 FNV-1a + 写入锁、Monet 四级降级、
航志宋韵字体本地化、Capacitor 插件与 APK 配置。

完整对照见 `PORTING-NOTES.md`。

## 运行 / 部署

```bash
npm install --legacy-peer-deps   # 仅绕开 vite8 与显式 esbuild ^0.25 的 peer 校验，不降级任何版本
npm run dev
npm run build                    # dist/，base './' 适配 Pages 子路径
```

push `main` 由 `.github/workflows/deploy-pages.yml` 构建并把 `dist/` 推到 `gh-pages`。

## 白屏根因修复（实测抓到）

CI 产物在手机 390 / 桌面 1280 无头 Chromium 下 `#root` 为空、canvas 0、按钮 0，
控制台 `Cannot read properties of null (reading 'contrast')`。

链路：`useAospTheme()` 在组件初始化期调 `readThemeSnapshot()` →
`T.contrastText()` → `T.canvas.contrast`；而 `T.canvas` 只在 `T.build()` 里赋值，
`FW.boot()` 又在 React `useEffect` 之后才执行 → 首帧必崩。

修复：`theme.js` 的 `contrastText()` 对 `T.canvas` 做空值防御并返回占位对比度，
`aospTokens.ts` 的 `readThemeSnapshot()` 再包一层安全取值。修复后两档视口正常渲染。
