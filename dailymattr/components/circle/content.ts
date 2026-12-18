// dailymattr Circle (/circle). All copy is from the "dailymattr Circle" brief (PDF), word for word.

/** Anchor of the invite form at the bottom of the page; every "Request an invite" button scrolls there. */
export const inviteId = "request-invite"

/** Anchor of the office photo after the intro; the hero's "Benefits" button glides there. */
export const benefitsId = "benefits"

/** Shown as a fallback if an invite request can't be sent (requests are saved for the CMS). */
export const inviteEmail = "support@dailymattr.com"

export const hero = {
  eyebrow: "dailymattr Circle",
  title: ["Real people.", "Real industries."],
  titleAccent: "Real perspectives.",
  body: "A community of professionals sharing their knowledge, experiences and opinions on what's happening across industries.",
  line: "Connect with industry peers. Share your perspective. Be part of the conversation.",
  cta: "Request an invite",
  benefits: "Benefits",
  note: "Open to professionals across industries. An invite-only program",
}

export type Industry = {
  key: "tech" | "finance" | "business" | "marketing"
  number: string
  name: string
  description: string
  roles: string[]
}

export const industryFocus = {
  eyebrow: "Industry focus",
  title: "Four industries. One professional circle.",
  body: "We're starting with four industries and bringing together people who understand them firsthand.",
  builtFor: "Built for",
  footnote:
    "From experienced specialists to senior leaders, we welcome professionals with relevant industry experience.",
}

export const industries: Industry[] = [
  {
    key: "tech",
    number: "01",
    name: "Technology & AI",
    description: "For professionals building and shaping the future of technology.",
    roles: [
      "Software Engineers",
      "AI/ML Engineers & Researchers",
      "Product Managers",
      "Data Scientists",
      "Engineering Managers",
      "Technology Heads & CTOs",
    ],
  },
  {
    key: "finance",
    number: "02",
    name: "Finance & Fintech",
    description: "For professionals working across financial markets, banking and financial technology.",
    roles: [
      "Financial & Investment Analysts",
      "Banking Professionals",
      "Risk & Compliance Managers",
      "Fintech Product Managers",
      "Finance Managers",
      "Investment Professionals",
    ],
  },
  {
    key: "business",
    number: "03",
    name: "Business & Startups",
    description: "For professionals building businesses, driving growth and making business decisions.",
    roles: [
      "Founders & Co-founders",
      "Business Development Managers",
      "Strategy & Growth Managers",
      "Operations Managers",
      "Business Heads",
      "Venture Capital Professionals",
    ],
  },
  {
    key: "marketing",
    number: "04",
    name: "Marketing & Consumer Brands",
    description:
      "For professionals building brands, understanding consumers and shaping marketing strategies.",
    roles: [
      "Brand Managers",
      "Marketing Managers & Heads",
      "Digital Marketing Professionals",
      "Consumer Insights Analysts",
      "Market Researchers",
      "Advertising & Media Professionals",
    ],
  },
]

export const builtFor = {
  eyebrow: "Specially built for",
  title: "Built for people with industry experience.",
  items: [
    { key: "pros", title: "Working Professionals", body: "People with firsthand experience and knowledge of their industries." },
    { key: "managers", title: "Managers & Team Leaders", body: "People leading teams, managing operations and making decisions." },
    { key: "founders", title: "Founders & Entrepreneurs", body: "People building businesses and navigating industry challenges." },
    { key: "research", title: "Researchers & Analysts", body: "People studying markets, identifying trends and understanding developments." },
    { key: "leaders", title: "Senior Leaders", body: "People bringing years of experience and a broader industry perspective." },
  ],
} as const

export const process = {
  eyebrow: "Member process",
  title: "Getting started is simple.",
  cta: "Join the Circle",
  steps: [
    { number: "01", title: "Apply or Request an Invite", body: "Share your professional details and area of expertise." },
    { number: "02", title: "Get Reviewed", body: "Our team reviews your application and professional background." },
    { number: "03", title: "Join the Circle", body: "Once approved, you're officially part of the community." },
    { number: "04", title: "Share Your Views", body: "Participate in relevant industry discussions and share your perspectives." },
    { number: "05", title: "Get Featured", body: "Your insights may be featured on dailymattr platforms, with your permission." },
  ],
}

export const faq = {
  eyebrow: "FAQ",
  title: "Frequently asked questions",
  items: [
    {
      q: "What is dailymattr Circle?",
      a: "It's a community of professionals who share perspectives, discuss industry developments and exchange knowledge across four industries.",
    },
    {
      q: "Who can join?",
      a: "Professionals working in Technology & AI, Finance & Fintech, Business & Startups, and Marketing & Consumer Brands can apply.",
    },
    { q: "Is membership free?", a: "Yes. Membership is completely free, with no subscriptions or paid plans." },
    {
      q: "Do I need to be a senior executive?",
      a: "No. Experienced specialists, analysts, managers, researchers, founders and senior leaders are all welcome.",
    },
    {
      q: "Do I have to contribute regularly?",
      a: "No. There are no mandatory contributions. You can participate whenever a relevant discussion interests you.",
    },
    {
      q: "Will my opinions be published?",
      a: "Selected contributions may be featured on dailymattr platforms, with your permission and appropriate credit.",
    },
    {
      q: "Can I join if I work at a large company?",
      a: "Absolutely. Professionals from startups, established companies and independent organisations are welcome.",
    },
    {
      q: "How do I join?",
      a: "Fill out the membership application. Our team will review your details and get in touch.",
    },
  ],
}

export const finalCta = {
  title: "Your industry. Your experience. Your perspective.",
  body: "Be part of a community that values what you know and what you have to say.",
  join: "Join dailymattr Circle.",
  note: "Free to join. Open to industry perspectives.",
  cta: "Request an invite",
}

/** The invite form. Field labels are UI text, not from the brief. */
export const inviteForm = {
  kicker: "Invite-only",
  title: "Request an invite",
  submit: "Request an invite",
  sending: "Sending…",
  note: "Membership is subject to application review and approval.",
  sent: {
    title: "Request received.",
    body: "Thanks for your interest in dailymattr Circle. We review every request and will reply to the email address you gave.",
    again: "Send another request",
  },
  otherIndustry: "Other",
  placeholders: {
    name: "Your full name",
    email: "you@company.com",
    phone: "+91 98765 43210",
    role: "e.g. Product Manager",
    company: "Where you work",
    industry: "Choose your industry",
    profile: "linkedin.com/in/…",
    expertise: "e.g. Payments, AI, branding",
    share: "Topics, experiences or perspectives you'd bring to the circle",
  },
}
