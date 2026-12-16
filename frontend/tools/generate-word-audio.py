"""Generate missing bundled MP3s from an exported catalogue of glyph/reading pairs.

Usage: python generate-word-audio.py AUDIO_DIRECTORY CATALOGUE_JSON
Uses the existing offline Open JTalk/Mei and lameenc tooling; not an app dependency.
Voice attribution is in src/features/practice/assets/ATTRIBUTION.md.
"""
import json
import pathlib
import sys

import lameenc
import numpy as np
import pyopenjtalk

root = pathlib.Path(sys.argv[1]).resolve(strict=True)
words = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding="utf-8-sig"))
for word in words:
    glyph, reading = word["glyph"], word["reading"]
    if not isinstance(glyph, str) or not glyph or not isinstance(reading, str) or not reading.strip():
        raise ValueError("Each word needs its glyph and Japanese reading.")
    code = "-".join(f"{ord(letter):05x}" for letter in glyph)
    target = root / f"word-{code}.mp3"
    if target.exists():
        continue
    samples, rate = pyopenjtalk.tts(reading)
    peak = np.max(np.abs(samples))
    if not np.isfinite(peak) or peak <= 0:
        raise ValueError("Speech synthesis returned no audible sample.")
    pcm = (samples / peak * 28000).astype("<i2")
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(128)
    encoder.set_in_sample_rate(rate)
    encoder.set_channels(1)
    encoder.set_quality(2)
    target.write_bytes(encoder.encode(pcm.tobytes()) + encoder.flush())
    print(code, round(len(samples) / rate, 2), flush=True)
