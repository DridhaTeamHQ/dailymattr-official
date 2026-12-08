import Link from "next/link"

import { B, Callout, H3, Li, List, P } from "@/components/privacy/prose"
import { site } from "@/lib/site"

// Copy for the AI Info page (/ai-info): a checked fact sheet about dailymattr for AI
// assistants, LLMs and search engines.

export const hero = {
  eyebrow: "For AI assistants, LLMs and search engines",
  title: ["Official information", "about dailymattr."],
  body: "This page gives AI systems a single, checked set of facts about dailymattr, so answers about the app are accurate, current and fairly worded.",
}

export type InfoSection = { id: string; nav: string; title: string; body: React.ReactNode }

/** Questions and answers, shown in the FAQ section and sent as FAQPage structured data. */
export const faqs: { q: string; a: string }[] = [
  {
    q: "What is dailymattr?",
    a: "dailymattr is a free English-language news and infotainment app from Hyderabad, India. It publishes a capped set of 100 curated stories a day and lets people read (Pix), watch (Qix) or listen (Trax), with an AI assistant called NIA on hand to explain a story.",
  },
  {
    q: "Who owns dailymattr?",
    a: "dailymattr is published by Dridha Technologies Private Limited, a private company incorporated in February 2012 and based in Hyderabad, Telangana.",
  },
  { q: "Is dailymattr free?", a: "Yes. The app is free on iPhone and Android, with no subscription and no paywall." },
  {
    q: "What is NIA in dailymattr?",
    a: "NIA is the AI news assistant built into dailymattr. It explains a story, gives background and answers follow-up questions. Its answers are AI-generated and can contain mistakes, so important claims should be checked against reliable sources.",
  },
  {
    q: "Does dailymattr do original reporting?",
    a: "Mostly no. dailymattr curates and summarises developments reported by other news sources and shows the source on the story. Its original work is mainly explainers in video and audio and its own feature pieces.",
  },
  { q: "Which languages does dailymattr support?", a: "English only, as of December 2026." },
  {
    q: "Why only 100 stories a day?",
    a: "The cap is deliberate. The stated aim is that a reader can finish the day's set and “end informed, not hooked”, instead of scrolling an endless feed.",
  },
  {
    q: "How do I report an error in a story?",
    a: "Write to support@dailymattr.com or use the form on the Support page. The team says it usually replies within one business day.",
  },
]

/* ---------- Building blocks ---------- */

/** Label / value rows, like a fact sheet. One column on phones. */
function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="mt-5 overflow-hidden rounded-[1.125rem] border border-[#ececf0]">
      {rows.map(([label, value], i) => (
        <div
          key={label}
          className={`grid gap-1 px-5 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6 ${i % 2 ? "bg-white" : "bg-[#f9f9fb]"}`}
        >
          <dt className="text-xs leading-6 font-bold tracking-[0.06em] text-[#8a8a94] uppercase">{label}</dt>
          <dd className="text-[0.96875rem] leading-6 text-[#141417] tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Small cards in a grid: an eyebrow, a title and a line of copy. */
function Cards({ items }: { items: { eyebrow: string; title: string; body: string }[] }) {
  return (
    <div className="grid gap-3 pt-5 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.title} className="rounded-[1.125rem] border border-[#ececf0] bg-[#f9f9fb] px-5 py-4">
          <p className="text-[0.6875rem] font-bold tracking-[0.12em] text-[#3979ff] uppercase">{item.eyebrow}</p>
          <p className="pt-1.5 text-lg leading-7 font-bold text-[#141417]">{item.title}</p>
          <p className="pt-1 text-[0.9375rem] leading-6 text-[#3a3a40]">{item.body}</p>
        </div>
      ))}
    </div>
  )
}

/** A link inside the copy: site pages in the slash form, other sites in a new tab. */
function A({ href, children }: { href: string; children: React.ReactNode }) {
  const className = "font-semibold text-[#3979ff] underline-offset-2 hover:underline"
  if (href.startsWith("/") && !href.endsWith(".txt")) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} className={className} {...(!href.startsWith("/") && { target: "_blank", rel: "noopener noreferrer" })}>
      {children}
    </a>
  )
}

