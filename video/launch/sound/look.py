"""A picture of the sound, and its balance: python sound/look.py"""
import subprocess
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import stft
for name in ('sound', 'music', 'effects'):
    try:
        sr, x = wavfile.read(f'build/{name}.wav')
    except FileNotFoundError:
        continue
    x = x.astype(float) / 32768
    m = x.mean(1)
    f, t, S = stft(m, sr, nperseg=4096)
    P = (np.abs(S) ** 2).mean(1)
    print(name, 'crest', round(20 * np.log10(np.abs(x).max() / np.sqrt((x**2).mean())), 1), 'bands', [round(10 * np.log10(P[(f >= a) & (f < b)].sum() + 1e-12), 1) for a, b in ((20, 80), (80, 250), (250, 2000), (2000, 6000), (6000, 11000), (11000, 20000))], 'mono/side', round(10 * np.log10((m**2).mean() / (((x[:, 0] - x[:, 1]) / 2) ** 2).mean()), 1))
    beat = int(sr * 28 / 60)
    r = [round(20 * np.log10(np.sqrt((m[i : i + 2 * beat] ** 2).mean()) + 1e-6)) for i in range(0, len(m) - beat, 2 * beat)]
    print('  every 2 beats', r)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'build/sound.wav', '-lavfi', 'showspectrumpic=s=1900x600:legend=0:scale=log:fscale=log:start=30:stop=18000:drange=80', 'build/sound.png'])
