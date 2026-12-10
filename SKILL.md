---
name: beat-video-studio
description: 制作 18 镜音乐卡点配乐视频（纯 BGM + 视觉字幕，无口播 TTS）。确定性 Canvas 渲染 + ffmpeg 混流，同一帧号永远渲染出同一像素。需要一个设计 Skill 协同决定配色/字体/构图。当用户要做「卡点视频」「beat video」「音乐视频」「18 镜分镜配乐视频」时使用。
---

# beat-video-studio

用一段成品 BGM，自动生成与节拍严格对齐的 18 镜视觉视频。整条链路是**确定性的**：同一帧号渲染出的像素完全一致，可复现、可增量重渲。

## 0. 技能定位与双 Skill 协作规则

**本 Skill 负责**：18 镜音乐卡点结构的交付、确定性视频渲染、音频混流（48kHz 立体声母带 → AAC 192kbps）。

**本 Skill 不负责**：视觉设计决策。配色、字体层级、构图留白、视觉隐喻、图形语言这些都由**设计 Skill** 主导。

### 双 Skill 协作铁律

制作任何新主题前，**必须先加载并运用设计 Skill**（本文档中以 `[设计Skill]` 指代，替换成当前环境实际可用的设计类 Skill 名称）：

1. 先 `skill("[设计Skill]")`，按它的方法论产出视觉方案：主色/辅色/强调色、字体栈与字号阶梯、留白比例、视觉隐喻体系。
2. 把设计方案的结论落成 `THEME_STYLE`（见 §4.2）与各镜 `draw()` 的实现。
3. 同时**严格遵守本 Skill 的节拍与代码铁律**（§5）——设计 Skill 无权改动时间轴、节拍锚点、渲染调度。

> 冲突时优先级：**节拍锚点 > 代码红线 > 设计偏好**。设计 Skill 想让某个转场"再慢一点"，不能靠改 `timeline_master.json`，只能靠 `localT` 内部的缓动曲线表达。

视觉风格**不被默认黑底锁死**。`THEME_STYLE` 支持浅底、暖调、衬线字体、隐藏 HUD 等任意组合，已在 `themes/selftest` 里实测过浅色主题全链路。

---

## 1. 18 镜节奏与能量速查表

BGM 固定参数：**BPM 112.35**，单拍 `0.534s`，小节 `2.136s`（4/4），全片 **129.500s**，60fps 共 7770 帧。

| # | slot.id | 起 → 止 (s) | 时长 | 切点 | 能量 | 镜内 accents (s) | 叙事定位 |
|---|---------|------------|------|------|------|------------------|----------|
| 01 | `hook` | 0.000 → 6.455 | 6.46 | MUST | 3 | 4.342 | 具象悬念引入 |
| 02 | `title` | 6.455 → 8.591 | 2.14 | SUGGESTED | 3 | 7.523 | 主标题落版（2 小节） |
| 03 | `prelude` | 8.591 → 17.090 | 8.50 | MUST | 1 | 12.841 | 抽鼓留白 / 纯吉他铺垫 |
| 04 | **`drop1_c1`** | **17.090 → 25.612** | **8.52** | **MUST** | **4** | **21.339** | **★ Drop1 / 核心案例 1** |
| 05 | `case2` | 25.612 → 34.110 | 8.50 | SUGGESTED | 4 | 29.838 | 快切推进案例 2（4 小节） |
| 06 | **`contrast`** | **34.110 → 42.609** | **8.50** | **MUST** | **5** | **38.359** | **★ 滚奏 1 砸地 / 核心反直觉** |
| 07 | `conflict` | 42.609 → 51.107 | 8.50 | SUGGESTED | 4 | 46.858 | 冲突升级 |
| 08 | `bridge1` | 51.107 → 57.469 | 6.36 | SUGGESTED | 3 | 55.623 | 视角过渡 / 金句 |
| 09 | `expand` | 57.469 → 68.104 | 10.64 | SUGGESTED | 4 | 63.855 | 结构化推演（64.1s 滚奏亮答案） |
| 10 | `macro` | 68.104 → 76.603 | 8.50 | SUGGESTED | 4 | 72.632 | 切宏观群体视角 |
| 11 | `cooldown` | 76.603 → 80.852 | 4.25 | MUST | 2 | 80.852 | 降噪 / 动态过程演示 |
| 12 | **`emerge`** | **80.852 → 85.101** | **4.25** | SUGGESTED | 2 | 81.386, 81.920, 82.454, 82.988, 83.522, 84.033, 84.567 | **★ 半秒步进 / 规律浮现（7 连击）** |
| 13 | **`pre_drop`** | **85.101 → 93.600** | **8.50** | **MUST** | **1** | — | **★ 抽鼓蓄力（纯吉他深呼吸，全片最静）** |
| 14 | **`drop2_hit`** | **93.600 → 102.121** | **8.52** | **MUST** | **5** | **95.736, 97.872** | **★ Drop2 瞬间炸结论 + 金句** |
| 15 | **`climax`** | **102.121 → 112.733** | **10.61** | **MUST** | **5** | **110.620** | **★ 全片奇观（滚奏 3 二次升华）** |
| 16 | `axioms` | 112.733 → 119.118 | 6.39 | SUGGESTED | 4 | 113.801, 114.869, 115.937 | 三条要点踩拍闭环 |
| 17 | `callback` | 119.118 → 123.368 | 4.25 | MUST | 3 | 121.255 | 首尾呼应 |
| 18 | `outro` | 123.368 → 129.500 | 6.13 | MUST | 2 | 124.436 | 落版收尾 |

