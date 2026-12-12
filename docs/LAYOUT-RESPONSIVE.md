# 第 14 轮 · 响应式排版取证与取舍（星墟 A17 / 航志）

> 取证：2026-12-13，联网检索 Android Developers / Material Design 3 官方文档。
> 本文件只记「布局格局与响应式要求」的**来源与本仓落地口径**；游戏剧情、体式律令等仍属 D 层二创，见 `docs/设定汇总.md`。
> Web 侧以 CSS px 近似 Android dp，按**视口断点**判定，不按设备类型，也不做 `isTablet` 逻辑——与窗口大小类别「由应用可用窗口决定」的口径一致。

## 一、断点体系（Material 3 / Android 窗口大小类别）

| 断点 | 宽度 | 推荐窗格数 | 导航组件 |
|---|---|---|---|
| Compact | <600dp | 1 | Navigation bar（底部）/ modal expanded rail |
| Medium | 600–839dp | 1（推荐）或 2（低密度内容） | Navigation bar / modal expanded rail |
| Expanded | 840–1199dp | 2（推荐） | Modal 或 standard **expanded navigation rail** |
| Large | 1200–1599dp | 2（推荐） | Modal / standard expanded rail |
| Extra-large | ≥1600dp | 2（推荐）、可 3 | 同上，可配标准 side sheet 作第三窗格 |

来源：Material Design 3《Breakpoints》《Scaffold》《Canonical layout examples》《Navigation drawer》、Android Developers《使用窗口大小类别》《构建自适应导航栏》《Tier 2 — Adaptive optimized》。

**M3 Expressive（2025-05）更新**：Navigation drawer 不再推荐，改用 **expanded navigation rail**（带文字标签 + 扩展 FAB），跨断点适配更好。官方文档明确「Use the expanded navigation rail instead」，并且给出标准 drawer 用于 840–1199dp 及以上、modal drawer 用于 <840dp 的旧口径作为对照。

## 二、规范布局（Canonical layouts）

M3 定义三种：

- **List-detail**：可探索列表 + 所选详情；列表固定宽、详情弹性，至少一个弹性窗格
- **Supporting pane**：主内容约 2/3 + 辅助内容 1/3
- **Feed**：可配置网格排列等价内容元素，元素关系由大小与位置表达

`Scaffold` 允许 1–3 个窗格，固定/弹性两类，**至少一窗格弹性**；Compact/Medium 推荐单窗格，Expanded/Large 推荐双窗格，Extra-large 可三窗格。分屏时「有导航轨则只缩减一个窗格，另一窗格保持 50%」是 split-pane 的居中隔离条口径，本仓采用的是 fixed-and-flexible（非等分 split），故不套用 50% 规则。

大屏质量条目（Tier 2）里与本轮相关的硬要求：底部 sheet 不全宽、按钮不全宽、文本/框不全宽拉伸、小编辑菜单不盖满屏、导航轨替代底栏、触摸目标 ≥48dp、网格随窗口增列、内容可用多栏。

## 三、本仓落地映射

| 断点 | 落地 | 文件 |
|---|---|---|
| Compact | 底部导航条（7 项、≥44px 触摸目标）+ 单窗格内容 + 顶栏标题 | `src/components/NavShell.tsx` |
| Medium | 82px 左侧 navigation rail + 单窗格 | 同上 |
| Expanded | **200px expanded rail**（图标 + 文字标签）+ fixed-and-flexible 双窗格 `minmax(280px,38%) 1fr`、间距 20px、内容左右 24px | 同上 / `src/index.css` |
| Large | 固定窗格 320px / 30%、间距 24px、内容最大宽 1680px | `src/index.css` |
| Extra-large | 弹性窗格收束到 1180px，不无限拉伸 | `src/index.css` |

格局按普通 Android 应用：**顶部 app bar（标题 + 舰名/动态称号/进度副标题 + 场景动作）→ 内容窗格 → 底栏/侧轨导航**，与 `NavShell` 现有单向快照流一致，不引入第二套状态。

**窗格分工**（对应 list-detail / supporting pane）：固定窗格放启航动作、执律烙印与引文；弹性窗格放快速上手手册、语法试算台与五行速查（feed 网格）。第 14 轮去掉弹性窗格原有的 `max-h-[470px]` 固定高度，内容自然铺开填满视口，不再在小滚动区里叠卡片。

**用户裁决**：不把应用图标与大标题直接放进内容区展示（原 hub 页居中 `A17PatchEmblem size=76` + `<h1>{CFG.NAME}</h1>`）。图标族仍通过 `public/icons/` + `manifest.webmanifest` 作**应用标识**使用，顶栏保留当前目的地标题，符合 Android app bar 惯例。

## 四、取舍与如实留口

1. **dp ↔ CSS px**：Web 无 `WindowSizeClass` API，用媒体查询 `min-width` 近似；本仓固定 100% 视口、无多窗口模式，误差可控。容器查询优先在 `md1-md2-port` 仓已实践，本仓未引入，属范围裁剪而非平台极限。
2. **expanded rail 无扩展 FAB**：M3 Expressive 的 expanded rail 建议带 extended FAB；本仓已有「启航/设置」动作在顶栏与固定窗格，未新增 FAB，避免重复入口。
3. **不做 Activity embedding / 三窗格**：Web 无 Activity 概念；≥1600dp 仍为双窗格 + 内容收束，第三窗格（side sheet）未启用。
4. **字体 CDN**：`fontsapi.zeoseven.com` 在本沙盒出网为 403（`policy_default_denied`），用户侧浏览器可访问；失败由 `src/theme/fonts.js` 的 `inject()` 6s 超时静默回退系统宋楷栈，不阻塞挂载，符合白屏纪律三条。
5. 以上断点与组件名来自官方规范；**具体数值（200px 轨宽、320px 固定窗格、1680px 最大宽、20/24px 间距）是本仓 Web 落地取值**，不是 AOSP 源码真值，标为展示层取舍。
