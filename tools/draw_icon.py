# Singularity's icon, v2 (Erik, 2026-12-11 11:37: "make it slightly more obvious that earth is behind... perhaps with continent
# lights in the dark area (but dimly) and the left side an edge of lit earth? similarly with exesa").
# Each world is a lit sphere: a thin sunlit crescent with real surface on the side its S-curve runs (Earth upper left, Exesa
# lower right), the limb and air drawn along the curve, and dim lights on the night side. Earth sits behind: a touch smaller,
# hazed blue, and Exesa's disc cuts across it; Exesa's top catches faint blue earthshine from the world behind it.
import sys, numpy as np
from PIL import Image

def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

def arc_window(theta, start, end, taper):
    span = (start - end) % (2 * np.pi); a = (start - theta) % (2 * np.pi)
    return np.where(a <= span, smooth(0, taper, a) * smooth(0, taper, span - a), 0.0)

_G = np.random.default_rng(3).random((64, 64, 64))
def vnoise(p):                                   # 3D value noise, trilinear, smooth-stepped
    i = np.floor(p).astype(int); f = p - i; f = f * f * (3 - 2 * f)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                out = out + w * _G[(i[..., 0] + dx) % 64, (i[..., 1] + dy) % 64, (i[..., 2] + dz) % 64]
    return out
def fbm(p, oct=5):
    s, a, tot = 0, 0.5, 0
    for o in range(oct): s = s + a * vnoise(p * (2 ** o)); tot += a; a *= 0.5
    return s / tot

def splat(img, x, y, rad, col, n):
    # one soft dot, drawn only in its own small window
    r = max(1, int(np.ceil(rad * 3 * n))); cx_, cy_ = x * n - 0.5, y * n - 0.5
    x0, x1 = max(0, int(cx_) - r), min(n, int(cx_) + r + 2); y0, y1 = max(0, int(cy_) - r), min(n, int(cy_) + r + 2)
    if x0 >= x1 or y0 >= y1: return
    gy, gx = np.mgrid[y0:y1, x0:x1]
    img[y0:y1, x0:x1] += np.exp(-(((gx - cx_) ** 2 + (gy - cy_) ** 2) / (rad * n) ** 2))[..., None] * col

def lights(img, c, r, n, count, keep, col, seed, k):
    # points scattered over the visible face; `keep(nx, ny, nz)` says how bright each may be (0 drops it)
    g = np.random.default_rng(seed)
    for _ in range(int(count * max(0.3, n / 512))):                # fewer at small sizes, so it stays a scatter
        u, v = g.random(), g.random()
        nz = u ** 0.5; t = 2 * np.pi * v; s_ = np.sqrt(1 - nz * nz)
        nx, ny = s_ * np.cos(t), s_ * np.sin(t)
        b = keep(nx, ny, nz)
        if b <= 0.02: continue
        splat(img, c[0] + nx * r, c[1] + ny * r, max(0.55 / n, 0.0011 * k), col * b * (0.5 + g.random()), n)