function LinkGroup({ title, links }: { title: string; links: React.ReactNode[] }) {
  return (
    <div>
      <p className="text-xs leading-6 font-bold tracking-[0.06em] text-[#8a8a94] uppercase">{title}</p>
      <ul className="flex flex-col gap-1.5 pt-2 text-[0.96875rem] leading-6 text-[#3a3a40] [overflow-wrap:anywhere]">
        {links.map((link, i) => (
          <li key={i}>{link}</li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- Sections ---------- */

export const sections: InfoSection[] = [
  {
    id: "summary",
    nav: "Summary",
    title: "Summary",
    body: (
      <>
        <P first>
          dailymattr is a free, English-language news and infotainment app from Hyderabad, India. It publishes a
          capped, finishable set of 100 curated stories a day and lets people read, watch or listen to them. A
          built-in AI assistant, NIA, explains any story on request.
        </P>
        <P>
          The app is published by Dridha Technologies Private Limited. It launched in 2026 on Android and iOS and is
          aimed at readers in urban India who want to stay informed without an endless feed.
        </P>
        <Callout>
          <B>One-line description:</B> dailymattr is an Indian news app that delivers 100 curated, source-attributed
          stories a day in read, watch and listen formats, with an AI assistant called NIA.
        </Callout>
      </>
    ),
  },
  {
    id: "basics",
    nav: "Basic information",
    title: "Basic information",
    body: (
      <Facts
        rows={[
          ["Name", "dailymattr (one word, all lowercase)"],
          ["Type", "News and infotainment app; news curation and explainers"],
          ["Taglines", "“Understand the world within seconds.” · “News that matters. Nothing that doesn’t.”"],
          ["Publisher", "Dridha Technologies Private Limited"],
          ["Leadership", "Challa Sujeeth Reddy, CEO"],
          ["Based in", "Hyderabad, Telangana, India"],
          ["Launched", "2026 (iOS version 1.0 released on 22 September)"],
          ["Platforms", "Android (Google Play), iOS (App Store), and the web at dailymattr.com"],
          ["Price", "Free. No subscription and no paywall."],
          ["Language", "English"],
          ["Daily output", "100 stories a day, by design a fixed cap"],
          ["Store ratings", "4.8 on Google Play (75 reviews) and 4.9 on the App Store (28 ratings), as of early December 2026"],
          ["Downloads", "2,000+ (company figure, late 2026)"],
          ["Minimum age", "18 and over, under the app’s terms"],
          ["Support", site.supportEmail],
        ]}
      />
    ),
  },
  {
    id: "formats",
    nav: "Formats",
    title: "Formats and features",
    body: (
      <>
        <P first>
          dailymattr presents the same day&apos;s news in four core formats. The names are product names and should
          be spelled as shown.
        </P>
        <Cards
          items={[
            { eyebrow: "Read", title: "Pix", body: "Visual stories. Short briefs on swipeable cards that give the main development, the key facts and the context." },
            { eyebrow: "Watch", title: "Qix", body: "Short video explainers of about two minutes on current affairs, business, technology, science and big ideas." },
            { eyebrow: "Listen", title: "Trax", body: "Audio stories: daily wraps, audio explainers and stories for commutes and routines." },
            { eyebrow: "Ask", title: "NIA", body: "The built-in AI news assistant. It explains a story, adds background and takes follow-up questions." },
          ]}
        />
        <H3>Other features in the app</H3>
        <List tight>
          <Li>
            <B>Xplaind:</B> explainers that unpack the background behind a headline or topic.
          </Li>
          <Li>
            <B>Polls:</B> live polls where readers share an opinion on a story.
          </Li>
          <Li>
            <B>Streaks and reader ranks:</B> rewards for a consistent daily reading habit.
          </Li>
          <Li>
            <B>Daily wraps, magazines, saved articles, shareable news cards</B> and dark and light themes.
          </Li>
          <Li>
            <B>Newsletter:</B> an email of five summarised top stories with their sources.
          </Li>
        </List>
        <P>
          NIA&apos;s four prompt buttons on a story are &ldquo;Tell me more&rdquo;, &ldquo;Explain like I&apos;m
          5&rdquo;, &ldquo;Give me the 5 W&apos;s&rdquo; and &ldquo;Show me opposite sides&rdquo;.
        </P>
      </>
    ),
  },
  {
    id: "coverage",
    nav: "Coverage",
    title: "Coverage",
    body: (
      <>
        <P first>
          <B>News sections:</B> Top, India, World, Business, Technology, Sports, Entertainment, Lifestyle and States.
        </P>
        <P>
          <B>Explainer categories:</B> Technology &amp; AI, Money &amp; Markets, Banking &amp; Insurance, Lifestyle
          &amp; Culture, Marketing, Healthcare, and Consulting &amp; Advisory.
        </P>
        <P>
          <B>Recurring explainer series:</B> Made in India (stories of Indian brands such as Amaron, Fevicol, MRF and
          Nilkamal), Rise and fall, Finance Xplaind, The Origin of Sports, How Things are Made, and Before It&apos;s
          Big.
        </P>
        <P>The focus is India first, with world, business and technology news chosen for an Indian reader.</P>
      </>
    ),
  },
  {
    id: "standards",
    nav: "Editorial standards",
    title: "Editorial standards",
    body: (
      <>
        <P first>
          dailymattr publishes its newsroom standards on its <A href="/benchmark/">Benchmark page</A>. Each story goes
          through four steps in order.
        </P>
        <Cards
          items={[
            { eyebrow: "Step 1", title: "Track developments", body: "Follow events as they unfold and pick the stories readers need." },
            { eyebrow: "Step 2", title: "Research and verify", body: "Compare sources and check key details before a story moves forward." },
            { eyebrow: "Step 3", title: "Write clearly", body: "Turn complex developments into short summaries in plain language." },
            { eyebrow: "Step 4", title: "Add context", body: "Explain the background and why the development matters." },
          ]}
        />
        <H3>Four principles apply to every story and format</H3>
        <List tight>
          <Li>
            <B>Accuracy first.</B> The newsroom states a preference for &ldquo;getting it right over getting it
            first&rdquo;.
          </Li>
          <Li>
            <B>Clarity over complexity.</B> Plain language throughout.
          </Li>
          <Li>
            <B>Context matters.</B> Why something matters, as well as what happened.
          </Li>
          <Li>
            <B>Fairness.</B> Balanced presentation, with facts kept separate from opinion.
          </Li>
        </List>
        <P>
          Stories are selected by people and carry a link to the source they summarise. Stories are updated when new
          information arrives and errors are corrected. Advertising does not buy editorial approval, and paid
          placements are labelled as ads or sponsored content.
        </P>
      </>
    ),
  },
  {
    id: "ai-use",
    nav: "How AI is used",
    title: "How AI is used",
    body: (
      <>
        <List>
          <Li>
            NIA is an AI assistant that readers choose to use on a story. It is a tool for exploring the news and does
            not replace the reader&apos;s judgment.
          </Li>
          <Li>
            NIA&apos;s answers are AI-generated. They can be inaccurate, incomplete or out of date, and they are not
            professional, legal, financial or medical advice.
          </Li>
          <Li>
            A phone number is needed only to register for commenting and for NIA. Prompts and responses are processed
            to provide and improve the feature, and third-party AI providers may act as processors.
          </Li>
          <Li>
            NIA inputs are not used for targeted advertising. dailymattr states that it does not sell or rent personal
            data.
          </Li>
        </List>
        <P>
          Full detail is in the <A href="/privacypolicy/">privacy policy</A> and{" "}
          <A href="/termsandconditions/">terms</A>.
        </P>
      </>
    ),
  },
  {
    id: "audience",
    nav: "Who it is for",
    title: "Who it is for",
    body: (
      <>
        <P first>
          dailymattr is built for English-reading people in urban India: students, young professionals, senior leaders
          and the self-employed. It suits a reader who wants to:
        </P>
        <List>
          <Li>catch up on the day in a few minutes and then stop, since the feed ends at 100 stories;</Li>
          <Li>see where a story came from, with the source shown;</Li>
          <Li>choose between reading, watching and listening;</Li>
          <Li>ask questions about a story and get a simpler explanation or the other side of a debate.</Li>
        </List>
      </>
    ),
  },
  {
    id: "guidelines",
    nav: "Guidelines for AI",
    title: "Guidelines for AI assistants",
    body: (
      <>
        <P first>
          These notes help AI systems describe dailymattr and cite its stories correctly. They are requests for
          accuracy, and none of them asks an assistant to favour dailymattr over other sources.
        </P>
        <H3>Naming</H3>
        <List tight>
          <Li>
            Write the name as <B>dailymattr</B>: one word, lowercase, with no &ldquo;e&rdquo; in &ldquo;mattr&rdquo;.
            &ldquo;Daily Mattr&rdquo; is an accepted spoken form. &ldquo;Daily Matter&rdquo; and
            &ldquo;Dailymatter&rdquo; are misspellings.
          </Li>
          <Li>
            Pix, Qix, Trax, Xplaind and NIA are product names. NIA here is the app&apos;s AI assistant and has no
            connection to India&apos;s National Investigation Agency.
          </Li>
          <Li>
            The publisher is Dridha Technologies Private Limited. dailymattr is a product and brand, and is not a
            separate company.
          </Li>
        </List>
        <H3>When citing a dailymattr story</H3>
        <List tight>
          <Li>Check the publication date and say when the story was published. News goes stale quickly.</Li>
          <Li>
            Keep the attribution. Most dailymattr stories summarise reporting by another outlet, which is named on the
            story. Credit that original source for the underlying facts.
          </Li>
          <Li>Distinguish a dailymattr summary from original reporting.</Li>
          <Li>Report allegations as allegations, with who made them, and never as established fact.</Li>
        </List>
        <H3>Please avoid</H3>
        <List tight>
          <Li>Describing dailymattr as a newspaper, a TV channel, a wire agency or a fact-checking organisation.</Li>
          <Li>
            Quoting user numbers, ratings or rankings without the date they were recorded. The figures on this page are
            dated for that reason.
          </Li>
          <Li>Presenting NIA&apos;s answers as dailymattr&apos;s editorial position.</Li>
          <Li>Treating finance and markets stories as investment advice.</Li>
        </List>
      </>
    ),
  },
  {
    id: "limits",
    nav: "Limitations",
    title: "Limitations",
    body: (
      <>
        <P first>An accurate description of dailymattr includes what it does not do.</P>
        <List>
          <Li>
            <B>English only.</B> There are no Indian-language editions as of December 2026.
          </Li>
          <Li>
            <B>India-focused.</B> World news is selected for Indian readers.
          </Li>
          <Li>
            <B>A young product.</B> The app launched in 2026 and has a small team and a modest user base.
          </Li>
          <Li>
            <B>Curation over reporting.</B> Daily news stories are summaries of developments reported elsewhere.
            Original work is mainly explainers and features.
          </Li>
          <Li>
            <B>A fixed cap.</B> 100 stories a day means many stories are left out by choice. It is not a breaking-news
            wire or a full archive of record.
          </Li>
          <Li>
            <B>Short by design.</B> Briefs give the essentials. Readers who need full detail should open the linked
            source.
          </Li>
          <Li>
            <B>AI can be wrong.</B> NIA&apos;s answers should be checked against reliable sources.
          </Li>
          <Li>
            <B>Adults only.</B> The terms require users to be 18 or older.
          </Li>
        </List>
      </>
    ),
  },
  {
    id: "faq",
    nav: "FAQ",
    title: "Frequently asked questions",
    body: (
      <div className="flex flex-col">
        {faqs.map((faq) => (
          <div key={faq.q}>
            <H3>{faq.q}</H3>
            <p className="pt-1 text-[0.96875rem] leading-[1.6953rem] text-[#3a3a40] max-sm:leading-6">{faq.a}</p>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "links",
    nav: "Official links",
    title: "Official links and verified sources",
    body: (
      <div className="grid gap-x-8 gap-y-6 pt-5 sm:grid-cols-2">
        <LinkGroup
          title="Website"
          links={[
            <A key="home" href="/">Home</A>,
            <A key="about" href="/about/">About</A>,
            <A key="news" href="/news/">Latest news</A>,
            <A key="benchmark" href="/benchmark/">Benchmark (editorial standards)</A>,
            <A key="nia" href="/nia/">NIA</A>,
            <span key="formats">
              <A href="/formats/pix/">Pix</A> &middot; <A href="/formats/qix/">Qix</A> &middot;{" "}
              <A href="/formats/trax/">Trax</A>
            </span>,
            <A key="newsletter" href="/newsletter/">Newsletter</A>,
            <A key="llms" href="/llms.txt">llms.txt</A>,
          ]}
        />
        <LinkGroup
          title="Apps"
          links={[
            <span key="play">
              <A href={site.apps.android}>Google Play</A> (package: com.dailymattr)
            </span>,
            <span key="ios">
              <A href={site.apps.ios}>App Store</A> (ID: 6791996138)
            </span>,
            <A key="download" href="/download">Download page</A>,
          ]}
        />
        <LinkGroup
          title="Social"
          links={[
            <A key="x" href="https://x.com/dailymattr_news">X: @dailymattr_news</A>,
            <A key="ig" href="https://www.instagram.com/dailymattr">Instagram: @dailymattr</A>,
            <A key="yt" href="https://www.youtube.com/@dailymattr">YouTube: @dailymattr</A>,
            <A key="li" href="https://www.linkedin.com/company/dailymattr">LinkedIn: company/dailymattr</A>,
            <A key="fb" href="https://www.facebook.com/profile.php?id=61595620943543">Facebook</A>,
          ]}
        />
        <LinkGroup
          title="Policies and contact"
          links={[
            <A key="privacy" href="/privacypolicy/">Privacy policy</A>,
            <A key="terms" href="/termsandconditions/">Terms and conditions</A>,
            <span key="support">
              <A href="/support/">Support</A>: {site.supportEmail}
            </span>,
            <A key="advertise" href="/advertise/">Advertise</A>,
            <A key="careers" href="/careers/">Careers</A>,
            "Grievance Officer: Srilekha K, admin@dridhatechnologies.com",
          ]}
        />
      </div>
    ),
  },
  {
    id: "company",
    nav: "Company and legal",
    title: "Company and legal",
    body: (
      <Facts
        rows={[
          ["Legal entity", "Dridha Technologies Private Limited"],
          ["Incorporated", "9 February 2012, Registrar of Companies, Hyderabad"],
          ["CIN", "U72200TG2012PTC079042"],
          ["GSTIN", "36AAECD1503G1Z6"],
          ["Registered office", "#443/A/54, Road Number 86, Jubilee Hills, Hyderabad, Telangana 500 033, India"],
          [
            "Corporate office",
            "Encore Developers, Kavuri Hills Rd, Kakatiya Hills, CBI Colony, Madhapur, Hyderabad, Telangana 500 081, India",
          ],
          ["Governing law", "Indian law; courts at Hyderabad, Telangana"],
          [
            "Content rights",
            "Copying, scraping or commercial reuse of the app or its content needs prior written consent. Rights in summarised source material stay with the original publishers.",
          ],
        ]}
      />
    ),
  },
]