### 能量曲线

```
E5 ██                    ██  ██            contrast(34) · drop2_hit(94) · climax(102)
E4 ██  ██  ██  ██  ██  ██        ██      drop1_c1(17) case2(26) conflict(43) expand(57) macro(68) axioms(113)
E3 ██  ██              ██              hook(0) title(6.5) bridge1(51) callback(119)
E2                             ██  ██  ██  cooldown(76.6) emerge(80.9) outro(123)
E1             ██          ██              prelude(8.6) pre_drop(85.1)
```

### 六个情绪锚点（必须重点设计）

| 锚点 | 时刻 | 设计要求 |
|------|------|----------|
| `drop1_c1` | 17.090 | 第一次爆发。画面信息量骤增，主视觉从留白切到实体。这是观众建立"这是卡点视频"认知的地方。 |
| `contrast` | 34.110 | 滚奏砸地 + 能量 5 但音乐仍是副歌，靠**视觉反差**制造重击。适合破坏前 8 秒建立的构图规律。 |
| `emerge` | 80.852 | 7 个半拍连击（每 0.534s 一次）。画面必须**逐步累积**：第 1 击出现 1 个元素，第 7 击集齐 7 个。用 `accentsHit` 数组逐项驱动，不要整体闪。 |
| `pre_drop` | 85.101 | 全片最静（E1，无 accents）。抽掉鼓只留吉他。画面必须**收**：密度骤降、元素减少、几乎是静止。这是 drop2 的落差本钱。 |
| `drop2_hit` | 93.600 | 全片最强的单点。`pre_drop` 的静 → 这里的炸，落差最大。金句在此落字。 |
| `climax` | 102.121 | 滚奏 3 二次升华，能量 5 且长达 10.6s。要"更大的奇观"，视觉规模（元素数量/景深/运动幅度）必须超过 drop2。 |

> 结构对称性：`cooldown` 与 `emerge` 各 4.249s，精确平分 76.603→85.101，两者是对称的"降"与"升"。改动任一镜必须同步另一镜。

---

## 2. 无口播视觉文案规范

**本 Skill 的视频是纯音乐配乐 + 视觉字幕，没有 TTS 旁白。** 观众靠眼睛读字，所以文案纪律比配音视频严格得多。

### 硬性规则

1. **底部字幕严格 1 行、≤ 18 个汉字**。超了会 `text-overflow: ellipsis` 被截断，直接报废。实测安全写法：把一句话压到 12–16 字最稳。
2. **`title` / `outro` 用极简大字**，通常不写字幕或只写 4–6 字。这两镜字越少越有力。
3. **核心数字 / 结论 / 关键名词做进 Canvas 主视觉**，不要堆在字幕栏。字幕栏是"辅助理解"，不是"信息主载体"。
4. 字幕**不动画**。它随镜切换整条替换，不做打字机、不做逐字淡入——那会与节拍打架。
5. 每镜字幕在 `accents` 时刻**不变**。字幕是整镜常量，节奏感由画面承担。

### Canvas 主视觉里的文字层级

| 层级 | 用途 | 字号（1920 宽画布） | 字重 |
|------|------|---------------------|------|
| L1 主视觉 | 该镜的核心概念/数字 | 120–160px | 700 |
| L2 副标 | 英文代号 / 分类标签 | 30–40px | 400 |
| L3 元信息 | `slot.id`、能量、内部进度 | 17–26px | 400，等宽 |

底部字幕（HUD 层，`--hud-subtitle-size` 默认 30px）不属于以上三层，它是独立的 DOM 层。

