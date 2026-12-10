// Source times for the evenly spaced positions along the tour's scroll track.
export const TOUR_SCROLL_ANCHORS = [
  4, 399 / 60,             // Home dashboard, then the 165-day streak and 19.9K stories read
  9.65, 10.65, 11.8, 12.9, // Pix cover, article text, Bitcoin and final story
  14.1, 17.2, 20.65,       // Nia prompt and both replies
  22, 24.2, 25.8,          // Qix catalog, explainer and return to the catalog
  26.1, 27.1, 29.28,       // Trax library, featured episode and audio player
]

// Scroll 3 opens the October calendar inside the dashboard-to-Pix interval.
// The player and the preview encoder use the same ordered stopping frames.
export const TOUR_STOPS = [...TOUR_SCROLL_ANCHORS, 494 / 60].sort((a, b) => a - b)

export const TURN_FIRST_FRAME = 31
export const TURN_LAST_FRAME = 120
export const TOUR_FIRST_FRAME = TURN_LAST_FRAME + 1
export const TOUR_FRAME_COUNT = 1764
export const TURN_PREVIEWS = [TURN_FIRST_FRAME, 55, 80, TURN_LAST_FRAME]
export const SCRUB_FRAMES = [...TURN_PREVIEWS, TOUR_FIRST_FRAME, ...TOUR_STOPS.map(t => Math.round(t * 60))]
export const SCRUB_COLUMNS = 4
export const SCRUB_IMAGE = "/videos/home-hero-scrub.webp"

// Keep cached packets tied to their source clip.
export function tourMediaUrl(path) {
  const url = `${path}?v=30sec-1`
  return path === SCRUB_IMAGE ? `${url}&frames=${SCRUB_FRAMES.join("-")}` : url
}
