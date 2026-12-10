import json
import librosa
import numpy as np

AUDIO_FILE = "archive/bgm_analysis_22050.wav"
y, sr = librosa.load(AUDIO_FILE, sr=22050, mono=True)

# 1. 节拍与低频/全频能量包络
tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
bpm = float(np.atleast_1d(tempo)[0])
beat_times = librosa.frames_to_time(beat_frames, sr=sr)
half_beat_times = np.sort(
    np.concatenate([beat_times, (beat_times[:-1] + beat_times[1:]) / 2.0])
)

S_bass = librosa.feature.melspectrogram(y=y, sr=sr, fmax=200)
bass_rms = np.mean(S_bass, axis=0)
bass_rms = bass_rms / (np.percentile(bass_rms, 98) + 1e-8)
bass_times = librosa.frames_to_time(np.arange(len(bass_rms)), sr=sr)

bass_env = librosa.onset.onset_strength(S=librosa.power_to_db(S_bass), sr=sr)
bass_onset_frames = librosa.onset.onset_detect(onset_envelope=bass_env, sr=sr, backtrack=False)
bass_onset_times = librosa.frames_to_time(bass_onset_frames, sr=sr)

def avg_e(t0, t1):
    m = (bass_times >= t0) & (bass_times <= t1)
    return float(np.mean(bass_rms[m])) if np.any(m) else 0.0

def find_energy_step(t_min, t_max, mode="rise", win=1.5):
    """在指定窗口内找低频能量上升(rise)或骤降(fall)最剧烈的真实节拍点"""
    cands = beat_times[(beat_times >= t_min) & (beat_times <= t_max)]
    scores = []
    for t in cands:
        diff = avg_e(t, t + win) - avg_e(max(0, t - win), t)
        scores.append(diff if mode == "rise" else -diff)
    best_t = float(cands[int(np.argmax(scores))])
    return best_t

# 2. 自动定位 4 个生死转折点的真实毫秒时间戳
drop1 = find_energy_step(16.0, 18.0, mode="rise", win=1.5)
drop2 = find_energy_step(92.5, 95.5, mode="rise", win=1.5)
prelude_drop = find_energy_step(8.5, 11.8, mode="fall", win=1.5)
cooldown_real = find_energy_step(75.0, 79.0, mode="fall", win=2.0)
pre_drop_real = find_energy_step(85.5, 89.5, mode="fall", win=1.5)

# 3. 以 Drop1 和 Drop2 为锚点，分别构建“小节第1拍重拍网格(Downbeat Grid)”
idx_d1 = int(np.argmin(np.abs(beat_times - drop1)))
idx_d2 = int(np.argmin(np.abs(beat_times - drop2)))

downbeats_p1 = beat_times[[i for i in range(len(beat_times)) if (i - idx_d1) % 4 == 0 and beat_times[i] < cooldown_real - 0.5]]
downbeats_p2 = beat_times[[i for i in range(len(beat_times)) if (i - idx_d2) % 4 == 0 and beat_times[i] >= cooldown_real - 0.5]]
downbeats = np.sort(np.concatenate([downbeats_p1, downbeats_p2]))

def nearest(arr, t):
    return round(float(arr[int(np.argmin(np.abs(arr - t)))]), 3)

# 4. 校准后的高爽感通用分镜模板（所有主切镜强对齐小节第1拍，并吃满 3 个军鼓滚奏落地）
bar = 4 * (60.0 / bpm)  # ~2.136s
roll1_land = nearest(downbeats, drop1 + 8 * bar)   # ~34.2s 军鼓滚奏1砸地
roll2_land = nearest(downbeats, 64.1)              # ~64.1s 军鼓滚奏2砸地
roll3_land = nearest(downbeats, drop2 + 8 * bar)   # ~111.1s 军鼓滚奏3砸地

