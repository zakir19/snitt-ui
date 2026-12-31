#!/usr/bin/env python
"""
Paints the pictures behind the parts on the home page. All of them are worked out
from noise, so there is nobody to ask for permission.

    python tools/build-skies.py

fells: ridges in the haze at dusk, for the large window. clouds: the sky after sunset.
glow: pink light through cloth. sky: from night to day. Needs numpy and Pillow.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

TARGET = Path(__file__).resolve().parent.parent / "apps/docs/app/home/pictures"
TARGET.mkdir(exist_ok=True)


def noise(width, height, cells_x, cells_y, seed):
    """Smooth random values between 0 and 1, `cells` of them across."""
    grid = np.random.default_rng(seed).random((cells_y + 3, cells_x + 3))
    x, y = np.linspace(0, cells_x, width), np.linspace(0, cells_y, height)
    ix, iy = x.astype(int), y.astype(int)
    fx, fy = x - ix, y - iy
    fx, fy = fx * fx * fx * (fx * (fx * 6 - 15) + 10), fy * fy * fy * (fy * (fy * 6 - 15) + 10)
    top = grid[np.ix_(iy, ix)] * (1 - fx) + grid[np.ix_(iy, ix + 1)] * fx
    low = grid[np.ix_(iy + 1, ix)] * (1 - fx) + grid[np.ix_(iy + 1, ix + 1)] * fx
    return top * (1 - fy)[:, None] + low * fy[:, None]


def layers(width, height, cells_x, cells_y, seed, octaves=6, fall=0.52):
    total, strength, value = 0.0, 1.0, np.zeros((height, width))
    for octave in range(octaves):
        value += strength * noise(width, height, cells_x * 2**octave, cells_y * 2**octave, seed + octave)
        total += strength
        strength *= fall
    return value / total


def colour(text):
    return np.array([int(text[i : i + 2], 16) for i in (1, 3, 5)], float) / 255


def ramp(t, *stops):
    places = [place for place, _ in stops]
    colours = np.array([colour(text) for _, text in stops])
    return np.stack([np.interp(t, places, colours[:, channel]) for channel in range(3)], -1)


def smooth(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def save(name, picture, grain=0.007, quality=66, size=None):
    # A little grain keeps the soft parts from showing steps. More of it costs more than the picture.
    rng = np.random.default_rng(5)
    picture = picture + rng.normal(0, grain, picture.shape[:2])[..., None]
    image = Image.fromarray((np.clip(picture, 0, 1) * 255).astype(np.uint8))
    if size:
        image = image.resize(size, Image.LANCZOS)
    path = TARGET / f"{name}.webp"
    image.save(path, quality=quality, method=6)
    print(f"{path.name}: {image.width}x{image.height}, {path.stat().st_size / 1024:.0f} kB")


def fells():
    width, height = 1600, 1000
    x, y = np.meshgrid(np.linspace(0, 1, width), np.linspace(0, 1, height))
    # The light is low and to the right.
    picture = ramp(y * 0.8 + x * 0.32, (0, "#26404f"), (0.3, "#4c6672"), (0.52, "#8d8c8d"), (0.72, "#c9a08c"), (0.95, "#efb394"), (1.12, "#f6c6a4"))
    veil = layers(width, height, 3, 9, 11)
    picture += (veil - 0.5)[..., None] * np.array([0.16, 0.1, 0.09]) * smooth(0.05, 0.5, y)[..., None]
    haze = colour("#e7ac90")
    for index, (base, tall, cells, dark) in enumerate([(0.56, 0.2, 3, "#8e8685"), (0.66, 0.19, 4, "#77706f"), (0.77, 0.17, 5, "#5b5a5e"), (0.89, 0.15, 6, "#3d444c"), (0.99, 0.12, 8, "#242e38")]):
        ridge = base - tall * (layers(width, 1, cells, 1, 40 + index * 9, octaves=7, fall=0.5)[0] - 0.42) * 1.9
        depth = y - ridge[None, :]
        inside = smooth(-0.0012, 0.0012, depth)
        # Haze lies in the valleys: a ridge is dark at its edge and pale at its foot.
        foot = smooth(0, 0.24, depth) * (0.86 - index * 0.1)
        light = layers(width, height, 14, 10, 90 + index, octaves=5)[..., None]
        stone = colour(dark) * (0.88 + light * 0.24) * (1 - foot[..., None]) + (haze * (0.8 + x[..., None] * 0.22)) * foot[..., None]
        near = min(1, 0.34 + index * 0.17)
        stone = stone * near + picture * (1 - near)
        picture = picture * (1 - inside[..., None]) + stone * inside[..., None]
    save("fells", picture)
    # The part a phone shows. It is the first large thing there, so it has to be small.
    save("fells-tall", picture[:, 640:1240], grain=0, quality=52, size=(480, 800))


def clouds():
    width, height = 1000, 700
    x, y = np.meshgrid(np.linspace(0, 1, width), np.linspace(0, 1, height))
    bend = layers(width, height, 3, 4, 3)
    rows = np.clip((y * height + (bend - 0.5) * 130).astype(int), 0, height - 1)
    body = layers(width, height, 4, 11, 21, octaves=7, fall=0.56)[rows, (x * (width - 1)).astype(int)]
    dense = smooth(0.4, 0.64, body + (y - 0.42) * 0.36)
    lit = np.clip(body - np.roll(body, 16, axis=0), -0.2, 0.2) * 3.4
    sky = ramp(y, (0, "#3a5063"), (0.28, "#7b7f8b"), (0.5, "#c69a90"), (0.8, "#f0b598"), (1, "#f8d3bb"))
    cloud = ramp(np.clip(0.5 + lit + (y - 0.5) * 0.5, 0, 1), (0, "#6b4c50"), (0.35, "#b0766c"), (0.62, "#eba386"), (0.85, "#ffc9a6"), (1, "#ffe6d0"))
    save("clouds", sky * (1 - dense[..., None]) + cloud * dense[..., None])


def glow():
    width, height = 720, 800
    x, y = np.meshgrid(np.linspace(0, 1, width), np.linspace(0, 1, height))
    bend = layers(width, height, 2, 3, 8, octaves=3)
    beam = np.exp(-(((x - 0.62 + y * 0.34 + (bend - 0.5) * 0.24) / 0.12) ** 2))
    second = np.exp(-(((x - 0.98 + y * 0.42 + (bend - 0.5) * 0.3) / 0.1) ** 2))
    picture = ramp(y + (bend - 0.5) * 0.36 - x * 0.08, (0, "#ff9dbb"), (0.34, "#ffadc4"), (0.66, "#ffd3dc"), (1, "#fafafa"))
    picture = picture + (beam * 0.62 + second * 0.4)[..., None] * (colour("#ffeaea") - picture)
    corner = np.exp(-((x**2 + (y * 1.2) ** 2) / 0.05))
    picture += corner[..., None] * (colour("#ffc09c") - picture) * 0.75
    fade = smooth(0.55, 0.98, y)[..., None]
    save("glow", picture * (1 - fade) + colour("#fafafa") * fade)


def sky():
    width, height = 1000, 760
    x, y = np.meshgrid(np.linspace(0, 1, width), np.linspace(0, 1, height))
    bend = layers(width, height, 2, 2, 31, octaves=3)
    t = y * 0.86 + x * 0.24 + (bend - 0.5) * 0.24
    save("sky", ramp(t, (0, "#010b24"), (0.26, "#022a63"), (0.52, "#0257a8"), (0.76, "#0a93d6"), (0.96, "#5ac6f4"), (1.14, "#a9e3fb")))


fells()
clouds()
glow()
sky()
