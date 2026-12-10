import numpy as np
W, H = 664, 928
S = "C:/Users/Tamada/AppData/Local/Temp/claude/s/284112575668/scratchpad/pace"
GRAY = {"h1": 566, "su": 764, "sdx": 1222, "pinx": 1292, "poutx": 1494, "tpx": 1626, "v": 640}
_g = {}
def gray(f):
    for name, f0 in GRAY.items():
        if name not in _g: _g[name] = np.fromfile(f"{S}/m_{name}.raw", np.uint8).reshape(-1, H, W).astype(np.float32)
        A = _g[name]
        if f0 <= f < f0 + len(A): return A[f - f0]
    raise KeyError(f)

def shifted(R, s, axis):
    """content of R moved by s along axis (linear interpolation), edge-clamped"""
    n = R.shape[axis]
    pos = np.arange(n) - s
    i0 = np.floor(pos).astype(int); w = (pos - i0).astype(np.float32)
    i0c = np.clip(i0, 0, n - 1); i1c = np.clip(i0 + 1, 0, n - 1)
    if axis == 0: return R[i0c] * (1 - w)[:, None] + R[i1c] * w[:, None]
    return R[:, i0c] * (1 - w)[None, :] + R[:, i1c] * w[None, :]

def region(A, axis, lo, hi, band):
    lo, hi = int(np.ceil(lo)), int(np.floor(hi))
    return A[lo:hi, band[0]:band[1]] if axis == 0 else A[band[0]:band[1], lo:hi]

def err_at(F, R, s, axis, lo, hi, band, gain):
    M = shifted(R, s, axis)
    a, b = region(F, axis, lo, hi, band), region(M, axis, lo, hi, band)
    if a.size == 0: return 1e9, 1.0
    g = float((a * b).sum() / max(1.0, (b * b).sum())) if gain else 1.0
    return float(np.abs(a - g * b).mean()), g

def fit(F, R, axis, lo, hi, band, guess, span=6, gain=False):
    """shift s so that F ~ gain * R moved by s, over lines [lo, hi) of F"""
    best = min((err_at(F, R, s, axis, lo, hi, band, gain)[0], s) for s in range(int(round(guess)) - span, int(round(guess)) + span + 1))
    s0 = best[1]
    best = min((err_at(F, R, s, axis, lo, hi, band, gain)[0], s) for s in np.arange(s0 - 1, s0 + 1.0001, 1 / 16))
    e, g = err_at(F, R, best[1], axis, lo, hi, band, gain)
    return float(best[1]), e, g

def err_aff(F, R, s, axis, lo, hi, band):
    M = shifted(R, s, axis)
    a, b = region(F, axis, lo, hi, band).ravel(), region(M, axis, lo, hi, band).ravel()
    if a.size < 50: return 1e9, 1.0, 0.0
    A = np.vstack([b, np.ones_like(b)]).T
    (g, o), *_ = np.linalg.lstsq(A, a, rcond=None)
    return float(np.abs(a - (g * b + o)).mean()), float(g), float(o)

def fita(F, R, axis, lo, hi, band, guess, span=6):
    """affine-invariant sub-pixel fit: F ~ g * (R moved by s) + o"""
    best = min((err_aff(F, R, s, axis, lo, hi, band)[0], s) for s in range(int(round(guess)) - span, int(round(guess)) + span + 1))
    s0 = best[1]
    best = min((err_aff(F, R, s, axis, lo, hi, band)[0], s) for s in np.arange(s0 - 1, s0 + 1.0001, 1 / 16))
    e, g, o = err_aff(F, R, best[1], axis, lo, hi, band)
    return float(best[1]), e, g, o