raw_slots = [
    {"id": "hook",     "t": 0.0,            "cut": "MUST",      "energy": 3, "role": "具象悬念引入",         "accents": [4.27]},
    {"id": "title",    "t": 6.41,           "cut": "SUGGESTED", "energy": 3, "role": "主标题落版(2小节)",     "accents": [7.48]},
    {"id": "prelude",  "t": prelude_drop,   "cut": "MUST",      "energy": 1, "role": "抽鼓留白/纯吉他铺垫",   "accents": [drop1 - 2 * bar]},
    {"id": "drop1_c1", "t": drop1,          "cut": "MUST",      "energy": 4, "role": "Drop1/核心案例1",       "accents": [drop1 + 2 * bar]},
    {"id": "case2",    "t": drop1 + 4*bar,  "cut": "SUGGESTED", "energy": 4, "role": "快切推进案例2(4小节)",  "accents": [drop1 + 6 * bar]},
    {"id": "contrast", "t": roll1_land,     "cut": "MUST",      "energy": 5, "role": "滚奏1砸地/核心反直觉",  "accents": [roll1_land + 2 * bar]},
    {"id": "conflict", "t": roll1_land+4*bar,"cut": "SUGGESTED","energy": 4, "role": "冲突升级",              "accents": [roll1_land + 6 * bar]},
    {"id": "bridge1",  "t": 51.2,           "cut": "SUGGESTED", "energy": 3, "role": "视角过渡/金句",         "accents": [55.5]},
    {"id": "expand",   "t": 57.6,           "cut": "SUGGESTED", "energy": 4, "role": "结构化推演(64.1滚奏亮答案)","accents": [roll2_land]},
    {"id": "macro",    "t": 68.3,           "cut": "SUGGESTED", "energy": 4, "role": "切宏观群体视角",        "accents": [72.6]},
    {"id": "cooldown", "t": cooldown_real,  "cut": "MUST",      "energy": 2, "role": "降噪/动态过程演示",     "accents": [cooldown_real + 2 * bar]},
    {"id": "emerge",   "t": cooldown_real+3*bar,"cut":"SUGGESTED","energy":2,"role": "半秒步进/规律浮现",     "accents": [cooldown_real + 3*bar + 0.534*k for k in range(1, 8)]},
    {"id": "pre_drop", "t": pre_drop_real,  "cut": "MUST",      "energy": 1, "role": "抽鼓蓄力(纯吉他深呼吸)","accents": []},
    {"id": "drop2_hit","t": drop2,          "cut": "MUST",      "energy": 5, "role": "★Drop2瞬间炸结论+金句", "accents": [drop2 + bar, drop2 + 2 * bar]},
    {"id": "climax",   "t": drop2 + 4*bar,  "cut": "MUST",      "energy": 5, "role": "★全片奇观(滚奏3二次升华)","accents": [roll3_land]},
    {"id": "axioms",   "t": roll3_land+bar, "cut": "SUGGESTED", "energy": 4, "role": "三条要点踩拍闭环",      "accents": [roll3_land + bar + 0.534*k for k in [2, 4, 6]]},
    {"id": "callback", "t": roll3_land+4*bar,"cut":"MUST",      "energy": 3, "role": "首尾呼应",              "accents": [roll3_land + 5 * bar]},
    {"id": "outro",    "t": roll3_land+6*bar,"cut":"MUST",      "energy": 2, "role": "落版收尾",              "accents": [roll3_land + 6.5 * bar]},
]

slots = []
print(f"关键转折实测 -> prelude:{prelude_drop:.3f} | Drop1:{drop1:.3f} | Roll1:{roll1_land:.3f} | Roll2:{roll2_land:.3f} | Cooldown:{cooldown_real:.3f} | PreDrop:{pre_drop_real:.3f} | Drop2:{drop2:.3f} | Roll3:{roll3_land:.3f}")
print(f"Drop1->Drop2 节拍差: {idx_d2 - idx_d1} 拍 (模4余 {(idx_d2 - idx_d1)%4})")
print("-" * 96)
print(f"{'ID':<11} {'重拍起点':>8} {'时长':>6} {'最近底鼓':>8} {'距底鼓':>7} {'前1.5s低频':>10} {'后1.5s低频':>10}  角色")
print("-" * 96)

for s in raw_slots:
    st = 0.0 if s["t"] == 0.0 else nearest(downbeats, s["t"])
    acc = [nearest(half_beat_times, a) for a in s["accents"]]
    slots.append({
        "id": s["id"],
        "start": st,
        "end": 129.5,
        "cut": s["cut"],
        "energy": s["energy"],
        "role": s["role"],
        "accents": acc,
    })

for i in range(len(slots) - 1):
    slots[i]["end"] = slots[i + 1]["start"]

for s in slots:
    st = s["start"]
    dur = s["end"] - st
    nb = nearest(bass_onset_times, st)
    eb, ea = avg_e(max(0, st - 1.5), st), avg_e(st, st + 1.5)
    print(f"{s['id']:<11} {st:>8.3f} {dur:>6.2f} {nb:>8.3f} {nb-st:>+7.3f} {eb:>10.2f} {ea:>10.2f}  {s['role']}")

master = {
    "audio_duration": 129.5,
    "fps": 60,
    "bpm": round(bpm, 2),
    "bar_duration": round(bar, 3),
    "transition_pre_roll": 0.40,
    "landmarks": {
        "prelude_drop": round(prelude_drop, 3),
        "drop1": round(drop1, 3),
        "roll1_land": roll1_land,
        "roll2_land": roll2_land,
        "cooldown": round(cooldown_real, 3),
        "pre_drop": round(pre_drop_real, 3),
        "drop2": round(drop2, 3),
        "roll3_land": roll3_land,
    },
    "slots": slots,
}

with open("timeline_master.json", "w", encoding="utf-8") as f:
    json.dump(master, f, ensure_ascii=False, indent=2)
print("-" * 96)
print("已生成最终重拍锁定版 timeline_master.json")
