# 星墟 · 轨道航志 —— 场景背景音轨清单（BGM Sources）

> **诚实声明**：本仓目前**未附带成品 `.ogg` 背景音乐文件**，下述 4 轨音轨均处于 **`待素材`** 状态。严禁虚构第三方作者、仓库链接或开源协议声明；待后续补入自制或确认授权的音频素材后再补全出处与许可证记录。

---

## 音轨注册表（唯一真源：`src/core/config.js` → `FW.CFG.BGM_TRACKS`）

| 轨道 ID | 曲名 | 绑定场景 | 目标路径 | 建议节拍 | 当前状态 |
|---|---|---|---|---|---|
| `bgm_hub` | 航港静候 · Ad Portum | 锚礁 / 星路 / 断简 / 烙印 / 星象 | `public/audio/bgm_hub.ogg` | 68 BPM | **待素材** |
| `bgm_assemble` | 织律幽思 · Textura Legis | 织律 / 星尘行商 | `public/audio/bgm_assemble.ogg` | 84 BPM | **待素材** |
| `bgm_combat` | 星墟巡航 · Cursus Stellatus | 实时星域航行战斗 | `public/audio/bgm_combat.ogg` | 118 BPM | **待素材** |
| `bgm_settle` | 刻碑归港 · Stela Finis | 战局结算碑铭页 | `public/audio/bgm_settle.ogg` | 60 BPM | **待素材** |

---

## 引擎运行与降级规范（`src/core/audio.js`）
1. **独立通道**：BGM 通过专属 `bgmGain` 接入 `master`（`0.32 * volume`），不占用合成 SFX 的 `MAX_VOICES = 24` 并发配额。
2. **页面隐身暂停**：监听 `document.visibilitychange`，页面退入后台自动 `ctx.suspend()`，切回前台自动恢复。
3. **缺失静默降级**：当目标 `audio/*.ogg` 尚未置入或返回 404 / 非音频内容时，引擎将对应轨道标记为 `fallback` 并停止重复请求，**绝不抛出未捕获异常或阻塞 14 项实时合成 SFX**。
