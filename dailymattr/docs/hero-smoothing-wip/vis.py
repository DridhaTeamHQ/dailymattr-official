import numpy as np, subprocess, sys
W, H = 664, 928
S = "C:/Users/Tamada/AppData/Local/Temp/claude/s/284112575668/scratchpad/pace"
RANGES = {"h1": 566, "su": 764, "sd": 1222, "pin": 1292, "pout": 1494, "tp": 1626, "v": 640}
_c = {}
def rgb(name):
    if name not in _c:
        fn = f"{S}/m_vrgb.raw" if name == "v" else f"{S}/c_{name}.raw"
        _c[name] = np.fromfile(fn, np.uint8).reshape(-1, H, W, 3)
    return _c[name]
def frame(f):
    for name, f0 in RANGES.items():
        A = rgb(name)
        if f0 <= f < f0 + len(A): return A[f - f0].astype(np.float32)
    raise KeyError(f)
def save(img, path, scale=1.0):
    img = np.clip(img, 0, 255).astype(np.uint8)
    h, w = img.shape[:2]
    p = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-i", "-",
                        "-vf", f"scale={int(w*scale)//2*2}:-2:flags=neighbor", path], input=img.tobytes())
    return p.returncode == 0
def tiles(imgs, gap=6):
    h = max(i.shape[0] for i in imgs)
    out = [np.pad(i, ((0, h - i.shape[0]), (0, gap), (0, 0)), constant_values=255) for i in imgs]
    return np.concatenate(out, 1)
