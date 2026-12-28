# Draws hero.jpg (vineyard hills at dusk) and the icons. Run: python tools/art.py
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng = np.random.default_rng(7)
W, H = 1600, 1200
def mix(a, b, t): return np.array(a) + (np.array(b) - np.array(a)) * t[..., None]
y, x = np.mgrid[0:H, 0:W].astype(float)
t = np.clip(y / (H * .5), 0, 1)
sky = mix((46, 14, 38), (214, 92, 84), t ** 1.3)
sun = np.exp(-(((x - 1080) / 420) ** 2 + ((y - 470) / 230) ** 2))
img = sky + sun[..., None] * np.array((60, 96, 58))
def ridge(base, amp, seed):
    r = np.random.default_rng(seed); xs = np.arange(W); v = np.zeros(W)
    for k in (1, 2, 3, 5): v += np.sin(xs / W * 2 * np.pi * k * .7 + r.uniform(0, 6.3)) * amp / k
    return base + v
for base, amp, col, s in ((470, 34, (150, 58, 82), 3), (530, 38, (112, 36, 64), 11), (600, 34, (78, 22, 46), 5)):
    m = np.clip(y - ridge(base, amp, s)[None, :], 0, 1)[..., None]
    fade = np.clip((y - base) / 260, 0, 1)[..., None]
    img = img * (1 - m) + (np.array(col) * (1 - .25 * fade) + sun[..., None] * 34) * m
# Foreground: vine rows running to a vanishing point.
hz = 655 + 16 * np.sin(x / W * 3.4 + .6)
d = np.clip((y - hz) / (H - hz), 1e-4, 1); m = np.clip(y - hz, 0, 1)[..., None]
u = (x - 900) / (d * 1.0 + .045) / 150
row = np.abs((u % 1) - .5) * 2
leaf = rng.normal(0, 1, (H // 5, W // 5)); leaf = np.asarray(Image.fromarray(leaf.astype('f')).resize((W, H), Image.BICUBIC))
fine = rng.normal(0, 1, (H, W))
edge = np.clip((row - .42 + leaf * .09) * 6, 0, 1)
vine = np.array((120, 26, 48)) + (leaf * 16 + fine * 7)[..., None] * np.array((1.3, .55, .6)) + np.clip((row - .8) * 5, 0, 1)[..., None] * np.array((78, 44, 30))
soil = np.array((66, 26, 30)) + (fine * 4)[..., None]
g = soil * (1 - edge[..., None]) + vine * edge[..., None]
g = g * (1 - .35 * d[..., None]) + sun[..., None] * 60
haze = np.exp(-d * 9)[..., None]; g = g * (1 - .55 * haze) + np.array((120, 44, 62)) * .55 * haze
img = img * (1 - m) + g * m
Image.fromarray(np.clip(img, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)).save('hero.jpg', quality=82, optimize=True)

S = 1024
yy = np.linspace(0, 1, S)[:, None, None]; bg = np.array((150, 28, 62)) * (1 - yy) + np.array((74, 10, 32)) * yy
ic = Image.fromarray(np.broadcast_to(bg, (S, S, 3)).astype('uint8').copy()); dr = ImageDraw.Draw(ic)
white, wine = (255, 246, 243), (226, 74, 106)
def bowl(k): # a tulip bowl, scaled about its center
    pts = []
    for a in np.linspace(0, 1, 60):
        w = 192 - 44 * ((.4 - a) / .4) ** 2 if a < .4 else 192 * (1 - ((a - .4) / .6) ** 2.2) ** .6
        pts.append((w * k, 190 + a * 400 * (1 if k == 1 else .955)))
    return [(512 - w, y) for w, y in pts] + [(512 + w, y) for w, y in reversed(pts)]
dr.polygon(bowl(1), fill=white); dr.rounded_rectangle((494, 570, 530, 800), 12, fill=white); dr.rounded_rectangle((372, 786, 652, 826), 20, fill=white)
inner = Image.new('L', (S, S)); ImageDraw.Draw(inner).polygon(bowl(.87), fill=255); arr = np.array(inner); arr[:372] = 0
ic.paste(wine, mask=Image.fromarray(arr)); top = np.array(inner); top[372:] = 0; top[:190] = 0; ic.paste((116, 20, 48), mask=Image.fromarray(top))
for n in (512, 180): ic.resize((n, n), Image.LANCZOS).save(f'icon-{n}.png', optimize=True)
