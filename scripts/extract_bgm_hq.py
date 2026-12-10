#!/usr/bin/env python
"""
extract_bgm_hq.py — 从原始视频抽渲染/混音母带（48kHz 立体声）

产物:
  assets/bgm_hq.wav   48000Hz / 立体声 / pcm_s16le / 129.500s

处理要点:
  * 源视频音轨实测为 aac LC 44100Hz stereo，升采样到 48000Hz 与混音工程对齐
  * 时长严格截断到 129.500s —— 与 assets/timeline_master.json 的 audio_duration
    完全一致，避免 ffmpeg -shortest 反过来截掉画面
  * 末尾 129.100s -> 129.500s 做 0.4s 淡出，防止硬截断产生爆音（click）
    afade=t=out:st=129.1:d=0.4

用法:
  python scripts/extract_bgm_hq.py --input path/to/source_audio_or_video.mp4
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent      # beat-video-studio/
DEFAULT_OUT = ROOT / "assets" / "bgm_hq.wav"

DURATION = 129.5      # 与 timeline_master.json 的 audio_duration 一致
FADE_START = 129.1    # 末尾 0.4s 柔和淡出
FADE_DUR = 0.4


def resolve_ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        sys.exit("找不到 ffmpeg（系统 PATH 无，且 imageio-ffmpeg 未安装）")


def main() -> None:
    ap = argparse.ArgumentParser(description="Extract 48kHz stereo BGM master WAV")
    ap.add_argument("--input", required=True, help="源音频或视频文件路径")
    ap.add_argument("--out", default=str(DEFAULT_OUT), help="输出 WAV 路径（默认 assets/bgm_hq.wav）")
    ap.add_argument("--duration", type=float, default=DURATION, help="截取时长（秒）")
    args = ap.parse_args()

    video = Path(args.input).expanduser().resolve()
    out = Path(args.out).expanduser().resolve()
    if not video.exists():
        sys.exit(f"缺少源媒体文件 {video}")

    dur = float(args.duration)
    fade_start = max(0.0, dur - FADE_DUR)

    out.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg = resolve_ffmpeg()

    cmd = [
        ffmpeg,
        "-y",
        "-hide_banner",
        "-loglevel", "error",
        "-i", str(video),
        "-vn",
        "-ac", "2",
        "-ar", "48000",
        # 先精截到目标时长；afade 的时间点是相对截断后坐标
        "-t", f"{dur}",
        "-af", f"afade=t=out:st={fade_start}:d={FADE_DUR}",
        "-c:a", "pcm_s16le",
        "-map_metadata", "-1",
        str(out),
    ]

    print("=" * 74)
    print("抽取 48kHz 立体声母带")
    print(f"  源媒体   : {video.name}")
    print(f"  ffmpeg   : {ffmpeg}")
    print(f"  截断时长 : {dur}s")
    print(f"  尾部淡出 : {fade_start}s -> {dur}s  ({FADE_DUR}s  afade=t=out)")
    print(f"  输出     : {out}  (48000Hz / stereo / pcm_s16le)")
    print("=" * 74)

    proc = subprocess.run(cmd, capture_output=True)
    if proc.returncode != 0:
        print(proc.stderr.decode("utf-8", "replace"))
        sys.exit(1)

    size = out.stat().st_size
    print(f"完成：{size:,} bytes  ({size / 1024 / 1024:.2f} MB)")

    probe = subprocess.run([ffmpeg, "-hide_banner", "-i", str(out)], capture_output=True)
    for line in probe.stderr.decode("utf-8", "replace").splitlines():
        s = line.strip()
        if s.startswith("Duration") or "Audio:" in s:
            print("  " + s)


if __name__ == "__main__":
    main()
