"""Reference model of the in-between compositor (mirrors what hero-cinema.tsx will draw)."""
import json, numpy as np
W, H = 664, 928
S = "C:/Users/Tamada/AppData/Local/Temp/claude/s/284112575668/scratchpad/pace"
SCREEN = (121, 18, 449, 699, 50)
ISLAND = (232, 27, 337, 57, 15)
SHADOW = [0.56, 0.56, 0.557, 0.532, 0.507, 0.474, 0.433, 0.386, 0.337, 0.285, 0.229, 0.191, 0.146, 0.098, 0.064, 0.033, 0.017, 0.007, 0.0]
MOVES = json.load(open(f"{S}/moves.json"))

def rrect(x0, y0, x1, y1, r, ss=2):
    ys = (np.arange(H * ss) + 0.5) / ss; xs = (np.arange(W * ss) + 0.5) / ss
    Y, X = np.meshgrid(ys, xs, indexing="ij")
    m = (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)
    if r > 0:
        cx = np.clip(X, x0 + r, x1 - r); cy = np.clip(Y, y0 + r, y1 - r)
        m &= (X - cx) ** 2 + (Y - cy) ** 2 <= r * r
    return m.reshape(H, ss, W, ss).mean((1, 3)).astype(np.float32)
SCREEN_M = rrect(*SCREEN)
PUSH_M = SCREEN_M * (1 - rrect(*ISLAND))

def box(x0, y0, x1, y1):
    """anti-aliased coverage of an axis-aligned box with fractional edges"""
    def cov(a, b, n):
        i = np.arange(n, dtype=np.float32)
        return np.clip(np.minimum(i + 1, b) - np.maximum(i, a), 0, 1)
    return cov(y0, y1, H)[:, None] * cov(x0, x1, W)[None, :]

def moved(img, dx, dy):
    """img content moved by (dx, dy), bilinear, edge-clamped (img is H x W x C)"""
    ys = np.arange(H) - dy; xs = np.arange(W) - dx
    y0 = np.floor(ys).astype(int); x0 = np.floor(xs).astype(int)
    wy = (ys - y0).astype(np.float32)[:, None, None]; wx = (xs - x0).astype(np.float32)[None, :, None]
    Y0, Y1 = np.clip(y0, 0, H - 1), np.clip(y0 + 1, 0, H - 1)
    X0, X1 = np.clip(x0, 0, W - 1), np.clip(x0 + 1, 0, W - 1)
    a = img[Y0][:, X0]; b = img[Y0][:, X1]; c = img[Y1][:, X0]; d = img[Y1][:, X1]
    return a * (1 - wy) * (1 - wx) + b * (1 - wy) * wx + c * wy * (1 - wx) + d * wy * wx

def lerp(a, b, t): return a + (b - a) * t

def plan(move, k, lam):
    """(base frame, ops) for pair k at lam. op = (frame, dx, dy, coverage, shade alpha or None, shadow edge or None)"""
    a, b = move["keys"][k], move["keys"][k + 1]
    f, g = a[0], b[0]
    ops = []
    if move["kind"] == "pager":
        x0, y0, x1, y1 = move["window"]
        out, inn, split = (lerp(a[i], b[i], lam) for i in (1, 2, 3))
        if move["axis"] == "y":
            s = min(max(split, y0), y1)
            ops.append((f, 0, out - a[1], box(x0, y0, x1, s), None, None))
            src, src_in = (move["media"][0], move["media"][1]) if "media" in move and f < move["mediaBefore"] else (g, b[2])
            ops.append((src, 0, inn - src_in, box(x0, s, x1, y1), None, None))
        else:
            s = min(max(split, x0), x1)
            ops.append((f, out - a[1], 0, box(x0, y0, s, y1), None, None))
            ops.append((g, inn - b[2], 0, box(s, y0, x1, y1), None, None))
    elif move["kind"] == "sheet":
        top, shade = lerp(a[1], b[1], lam), lerp(a[2], b[2], lam)
        bg, sheet = (a, b) if move["dir"] == "up" else (b, a)
        split = min(top - 2, 699)
        ops.append((bg[0], 0, 0, box(121, 88, 449, split) * SCREEN_M, max(0.0, 1 - shade / bg[2]), None))
        ops.append((sheet[0], 0, top - sheet[1], box(121, split, 449, 699) * SCREEN_M, None, None))
    else:
        edge, back = lerp(a[1], b[1], lam), lerp(a[2], b[2], lam)
        front, other = (b, a) if move["dir"] == "in" else (a, b)
        bottom = move["bottom"]
        back_region = box(121, 18, edge, bottom) * PUSH_M
        front_region = box(edge, 18, 449, bottom) * rrect(edge, 18, edge + 328, 699, 50) * PUSH_M
        x0, y0, x1, y1, r = ISLAND
        hole_back = rrect(x0 + back - 1.5, y0 - 1.5, x1 + back + 1.5, y1 + 1.5, r + 1.5)
        dfront = edge - front[1]
        hole_front = rrect(x0 + dfront - 1.5, y0 - 1.5, x1 + dfront + 1.5, y1 + 1.5, r + 1.5)
        ops.append((move["rest"], back, 0, back_region, None, None))
        ops.append(("fill", move["fill"], 0, back_region * hole_back, None, None))
        ops.append(("shadow", edge, 0, back_region, None, None))
        ops.append((front[0], dfront, 0, front_region, None, None))
        ops.append((other[0], edge - other[1], 0, front_region * hole_front, None, None))
    return f, ops

def shadow_cov(edge):
    """alpha of the push shadow at each column (H x W), fading in over the first 24 px of the push"""
    xs = np.arange(W) + 0.5
    d = edge - xs
    alpha = np.interp(d, np.arange(len(SHADOW)) + 0.5, SHADOW, left=SHADOW[0], right=0.0)
    alpha[d < 0] = 0
    strength = min(1.0, max(0.0, (449 - edge) / 24))
    return np.broadcast_to((alpha * strength)[None, :], (H, W))

def render(move, k, lam, frame):
    base, ops = plan(move, k, lam)
    out = frame(base).copy()
    for src, dx, dy, cov, shade, _ in ops:
        c = cov[..., None]
        if src == "fill":
            out = out * (1 - c) + np.array(dx, np.float32)[None, None, :] * c
            continue
        if src == "shadow":
            out = out * (1 - shadow_cov(dx)[..., None] * c)
            continue
        img = moved(frame(src), dx, dy) if (dx or dy) else frame(src)
        if shade:
            img = img * (1 - shade)
        out = out * (1 - c) + img * c
    return out
