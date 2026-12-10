import numpy as np
def sub_shift(img, d, axis):
    """content moved by d (float) along axis, linear interpolation"""
    n = img.shape[axis]
    pos = np.arange(n) - d
    i0 = np.clip(np.floor(pos).astype(int), 0, n - 2); w = pos - np.floor(pos)
    if axis == 0:
        return img[i0] * (1 - w)[:, None] + img[i0 + 1] * w[:, None]
    return img[:, i0] * (1 - w)[None, :] + img[:, i0 + 1] * w[None, :]

def best_rel(F, G, axis, lo, hi, band, guess, span=3.0, step=0.125):
    """shift s (float) so that G[lo:hi] ~ F moved by s, over lines [lo, hi) of G (along axis), band across."""
    best = (1e9, None)
    for s in np.arange(guess - span, guess + span + 1e-9, step):
        M = sub_shift(F, s, axis)
        if axis == 0: e = np.abs(G[lo:hi, band[0]:band[1]] - M[lo:hi, band[0]:band[1]]).mean()
        else: e = np.abs(G[band[0]:band[1], lo:hi] - M[band[0]:band[1], lo:hi]).mean()
        if e < best[0]: best = (e, s)
    return best
