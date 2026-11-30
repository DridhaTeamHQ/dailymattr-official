// Copy for the /newsletter page. Wording follows the old site's https://www.dailymattr.com/newsletter/
// page; only the text is reused, the layout is the new site's (Support / Advertise pages).

/** Anchor the "Send me the good stuff" link in the lower band scrolls back to. */
export const subscribeId = "subscribe"

export const hero = {
  eyebrow: "Your new daily ritual",
  /** The last word is drawn in brand blue. */
  title: ["Open your inbox to", "stories that"],
  titleAccent: "mattr.",
  body: "No doomscrolling. No clutter. Unsubscribe whenever.",
}

/** The three things every issue brings; `key` picks the card's little illustration. */
export type Pledge = { key: "summary" | "checked" | "source"; title: string }

export const pledges: Pledge[] = [
  { key: "summary", title: "5 top stories summarised" },
  { key: "checked", title: "Fact checked & handpicked" },
  { key: "source", title: "Source shared" },
]

export const form = {
  badge: "Daily newsletter",
  labels: { firstName: "First name (optional)", email: "Email address" },
  placeholders: { firstName: "Your first name", email: "you@example.com" },
  submit: "Send me the good stuff",
  submitting: "Sending your invite...",
  finePrint: "By subscribing you agree to receive the daily newsletter. Unsubscribe anytime.",
  /** One per answer from the subscribe call (lib/newsletter.ts SubscribeOutcome). */
  success: {
    created: {
      title: "You’re on the list!",
      body: "Look out for a welcome note in your inbox. Good reads are on their way.",
    },
    existing: {
      title: "You’re already subscribed!",
      body: "This address is already on our list, so there’s no need to sign up again. Your next edition arrives tomorrow morning.",
    },
    resubscribed: {
      title: "Welcome back!",
      body: "We’ve switched this address back on. Good reads resume tomorrow morning.",
    },
    again: "Add another email",
  },
  errors: {
    email: "Please enter a valid email address.",
    generic: "We could not subscribe you just now. Please try again.",
  },
}

export const habit = {
  title: "We make being informed a daily habit",
  muted: "not a daily battle.",
}
