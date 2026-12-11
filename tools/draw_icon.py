# Singularity's icon (Erik, 2026-12-11): "made the S of Singularity out of two planet horizons as seen from space. The top
# would be the background and would be current earth, while the front would be the bottom curve of the S ... the foreground
# being Exesa." Two lit limbs, each about three quarters of a circle: Earth's runs over the top and down the left (the S's
# upper bowl), Exesa's — larger, nearer, in front — runs over the right and round the bottom (the lower bowl).
# Drawn with distance fields, so every edge is antialiased analytically, at the size asked for.
import sys, numpy as np
from PIL import Image

def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

def arc_window(theta, start, end, taper):
    # 1 on the arc that runs from `start` to `end` counterclockwise on screen (y down → angles grow clockwise, so we
    # measure from start going the NEGATIVE way), soft at both ends.
    span = (start - end) % (2 * np.pi)
    a = (start - theta) % (2 * np.pi)              # how far along the arc
    inside = smooth(0, taper, a) * smooth(0, taper, span - a)
    return np.where(a <= span, inside, 0.0)

def draw(size, k=0.9, cx=0.5, seed=7, cy=0.47):
    n = size
    yy, xx = (np.mgrid[0:n, 0:n] + 0.5) / n
    px = 1.0 / n
    img = np.zeros((n, n, 3)) + np.array([7, 8, 13]) / 255
    # stars, faint, fewer at small sizes
    rng = np.random.default_rng(seed)
    if n >= 128:
        for _ in range(int(160 * (n / 512))):
            x, y, b = rng.random(), rng.random(), rng.random() ** 3
            d2 = ((xx - x) ** 2 + (yy - y) ** 2) / (px * 1.1) ** 2
            img += np.exp(-d2)[..., None] * b * 0.55 * np.array([0.85, 0.9, 1.0])
    # vignette of a faint gold haze where the two horizons meet (the band's glow)
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    img += np.exp(-(d / (0.28 * k)) ** 2)[..., None] * np.array([212, 162, 74]) / 255 * 0.07

    def planet(img, c, r, start, end, limb, atmo, body, inner, lights=None, front=False):
        dx, dy = xx - c[0], yy - c[1]
        dist = np.sqrt(dx * dx + dy * dy); edge = dist - r
        theta = np.arctan2(dy, dx)
        w = arc_window(theta, start, end, 0.55)
        disc = smooth(px, -px, edge)                       # 1 inside, antialiased rim
        if front:                                          # the nearer world hides what's behind it
            img = img * (1 - disc[..., None]) + body * disc[..., None]
        else:
            img = img * (1 - 0.85 * disc[..., None]) + body * 0.85 * disc[..., None]
        # the lit crescent just inside the limb, then the bright line, then the air glowing outside it
        crescent = np.exp(-np.maximum(-edge, 0) / (0.035 * k)) * disc * w
        line = np.exp(-(edge / (max(px * 1.2, 0.0045 * k))) ** 2) * w
        air = np.exp(-np.maximum(edge, 0) / (0.028 * k)) * (edge > 0) * w
        if lights is not None: img = img + lights(dx, dy, dist, r, disc, theta) 
        img = img + crescent[..., None] * inner * 0.7 + air[..., None] * atmo * 0.9 + line[..., None] * limb * 1.15
        return img

    deg = np.pi / 180
    # Earth: behind, upper bowl. Lit from just past 1 o'clock, over the top and down the left, ending at the bottom
    # where Exesa's disc covers it.
    img = planet(img, (cx, cy - 0.215 * k), 0.215 * k, start=-15 * deg, end=95 * deg,
                 limb=np.array([225, 240, 255]) / 255, atmo=np.array([70, 140, 255]) / 255,
                 body=np.array([8, 16, 34]) / 255, inner=np.array([40, 95, 170]) / 255)

    def exesa_lights(dx, dy, dist, r, disc, theta):
        # the workings: sparse gold lights and teal threads on the night side, densest toward the lit limb
        out = np.zeros(dx.shape + (3,))
        if n < 96: return out
        g = np.random.default_rng(11)
        for _ in range(int(220 * (n / 512))):
            a = g.uniform(-70, 160) * deg; rr = r * np.sqrt(g.uniform(0.25, 0.97))
            x, y = rr * np.cos(a), rr * np.sin(a)
            d2 = ((dx - x) ** 2 + (dy - y) ** 2) / (px * 0.9) ** 2
            col = np.array([240, 190, 100]) / 255 if g.random() < 0.8 else np.array([90, 210, 190]) / 255
            out += np.exp(-d2)[..., None] * col * g.uniform(0.25, 0.9)
        return out * disc[..., None]

    # Exesa: in front, larger, lower bowl, overlapping the bottom of Earth so it reads as nearer. Lit from 11 o'clock, over the right and round the bottom to 8 o'clock.
    img = planet(img, (cx, cy + 0.215 * k), 0.245 * k, start=165 * deg, end=255 * deg,
                 limb=np.array([255, 222, 150]) / 255, atmo=np.array([212, 162, 74]) / 255,
                 body=np.array([12, 13, 15]) / 255, inner=np.array([90, 168, 160]) / 255, lights=exesa_lights, front=True)
    img = 1 - np.exp(-img * 1.25)                          # soft tone curve, so the bright lines don't clip flat
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))

if __name__ == "__main__":
    out = sys.argv[1]
    draw(512).save(f"{out}/icon-512.png")
    draw(192).save(f"{out}/icon-192.png")
    draw(180).save(f"{out}/apple-touch-icon.png")
    draw(512, k=0.72).save(f"{out}/icon-maskable-512.png")
    draw(48).save(f"{out}/favicon-48.png")
