# -*- coding: utf-8 -*-
"""校验 scenes.js 是否覆盖 timeline_master.json 的全部 slot。"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
tl = json.loads((ROOT / 'assets' / 'timeline_master.json').read_text(encoding='utf-8'))
raw = tl['slots'] if isinstance(tl, dict) and 'slots' in tl else tl
ids = [s['id'] for s in raw]

theme = sys.argv[1] if len(sys.argv) > 1 else 'oxygen'
src = (ROOT / 'themes' / theme / 'scenes.js').read_text(encoding='utf-8')
have = set(re.findall(r'draw\.(\w+)\s*=', src))

missing = [i for i in ids if i not in have]
extra = sorted(have - set(ids))
print('slots:', len(ids))
print('missing draw   :', missing or 'NONE')
print('extra draw     :', extra or 'NONE')
sys.exit(1 if missing else 0)
