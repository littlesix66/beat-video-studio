#!/usr/bin/env python
"""
render.py — 确定性 Canvas 舞台 -> MP4 零落地管道

用法:
  python scripts/render.py --theme demo --preview            720p/15fps 预览（~30-40s 出片）
  python scripts/render.py --theme demo --final              1080p/60fps 终稿
  python scripts/render.py --theme demo --slot drop2_hit     只渲染单个分镜（自动截音频）
  python scripts/render.py --theme demo --preview --seconds 10   只渲前 10 秒（冒烟）

要点:
  * 逐帧 page.evaluate("window.renderAt(t, envFrame)") -> screenshot(jpeg)
  * 截图字节流直接写进 ffmpeg stdin（image2pipe），硬盘上不产生任何图片文件
  * envFrame 恒用 60fps 帧号（与 assets/audio_envelope_60fps.json 对齐），
    所以 15fps 预览与 60fps 终稿的画面/粒子/圆环相位完全一致
  * --workers N 开 N 个无头浏览器并行渲染，按帧序写入管道（预览默认 6）
  * 产物统一落在 output/

音频:
  assets/bgm_hq.wav   48000Hz / 立体声 / pcm_s16le / 129.5s（末尾 0.4s 淡出）
  混流为 AAC 192kbps 立体声

目录约定（以本文件所在 scripts/ 的父目录为技能根）:
  assets/   timeline_master.json, audio_envelope_60fps.json, bgm_hq.wav
  engine/   stage.html, runtime.js
  themes/   <name>/scenes.js
  scripts/  render.py, extract_bgm_hq.py, beat_tools/
  output/   *.mp4
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent          # beat-video-studio/
ASSETS = ROOT / "assets"
AUDIO_FILE = ASSETS / "bgm_hq.wav"
TIMELINE_FILE = ASSETS / "timeline_master.json"
ENVELOPE_FILE = ASSETS / "audio_envelope_60fps.json"
STAGE_FILE = ROOT / "engine" / "stage.html"
OUTPUT_DIR = ROOT / "output"

# ---------------------------------------------------------------- 工具


def resolve_ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        sys.exit("找不到 ffmpeg（系统 PATH 无，且 imageio-ffmpeg 未安装）")


class QuietHandler(SimpleHTTPRequestHandler):
    """静默静态服务器，禁掉缓存，保证每帧读到的 JS 都是最新的。"""

    def log_message(self, fmt, *args):  # noqa: A003
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


def start_server(directory: Path):
    handler = partial(QuietHandler, directory=str(directory))
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def pick_channel():
    """优先用系统已装的 Chrome，避免下载 Chromium。"""
    store = Path.home() / "AppData/Local/ms-playwright"
    if store.exists() and any(store.glob("chromium*")):
        return None
    return "chrome"


def list_themes() -> list:
    tdir = ROOT / "themes"
    if not tdir.is_dir():
        return []
    # 下划线开头的目录（如 _template）是脚手架，不作为可选主题
    return sorted(
        p.name for p in tdir.iterdir()
        if not p.name.startswith("_") and (p / "scenes.js").is_file()
    )


# ------------------------------------------------------- 单页渲染上下文

class PageWorker:
    """一个后台线程持有一个浏览器 + 一个页面，重复用于它分到的帧。"""

    _tl = threading.local()

    def __init__(self, url: str, vw: int, vh: int):
        self.url = url
        self.vw = vw
        self.vh = vh

    def _ensure(self):
        tl = PageWorker._tl
        if getattr(tl, "page", None) is not None:
            return tl
        from playwright.sync_api import sync_playwright

        tl.pw = sync_playwright().start()
        kwargs = {"headless": True, "args": ["--force-color-profile=srgb"]}
        ch = pick_channel()
        if ch:
            kwargs["channel"] = ch
        tl.browser = tl.pw.chromium.launch(**kwargs)
        tl.page = tl.browser.new_page(
            viewport={"width": self.vw, "height": self.vh}, device_scale_factor=1
        )
        tl.page.goto(self.url, wait_until="load", timeout=90000)
        tl.page.wait_for_function("window.__READY__ === true", timeout=90000)
        err = tl.page.evaluate("window.__ERROR__ || null")
        if err:
            raise RuntimeError("页面初始化失败:\n" + err)
        return tl

    def render_chunk(self, indices, t0: float, fps: float, quality: int):
        """返回 [(idx, jpeg_bytes), ...]，按 idx 升序。"""
        tl = self._ensure()
        page = tl.page
        out = []
        for i in indices:
            t = t0 + i / fps
            env_frame = int(round(t * 60))
            page.evaluate("([t,f])=>window.renderAt(t,f)", [t, env_frame])
            out.append((i, page.screenshot(type="jpeg", quality=quality)))
        return out

    @classmethod
    def close_all(cls):
        tl = PageWorker._tl
        if getattr(tl, "page", None) is not None:
            try:
                tl.page.close()
                tl.browser.close()
                tl.pw.stop()
            except Exception:
                pass
            tl.page = None


# ---------------------------------------------------------------- 主流程


def main() -> None:
    ap = argparse.ArgumentParser(description="确定性舞台渲染器（beat-video-studio）")
    ap.add_argument("--final", action="store_true", help="1920x1080 / 60fps 终稿")
    ap.add_argument("--preview", action="store_true", help="1280x720 / 15fps 预览")
    ap.add_argument("--slot", type=str, default=None, help="只渲染指定 slot.id")
    ap.add_argument("--seconds", type=float, default=None, help="只渲染前 N 秒")
    ap.add_argument("--theme", type=str, default="demo", help="主题名（themes/<name>/scenes.js）")
    ap.add_argument("--audio", type=str, default=str(AUDIO_FILE), help="BGM 音频路径（默认 assets/bgm_hq.wav）")
    ap.add_argument("--no-audio", action="store_true", help="仅渲染纯视频轨，不混入音频")
    ap.add_argument("--out", type=str, default=None, help="输出路径（相对 output/ 或绝对路径）")
    ap.add_argument("--crf", type=int, default=18)
    ap.add_argument("--preset", type=str, default="veryfast")
    ap.add_argument("--quality", type=int, default=92, help="JPEG 质量")
    ap.add_argument("--workers", type=int, default=0, help="并行浏览器数（0=按模式自动）")
    args = ap.parse_args()

    # ---- 模式决定分辨率与帧率 ----
    if args.preview and not args.final:
        vw, vh, fps = 1280, 720, 15
        mode = "preview"
    else:
        vw, vh, fps = 1920, 1080, 60
        mode = "final"

    audio_path = Path(args.audio).expanduser().resolve()
    checks = [
        (TIMELINE_FILE, "缺少时间轴（节拍分析产物）"),
        (ENVELOPE_FILE, "缺少 60fps 音频包络（节拍分析产物）"),
        (STAGE_FILE, "缺少 engine/stage.html"),
    ]
    if not args.no_audio:
        checks.insert(
            0,
            (
                audio_path,
                "未找到 BGM 音频（仓库不含版权音频）。请用 `python scripts/extract_bgm_hq.py --input <你的音频/视频>` 生成，或传入 `--no-audio` 先渲染纯画面预览",
            ),
        )
    for f, hint in checks:
        if not f.exists():
            sys.exit(f"缺少文件 {f}\n  -> {hint}")

    themes = list_themes()
    if args.theme not in themes:
        sys.exit(
            f"未知主题 '{args.theme}'（themes/{args.theme}/scenes.js 不存在）\n"
            f"可用主题: {', '.join(themes) if themes else '(无)'}"
        )

    timeline = json.loads(TIMELINE_FILE.read_text(encoding="utf-8"))
    slots = timeline["slots"]
    duration = float(timeline["audio_duration"])

    # ---- 决定渲染区间 ----
    if args.slot:
        match = [s for s in slots if s["id"] == args.slot]
        if not match:
            sys.exit("未知 slot: %s\n可用: %s" % (args.slot, ", ".join(s["id"] for s in slots)))
        s = match[0]
        t0, t1 = float(s["start"]), float(s["end"])
        tag = f"slot_{s['id']}"
    elif args.seconds:
        t0, t1 = 0.0, min(float(args.seconds), duration)
        tag = f"{mode}_head{args.seconds:g}s"
    else:
        t0, t1 = 0.0, duration
        tag = mode

    span = max(0.001, t1 - t0)
    total_frames = max(1, int(round(span * fps)))

    workers = args.workers
    if workers <= 0:
        workers = 6 if mode == "preview" else 4
    workers = max(1, min(workers, total_frames, 16))

    # ---- 输出路径统一落 output/ ----
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    if args.out:
        cand = Path(args.out)
        out_path = cand if cand.is_absolute() else (OUTPUT_DIR / cand)
    else:
        out_path = OUTPUT_DIR / f"{args.theme}_{tag}_{vh}p.mp4"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    ffmpeg = resolve_ffmpeg()

    print("=" * 78)
    print(f"主题        : {args.theme}   (themes/{args.theme}/scenes.js)")
    print(f"模式        : {tag}")
    print(f"分辨率/帧率 : {vw}x{vh} @ {fps}fps")
    print(f"时间区间    : {t0:.3f}s -> {t1:.3f}s  (跨度 {span:.3f}s)")
    print(f"总帧数      : {total_frames}   并行浏览器: {workers}")
    if args.no_audio:
        print("音频母带    : (已跳过 --no-audio，输出纯画面视频)")
    else:
        print(f"音频母带    : {audio_path}  (48kHz stereo -> AAC 192k)")
    print(f"输出        : {out_path.relative_to(ROOT)}")
    print("=" * 78)

    # ---- 静态服务器（根 = 技能目录，这样 /assets /engine /themes 都能取）----
    httpd, port = start_server(ROOT)
    url = f"http://127.0.0.1:{port}/engine/stage.html?theme={args.theme}&debug=0"

    # ---- ffmpeg 管道 ----
    ffmpeg_cmd = [
        ffmpeg,
        "-y",
        "-hide_banner",
        "-loglevel", "error",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-framerate", str(fps),
        "-i", "-",                     # 视频来自 stdin
    ]
    if not args.no_audio:
        ffmpeg_cmd.extend([
            "-ss", f"{t0:.4f}",
            "-t", f"{span:.4f}",
            "-i", str(audio_path),
            "-map", "0:v:0",
            "-map", "1:a:0",
        ])
    else:
        ffmpeg_cmd.extend(["-map", "0:v:0"])

    ffmpeg_cmd.extend([
        "-c:v", "libx264",
        "-preset", args.preset,
        "-crf", str(args.crf),
        "-pix_fmt", "yuv420p",
        "-r", str(fps),
    ])
    if not args.no_audio:
        ffmpeg_cmd.extend([
            "-c:a", "aac",
            "-b:a", "192k",
            "-ac", "2",
            "-ar", "48000",
            "-shortest",
        ])
    ffmpeg_cmd.extend([
        "-movflags", "+faststart",
        str(out_path),
    ])

    t_start = time.perf_counter()
    proc = subprocess.Popen(
        ffmpeg_cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE
    )

    from concurrent.futures import ThreadPoolExecutor

    err_text = ""
    t_frames = 0.0
    try:
        warm = PageWorker(url, vw, vh)
        warm.render_chunk([0], t0, fps, args.quality)
        info = PageWorker._tl.page.evaluate("window.__ENGINE_INFO__")
        print(f"引擎就绪    : theme={info['theme']} bpm={info['bpm']} "
              f"preRoll={info['preRoll']} slots={len(info['slots'])} "
              f"totalFrames={info['totalFrames']}")
        style = PageWorker._tl.page.evaluate("(window.THEME_STYLE__||null)")
        if style:
            print(f"主题样式    : {json.dumps(style, ensure_ascii=False)[:160]}")
        print(f"页面启动    : {time.perf_counter() - t_start:.2f}s")
        print("-" * 78)

        executor = ThreadPoolExecutor(max_workers=workers)

        def job(bounds):
            a, b = bounds
            return warm.render_chunk(range(a, b), t0, fps, args.quality)

        batch = workers * 6
        written = 0
        t_frames = time.perf_counter()
        last_report = 0.0
        for bstart in range(0, total_frames, batch):
            bend = min(bstart + batch, total_frames)
            n = bend - bstart
            step = max(1, -(-n // workers))
            parts = []
            for k in range(0, n, step):
                # k 与 step 都是相对本批的偏移，绝不能和 bend（绝对帧号）混用
                parts.append((bstart + k, bstart + min(k + step, n)))

            for chunk in executor.map(job, parts):
                for _, jpg in chunk:
                    proc.stdin.write(jpg)
                written += len(chunk)
            proc.stdin.flush()

            el = time.perf_counter() - t_frames
            if el - last_report >= 2.0 or written >= total_frames:
                last_report = el
                rate = written / el if el > 0 else 0
                eta = (total_frames - written) / rate if rate > 0 else 0
                print(f"  帧 {written:>5}/{total_frames}  {100.0*written/total_frames:5.1f}%  "
                      f"{rate:5.1f} f/s  ETA {eta:5.1f}s")

        t_frames = time.perf_counter() - t_frames
        executor.shutdown(wait=True)
    except Exception as e:  # noqa: BLE001
        err_text = str(e)
        print("!! 渲染异常:", err_text)

    # ---- 收尾 ----
    PageWorker.close_all()
    try:
        proc.stdin.close()
    except Exception:
        pass
    try:
        _, ff_err = proc.communicate(timeout=900)
    except subprocess.TimeoutExpired:
        proc.kill()
        _, ff_err = proc.communicate()
    httpd.shutdown()

    total = time.perf_counter() - t_start

    print("-" * 78)
    if proc.returncode != 0:
        print(f"ffmpeg 失败 (exit {proc.returncode})")
        print(ff_err.decode("utf-8", "replace")[:3000])
        sys.exit(1)
    if err_text:
        sys.exit(1)
    if not out_path.exists():
        sys.exit("输出文件不存在")

    size_mb = out_path.stat().st_size / (1024 * 1024)
    print(f"总耗时      : {total:.2f}s")
    print(f"纯渲染耗时  : {t_frames:.2f}s  ({total_frames / max(t_frames, 1e-9):.1f} f/s)")
    print(f"输出文件    : {out_path.relative_to(ROOT)}  ({size_mb:.2f} MB, {total_frames} 帧)")
    print("=" * 78)


if __name__ == "__main__":
    main()
