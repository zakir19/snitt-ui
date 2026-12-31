"""
The sound of the film, worked out from nothing: no samples, so nothing to license.

    python sound/score.py        reads build/cues.json, writes build/sound.wav

The music is wood, a round bass and a dry kit, at 128.57 beats a minute, so that a beat is
28 frames. Every sound effect sits on the moment the picture says, by its loudest point.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt, sosfiltfilt

HERE = Path(__file__).resolve().parent.parent
SR = 48000
BEAT = 28 / 60
data = json.loads((HERE / 'build/cues.json').read_text())
LENGTH = data['length']
N = int(LENGTH * SR) + SR // 2
rng = np.random.default_rng(11)


def secs(n):
    return np.arange(int(n * SR)) / SR


def band(x, low, high, order=2):
    if low and high:
        sos = butter(order, [low, min(high, SR * 0.49)], 'bandpass', fs=SR, output='sos')
    elif low:
        sos = butter(order, low, 'highpass', fs=SR, output='sos')
    else:
        sos = butter(order, min(high, SR * 0.49), 'lowpass', fs=SR, output='sos')
    return sosfilt(sos, x, axis=0)


def noise(n):
    return rng.standard_normal(int(n))


def db(x):
    return 10 ** (x / 20)


class Bus:
    def __init__(self):
        self.x = np.zeros((N, 2))

    def add(self, sound, t, gain=0.0, pan=0.0):
        start = int(round(t * SR))
        if sound.ndim == 1:
            angle = (np.clip(pan, -1, 1) + 1) * np.pi / 4
            sound = np.stack([sound * np.cos(angle), sound * np.sin(angle)], 1) * 1.2
        if start < 0:
            sound = sound[-start:]
            start = 0
        end = min(N, start + len(sound))
        if end > start:
            self.x[start:end] += sound[: end - start] * db(gain)


def modes(f, table, length, soft=0.0008):
    """Something that is struck: a few tones that each die away at their own speed."""
    t = secs(length)
    out = np.zeros_like(t)
    for ratio, level, decay in table:
        if f * ratio < SR * 0.45:
            out += level * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / decay)
    return out * (1 - np.exp(-t / soft))


# --- instruments ------------------------------------------------------------------------------
def marimba(f, hard=1.0):
    low = np.clip(440 / f, 0.5, 2.2)
    body = modes(f, [(1, 1, 0.24 * low), (3.98, 0.22 * hard, 0.07 * low), (9.4, 0.10 * hard, 0.028), (1.003, 0.35, 0.33 * low)], 1.1)
    t = secs(0.02)
    tap = band(noise(len(t)), 900, 4200) * np.exp(-t / 0.003) * 0.22 * hard
    body[: len(tap)] += tap
    return body * 0.5


def bass(f, length):
    t = secs(length + 0.06)
    phase = 2 * np.pi * f * t
    saw = sum(np.sin(phase * k) / k for k in range(1, 14))
    bright = 0.18 + 0.82 * np.exp(-t / 0.09)
    dark = band(saw, None, 210)
    body = np.sin(phase) * 0.95 + dark * 0.5 + band(saw, 180, 1100) * bright * 0.34
    gate = np.minimum(1, t / 0.004) * np.clip((length + 0.05 - t) / 0.05, 0, 1)
    return np.tanh(body * 1.15) * gate * 0.62


def stab(notes, length=0.2, bright=2600):
    t = secs(length + 0.35)
    left, right = np.zeros_like(t), np.zeros_like(t)
    for index, f in enumerate(notes):
        for cents in (-9, 7):
            g = f * 2 ** (cents / 1200)
            phase = 2 * np.pi * g * t + index * 1.7 + cents
            wave = sum(np.sin(phase * k) / k for k in range(1, 12))
            if cents < 0:
                left += wave
            else:
                right += wave
    env = np.minimum(1, t / 0.003) * np.exp(-t / length)
    out = np.stack([left, right], 1) * env[:, None] / len(notes)
    shut = np.exp(-t / 0.10)[:, None]
    return band(out, 180, bright) * shut * 0.55 + band(out, 180, 900) * 0.5


def pad(notes, length, bright=1500):
    t = secs(length + 1.2)
    out = np.zeros((len(t), 2))
    for index, f in enumerate(notes):
        for voice in range(5):
            g = f * 2 ** ((voice - 2) * 5.5 / 1200) * (1 + 0.0012 * np.sin(2 * np.pi * (0.13 + voice * 0.05) * t + voice))
            phase = 2 * np.pi * np.cumsum(g) / SR + rng.random() * 6.28
            wave = np.sin(phase) + 0.5 * np.sin(2 * phase) + 0.33 * np.sin(3 * phase) + 0.2 * np.sin(4 * phase) + 0.12 * np.sin(5 * phase)
            side = (voice - 2) / 2.4
            out[:, 0] += wave * (1 - side) / 2
            out[:, 1] += wave * (1 + side) / 2
    env = np.minimum(1, t / 0.35) * np.clip((length + 1.1 - t) / 1.1, 0, 1)
    return band(out, 140, bright) * env[:, None] / (len(notes) * 4)


def kick():
    t = secs(0.36)
    pitch = 47 + 118 * np.exp(-t / 0.022) + 260 * np.exp(-t / 0.0035)
    body = np.sin(2 * np.pi * np.cumsum(pitch) / SR) * np.exp(-t / 0.13)
    click = band(noise(len(t)), 1800, 7000) * np.exp(-t / 0.0022) * 0.14
    return np.tanh((body + click) * 1.7) * 0.8 * np.clip((0.36 - t) / 0.04, 0, 1)


def clap():
    t = secs(0.3)
    env = sum(np.where(t >= d, np.exp(-(t - d) / 0.007), 0) for d in (0, 0.011, 0.021)) * 0.55 + np.where(t >= 0.03, np.exp(-(t - 0.03) / 0.062), 0)
    left, right = (band(noise(len(t)), 900, 5200) for _ in range(2))
    return np.stack([left, right], 1) * env[:, None] * 0.34


def hat(decay, level=1.0):
    t = secs(decay * 6)
    metal = sum(np.sign(np.sin(2 * np.pi * f * t + f)) for f in (3140, 4210, 5427, 6340, 8160, 9120)) / 6
    return band(metal * 0.5 + noise(len(t)) * 0.55, 7600, 15500) * np.exp(-t / decay) * 0.34 * level


def shaker(level=1.0):
    t = secs(0.085)
    return band(noise(len(t)), 5200, 11500) * np.sin(np.pi * np.clip(t / 0.08, 0, 1)) ** 1.6 * 0.18 * level


KICK, CLAP = kick(), clap()

# --- effects ----------------------------------------------------------------------------------
def knock(p=1.0):
    return modes(410 * p, [(1, 1, 0.045), (2.42, 0.55, 0.026), (4.1, 0.28, 0.014), (6.6, 0.12, 0.008)], 0.3) * 0.75


def thud(p=1.0):
    t = secs(0.4)
    f = (62 + 70 * np.exp(-t / 0.02)) * p
    return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.11) * 1.4) * 0.75 + band(noise(len(t)), 150, 900) * np.exp(-t / 0.018) * 0.4


def blade(p, ring, before):
    """A knife: it slides, then it meets the board."""
    t = secs(before + 0.45)
    s = t - before
    slide = band(noise(len(t)), 3200, 11500) * np.where(s < 0, np.clip(t / before, 0, 1) ** 2.2, np.exp(-np.maximum(s, 0) / 0.012)) * 0.36
    metal = sum(a * np.sin(2 * np.pi * f * p * t + f) * np.exp(-np.maximum(s, 0) / (ring * d)) for f, a, d in ((3170, 0.5, 1), (4690, 0.42, 0.8), (6280, 0.3, 0.6), (8350, 0.2, 0.45)))
    metal *= np.where(s < 0, np.clip(t / before, 0, 1) ** 3, 1) * 0.085
    out = slide + metal
    board = knock(0.62 * p) * 0.95
    start = int(before * SR)
    out[start : start + len(board)] += board[: len(out) - start]
    return out


def whoosh(length, p=1.0):
    n = int(length * SR)
    t = np.linspace(0, 1, n)
    env = np.where(t < 0.55, (t / 0.55) ** 2.4, ((1 - t) / 0.45) ** 1.7)
    out = np.zeros((n, 2))
    for side in range(2):
        source = noise(n)
        # The colour moves up towards the loudest point and down again.
        parts = [band(source, low * p, high * p) for low, high in ((220, 700), (600, 1700), (1500, 4200), (3600, 9000))]
        centre = 3.4 * np.exp(-(((t - 0.55) / 0.3) ** 2)) - 0.4
        mix = sum(part * np.exp(-((centre - index) ** 2) / 0.9) * (0.9**index) for index, part in enumerate(parts))
        out[:, side] = mix * env
    swing = np.stack([1.15 - 0.5 * t, 0.65 + 0.5 * t], 1)
    return out * swing * 0.8


def riser(length):
    n = int(length * SR)
    t = np.linspace(0, 1, n)
    air = band(noise(n), 2400, 12000) * t**2.6 * 0.3
    tone = np.sin(2 * np.pi * np.cumsum(220 * 2 ** (t * 2.0)) / SR) * t**2 * 0.10 + np.sin(2 * np.pi * np.cumsum(331 * 2 ** (t * 2.0)) / SR) * t**2 * 0.07
    return (air + tone) * np.clip((1 - t) / 0.012, 0, 1)


def effect(name, pitch, long):
    """The sound, and how far into it its loudest point is, in seconds."""
    p = pitch
    if name == 'cut':
        return blade(p, 0.05, 0.05), 0.05
    if name == 'bigcut':
        out = blade(p * 0.94, 0.16, 0.085)
        low = thud(0.8) * 0.8
        start = int(0.085 * SR)
        out[start : start + len(low)] += low[: len(out) - start]
        return out * 1.1, 0.085
    if name == 'knock':
        return knock(p), 0.001
    if name == 'shut':
        a, b = knock(0.72 * p), knock(0.9 * p) * 0.7
        out = np.zeros(len(a) + 700)
        out[: len(a)] += a
        out[620 : 620 + len(b)] += b
        return out, 0.002
    if name == 'thud':
        return thud(p), 0.004
    if name == 'click':
        t = secs(0.06)
        return band(noise(len(t)), 1500, 6500) * np.exp(-t / 0.0028) * 0.5 + modes(1750, [(1, 0.4, 0.007), (2.3, 0.25, 0.004)], 0.06), 0.001
    if name == 'release':
        t = secs(0.05)
        return band(noise(len(t)), 2600, 9000) * np.exp(-t / 0.002) * 0.42 + modes(2500, [(1, 0.26, 0.005)], 0.05), 0.001
    if name == 'key':
        t = secs(0.09)
        return modes(300 * p, [(1, 0.55, 0.013), (2.7, 0.25, 0.008)], 0.09) + band(noise(len(t)), 1600, 5200) * np.exp(-t / 0.0045) * 0.32, 0.001
    if name == 'tick':
        return modes(1180 * p, [(1, 0.55, 0.028), (2.76, 0.2, 0.012)], 0.2), 0.001
    if name == 'pop':
        t = secs(0.14)
        f = (240 + 420 * (1 - np.exp(-t / 0.018))) * p
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.002) * np.exp(-t / 0.032) * 0.8, 0.006
    if name == 'slide':
        return whoosh(0.2, 1.3 * p) * 0.8, 0.11
    if name == 'whoosh':
        return whoosh(long or 0.6, p), (long or 0.6) * 0.55
    if name == 'flip':
        t = secs(0.13)
        flutter = 0.5 + 0.5 * np.sin(2 * np.pi * 62 * t)
        return band(noise(len(t)), 900 * p, 5200 * p) * np.sin(np.pi * t / 0.13) ** 1.3 * flutter * 0.55, 0.06
    if name == 'send':
        t = secs(0.26)
        f = 420 * 2 ** (np.clip(t / 0.16, 0, 1) * 1.3)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.01) * np.exp(-t / 0.075) * 0.5 + band(noise(len(t)), 1500, 7000) * np.sin(np.pi * t / 0.26) ** 2 * 0.12, 0.03
    if name == 'chime':
        a = modes(1318.5 * p, [(1, 0.5, 0.22), (2.76, 0.16, 0.09), (5.4, 0.06, 0.04)], 0.9)
        b = modes(1760 * p, [(1, 0.5, 0.36), (2.76, 0.14, 0.12), (5.4, 0.05, 0.05)], 0.9)
        out = np.zeros(int(1.05 * SR))
        out[: len(a)] += a
        out[int(0.075 * SR) : int(0.075 * SR) + len(b)] += b
        return out * 0.6, 0.002
    if name == 'rise':
        return riser(long or 1.0), long or 1.0
    if name == 'drop':
        t = secs(1.5)
        f = 41.2 + 60 * np.exp(-t / 0.05)
        return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.42) * 1.5) * 0.8, 0.01
    raise ValueError(name)


# --- the music ----------------------------------------------------------------------------------
def hz(name):
    steps = {'C': -9, 'C#': -8, 'D': -7, 'D#': -6, 'E': -5, 'F': -4, 'F#': -3, 'G': -2, 'G#': -1, 'A': 0, 'A#': 1, 'B': 2}
    return 440 * 2 ** ((steps[name[:-1]] + (int(name[-1]) - 4) * 12) / 12)


# Two bars on each: bright, a little wistful, home again.
CHORDS = [
    ('A1', ['A3', 'C#4', 'E4', 'G#4'], ['E5', 'C#5', 'A4', 'B4', 'C#5', 'E5']),
    ('F#1', ['F#3', 'A3', 'C#4', 'E4'], ['C#5', 'A4', 'F#4', 'A4', 'B4', 'C#5']),
    ('D2', ['D3', 'F#3', 'A3', 'C#4'], ['A4', 'F#4', 'E4', 'F#4', 'A4', 'B4']),
    ('E2', ['E3', 'A3', 'B3', 'D4'], ['B4', 'A4', 'E4', 'B4', 'C#5', 'E5']),
]
HITS = [0, 0.75, 1.5, 2, 2.75, 3.5]
drums, low, wood, chords, air = Bus(), Bus(), Bus(), Bus(), Bus()
kicks = []


def chord_at(beat):
    # The drop is on beat 27, so the chords are counted from there.
    return CHORDS[int(np.floor((beat - 27) / 4)) % 4]


def swing(beat):
    """Every second sixteenth comes a little late."""
    sixteenth = round((beat % 0.5) * 4) % 2
    return beat + (0.022 if sixteenth else 0)


def play_kick(beat, gain=0.0):
    kicks.append((beat * BEAT, db(gain)))
    drums.add(KICK, beat * BEAT, -1.5 + gain)


def groove(start, stop, hats=True, claps=True, shake=True, bassline=True, tune=0.0, stabs=0.0, kick_gain=0.0, octave=1.0):
    beat = np.ceil(start * 4 - 1e-6) / 4
    while beat < stop - 1e-6:
        place = (beat - 27) % 4
        t = swing(beat) * BEAT
        if abs(beat % 1) < 1e-6 and kick_gain > -40:
            play_kick(beat, kick_gain)
        if claps and abs((beat - 27) % 2 - 1) < 1e-6:
            drums.add(CLAP, t, -5.5)
        if hats and abs(beat % 1 - 0.5) < 1e-6:
            drums.add(hat(0.05), t, -9, 0.15)
        if shake:
            drums.add(shaker(1.0 if abs(beat % 0.5) < 1e-6 else 0.62), t, -9 + rng.random(), -0.35)
        root, notes, _ = chord_at(beat)
        if bassline:
            for at, length, up in ((0, 0.42, 1), (0.75, 0.2, 1), (1.5, 0.3, 1), (2.25, 0.18, 2), (2.75, 0.2, 1), (3.5, 0.32, 1.5)):
                if abs(place - at) < 1e-6:
                    f = hz(root) * up
                    low.add(bass(f if f > 40 else f * 2, length * BEAT * 1.6), t, -4.5)
        if stabs > -40 and stabs is not None:
            for at in (0.5, 1.75, 3.25):
                if abs(place - at) < 1e-6:
                    chords.add(stab([hz(n) for n in notes[1:]] + [hz(notes[0]) * 2]), t, -9 + stabs)
        beat += 0.25
    if tune > -40:
        bar = np.floor((start - 27) / 4) * 4 + 27
        while bar < stop:
            _, _, line = chord_at(bar + 0.01)
            turn_ = int((bar - 27) / 4) % 2
            for index, (hit, note) in enumerate(zip(HITS, line)):
                beat = bar + hit
                if start - 1e-6 <= beat < stop - 1e-6:
                    f = hz(note) * octave * (2 if turn_ and index == 5 else 1)
                    wood.add(marimba(f, 0.8 + 0.4 * rng.random()), swing(beat) * BEAT, -5 + tune + rng.random(), [-0.3, 0.25, -0.1, 0.35, -0.25, 0.1][index])
            bar += 4


def pads(start, stop, gain, bright=1500):
    beat = start
    while beat < stop - 1e-6:
        edge = min(stop, 27 + (np.floor((beat - 27) / 4) + 1) * 4)
        _, notes, _ = chord_at(beat + 0.01)
        air.add(pad([hz(n) for n in notes], (edge - beat) * BEAT, bright), beat * BEAT, gain)
        beat = edge


OFF = -99
# One block: hardly anything. With every cut something joins.
pads(0, 22, -12, 900)
groove(0, 5, hats=False, claps=False, shake=False, bassline=False, tune=-7, stabs=OFF, kick_gain=OFF)
groove(5, 9, hats=False, claps=False, shake=False, bassline=False, tune=-5, stabs=OFF, kick_gain=-3)
groove(9, 13, hats=False, claps=False, bassline=True, tune=-4, stabs=OFF, kick_gain=-2)
groove(13, 19, hats=True, claps=True, tune=-3, stabs=OFF, kick_gain=-1)
groove(19, 21.75, hats=True, claps=True, tune=-2, stabs=-3, kick_gain=0)
for n in range(8):
    drums.add(CLAP, (20.75 + n * 0.125) * BEAT, -15 + n * 1.1)
# Introducing: the floor goes away, and just before the cut there is nothing at all.
pads(22, 26.2, -5, 1300)
for n, note in enumerate(['A4', 'C#5', 'E5', 'G#5', 'B5']):
    wood.add(marimba(hz(note), 0.7), (25.2 + n * 0.125) * BEAT, -11 + n, -0.4 + n * 0.2)
# The cut.
groove(27, 30, tune=1, stabs=0)
groove(30, 33.5, tune=OFF, stabs=OFF, hats=True, claps=False)
for n in range(16):
    drums.add(CLAP, (30 + n * 0.25) * BEAT, -17 + n * 0.55)
groove(34, 36, hats=False, claps=False, shake=True, tune=OFF, stabs=OFF, kick_gain=-1)
groove(36, 38, hats=True, claps=True, shake=True, tune=OFF, stabs=-2, kick_gain=-1)
groove(38, 49.75, tune=0, stabs=-1)
pads(27, 50, -14, 1800)
# Someone is typing.
pads(50.4, 57, -9, 1000)
groove(54, 57, hats=False, claps=False, shake=True, bassline=False, tune=-4, stabs=OFF, kick_gain=-3)
groove(57, 61.75, hats=True, claps=False, tune=-2, stabs=-5, kick_gain=-1)
for n in range(6):
    drums.add(CLAP, (61 + n * 0.125) * BEAT, -14 + n * 1.2)
# Everything there is.
groove(62, 67.75, tune=1.5, stabs=1, octave=2)
groove(62, 67.75, hats=False, claps=False, shake=False, bassline=False, tune=0, stabs=OFF, kick_gain=OFF)
pads(62, 67.75, -9, 2600)
pads(68.2, 77, -9, 1100)
# Copy, change, ship: three steps, and the bass goes with them.
for step, note in ((70.5, 'A1'), (72, 'B1'), (73.5, 'C#2')):
    play_kick(step, 1)
    low.add(bass(hz(note), 0.36), step * BEAT, -3)
    chords.add(stab([hz(note) * k for k in (4, 6, 8)], 0.24), step * BEAT, -6)
    for k in (0.5, 0.75, 1.0):
        drums.add(shaker(1), swing(step + k) * BEAT, -9, -0.3)
# The last cut, and home.
for step in range(77, 81):
    play_kick(step, -1 - (step - 77) * 1.2)
    drums.add(hat(0.05), (step + 0.5) * BEAT, -11 - (step - 77), 0.15)
low.add(bass(hz('A1'), 1.5), 77 * BEAT, -3)
chords.add(stab([hz(n) for n in ('A3', 'C#4', 'E4', 'G#4', 'B4')], 0.55, 3400), 77 * BEAT, -3)
air.add(pad([hz(n) for n in ('A3', 'C#4', 'E4', 'G#4', 'B4')], 2.6, 1700), 77 * BEAT, -7)
for n, (hit, note) in enumerate(((0.5, 'E5'), (1.25, 'C#5'), (2, 'A4'), (2.5, 'B4'), (3.25, 'C#5'), (4, 'E5'), (4.75, 'A5'), (5.5, 'E6'))):
    wood.add(marimba(hz(note), 0.9), swing(77 + hit) * BEAT, -3 - n * 0.9, 0.3 if n % 2 else -0.3)

# --- the room ---------------------------------------------------------------------------------
def room(length, dark):
    t = secs(length)
    out = np.zeros((len(t), 2))
    for side in range(2):
        x = noise(len(t))
        out[:, side] = band(x, 250, 1400) * np.exp(-t / (length * 0.24)) + band(x, 1400, dark) * np.exp(-t / (length * 0.15)) * 0.8
        for _ in range(9):
            out[int(rng.uniform(0.006, 0.05) * SR), side] += rng.uniform(-1, 1) * 9
    return out / np.sqrt((out**2).sum(0)) * 0.8


def wet(x, ir):
    return np.stack([fftconvolve(x[:, side], ir[:, side])[: len(x)] for side in range(2)], 1)


HALL, SMALL = room(2.6, 6500), room(0.7, 9000)

# Everything steps back for the kick.
duck = np.ones(N)
shape = secs(0.3)
dip = 1 - np.exp(-shape / 0.085) * (1 - np.exp(-shape / 0.004))
for t, level in kicks:
    start = int(t * SR)
    end = min(N, start + len(dip))
    duck[start:end] = np.minimum(duck[start:end], 1 - (1 - dip[: end - start]) * 0.8 * min(1, level))
duck = duck[:, None]

music = drums.x * 0.95 + low.x * (0.25 + 0.75 * duck) + (wood.x * 1.05 + chords.x) * (0.45 + 0.55 * duck) + air.x * duck
music += wet(wood.x * 0.5 + chords.x * 0.45 + air.x * 0.3, HALL) * (0.35 + 0.65 * duck) * 0.55 + wet(drums.x, SMALL) * 0.09


def silence(x, start, stop, fade=0.02):
    """Nothing at all, for as long as the picture holds its breath."""
    a, b = int(start * SR), int(stop * SR)
    f = int(fade * SR)
    x[a - f : a] *= np.linspace(1, 0, f)[:, None]
    x[a:b] = 0
    return x


music = silence(music, 26.55 * BEAT, 27 * BEAT - 0.002, 0.12)
music = silence(music, 33.62 * BEAT, 34 * BEAT - 0.002, 0.03)
music = silence(music, 49.8 * BEAT, 50.35 * BEAT, 0.03)
music = silence(music, 67.86 * BEAT, 68.1 * BEAT, 0.05)
music = silence(music, 76.4 * BEAT, 77 * BEAT - 0.002, 0.25)

effects = Bus()
for cue in data['cues']:
    sound, peak = effect(cue['sound'], cue.get('pitch', 1.0), cue.get('long'))
    effects.add(sound, cue['t'] - peak, cue.get('gain', 0.0) - 1.5, cue.get('pan', 0.0))
fx = effects.x + wet(effects.x, SMALL) * 0.16 + wet(effects.x, HALL) * 0.07

# --- out ----------------------------------------------------------------------------------------
def tilt(x, points):
    """More or less of some heights, in decibels at each frequency."""
    X = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    level = np.interp(np.log2(np.maximum(f, 10)), np.log2([p for p, _ in points]), [g for _, g in points])
    return np.fft.irfft(X * db(level)[:, None], len(x), axis=0)


# The kit and the wood are dry and near, so the middle has to be bright enough to hear every cut.
music = tilt(music, [(20, -3), (70, -2.5), (160, -1), (700, 0), (2200, 4.5), (5000, 6), (9000, 5), (15000, 4)])
fx = tilt(fx, [(20, -3), (90, -1), (400, 0), (2500, 2), (12000, 2)])
# The first words come before the kit, and still have to be heard.
rise_ = np.interp(np.arange(N) / SR, [0, 4 * BEAT, 6 * BEAT], [db(4.5), db(4), 1])[:, None]
music *= rise_
whole = music * db(-1.6) + fx * db(3.4)
whole = band(whole, 28, None)
mono = whole.mean(1, keepdims=True)
side = whole - mono
whole = mono + band(side, 140, None)  # The deep end stays in the middle.
end = int(LENGTH * SR)
whole = whole[:end]
fade = int(0.9 * SR)
whole[-fade:] *= (np.cos(np.linspace(0, np.pi, fade)) * 0.5 + 0.5)[:, None]


def loudness(x):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128=peak=true', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    tail = out[out.rfind('Summary') :]
    return float(tail.split('I:')[1].split()[0]), float(tail.split('Peak:')[1].split()[0])


def limit(x, top):
    """Looks two milliseconds ahead and turns down what would be too loud."""
    level = np.abs(x).max(1)
    need = np.minimum(1, top / np.maximum(level, 1e-9))
    ahead = int(0.002 * SR)
    from scipy.ndimage import minimum_filter1d, uniform_filter1d

    need = minimum_filter1d(need, ahead * 2 + 1)
    # Let go slowly.
    back = np.exp(-1 / (0.06 * SR))
    slow = 1 - lfilter([1 - back], [1, -back], (1 - need)[::1])
    return x * np.minimum(uniform_filter1d(need, ahead), np.minimum(1, slow + 0.0))[:, None]


top = db(-1.6)
for _ in range(4):
    level, peak = loudness(whole)
    whole = limit(np.tanh(whole * db(-14 - level) * 0.9) / 0.9, top)
level, peak = loudness(whole)
print(f'{level:.1f} LUFS, peak {peak:.1f} dB, {len(whole) / SR:.2f} s, {len(data["cues"])} sounds on the picture')
from scipy.io import wavfile

wavfile.write(HERE / 'build/sound.wav', SR, (np.clip(whole, -1, 1) * 32767 * 1.0).astype(np.int16))
if '--stems' in sys.argv:
    for name, part in (('music', music), ('effects', fx)):
        wavfile.write(HERE / f'build/{name}.wav', SR, (np.clip(part[:end] * 0.5, -1, 1) * 32767).astype(np.int16))
