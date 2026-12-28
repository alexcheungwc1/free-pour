# Draws the vineyard pictures behind each tab, one view at five times of day. The icons come from a supplied picture. Run: python tools/art.py
import numpy as np
from PIL import Image, ImageFilter
rng = np.random.default_rng(7)
W, H = 1600, 1200
def mix(a, b, t): return np.array(a) + (np.array(b) - np.array(a)) * t[..., None]
y, x = np.mgrid[0:H, 0:W].astype(float)
t = np.clip(y / (H * .5), 0, 1)
def ridge(base, amp, seed):
    r = np.random.default_rng(seed); xs = np.arange(W); v = np.zeros(W)
    for k in (1, 2, 3, 5): v += np.sin(xs / W * 2 * np.pi * k * .7 + r.uniform(0, 6.3)) * amp / k
    return base + v
def draw(name, top, low, light, at, tint, leaves=(96, 106, 58)):
    rng = np.random.default_rng(7); tint = np.array(tint)
    sun = np.exp(-(((x - at[0]) / 420) ** 2 + ((y - at[1]) / 230) ** 2))
    img = mix(top, low, t ** 1.5) + sun[..., None] * np.array(light)
    for base, amp, col, s in ((470, 34, (118, 104, 98), 3), (530, 38, (82, 80, 70), 11), (600, 34, (52, 56, 44), 5)):
        m = np.clip(y - ridge(base, amp, s)[None, :], 0, 1)[..., None]
        fade = np.clip((y - base) / 260, 0, 1)[..., None]
        img = img * (1 - m) + (np.array(col) * tint * (1 - .25 * fade) + sun[..., None] * 34) * m
    # Foreground: vine rows running to a vanishing point.
    hz = 655 + 16 * np.sin(x / W * 3.4 + .6)
    d = np.clip((y - hz) / (H - hz), 1e-4, 1); m = np.clip(y - hz, 0, 1)[..., None]
    u = (x - 900) / (d * 1.0 + .045) / 150
    row = np.abs((u % 1) - .5) * 2
    leaf = rng.normal(0, 1, (H // 5, W // 5)); leaf = np.asarray(Image.fromarray(leaf.astype('f')).resize((W, H), Image.BICUBIC))
    fine = rng.normal(0, 1, (H, W))
    edge = np.clip((row - .42 + leaf * .09) * 6, 0, 1)
    vine = np.array(leaves) + (leaf * 14 + fine * 7)[..., None] * np.array((1.1, 1, .6)) + np.clip((row - .6) * 2, 0, 1)[..., None] * np.array((26, 22, 6))
    soil = np.array((92, 70, 54)) + (fine * 4)[..., None]
    # Far rows are thinner than a pixel, so they blend into one color instead of rippling.
    edge = edge * (near := np.clip((d - .05) / .16, 0, 1)) + .55 * (1 - near)
    g = soil * (1 - edge[..., None]) + vine * edge[..., None]
    g = g * tint * (1 - .35 * d[..., None]) + sun[..., None] * np.array((40, 30, 16))
    haze = np.exp(-d * 9)[..., None]; g = g * (1 - .55 * haze) + np.array((104, 92, 70)) * tint * .55 * haze
    img = img * (1 - m) + g * m
    Image.fromarray(np.clip(img, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)).resize((1200, 900), Image.LANCZOS).save(name, quality=78, optimize=True)
# file, top of the sky, bottom of the sky, light, where the sun is, tint, leaf color
draw('hero.jpg', (44, 52, 66), (206, 150, 112), (44, 48, 26), (1080, 470), (1, 1, 1))
draw('hero-scan.jpg', (104, 124, 134), (214, 204, 186), (34, 28, 16), (480, 440), (1.12, 1.14, 1.12))
draw('hero-taste.jpg', (104, 86, 70), (228, 170, 98), (27, 40, 26), (860, 450), (1.2, 1.04, .78))
draw('hero-pair.jpg', (20, 22, 38), (142, 76, 62), (66, 40, 20), (1180, 500), (.66, .6, .66))
draw('hero-feed.jpg', (88, 110, 128), (208, 196, 172), (30, 30, 20), (640, 440), (1.1, 1.04, .94), (138, 66, 42))
