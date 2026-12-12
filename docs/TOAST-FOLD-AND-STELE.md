# 第 15 轮 · 折角 Toast 与碑铭字体考证

> 取证：2026-12-13。老版真源从已删除旧仓 `frostwaste-md3e` 的持久盘克隆读取；MDC 1.4.0 真源取本地参考集与 GitHub `1.4.0` tag；字体站参数取官方页。
> 本轮沙盒出网对 `fontsapi.zeoseven.com` 返回 403（`policy_default_denied`），**中文在线字体的最终视觉验证由用户侧完成**；本地 Google Sans Flex 与全部令牌、几何、开关逻辑在本侧真浏览器已验证。

## 一、折角 Toast：找到了，并做成开关

### 1.1 老版实物

`/data/user_persistent_data/orbit-work/frostwaste-md3e/src/styles/m3e.css:342-370`：

```css
#toast > div {
  position: relative; padding: 12px 22px 12px 30px;
  border-radius: 6px;
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%);
  background: var(--md-sys-color-inverse-surface);
  color: var(--md-sys-color-inverse-on-surface);
  font-size: calc(13px * var(--m3e-font-scale)); font-weight: 500; line-height: 1.5;
  box-shadow: var(--m3e-elev-3);
  animation: m3e-toast var(--m3e-dur-long) var(--m3e-ease-spring) both;
}
#toast > div::before { /* 3px 轨道刻度虚线 */ }
#toast > div::after  { /* 5px 信标呼吸点，1.25s infinite */ }
```

同段原注释：「MDC snackbar tokens.xml: container=colorSurfaceInverse, elevation=level3, shape=CornerExtraSmall, supporting text=BodyMedium / colorOnSurfaceInverse。**二次转化：不做胶囊，做带轨道刻度的信号条**」。

`src/core/ui.js:15-27` 的 `toast(text, cls)` 按 MDC 规格用 `#toast > div` 承载容器，2600ms 清空。触发场景正是用户记忆里的替换规则框内容：`UI.toast(G.lastConversion, 'swap')`、`UI.toast('已与 框#… 交换部件','swap')`（`game.js:273/288/302/313`、`ui.js:403/433`）。

**两处老版自身缺口**：`--m3e-elev-1/2/3: none`（扁平化把投影全退役），注释写的 level3 阴影实际未生效；当前仓 `AospSnackbar` 用的是 `var(--md-sys-elevation-3)`，本轮沿用真高程。

### 1.2 MD2 那一支的源头

- Google I/O 2018 发布 **Material Theming**（俗称 MD2），官方 Google 技术博客以服饰电商 app「**Shrine**」演示定制组件；同期「Material demo reel」宣传片（Vimeo 281003271，仿 2014 原版 reel）展示 Gmail / Drive / Photos / Trips 概念界面、Google Sans、bottom app bar。
- Shrine 官方 study 页：「The backdrop has an asymmetrical shape, as it has a **single cut corner**」；Shape 表里 Backdrop `Cut 24dp;0dp;n/a;n/a`、Menus `Cut 8dp`、Extended FAB `Cut 4dp`，按钮标注 **Angled corners**。
- MDC 1.4.0 真源 `CutCornerTreatment.java`（sha `067f97e2`）：KDoc「cuts or clips the original corner of a shape with a straight line」，两个新角在 `(size,0)` 与 `(0,size)` 直线相连 —— 与 CSS 的 `(100%-12px,0)→(100%,12px)` **几何同构**。
- `ShapeAppearanceModel.java:512-536`：`cornerFamily` 默认 `ROUNDED`，另有 `cornerFamilyTopRight` 等逐角覆盖；`Builder.setTopRightCorner(CornerFamily.CUT, size)` 即「其余圆角 + 单角折角」的官方能力。
- **但 MDC snackbar 默认没有切角**：本地 `docs/reference/mdc-1.4.0/snackbar-dimens.xml` 明写 `mtrl_snackbar_background_corner_radius = 4dp`、`design_snackbar_background_color = #323232`。折角是借 Material Theming 的 cut-corner 语言做的二创，不是 snackbar 出厂样式。

**如实留口**：宣传片逐帧文字记录里没有「折角」的明确记载，能证实的是同一波发布中的 Shrine 演示应用用了单切角，这是最可能的记忆来源，不是逐帧实证。

### 1.3 本轮落地

