// Resting screens in the v6 master, in seconds. The encoder and scrubber
// share these stops so a preview always uses the same source frame.
export const TOUR_STOPS = [
  4, 6.68,                 // Home dashboard and calendar
  8.72, 9.44, 10.35, 13.8, // Pix cover, article text, Bitcoin and final story
  14.95, 17.85,            // Nia prompt and reply
  21.42, 25.15, 28.5, 32,  // Qix catalog, explainer, series and episode
  33.86, 35.55, 39.16,     // Trax library, browse and audio player
]

export const TURN_PREVIEWS = [31, 55, 80, 120]
export const SCRUB_FRAMES = [...TURN_PREVIEWS, 121, ...TOUR_STOPS.map(t => Math.round(t * 60))]
export const SCRUB_COLUMNS = 4
export const SCRUB_IMAGE = "/videos/home-hero-scrub.webp"

// Coordinates relative to the upright 640 × 928 phone-and-hand crop.
export const SCREEN_CROP = { x: 88, y: 12, width: 348, height: 698 }
export const SCREEN_DIR = "/videos/home-hero-screen"

// The first production deployment served Git LFS pointers at the original URLs.
export function tourMediaUrl(path) {
  return `${path}?v=6.1`
}