---

## 3. 新主题制作 4 步标准 SOP

### ① 按 18 镜能量曲线拆解主题分镜与字幕脚本

拿 §1 的速查表当骨架，为每一镜填：
- **画面概念**（这一镜观众看到什么图形/构图）
- **底部字幕**（≤18 汉字，单行）
- **主视觉文字**（若有，L1 层级）

对齐要点：`drop1_c1`/`contrast`/`drop2_hit`/`climax` 四镜信息量必须最重；`prelude`/`cooldown`/`pre_drop` 三镜必须最空。别把 18 镜做成都一样的密度——那等于没有节奏。

### ② 结合设计 Skill 新建 `themes/<topic>/scenes.js`

```bash
cp -r themes/_template themes/<topic>
```

然后改三处：

**a. `THEME_STYLE`** —— 只写想改的字段，其余自动回落默认：

```js
const THEME_STYLE = {
  bg: '#f4f1ea',          // 画布底色（浅底完全支持）
  text: '#1c1c1c',
  dim: '#8a8175',
  accent: '#c2410c',
  hot: '#b91c1c',
  hot2: '#7c2d12',
  cool: '#0f766e',
  fontStack: 'Georgia, "Songti SC", serif',
  hud: {
    opacity: 0.6,         // 整体透明度
    cut: false,           // 关掉右上 MUST/SUGGESTED
    energy: false,        // 关掉 ENERGY n
    inset: 140,           // 四角安全区内边距
    bottomOffset: 150,    // 字幕距底
    subtitleSize: 38,
    subtitleColor: '#4b4237',
  },
};
```

可用字段全集见 `engine/runtime.js` 的 `STYLE_DEFAULT`。`hud.show: false` 可一次性隐藏全部 HUD。

**b. `draw` 表** —— 按 18 镜 id 注册，没写的镜走 `defaultDraw` 兜底：

```js
function draw(ctx, a) { /* 你的绘制 */ }

registerTheme('<topic>', {
  id: '<topic>',           // 必须与目录名一致
  style: THEME_STYLE,
  draw: { hook: draw, drop1_c1: draw, /* ... */ },
  defaultDraw: defaultDraw,
  subtitles: { hook: '你的字幕', /* ... */ },
});
```

**`draw(ctx, a)` 的 `a`（state）字段**：

| 分组 | 字段 | 说明 |
|------|------|------|
| 时间 | `t`, `frameIndex`, `localT`, `progress`, `fps` | `localT` 是本镜内秒数，`progress` 是 0..1 进度 |
| 分镜 | `slot`（含 `id/start/end/cut/energy/role/accents`）, `slotIndex`, `slotCount` | |
| 节拍 | `beatPhase`, `barPhase`, `beatPeriod`(0.534), `barPeriod`(2.136), `bpm` | 相位均 0..1 |
| 音频 | `bass`, `rms` | 0..1，来自 60fps 包络，用于微律动 |
| 重拍 | `accentsHit[]`, `accentPulse` | 数组每项 0..1，命中后 0.30s 线性衰减；`accentPulse` 取最大值 |
| 转场 | `preRollActive`, `preRollP`, `preRollDuration` | 切镜前 0.40s 触发，`preRollP` 0..1 |
| 随机 | `rngForId(slotId, entityId)`, `rngForFrame(frameIndex)` | **见 §5 红线 3** |
| 画布 | `W`, `H` | 恒为 1920×1080 逻辑像素 |
| 样式 | `style` | 已合并的完整 THEME_STYLE |

**c. `subtitles` 表** —— 每镜一条，≤18 汉字。

### ③ 跑预览 + 5 帧自查

```bash
python scripts/render.py --theme <topic> --preview
```

整片 720p/15fps 约 **30–40 秒**出片，产物落 `output/<topic>_preview_720p.mp4`。

**必须抽检这 5 张关键帧**（用 ffmpeg 抽帧后逐张看）：

```bash
for t in 3 21 82.9 96 108; do
  ffmpeg -y -ss $t -i output/<topic>_preview_720p.mp4 -frames:v 1 chk_$t.jpg
done
```

| 抽检点 | 时刻(s) | 检查内容 |
|--------|---------|----------|
| `hook` | 3 | 首屏是否留白得当，没有一上来就堆满 |
| `drop1_c1` | 21 | 第一次爆发的信息量是否够、是否压住字幕 |
| `emerge` | 82.9 | 7 连击是否在逐步累积（第 4–5 击时应可见 4–5 个元素） |
| `drop2_hit` | 96 | 全片最强单点是否真的最强 |
| `climax` | 108 | 规模是否超过 drop2 |