| 层 | 改动 |
|---|---|
| `aospTokens.ts` | `ThemeSnapshot` 增 `foldToast`，`readThemeSnapshot` 读 `!!s.foldToast` |
| `AospSnackbar.tsx` | `useAospTheme()` 消费，item 按开关加 `.toast-fold` |
| `SettingsModal.tsx` | 外观页「折角信号条 Toast（老版样式）」`AospSwitch`，切换即时弹预览 |
| `index.css` | `.toast-fold` + `::before`/`::after` + `aospToastBeacon` 关键帧 |

状态经 `Theme.set` 写 `localStorage`，与深色/对比度/在线字体包等开关同一条持久化链。

**门禁绕道**：老版 `::before` 是 `repeating-linear-gradient(180deg, … 0 2px, transparent 2px 7px)`，本仓 `verify-integrity.mjs` 有「禁止 CSS 渐变」明令。改用 SVG mask（3×7 内前 2px 可见）+ `background: var(--md-sys-color-inverse-on-surface)`：逐值等价、颜色仍随主题令牌、不破门禁。另加 `font-synthesis: none`，避免静体中文被 toast 的 `font-medium` 合成伪粗。

## 二、碑铭字体糊字：合成粗体，不是隶书坏了

### 2.1 现象

用户结算截图「第一章·碎岩前哨 通关」：`第/章/碎/前` 笔画破碎糊成一团，`一/岩/哨/通关` 是干净实心粗体 —— 同一行两种渲染。

### 2.2 根因链

1. `GameModals.tsx:275` `<h1 className="font-stele fv-settle … font-bold">` → `font-weight: 700`
2. `--font-stele` 第二位 `临海体`（ZeoSeven 229）
3. 官方页 `fonts.zeoseven.com/items/229` 与查字体网参数一致：**1 种字重、Static Fonts、OS/2 weight 400、Regular TTF 2.65MB / 9311 字形**，字体家族「临海体」，样式 Regular
4. 单字重中文字体被请求 700 → 浏览器 `font-synthesis` 描边伪造粗体 → 笔画粘连、字面糊；ZSFT 分片 `unicode-range` 未命中的字回退系统字体（有真 Bold），于是同一行两种观感

`.fv-settle` 的 `--fv-wght` 呼吸动画对中文静体也完全无效 —— 静体没有 `wght` 轴。

### 2.3 为什么「换一款隶书」不行

检索结论：**开源隶书基本都是静态单字重**。ZeoSeven 883「曺全碑隸」官方页同样写明「字体为静态字体 (Static Fonts)」；字体站 1291 款里隶书风格多为 1 种字重。换任何一款隶书都会复现合成粗体。

### 2.4 裁决：换有真字重的碑刻感字体

改用 **思源宋体 Variable**（ZeoSeven 285，官方页标「7 种字重 (Variable)」、`@import url("https://fontsapi.zeoseven.com/285/main/result.css")`、`font-family: "Noto Serif CJK"`，OFL-1.1）。

| 改动 | 值 |
|---|---|
| `--font-stele` | `"Google Sans Flex", "Noto Serif CJK", "PingFang SC", …` |
| `.font-stele` | 加 `font-synthesis: none`（无真字重时宁可回落 Regular，不糊字） |
| `fonts.js` CDNS | `229/main/result.css` → `285/main/result.css`（5 条不变） |
| `FONT_ROLES.stele.label` | 「碑铭勒石 · 思源宋体可变轴 / 凝重刻字」 |
| `NavShell.tsx` 说明文案 | 「临海隶书」→「思源宋体 VF」 |

**额外收益**：`.fv-settle` 的 `--fv-wght` 420→700 呼吸动画首次由真实 `wght` 轴承载，第 12 轮想要的「成功结算字体特效」在中文字上真正生效；拉丁层仍由本地 Google Sans Flex 承载 `wdth`/`ROND`。

### 2.5 留口

- 思源宋体 VF 是**宋体**而非隶书，碑刻感来自凝重字重 + `letter-spacing: .08em` + 可变轴呼吸，不是「换到更粗的隶书」。若日后出现带真 `wght` 轴的开源隶书，可只改 `--font-stele` 与 CDNS 两条。
- 中文 CDN 在沙盒 403，本侧只验证到 CSS 栈、`font-synthesis`、`clip-path`、mask、开关持久化与本地可变字体；**在线中文字形的最终视觉由用户侧确认**。
- `backdrop` 单切角（Shrine `Cut 24dp`）未引入当前仓，本轮只把折角落在 Toast 上，避免把宣传片概念误当成全站规范。
