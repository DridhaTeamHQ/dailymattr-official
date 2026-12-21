// News Studio's sections, for the CMS page's server code and its filters in the browser.

/** The website's News Studio sections: the agent's feed topic and the label the site shows. */
export const studioSections = [
  { slug: "national", topic: "India", label: "National" },
  { slug: "international", topic: "World", label: "International" },
  { slug: "politics", topic: "Politics", label: "Politics" },
  { slug: "business", topic: "Business", label: "Business" },
  { slug: "sports", topic: "Sports", label: "Sports" },
  { slug: "tech", topic: "Technology", label: "Tech" },
  { slug: "science", topic: "Science", label: "Science" },
  { slug: "explained", topic: "Explained", label: "Explained" },
] as const

export const STUDIO_OTHER = { slug: "other", label: "Other" } as const
