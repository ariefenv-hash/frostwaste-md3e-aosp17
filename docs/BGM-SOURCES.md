# 星墟 · 轨道航志 —— 场景背景音轨清单（BGM Sources）

> **来源与授权声明**：本仓 `public/audio/` 现已实装 4 轨完整 Ogg Vorbis（`.ogg`）可无缝循环背景音乐。音轨乐谱为本项目原创作曲，在 Linux 容器内通过从 **Debian Bookworm 官方仓库** 下载的预编译二进制包 **`fluidsynth` (`2.3.1-2`)** 与 MIT 协议音源包 **`fluidr3mono-gm-soundfont` (`2.315-7`)** 离线渲染为双轮回 WAV 并截取第二轮实现混响尾音无缝衔接，再由 `ffmpeg 4.4.2`（`libvorbis -q:a 4`，`44.1 kHz` 立体声，`loudnorm I=-16:TP=-1.5`）编码压缩；**未使用任何未授权第三方商业成品音频**。
>
> **推送状态更正（第 16 轮整合）**：本轮 4 轨已随 `main` / `gh-pages` 一并推送上线，包内「未推送」标注为当时状态；`PORTING-NOTES.md` 与 README 历史轮次正文保留原貌，仅在此声明当前状态。

---

## 音轨注册表（唯一真源：`src/core/config.js` → `FW.CFG.BGM_TRACKS`）

| 轨道 ID | 曲名 | 绑定场景 | 文件路径 | 节拍 / 调性编排 | 时长 / 体积 | 状态 |
|---|---|---|---|---|---|---|
| `bgm_hub` | 航港静候 · Ad Portum | 锚礁 / 星路 / 断简 / 烙印 / 星象 | `public/audio/bgm_hub.ogg` | 68 BPM · 16 小节 D Dorian 氛围电钢、竖琴与钢片琴 | 56.47s · ~736 KB | **已实装** |
| `bgm_assemble` | 织律幽思 · Textura Legis | 织律 / 星尘行商 | `public/audio/bgm_assemble.ogg` | 84 BPM · 16 小节 A Dorian 十三弦筝（Koto）、马林巴与拨弦织机脉冲 | 45.71s · ~722 KB | **已实装** |
| `bgm_combat` | 星墟巡航 · Cursus Stellatus | 实时星域航行战斗 | `public/audio/bgm_combat.ogg` | 118 BPM · 24 小节 E Minor 合成贝斯、铜管齐奏与电子主旋律 | 48.81s · ~922 KB | **已实装** |
| `bgm_settle` | 刻碑归港 · Stela Finis | 战局结算碑铭页 | `public/audio/bgm_settle.ogg` | 60 BPM · 12 小节 C Major / A Minor 管钟、圆号与慢板弦乐合唱 | 48.00s · ~670 KB | **已实装** |

---

## 离线渲染工具链与许可证溯源

1. **合成器二进制包（Debian 12 Bookworm `main/amd64`）**：
   - `fluidsynth` (`2.3.1-2`) + `libfluidsynth3` (`2.3.1-2`) 及运行时共享库（从 `https://deb.debian.org/debian/pool/main/...` 拉取并解包运行）
   - 协议：**LGPL-2.1+**
2. **通用 MIDI 音源（Debian 12 Bookworm `main/all`）**：
   - 包名：`fluidr3mono-gm-soundfont` (`2.315-7`) → `FluidR3Mono_GM.sf3`
   - 版权：Mono 版 Copyright © 2014–2017 Michael Cowgill；原版 Fluid (R3) GM SoundFont Copyright © 2000–2002, 2008 Frank Wen
   - 协议：**MIT License**（允许自由渲染、修改并随项目分发衍生成品音轨）
3. **编码与响度均衡**：
   - `ffmpeg 4.4.2`（`libvorbis`，44100 Hz，双声道，`loudnorm` 真峰值目标 `TP=-1.5 dBFS`，4 轨实测 `-1.5 ~ -4.7 dBFS`，无削波失真）

---

## 引擎运行与降级规范（`src/core/audio.js`）
1. **独立通道**：BGM 通过专属 `bgmGain`（`0.55`）接入 `master`（`0.32 * volume`），不占用合成 SFX 的 `MAX_VOICES = 24` 并发配额，与 14 项实时合成音效清晰分层。
2. **页面隐身暂停**：监听 `document.visibilitychange`，页面退入后台自动 `ctx.suspend()`，切回前台自动恢复。
3. **异常静默降级**：首次用户交互解锁 `AudioContext` 后按当前场景自动拉取并无缝 `loop` 播放对应 `audio/*.ogg`；若遇极端离线损坏或解码失败，引擎将对应轨道标记为 `fallback` 并停止重复请求，**绝不抛出未捕获异常或阻塞 14 项实时合成 SFX**。