**每张都要查三件事**：① 有没有元素重叠遮挡（尤其底部字幕区、四角 HUD 区）；② 对比度是否足够（浅底主题尤其容易糊）；③ 视觉水准是否达到设计 Skill 定的标准。

重叠的高发区：底部字幕 `bottom: 96px` 上方约 60px 内不要放主视觉；四角 HUD `inset: 96px` 的内切矩形内不要放关键信息。

### ④ 用户确认后出终稿

```bash
python scripts/render.py --theme <topic> --final
```

1920×1080 / 60fps / 7770 帧 / AAC 192kbps 立体声，产物落 `output/<topic>_final_1080p.mp4`。

**不要在用户确认预览前跑 `--final`**——终稿耗时是预览的 15 倍以上，改错成本高。

---

## 4. 工程红线（6 条，违反即返工）

### ① 严禁 `requestAnimationFrame` / `setTimeout` / `Date.now()` / `Math.random()` / CSS `transition`

渲染由外部逐帧驱动（`renderAt(t, frameIndex)`）。任何自主计时器或 CSS 动画都会让画面与音频脱钩，并让并行渲染出现随机差异。

```js
// ❌ 绝对禁止
requestAnimationFrame(loop);
setTimeout(fn, 100);
const now = Date.now();
const r = Math.random();
// style: transition: all 0.3s;  @keyframes fade { ... }

// ✅ 正确：一切都从 t / localT 算
const p = Math.min(1, a.localT / 0.45);
ctx.globalAlpha = 1 - Math.pow(1 - p, 3);
```

**自检命令**（必须为空）：

```bash
grep -nE "requestAnimationFrame|setTimeout|setInterval|Date\.now|performance\.now|Math\.random" themes/<topic>/scenes.js
grep -nE "transition:|@keyframes|animation:" engine/stage.html
```

### ② 严守底部字幕与四角 HUD 安全区

- 底部字幕：`bottom: 96px`（可经 `hud.bottomOffset` 调），距其上方 60px 内不放主视觉。
- 四角 HUD：`inset: 96px`（可经 `hud.inset` 调）的内切区域是保留区。
- Canvas 上的绘制**不能覆盖**这四个锚点。判断标准：把 `THEME_STYLE.hud` 设为 `show: false` 渲一版，如果关键信息消失了，说明信息被放进了 HUD 而没进 Canvas —— 那样主题换肤就失效了。

### ③ 粒子运动必须用连续时间 `t`，禁止逐帧随机

出生参数用 `rngForId`（跨帧恒定），轨迹用 `t`。两者职责严格分离。

```js
// ❌ 逐帧随机 → 粒子闪烁成一团噪点
const x = Math.random() * W;

// ❌ 用 rngForFrame 决定位置 → 同样逐帧跳位
const x = a.rngForFrame(a.frameIndex)() * W;

// ✅ 出生恒定 + 轨迹随时间
const r = a.rngForId(a.slot.id, 'p' + i);   // 恒定
const x0 = r() * W, y0 = r() * H, sp = 8 + r() * 26;
const y = (y0 - sp * a.t) % H;              // 连续
```

`rngForFrame(frameIndex)` **只允许**用于胶片颗粒、重拍瞬时微震这类"本来就该每帧不同"的细节。

### ④ 善用 `preRoll`（0.40s）预演转场，用 `bass` 包络做微律动

- `preRollActive === true` 时 `preRollP` 从 0 → 1，是切镜前的最后一个动作窗口。用它做**出画**（元素缩小/淡出/位移），下一镜自然接手入画。不写 preRoll 等于硬切，18 次硬切会显得廉价。
- `bass` 是 200Hz 以下能量包络，用于呼吸感、光晕半径、粒子透明度这类**微幅**变化。幅度控制在 5%–15%，别让它主导画面。
- `accentPulse` 用于重拍闪击，`.30s` 衰减，适合角标闪烁、中心爆闪。

### ⑤ 禁止修改 `engine/` 核心调度逻辑与 `assets/timeline_master.json`

以下都是**只读**的：
- `engine/runtime.js` 的 `renderAt` / `slotIndexAt` / `accentHits` / `paintHUD` / 初始化流程
- `engine/stage.html` 的舞台尺寸、`#bg` canvas、缩放逻辑
- `assets/timeline_master.json` 全部字段（时间轴已锁死到音频重拍，改了就音画错位）
- `assets/audio_envelope_60fps.json`

