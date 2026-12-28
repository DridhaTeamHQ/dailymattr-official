// Shared by the home hero (components/hero/hero-cinema.tsx) and its encoder
// (scripts/encode-hero-cinema.mjs): the part of the 1920×1080, 60 fps master the hero
// shows, and how it is cut into files.

/** The phone and hand's bounding box over every frame used, in master pixels. */
export const CINEMA_CROP = { x: 676, y: 152, width: 664, height: 928 }

/** First master frame shown (the phone already in shot, tilted, low in the frame). */
export const CINEMA_FIRST_FRAME = 31
/** Frames in the master: 29.4 s at 60 fps. */
export const CINEMA_MASTER_FRAMES = 1764
export const CINEMA_FRAME_COUNT = CINEMA_MASTER_FRAMES - CINEMA_FIRST_FRAME
export const CINEMA_FPS = 60

/** A keyframe every GOP frames: the most frames decoded to reach any one of them. */
export const CINEMA_GOP = 15
/** Frames per file: one second, four keyframe groups. */
export const CINEMA_SEGMENT = 60
export const CINEMA_SEGMENTS = Math.ceil(CINEMA_FRAME_COUNT / CINEMA_SEGMENT)

/** VP9 profile 1 (4:4:4, so the phone screen's coloured text stays crisp), level 4.0, 8-bit. */
export const CINEMA_CODEC = "vp09.01.40.08"

export const CINEMA_DIR = "/videos/home-hero-cinema"
/** Bump when the files are re-encoded, so browsers drop their cached copies. */
export const CINEMA_VERSION = "1"

export const cinemaUrl = (file) => `${CINEMA_DIR}/${file}?v=${CINEMA_VERSION}`
export const cinemaSegmentUrl = (index) => cinemaUrl(`s${index}.ivf`)

/** Master frame of the still shown before the frames load (and with reduced motion). */
export const CINEMA_START_FRAME = CINEMA_FIRST_FRAME
export const CINEMA_STILL_FRAME = 399

/**
 * From this frame index on (master frame CINEMA_FIRST_FRAME + it) the phone rests in a hand that
 * no longer moves, so one matte (matte.png, `npm run hero-matte`) cuts the white away from all of
 * them: the hero lays it over each frame once the tour is on.
 */
export const CINEMA_MATTE_FROM = 160
