"""Speaks the words of content/videos.json and writes video/voice/<id>.m4a. Then run: node video/render.mjs

    python3 video/voice.py <folder with the model> [id ...]

Needs ffmpeg and `pip install kokoro-onnx soundfile`. The folder holds kokoro-v1.0.onnx and voices-v1.0.bin, from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
Every video has the same voice. Keep it that way.
A cue is [second, words on screen] or [second, words on screen, words to say], for names that are read wrongly.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

VOICE, SPEED = 'af_heart', 0.95
LEAD, GAP = 0.25, 0.3  # seconds: before the first word of a cue, and at least this much before the next cue

here = Path(__file__).resolve().parent
model = Path(sys.argv[1])
videos = json.loads((here / '../content/videos.json').read_text())
kokoro = Kokoro(str(model / 'kokoro-v1.0.onnx'), str(model / 'voices-v1.0.bin'))
(here / 'voice').mkdir(exist_ok=True)

for name in sys.argv[2:] or videos:
    cues, length = videos[name]['cues'], videos[name]['length']
    track = None
    for i, (start, *words) in enumerate(cues):
        sound, rate = kokoro.create(words[-1], voice=VOICE, speed=SPEED, lang='en-us')
        if track is None:
            track = np.zeros(length * rate, dtype=np.float32)
        end = cues[i + 1][0] if i + 1 < len(cues) else length
        room = end - start - LEAD - GAP
        took = len(sound) / rate
        print(f'{name} {start:>3}s  {took:.1f} of {room:.1f} s')
        if took > room:
            sys.exit(f'Too long: "{words[-1]}". Use fewer words, or move the next cue.')
        first = int((start + LEAD) * rate)
        track[first:first + len(sound)] += sound
    with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
        sf.write(wav.name, track, rate)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav.name, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
                        '-ar', '48000', '-c:a', 'aac', '-b:a', '128k', str(here / 'voice' / f'{name}.m4a')], check=True)