**允许的主题侧改动**只有：`themes/<topic>/scenes.js` 里的 `THEME_STYLE` / `draw` / `subtitles`。

如果确实需要改引擎（比如加新 state 字段），那是引擎升级，不是做主题——要单独评审，并在本 SKILL.md 里同步文档。

### ⑥ 字幕文案纪律

1 行、≤ 18 汉字、不动画、每镜常量。违反 → 见 §2。

---

## 5. 目录结构与常用命令

```
beat-video-studio/
├── SKILL.md                      本文件
├── assets/
│   ├── timeline_master.json      18 镜时间轴（只读，节拍已锁）
│   ├── audio_envelope_60fps.json 7770 帧 bass/rms 包络
│   └── bgm_hq.wav                48kHz 立体声 129.5s（末尾 0.4s 淡出）
├── engine/
│   ├── stage.html                1920×1080 舞台 + CSS 变量化 HUD
│   └── runtime.js                确定性运行时 + 主题样式合并
├── scripts/
│   ├── render.py                 渲染主程序
│   ├── extract_bgm_hq.py         从源视频重抽母带
│   └── beat_tools/               节拍分析链路（换 BGM 时才用）
│       ├── snap_beats.py             抽音频 + librosa 节拍检测
│       ├── refine_timeline.py        能量阶跃锁 4/4 重拍
│       ├── adjust_emerge.py          cooldown/emerge 对称微调
│       ├── bgm_analysis_22050.wav    22050Hz 单声道（仅供分析）
│       └── timeline_snapped.json     中间产物
├── themes/
│   ├── _template/                新主题脚手架（下划线开头，不出现在可选列表）
│   └── demo/                     极简几何卡点参考主题
└── output/                       所有 MP4 产物
```

### 常用命令

```bash
# 列出可用主题（找不到主题时会自动打印）
python scripts/render.py --theme nonexistent --preview

# 快速预览整片（720p/15fps，~30-40s）
python scripts/render.py --theme <topic> --preview

# 单镜检查（1080p，用最清晰的画质看某一镜）
python scripts/render.py --theme <topic> --slot drop2_hit

# 冒烟（只渲 10 秒）
python scripts/render.py --theme <topic> --preview --seconds 10

# 终稿（1080p/60fps 立体声）
python scripts/render.py --theme <topic> --final

# 换 BGM 时重抽母带（截断 129.5s + 末尾 0.4s 淡出）
python scripts/extract_bgm_hq.py
```

### 渲染参数速查

| 参数 | 默认 | 说明 |
|------|------|------|
| `--preview` | — | 1280×720 / 15fps |
| `--final` | — | 1920×1080 / 60fps |
| `--theme <name>` | `demo` | `themes/<name>/scenes.js` |
| `--slot <id>` | — | 只渲单镜，自动截同段音频 |
| `--seconds N` | — | 只渲前 N 秒 |
| `--workers N` | 0（自动 6/4） | 并行浏览器数，最多 16 |
| `--crf N` | 18 | x264 质量，越小越清晰 |
| `--quality N` | 92 | JPEG 截图质量 |
| `--out <path>` | — | 相对 `output/` 或绝对路径 |

### 为什么快

逐帧 `page.evaluate` → `screenshot(jpeg)` → 字节直接写进 ffmpeg 的 stdin（`image2pipe`），**硬盘上不产生任何图片文件**。多浏览器并行按帧序写入管道。实测：720p 预览整片 ~30s（76 f/s），1080p 单镜 8.5s（31 f/s）。

### 音画同步机制

每帧的音频包络**恒按 `env_frame = round(t * 60)` 索引** 60fps 包络，所以 15fps 预览和 60fps 终稿的圆环、粒子、爆闪相位完全对齐，不会因为帧率不同而漂移。ffmpeg 侧用 `-ss`/`-t` 精截同一区间音频，实测 0 样本偏移。

---

## 6. 交接清单

接手时按顺序确认：

- [ ] `assets/bgm_hq.wav` 时长是 129.500s、48kHz 立体声
- [ ] `python scripts/render.py --theme demo --preview --seconds 10` 能跑通
- [ ] 看了 `output/demo_preview_720p.mp4`，理解 18 镜的节奏感
- [ ] 加载了 `[设计Skill]`，产出了配色/字体/构图方案
- [ ] 18 镜字幕脚本写完，逐条数过汉字数 ≤ 18
- [ ] `themes/<topic>/scenes.js` 三条自检 grep 为空（见 §4 红线 ①）
- [ ] 预览出片，5 张关键帧自查通过
- [ ] 用户确认后跑 `--final`
