import json, subprocess, sys, os
out = sys.argv[1]; final = sys.argv[2]
AUD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/public/audio/en/')
d = json.load(open(f'{out}/audio.json'))
ev, marks = d['events'], d['marks']
video = open(f'{out}/video-path.txt').read().strip()
# map node time -> video time using the two black flashes (video light frame after flash)
vs, ve = float(sys.argv[3]), float(sys.argv[4])
a = (ve - vs) / (marks['end'] - marks['start']); b = vs - a * marks['start']
open_ = {}
segs = []
for e in ev:
    name = e['src'].split('/')[-1]
    if e['type'] == 'play':
        open_.setdefault(name, []).append((e['t'], e.get('rate', 1)))
    elif open_.get(name):
        t, r = open_[name].pop(0)
        if e['t'] - t > 0.4 and os.path.exists(AUD + name):
            segs.append((a * t + b, a * e['t'] + b, name, r))
segs.sort()
# Drop exact duplicates (React plays some lines twice at once, one is stopped at once)
clean = []
for s in segs:
    if clean and clean[-1][2] == s[2] and abs(clean[-1][0] - s[0]) < 0.3:
        if s[1] > clean[-1][1]: clean[-1] = s
        continue
    clean.append(s)
clean = [((vs + 0.05, en + vs + 0.05 - st, n, r) if st < vs + 0.05 else (st, en, n, r)) for st, en, n, r in clean]
for s in clean: print(f'{s[0]:6.1f}-{s[1]:6.1f} {s[2]} x{s[3]}')
inputs, filt = [], []
for i, (st, en, name, r) in enumerate(clean):
    inputs += ['-i', AUD + name]
    tempo = f'atempo={r},' if abs(r - 1) > 0.01 else ''
    dur = en - st
    filt.append(f'[{i+1}:a]{tempo}atrim=0:{dur:.3f},afade=t=out:st={max(0,dur-0.15):.3f}:d=0.15,adelay={int(st*1000)}:all=1[a{i}]')
mix = ''.join(f'[a{i}]' for i in range(len(clean))) + f'amix=inputs={len(clean)}:normalize=0:dropout_transition=0,aresample=48000,apad[aout]'
cmd = ['ffmpeg', '-v', 'error', '-y', '-i', video] + inputs + ['-filter_complex', ';'.join(filt + [mix]),
       '-map', '0:v', '-map', '[aout]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30',
       '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', sys.argv[4], final]
subprocess.run(cmd, check=True)
