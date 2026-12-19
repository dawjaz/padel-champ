"""Intro post: fireball streak, impact flash, chromatic hit, bloom, grade; the PorTres logo assembles from its layers."""
import math
import os
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fx import add_layer, bloom, chroma, ease_out, ease_out_back, grain, over, ramp, vignette_mask

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
BRAND = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "public", "assets", "brand")
IMPACT = 38
files = sorted(f for f in os.listdir(SRC) if f.endswith(".png"))
H, W = cv2.imread(f"{SRC}/{files[0]}").shape[:2]
VIG = vignette_mask(H, W, 0.55, 0.45)
rng = np.random.default_rng(1)

# logo layers (900x615 frame), scaled so the logo is ~86% of the width
LS = W * 0.86 / 886
lay = {n: cv2.imread(f"{BRAND}/logo_{n}.png", cv2.IMREAD_UNCHANGED) for n in ("word", "tag", "por", "flame", "ball", "shards")}
LW, LH = int(900 * LS), int(615 * LS)
lay = {n: cv2.resize(im, (LW, LH), interpolation=cv2.INTER_AREA) for n, im in lay.items()}
LX, LY = (W - LW) // 2, int(H * 0.19)


def place(img, name, t_in, f, kind):
    """Draw one logo layer with its entrance (kind) starting at frame t_in."""
    u = (f - t_in) / 9.0
    if u <= 0:
        return img
    im = lay[name]
    a = ease_out(u * 1.8, 2)
    if kind == "slam":  # scale down from big, with a little motion blur
        s = 1 + 0.9 * (1 - ease_out_back(u, 2.2))
        dx = dy = 0
        blur = max(0, int(10 * (1 - u)))
    elif kind == "drop":
        s = 1
        dx, dy = 0, int(-70 * (1 - ease_out_back(u, 2.6)))
        blur = 0
    elif kind == "fly":
        s = 1
        k = 1 - ease_out(u, 4)
        dx, dy = int(260 * k), int(-120 * k)
        blur = max(0, int(14 * k))
    elif kind == "pop":
        s = max(0.05, ease_out_back(u, 3.0))
        dx = dy = 0
        blur = 0
    else:  # wipe from the left
        s = 1
        dx = dy = 0
        blur = 0
        im = im.copy()
        cut = int(LW * (0.05 + 0.65 * ease_out(u, 3)))
        im[:, cut:, 3] = 0
    if s != 1:
        ys, xs = np.nonzero(im[..., 3])
        cx, cy = (xs.mean(), ys.mean()) if len(xs) else (LW / 2, LH / 2)
        M = cv2.getRotationMatrix2D((cx, cy), 0, s)
        im = cv2.warpAffine(im, M, (LW, LH), flags=cv2.INTER_LINEAR)
    if blur:
        im = cv2.blur(im, (blur * 2 + 1, 1)) if kind == "fly" else cv2.GaussianBlur(im, (0, 0), blur * 0.6)
    return over(img, im, LX + dx, LY + dy, a)


trail = []
for n, f in enumerate(files):
    fr = int(f[1:5])
    img = cv2.imread(f"{SRC}/{f}")
    # fireball: find the burning ball, draw a hot streak behind it
    if fr <= IMPACT:
        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
        m = cv2.inRange(hsv, (5, 90, 150), (30, 255, 255))
        cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if cnts:
            c = max(cnts, key=cv2.contourArea)
            if cv2.contourArea(c) > 1:
                M_ = cv2.moments(c)
                if M_["m00"] > 0:
                    trail.append((M_["m10"] / M_["m00"], M_["m01"] / M_["m00"], math.sqrt(cv2.contourArea(c))))
        if trail:
            lay_ = np.zeros((H, W, 3), np.float32)
            pts = trail[-7:]
            x, y, sz = pts[-1]
            # extend the streak back along the motion
            if len(pts) >= 2:
                vx, vy = pts[-1][0] - pts[-2][0], pts[-1][1] - pts[-2][1]
            else:
                vx, vy = -6, 4
            L = 2.2
            for i in range(14):
                k = i / 13
                px, py = x - vx * L * k * 3, y - vy * L * k * 3
                r = max(1, int((2 + sz * 0.9) * (1 - 0.75 * k)))
                col = (40 + 40 * (1 - k), 120 + 110 * (1 - k), 255)
                cv2.circle(lay_, (int(px), int(py)), r, col, -1, cv2.LINE_AA)
            lay_ = cv2.GaussianBlur(lay_, (0, 0), 2.5 + sz * 0.15)
            img = add_layer(img, lay_, 0.85)
            core = np.zeros((H, W, 3), np.float32)
            cv2.circle(core, (int(x), int(y)), max(2, int(sz * 0.7)), (200, 245, 255), -1, cv2.LINE_AA)
            img = add_layer(img, cv2.GaussianBlur(core, (0, 0), 1.5), 1.0)
    # grade: a touch of cool haze in the dark top, then bloom
    img = bloom(img, 150, 0.7)
    # impact flash and hit
    d = fr - IMPACT
    if 0 <= d < 6:
        img = add_layer(img, np.full((H, W, 3), 255, np.float32), 0.85 * math.exp(-d / 1.3))
    if 0 <= d < 14:
        img = chroma(img, 0.012 * math.exp(-d / 4))
    # logo scrim and layers
    scrim = ramp(IMPACT + 2, IMPACT + 14, fr)
    if scrim > 0:
        yy = np.linspace(0, 1, H, dtype=np.float32)[:, None]
        band = np.exp(-((yy - 0.36) / 0.22) ** 2) * 0.55 * scrim
        img = (img.astype(np.float32) * (1 - band[..., None])).astype(np.uint8)
    NOLOGO = os.environ.get("NOLOGO") == "1"
    if NOLOGO:
        img = (img.astype(np.float32) * VIG).astype(np.uint8)
        img = grain(img, 3.0, rng)
        cv2.imwrite(f"{OUT}/{f}", img)
        continue
    img = place(img, "word", IMPACT + 4, fr, "slam")
    img = place(img, "tag", IMPACT + 18, fr, "wipe")
    img = place(img, "por", IMPACT + 9, fr, "drop")
    img = place(img, "flame", IMPACT + 13, fr, "fly")
    img = place(img, "ball", IMPACT + 13, fr, "fly")
    img = place(img, "shards", IMPACT + 15, fr, "pop")
    # light sweep across the logo
    g = ramp(IMPACT + 34, IMPACT + 52, fr)
    if 0 < g < 1:
        full = np.zeros((LH, LW), np.float32)
        for nme in ("word", "por", "tag"):
            full = np.maximum(full, lay[nme][..., 3].astype(np.float32) / 255)
        xs = np.arange(LW, dtype=np.float32)[None, :]
        ys = np.arange(LH, dtype=np.float32)[:, None]
        pos = -0.3 * LW + 1.6 * LW * g
        band = np.exp(-(((xs + ys * 0.45) - pos) / 26) ** 2) * full
        sweep = np.zeros((H, W, 3), np.float32)
        sweep[LY:LY + LH, LX:LX + LW] = band[..., None] * 230
        img = add_layer(img, sweep, 1.0)
    img = (img.astype(np.float32) * VIG).astype(np.uint8)
    img = grain(img, 3.0, rng)
    cv2.imwrite(f"{OUT}/{f}", img)
print("intro post done", len(files))
