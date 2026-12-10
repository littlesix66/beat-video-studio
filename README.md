# beat-video-studio — 确定性 18 镜音乐卡点视频渲染引擎

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

一套基于 **时间轴 JSON + 确定性 Canvas `renderAt(t, frameIndex)` + Playwright 无头浏览器逐帧截帧 + FFmpeg 管道混流** 的卡点信息图视频引擎。同一帧号永远渲染出完全一致的像素，支持 720p/15fps 秒级预览与 1080p/60fps 终稿输出。

---

## 核心特性

* **零帧漂移与绝对确定性**：不依赖 `requestAnimationFrame`、`setTimeout` 或 `Math.random()`，全部动效由当前时间 `t` 与 60fps 音频包络帧号 `envFrame` 驱动。
* **零落地图片管道**：无头浏览器截取 JPEG 字节流后直接通过 stdin 管道喂给 `ffmpeg` (`image2pipe`) 编码 MP4，不在磁盘生成数千张临时 PNG/JPG。
* **多 Worker 并行渲染**：支持多浏览器实例按帧块并行绘制并严格保序合流。
* **主题插件化**：通过 `themes/<topic>/scenes.js` 注册 18 个节拍槽位（`hook` → `drop1_c1` → `contrast` → `emerge` → `pre_drop` → `drop2_hit` → `climax` → `outro`），互不干扰。

---

## 目录结构

```text
beat-video-studio/
├── SKILL.md                      # 18 镜节拍结构、文案纪律与 AI Agent 协作规范
├── engine/
│   ├── stage.html                # 1920×1080 确定性逻辑舞台
│   └── runtime.js                # 时间轴同步、音频包络插值与 THEME_STYLE 注入
├── assets/
│   ├── timeline_master.json      # 18 镜切点与重拍/半拍锚点定义（129.500s / BPM 112.35）
│   └── audio_envelope_60fps.json # 60fps 低频/能量包络数据
├── scripts/
│   ├── render.py                 # 主渲染器（支持 --preview / --final / --slot / --no-audio）
│   ├── extract_bgm_hq.py         # 从音视频源抽取 48kHz 立体声 BGM 母带
│   ├── verify_slots.py           # 校验 scenes.js 是否覆盖全部 18 个 slot
│   ├── audit_subs.py             # 检查每镜底部字幕字数是否超出单行上限
│   └── beat_tools/               # 节拍吸附与时间轴微调工具
├── themes/
│   ├── _template/                # 新主题脚手架模板
│   ├── demo/                     # 极简几何卡点示例主题
│   └── oxygen/                   # 完整硬核科普实战案例：《为什么你的缸总是缺氧》
└── examples/
    └── blender_3d_props/         # Blender Cycles CUDA 渲染透明 RGBA 3D 循环道具示例脚本
```

---

## 快速上手

### 1. 安装依赖

```bash
pip install -r requirements.txt
playwright install chromium   # 若本机未安装 Chrome，需安装 Chromium
```

### 2. 准备音频（可选，因版权原因仓库未附带原 BGM）

* 若仅测试纯画面渲染，可直接加 `--no-audio` 参数；
* 若需带音轨混流，将你的音频/视频转为 48kHz 立体声 WAV 到 `assets/bgm_hq.wav`（或用 `--audio` 指定路径）：

```bash
python scripts/extract_bgm_hq.py --input path/to/your_music_or_video.mp4
```

### 3. 校验与渲染

```bash
# 校验主题是否完整实现 18 镜与字幕长度规范
python scripts/verify_slots.py oxygen
python scripts/audit_subs.py themes/oxygen/scenes.js

# 渲染前 10 秒 720p/15fps 纯画面快速冒烟预览
python scripts/render.py --theme demo --preview --seconds 10 --no-audio

# 渲染单个分镜（例如 drop2_hit）
python scripts/render.py --theme oxygen --slot drop2_hit --no-audio

# 渲染完整 1080p/60fps 成片（需已准备 assets/bgm_hq.wav 或传入 --audio）
python scripts/render.py --theme oxygen --final
```

详细分镜规范、能量曲线与开发红线请阅读 [`SKILL.md`](./SKILL.md)。

---

## 关联开源项目

* 溪流缸 Blender 3D 建模与水化学原理图：[`stream-tank-3d-diagrams`](https://github.com/littlesix66/stream-tank-3d-diagrams)
* 本地 Qwen3-TTS 批量配音与混流工具：[`qwen3-tts-voiceover`](https://github.com/littlesix66/qwen3-tts-voiceover)

## License

[MIT](./LICENSE)
