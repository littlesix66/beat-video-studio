import re, sys

path = sys.argv[1] if len(sys.argv) > 1 else 'themes/oxygen/scenes.js'
s = open(path, encoding='utf-8').read()
m = re.search(r'const subtitles = \{(.*?)\n  \};', s, re.S)
if not m:
    print('subtitles block not found')
    sys.exit(1)
for line in m.group(1).split('\n'):
    line = line.strip()
    mm = re.match(r"([A-Za-z0-9_]+)\s*:\s*['\"](.*?)['\"]", line)
    if mm:
        t = mm.group(2)
        cn = len(re.findall(r'[\u4e00-\u9fff]', t))
        flag = ''
        if len(t) > 18:
            flag = '  <-- OVER 18'
        elif cn > 18:
            flag = '  <-- OVER 18 cn'
        print(f'{mm.group(1):12s} len={len(t):3d} cn={cn:2d}  {t}{flag}')
