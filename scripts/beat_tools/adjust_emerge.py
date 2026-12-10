import json
import librosa
import numpy as np

AUDIO_FILE = "archive/bgm_analysis_22050.wav"
y, sr = librosa.load(AUDIO_FILE, sr=22050, mono=True)

tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
bpm = float(np.atleast_1d(tempo)[0])
beat_times = librosa.frames_to_time(beat_frames, sr=sr)
half_beat_times = np.sort(
    np.concatenate([beat_times, (beat_times[:-1] + beat_times[1:]) / 2.0])
)
bar = 4 * (60.0 / bpm)

with open("timeline_master.json", encoding="utf-8") as f:
    master = json.load(f)

lm = master["landmarks"]
cooldown = lm["cooldown"]
drop1 = lm["drop1"]
drop2 = lm["drop2"]

idx_d1 = int(np.argmin(np.abs(beat_times - drop1)))
idx_d2 = int(np.argmin(np.abs(beat_times - drop2)))
db1 = beat_times[[i for i in range(len(beat_times)) if (i - idx_d1) % 4 == 0 and beat_times[i] < cooldown - 0.5]]
db2 = beat_times[[i for i in range(len(beat_times)) if (i - idx_d2) % 4 == 0 and beat_times[i] >= cooldown - 0.5]]
downbeats = np.sort(np.concatenate([db1, db2]))


def nearest(arr, t):
    return round(float(arr[int(np.argmin(np.abs(arr - t)))]), 3)


slots = {s["id"]: s for s in master["slots"]}
emerge = slots["emerge"]
cool = slots["cooldown"]
pre_drop = slots["pre_drop"]

old_start = emerge["start"]
new_start = nearest(downbeats, cooldown + 2 * bar)

# cooldown 与 emerge 对称平分 cooldown -> pre_drop，各 2 小节
cool["end"] = new_start
emerge["start"] = new_start
emerge["end"] = pre_drop["start"]

# emerge 区间内的 7 个半拍/拍步进点（起始 1 拍后起算，吸附到半拍网格）
step = 60.0 / bpm
emerge["accents"] = [nearest(half_beat_times, new_start + step * k) for k in range(1, 8)]

master["landmarks"]["emerge"] = new_start

with open("timeline_master.json", "w", encoding="utf-8") as f:
    json.dump(master, f, ensure_ascii=False, indent=2)

print(f"bar={bar:.3f}s  cooldown={cooldown:.3f}  pre_drop={pre_drop['start']:.3f}")
print(f"emerge 起点: {old_start:.3f} -> {new_start:.3f} (提前 {old_start - new_start:.3f}s)")
print(f"cooldown: {cool['start']:.3f} -> {cool['end']:.3f}  时长 {cool['end'] - cool['start']:.3f}s")
print(f"emerge  : {emerge['start']:.3f} -> {emerge['end']:.3f}  时长 {emerge['end'] - emerge['start']:.3f}s")
print(f"两段是否对称: {abs((cool['end'] - cool['start']) - (emerge['end'] - emerge['start'])) < 0.05}")
print(f"emerge.accents ({len(emerge['accents'])} 个): {emerge['accents']}")
print(f"accents 全在区间内: {all(emerge['start'] <= a <= emerge['end'] for a in emerge['accents'])}")
