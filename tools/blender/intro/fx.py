"""Post helpers (OpenCV, uint8 frames)."""
import cv2
import numpy as np


def bloom(img, thresh=170, strength=0.55, s1=4, s2=14):
    h, w = img.shape[:2]
    small = cv2.resize(img, (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    lum = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    mask = cv2.threshold(lum, thresh, 255, cv2.THRESH_TOZERO)[1].astype(np.float32) / 255.0
    bright = (small.astype(np.float32) * mask[..., None]).astype(np.uint8)
    b1 = cv2.GaussianBlur(bright, (0, 0), s1)
    b2 = cv2.GaussianBlur(bright, (0, 0), s2)
    glow = cv2.addWeighted(b1, 0.6, b2, 0.8, 0)
    glow = cv2.resize(glow, (w, h), interpolation=cv2.INTER_LINEAR)
    return cv2.addWeighted(img, 1.0, glow, strength, 0)


def vignette_mask(h, w, strength=0.45, cy=0.5):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx - w / 2) / (w * 0.62)) ** 2 + ((yy - h * cy) / (h * 0.62)) ** 2)
    m = 1 - strength * np.clip(d - 0.35, 0, 1) ** 1.4
    return np.dstack([m, m, m]).astype(np.float32)


def grain(img, sigma=3.5, rng=None):
    rng = rng or np.random.default_rng()
    n = rng.normal(0, sigma, img.shape[:2]).astype(np.int16)
    return np.clip(img.astype(np.int16) + n[..., None], 0, 255).astype(np.uint8)


def chroma(img, amount):
    """Radial chromatic aberration: red scaled out, blue in, by `amount` (e.g. 0.01)."""
    if amount <= 0:
        return img
    h, w = img.shape[:2]
    b, g, r = cv2.split(img)

    def sc(ch, k):
        M = cv2.getRotationMatrix2D((w / 2, h / 2), 0, k)
        return cv2.warpAffine(ch, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

    return cv2.merge([sc(b, 1 - amount), g, sc(r, 1 + amount)])


def over(dst, rgba, x, y, alpha=1.0):
    """Alpha-composite a BGRA uint8 image onto BGR `dst` at (x, y) (top-left, may be off-screen)."""
    h, w = rgba.shape[:2]
    H, W = dst.shape[:2]
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0 or alpha <= 0:
        return dst
    src = rgba[y0 - y:y1 - y, x0 - x:x1 - x]
    a = src[..., 3:4].astype(np.float32) / 255.0 * alpha
    region = dst[y0:y1, x0:x1].astype(np.float32)
    dst[y0:y1, x0:x1] = (src[..., :3].astype(np.float32) * a + region * (1 - a)).astype(np.uint8)
    return dst


def add_layer(dst, rgb_float, alpha=1.0):
    return np.clip(dst.astype(np.float32) + rgb_float * alpha, 0, 255).astype(np.uint8)


def ease_out_back(x, s=1.70158):
    x = min(max(x, 0.0), 1.0)
    return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2


def ease_out(x, p=3):
    x = min(max(x, 0.0), 1.0)
    return 1 - (1 - x) ** p


def ramp(a, b, x):
    return min(max((x - a) / (b - a), 0.0), 1.0)
