import json
import os
import shutil
import subprocess
from pathlib import Path

import librosa
import numpy as np

# ---------------------------------------------------------------------------
# 系统 PATH 中没有 ffmpeg：优先用 imageio-ffmpeg 自带的二进制，并塞回 PATH，
# 这样下面 subprocess.run(["ffmpeg", ...]) 可以原样工作。
# ---------------------------------------------------------------------------
def _resolve_ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        raise SystemExit("找不到 ffmpeg，请先 pip install imageio-ffmpeg")

FFMPEG = _resolve_ffmpeg()
print(f"[env] ffmpeg = {FFMPEG}")

VIDEO_FILE = os.environ.get("BGM_SOURCE", "input_bgm_source.mp4")
# 分析专用：22050Hz 单声道（渲染/混音请用 assets/bgm_hq.wav 48kHz 立体声）
AUDIO_FILE = "archive/bgm_analysis_22050.wav"

# 1. 抽取音频
Path(AUDIO_FILE).parent.mkdir(parents=True, exist_ok=True)
if not Path(AUDIO_FILE).exists():
    subprocess.run(
        [FFMPEG, "-y", "-i", VIDEO_FILE, "-vn", "-ac", "1", "-ar", "22050", AUDIO_FILE],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

# 2. 分析音频（全局节拍网格 + 200Hz以下底鼓瞬态）
y, sr = librosa.load(AUDIO_FILE, sr=22050, mono=True)
tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
bpm = float(np.atleast_1d(tempo)[0])
beat_times = librosa.frames_to_time(beat_frames, sr=sr)

# 构建半拍网格（用于镜内碎拍 accents 吸附）
half_beat_times = np.sort(
    np.concatenate([beat_times, (beat_times[:-1] + beat_times[1:]) / 2.0])
)

# 低频（<=200Hz）底鼓能量与重音点（关闭 backtrack 保证命中真实爆发瞬间）
S_bass = librosa.feature.melspectrogram(y=y, sr=sr, fmax=200)
bass_env = librosa.onset.onset_strength(S=librosa.power_to_db(S_bass), sr=sr)
bass_onset_frames = librosa.onset.onset_detect(
    onset_envelope=bass_env, sr=sr, backtrack=False
)
bass_onset_times = librosa.frames_to_time(bass_onset_frames, sr=sr)

# 计算每帧响度（用于检查切点前后能量突变）
rms = librosa.feature.rms(y=y)[0]
rms_times = librosa.frames_to_time(np.arange(len(rms)), sr=sr)
bass_rms = np.mean(S_bass, axis=0)
bass_rms_times = librosa.frames_to_time(np.arange(len(bass_rms)), sr=sr)

def avg_energy(times, values, t0, t1):
    mask = (times >= t0) & (times <= t1)
    return float(np.mean(values[mask])) if np.any(mask) else 0.0

def nearest_val(arr, t):
    idx = int(np.argmin(np.abs(arr - t)))
    return float(arr[idx])

def snap(t, candidates, max_shift=0.35):
    n = nearest_val(candidates, t)
    return round(n, 3) if abs(n - t) <= max_shift else round(t, 3)

blueprint = {
    "audio_duration": 129.5,
    "bpm": round(bpm, 2),
    "transition_pre_roll": 0.45,
    "slots": [
        {"id": "hook",     "start": 0.0,   "end": 7.0,   "cut": "MUST",      "energy": 3, "role": "具象悬念引入",        "accents": [4.0]},
        {"id": "title",    "start": 7.0,   "end": 9.5,   "cut": "SUGGESTED", "energy": 3, "role": "主标题落版",          "accents": [7.5]},
        {"id": "prelude",  "start": 9.5,   "end": 17.0,  "cut": "MUST",      "energy": 1, "role": "抽鼓留白/背景",       "accents": [13.0]},
        {"id": "drop1_c1", "start": 17.0,  "end": 26.5,  "cut": "MUST",      "energy": 4, "role": "Drop1/核心案例1",     "accents": [21.5]},
        {"id": "case2",    "start": 26.5,  "end": 31.5,  "cut": "SUGGESTED", "energy": 4, "role": "快切推进案例2",       "accents": [29.5]},
        {"id": "contrast", "start": 31.5,  "end": 41.5,  "cut": "SUGGESTED", "energy": 4, "role": "强对比/反直觉",       "accents": [37.5]},
        {"id": "conflict", "start": 41.5,  "end": 49.5,  "cut": "SUGGESTED", "energy": 4, "role": "冲突升级",            "accents": [45.5]},
        {"id": "bridge1",  "start": 49.5,  "end": 56.0,  "cut": "SUGGESTED", "energy": 3, "role": "视角过渡/金句",       "accents": [53.0]},
        {"id": "expand",   "start": 56.0,  "end": 66.5,  "cut": "SUGGESTED", "energy": 4, "role": "结构化推演展开",      "accents": [62.0]},
        {"id": "macro",    "start": 66.5,  "end": 74.5,  "cut": "SUGGESTED", "energy": 4, "role": "切宏观群体视角",      "accents": [71.5]},
        {"id": "cooldown", "start": 74.5,  "end": 83.5,  "cut": "MUST",      "energy": 2, "role": "降噪/动态过程",       "accents": []},
        {"id": "emerge",   "start": 83.5,  "end": 88.5,  "cut": "SUGGESTED", "energy": 2, "role": "半秒步进/规律浮现",   "accents": [84.0, 84.5, 85.0, 85.5, 86.0, 86.5, 87.0]},
        {"id": "pre_drop", "start": 88.5,  "end": 95.0,  "cut": "MUST",      "energy": 1, "role": "抽鼓蓄力+93.5炸结论", "accents": [93.5]},
        {"id": "quote",    "start": 95.0,  "end": 99.5,  "cut": "SUGGESTED", "energy": 5, "role": "高潮金句定调",        "accents": [96.5]},
        {"id": "climax",   "start": 99.5,  "end": 113.5, "cut": "MUST",      "energy": 5, "role": "全片视觉奇观",        "accents": [109.5]},
        {"id": "axioms",   "start": 113.5, "end": 118.5, "cut": "SUGGESTED", "energy": 4, "role": "三条要点踩拍闭环",    "accents": [114.5, 115.2, 116.0]},
        {"id": "callback", "start": 118.5, "end": 125.0, "cut": "MUST",      "energy": 3, "role": "首尾呼应",            "accents": [122.0]},
        {"id": "outro",    "start": 125.0, "end": 129.5, "cut": "MUST",      "energy": 2, "role": "标题落版",            "accents": [126.0]},
    ],
}

# 3. 执行吸附并打印校验表
print(f"检测到 BPM: {bpm:.2f} | 总节拍数: {len(beat_times)} | 低频重音数: {len(bass_onset_times)}")
print("-" * 92)
print(f"{'ID':<10} {'原始':>7} {'吸附后':>8} {'偏移':>7} {'最近底鼓':>8} {'前1.5s低频':>10} {'后1.5s低频':>10}")
print("-" * 92)

norm_bass_rms = bass_rms / (np.percentile(bass_rms, 98) + 1e-8)

for slot in blueprint["slots"]:
    orig = slot["start"]
    if orig > 0:
        snapped = snap(orig, beat_times, max_shift=0.40)
        slot["start"] = snapped
    else:
        snapped = 0.0
    slot["accents"] = [snap(t, half_beat_times, max_shift=0.25) for t in slot["accents"]]

    near_bass = nearest_val(bass_onset_times, snapped) if len(bass_onset_times) else -1.0
    e_before = avg_energy(bass_rms_times, norm_bass_rms, max(0, snapped - 1.5), snapped)
    e_after = avg_energy(bass_rms_times, norm_bass_rms, snapped, snapped + 1.5)
    print(f"{slot['id']:<10} {orig:>7.2f} {snapped:>8.3f} {snapped - orig:>+7.3f} {near_bass:>8.3f} {e_before:>10.2f} {e_after:>10.2f}")

for i in range(len(blueprint["slots"]) - 1):
    blueprint["slots"][i]["end"] = blueprint["slots"][i + 1]["start"]

with open("timeline_snapped.json", "w", encoding="utf-8") as f:
    json.dump(blueprint, f, ensure_ascii=False, indent=2)

# 4. 顺手导出 60fps 音频律动包络（给 HTML Canvas 做随鼓点呼吸/发光用）
fps = 60
total_frames = int(blueprint["audio_duration"] * fps)
frame_times = np.arange(total_frames) / fps

rms_norm = np.clip(rms / (np.percentile(rms, 99) + 1e-8), 0, 1)
bass_norm = np.clip(norm_bass_rms, 0, 1)

env_data = {
    "fps": fps,
    "bpm": round(bpm, 2),
    "rms": [round(float(x), 3) for x in np.interp(frame_times, rms_times, rms_norm)],
    "bass": [round(float(x), 3) for x in np.interp(frame_times, bass_rms_times, bass_norm)],
}
with open("audio_envelope_60fps.json", "w", encoding="utf-8") as f:
    json.dump(env_data, f)

print("-" * 92)
print("已生成 timeline_snapped.json 和 audio_envelope_60fps.json")
