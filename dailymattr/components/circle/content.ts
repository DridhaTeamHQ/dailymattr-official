// dailymattr Circle (/circle). All copy is from the "dailymattr Circle" brief (PDF), word for word.

/** Anchor of the invite form at the bottom of the page; every "Request an invite" button scrolls there. */
export const inviteId = "request-invite"

/** Where submitted invite requests go (opens the visitor's email app, like Support and Advertise). */
export const inviteEmail = "support@dailymattr.com"

export const hero = {
  eyebrow: "dailymattr Circle",
  title: ["Real people.", "Real industries."],
  titleAccent: "Real perspectives.",
  body: "A community of professionals sharing their knowledge, experiences and opinions on what's happening across industries.",
  line: "Connect with industry peers. Share your perspective. Be part of the conversation.",
  cta: "Request an invite",
  note: "Open to professionals across industries. An invite-only program",
}

export const intro = {
  eyebrow: "Introduction",
  titleMuted: "Beyond headlines.",
  title: "Into industry perspectives.",
  body: [
    "Every industry is constantly changing. But the people working within them often have perspectives that go beyond what we read in the news.",
    "dailymattr Circle brings these professionals together to discuss industry developments, exchange ideas and share their experiences.",
  ],
  quote: "Because some of the most valuable insights come from people on the inside.",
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

export const benefits = {
  eyebrow: "dailymattr Circle benefits",
  title: "More than just another professional network.",
  items: [
    { key: "share", title: "Share Your Perspective", body: "Give your take on important developments in your industry." },
    {
      key: "featured",
      title: "Get Featured",
      body: "Share your insights through dailymattr's editorial platforms with due credit and permission.",
    },
    { key: "connect", title: "Connect With Professionals", body: "Interact with people working across different companies and industries." },
    { key: "exchange", title: "Exchange Ideas", body: "Learn from different experiences, opinions and industry perspectives." },
    { key: "informed", title: "Stay Informed", body: "Be part of conversations around developments that matter to your field." },
  ],
} as const

export const picks = {
  eyebrow: "Circle picks",
  title: "What's happening across industries?",
  body: "Explore the kind of conversations we want to bring to the circle.",
  items: [
    { industry: "tech", title: "The AI Shift", question: "How is AI changing the way businesses work?" },
    {
      industry: "finance",
      title: "The Fintech Evolution",
      question: "What's next for digital payments, banking and financial services?",
    },
    {
      industry: "business",
      title: "The Startup Reality",
      question: "What does it take to build and grow a business in today's market?",
    },
    {
      industry: "marketing",
      title: "The Changing Consumer",
      question: "How are changing consumer preferences reshaping brands?",
    },
  ] satisfies { industry: Industry["key"]; title: string; question: string }[],
  closing: "Have a perspective? We want to hear it.",
}

export const process = {
  eyebrow: "Member process",
  title: "Getting started is simple.",
  steps: [
    { number: "01", title: "Apply or Request an Invite", body: "Share your professional details and area of expertise." },
    { number: "02", title: "Get Reviewed", body: "Our team reviews your application and professional background." },
    { number: "03", title: "Join the Circle", body: "Once approved, you're officially part of the community." },
    { number: "04", title: "Share Your Views", body: "Participate in relevant industry discussions and share your perspectives." },
    { number: "05", title: "Get Featured", body: "Your insights may be featured on dailymattr platforms, with your permission." },
  ],
}

export const membership = {
  eyebrow: "Membership",
  title: "One community. Completely free.",
  body: ["We believe good industry insights should be accessible to everyone.", "Joining dailymattr Circle is completely free."],
  closing: "Just an opportunity to connect, contribute and share what you know.",
  cta: "Join the Circle",
  note: "Membership is subject to application review and approval.",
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
      q: "Can I participate without being featured?",
      a: "Yes. You can participate in discussions without agreeing to public publication.",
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
  note: "Membership is subject to application review and approval.",
  otherIndustry: "Other",
  placeholders: {
    name: "Your full name",
    email: "you@company.com",
    role: "e.g. Product Manager",
    company: "Where you work",
    industry: "Choose your industry",
    profile: "linkedin.com/in/…",
    expertise: "Your area of expertise, and what you'd like to share with the circle",
  },
}
