# Hero smoothing — screen changes drawn between frames (done 2026-12-10)

Goal (user): every screen change in the hero film slides smoothly and softly with the scroll,
no jitter or lag — especially the Trump card rising. No crossfades/alpha blending of frames,
everything a pure function of scroll, Lenis settings unchanged.

## What is in the site code
- `components/hero/cinema-moves.ts` (new): the 8 screen changes, their measured keys, the eased
  pacing (`movePoint`: half-cosine ease in/out on visual travel) and `drawMove`, which draws a
  point between two keys from whole frames: base frame + rigid pieces in clip regions, cuts on
  whole device pixels, no translucent frame-over-frame drawing (only the panel's black dimming
  and the push shadow).
- `components/hero/cinema-timeline.ts`: each move is one stretch of scroll (`scroll` in the
  move data: H1 0.17, V1 0.28, V2 0.28, NIA up 0.22, NIA down 0.2, pushes 0.18 stage heights);
  `moveAt(p)`; `frameAt` gives the nearer key inside a move; `scrollAtTime` bisects inside moves;
  Bitcoin hold moved to frame 685 (after its swipe). HERO_SCROLL 7.59 → 8.25.
- `components/hero/cinema-frames.ts`: decoder restart loop fixed (`decodeToward`, `received`;
  restart only when the run can't deliver); eviction never drops the target, kept frames or the
  warm window; `seek(index, keep)` + `peek(index)`. The <video> fallback (iPhone) seeks to the
  kept frames in turn and keeps canvas copies, so it draws in-betweens too.
- `components/hero/hero-cinema.tsx`: `paintMove` (composite, matte, dev dataset `move`), RGB
  copies of the decoded frames a move needs (each VideoFrame converted once, LRU of 4).

## Test results (headless Chrome, CDP scripts in the session scratchpad)
- Mouse/trackpad through V1+V2, NIA, pushes: 98–100% of refreshes in step, exact on stop,
  0 double / see-through draws.
- Phone 390×844 at 4× CPU: slow drags 99% in step; slow frames 11/672 (16/660 where no move).
- iPhone path (forced <video>): 96% in step on slow drags, exact on stop.
- Decoder resets in the Trump swipe test: 1–25 per scenario (was ~5,000).
- Trump card: before 19 separate pictures, biggest step 83 px; now biggest move per refresh
  7 px (slow notches) / 15 px (steady scrolling).
- Occasional ~200 ms long frames with no script time also occur where no move is (headless).

## Reference material here
- `moves.json`, `comp.py` (numpy reference compositor), `fit2.py`, `vis.py`, `refine.py`:
  the measurement scripts (run on a computer only, never shipped).

## Not verified
- Real iPhone Safari (seek speed for the copies), real trackpad momentum, 120 Hz screens.