def draw(size, k=0.9, cx=0.5, cy=0.47):
    n = size; px = 1.0 / n; deg = np.pi / 180
    yy, xx = (np.mgrid[0:n, 0:n] + 0.5) / n
    img = np.zeros((n, n, 3)) + np.array([6, 7, 12]) / 255
    rng = np.random.default_rng(7)
    if n >= 128:
        for _ in range(int(150 * (n / 512))):
            x, y, b = rng.random(), rng.random(), rng.random() ** 3
            img += np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (px * 1.1) ** 2)[..., None] * b * 0.5 * np.array([0.85, 0.9, 1.0])

    def sphere(c, r):
        dx, dy = (xx - c[0]) / r, (yy - c[1]) / r
        rho2 = dx * dx + dy * dy
        z = np.sqrt(np.clip(1 - rho2, 0, 1))
        disc = smooth(px / r, -px / r, np.sqrt(rho2) - 1)
        edge = (np.sqrt(rho2) - 1) * r
        return dx, dy, z, disc, edge, np.arctan2(dy, dx)

    def rot(nx, ny, nz, yaw, pitch):              # turn the globe so the surface pattern sits where we want it
        cy_, sy = np.cos(yaw), np.sin(yaw); cp, sp = np.cos(pitch), np.sin(pitch)
        x1 = nx * cy_ + nz * sy; z1 = -nx * sy + nz * cy_
        y2 = ny * cp - z1 * sp; z2 = ny * sp + z1 * cp
        return np.stack([x1, y2, z2], -1)

    def lit(nx, ny, nz, phi, back):               # sun behind the world, off toward phi: a crescent on that side
        L = np.array([np.cos(phi), np.sin(phi), -back]); L = L / np.linalg.norm(L)
        return np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1)

    # ── Earth (behind) ──────────────────────────────────────────────────────────────
    ce, re = (cx, cy - 0.205 * k), 0.205 * k
    dx, dy, z, disc, edge, th = sphere(ce, re)
    P = rot(dx, dy, z, 0.9, -0.35) * 2.2
    landn = fbm(P, 5); land = smooth(0.50, 0.56, landn)
    cloud = smooth(0.52, 0.78, fbm(P * 1.7 + 11.3, 4)) * 0.85
    sun = lit(dx, dy, z, -150 * deg, 0.62)
    shade = smooth(0.0, 0.35, sun)
    ocean = np.array([12, 48, 105]) / 255; ground = np.array([74, 96, 52]) / 255 * (0.8 + 0.4 * fbm(P * 3, 3))[..., None]
    surf = ocean * (1 - land[..., None]) + ground * land[..., None]
    surf = surf * (1 - cloud[..., None]) + np.array([235, 240, 248]) / 255 * cloud[..., None]
    night = np.array([7, 12, 26]) / 255
    body = night + surf * shade[..., None] * 1.15
    body = body * 0.88 + np.array([30, 60, 120]) / 255 * 0.06          # a little blue haze: further away
    img = img * (1 - disc[..., None]) + body * disc[..., None]
    if n >= 96:                                                          # cities: on land, on the night side, dim
        L = np.array([np.cos(-150 * deg), np.sin(-150 * deg), -0.62]); L /= np.linalg.norm(L)
        def city(nx, ny, nz):
            q = rot(np.array(nx), np.array(ny), np.array(nz), 0.9, -0.35) * 2.2
            ln = float(fbm(q[None], 5)[0]); day = nx * L[0] + ny * L[1] + nz * L[2]
            dens = float(fbm(q[None] * 3 + 4.4, 2)[0])
            return (ln > 0.53) * (day < -0.02) * smooth(0.45, 0.7, dens) * (0.35 + 0.65 * nz)
        lights(img, ce, re, n, 2600, city, np.array([255, 205, 130]) / 255 * 0.55, 21, k)
    w = arc_window(th, -15 * deg, 95 * deg, 0.55)
    line = np.exp(-(edge / max(px * 1.2, 0.0045 * k)) ** 2) * w
    air = np.exp(-np.maximum(edge, 0) / (0.026 * k)) * (edge > 0) * w
    img += air[..., None] * np.array([70, 140, 255]) / 255 * 0.85 + line[..., None] * np.array([225, 240, 255]) / 255 * 1.05

    # ── Exesa (in front) ────────────────────────────────────────────────────────────
    cx_, rx = (cx, cy + 0.205 * k), 0.25 * k
    dx, dy, z, disc, edge, th = sphere(cx_, rx)
    P = rot(dx, dy, z, -0.6, 0.4) * 2.6
    h = fbm(P, 5)
    hollow = smooth(0.56, 0.46, h)                                       # the gnawed places: darker, lower
    vein = np.exp(-((fbm(P * 2.3 + 5.7, 3) - 0.5) / 0.018) ** 2)         # teal workings along thin contours
    sun = lit(dx, dy, z, 35 * deg, 0.58)
    shade = smooth(0.0, 0.33, sun)
    rock = np.array([150, 116, 70]) / 255 * (0.75 + 0.5 * fbm(P * 4, 3))[..., None]
    pit = np.array([45, 38, 32]) / 255
    surf = rock * (1 - hollow[..., None]) + pit * hollow[..., None]
    surf = surf + vein[..., None] * np.array([90, 200, 185]) / 255 * 0.3
    body = np.array([11, 12, 14]) / 255 + surf * shade[..., None] * 1.1
    # earthshine: the face turned up toward Earth catches a faint blue light
    up = np.clip(-dy * 0.9 + z * 0.25, 0, 1) ** 2.2
    body += up[..., None] * np.array([40, 70, 120]) / 255 * 0.22 * (1 - shade[..., None])
    # Exesa's dark limb against Earth: a hairline of earthshine where it crosses in front, so the overlap reads
    rim = np.exp(-(edge / max(px * 1.1, 0.003 * k)) ** 2) * smooth(-0.2, -0.75, np.sin(th)) * 0.35
    img = img * (1 - disc[..., None]) + body * disc[..., None]
    if n >= 96:                                                          # the workings at night: gold points, faint teal threads
        img += (vein * (1 - shade) * z * disc)[..., None] * np.array([90, 200, 185]) / 255 * 0.07
        L = np.array([np.cos(35 * deg), np.sin(35 * deg), -0.58]); L /= np.linalg.norm(L)
        def work(nx, ny, nz):
            q = rot(np.array(nx), np.array(ny), np.array(nz), -0.6, 0.4) * 2.6
            hv = float(fbm(q[None], 5)[0]); day = nx * L[0] + ny * L[1] + nz * L[2]
            return (hv > 0.5) * (day < -0.02) * (0.3 + 0.7 * nz) * 0.9
        lights(img, cx_, rx, n, 1100, work, np.array([240, 185, 95]) / 255 * 0.45, 33, k)
    img += rim[..., None] * np.array([110, 160, 230]) / 255
    w = arc_window(th, 165 * deg, 255 * deg, 0.55)
    line = np.exp(-(edge / max(px * 1.2, 0.0048 * k)) ** 2) * w
    air = np.exp(-np.maximum(edge, 0) / (0.03 * k)) * (edge > 0) * w
    img += air[..., None] * np.array([212, 162, 74]) / 255 * 0.9 + line[..., None] * np.array([255, 222, 150]) / 255 * 1.1
    img = 1 - np.exp(-img * 1.3)
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))

if __name__ == "__main__":
    out = sys.argv[1]
    draw(512).save(f"{out}/icon-512.png"); draw(192).save(f"{out}/icon-192.png"); draw(180).save(f"{out}/apple-touch-icon.png")
    draw(512, k=0.72).save(f"{out}/icon-maskable-512.png"); draw(48).save(f"{out}/favicon-48.png")
