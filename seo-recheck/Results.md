# DailyMattr SEO changes and retest · 30 December 2026

## Google Search Console

[Submitted sitemaps](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Adailymattr.com) showed Success on all three feeds after submission. Google reported 8 watch pages and 8 videos, 212 recent News pages and 2,932 Studio URLs. Discovery totals can lag the live XML. Google accepted individual priority crawl requests for Amaron and the Dec 13 Samba Studio story. Neither confirmation establishes indexing.

## Locally verified website changes

The production build, TypeScript and lint completed successfully. [All 171 checks passed](verified.json). This test used a loopback server and the configured site data. Website deployment remains pending.

* The existing homepage interview category labels link directly to the three watch pages. The video panels keep their playback controls. Qix links to its five videos. All eight watch pages returned 200 with a self-canonical, a video element and VideoObject markup.
* Existing category labels connect matching News and Studio sections. News breadcrumbs retain their original destinations. The five existing Studio Up next slots can include two earlier stories. The original daily archive has no added section. Verification covered HTML structure and links, without a screenshot comparison.
* Robots lists the main sitemap. The active month, day archive, Studio and sitemap indexes refresh more frequently. Studio removes duplicate story IDs during pagination. All rolling News entries appeared in the monthly files.
* Published Pix articles with no lead photo can use their existing first slide from the approved media bucket. The CMS visibility and story text checks remain in force. Published Studio timelines can resolve after leaving the 80 most recent topics.

## All 488 Google 404 examples

The [URL register](404-resolution.csv) compares pre-deployment HTTP results with the local changes. Three already served 200. Of 485 confirmed missing, 94 returned permanent redirects locally, five articles and one timeline returned 200. The 89 story redirects use exact old paths with one matching headline slug in the same section and a verified live canonical destination. Historic article bodies were unavailable for comparison. Five additional redirects cover legacy site paths.

The other 385 have no verified replacement. Of these, 365 were absent from the public feeds, six were hidden by editors, 11 lacked required content or artwork and three were unmatched site or subdomain paths. Keep removed URLs out of the sitemap. Restore missing material through the CMS only where editorial records support republication. Avoid sending all old URLs to the homepage.

After release, retest the 100 corrected URLs on production, check newly published stories and the sitemap inventories, then review Search Console as reports refresh. Compare discovery, first crawl and indexing separately. The Dec 25 page report cannot measure the effect of these changes.
