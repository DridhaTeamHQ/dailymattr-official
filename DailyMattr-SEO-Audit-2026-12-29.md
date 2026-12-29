# DailyMattr | Search, News and video audit

29 December 2026 • [82 URL checks](DailyMattr-SEO-URLs-2026-12-29.csv) • [Search Console](https://search.google.com/search-console/index?resource_id=sc-domain%3Adailymattr.com)

**Main finding** — Google knew 4,270 URLs but had no recorded crawl for them. They account for 84.5% of the 5,051 excluded URLs. Prioritize the first crawl, image eligibility and video watch pages. A faster sitemap alone cannot explain a backlog reaching back to October.

## 1. What Google excluded

Page indexing report updated 25 December. Each row is a separate, overlapping filter. Do not add rows. Counts are URLs, including old addresses, redirects and listing pages.

| Filter | Indexed, approx | Awaiting crawl | Crawled, not indexed | 404 | noindex | Redirect | Different canonical | Other 4xx | Excluded |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| All known | 12,500 | 4,270 | 232 | 488 | 28 | 19 | 13 | 1 | 5,051 |
| [Main sitemap](https://search.google.com/search-console/index?resource_id=sc-domain%3Adailymattr.com&pages=SITEMAP&sitemap=https%3A%2F%2Fwww.dailymattr.com%2Fsitemap.xml) | 11,700 | 4,270 | 120 | 75 | 15 | 4 | 8 | 0 | 4,492 |
| [News archive](https://search.google.com/search-console/index?resource_id=sc-domain%3Adailymattr.com&pages=SITEMAP&sitemap=https%3A%2F%2Fwww.dailymattr.com%2Fnews%2Fsitemap-index.xml) | 11,100 | 1,949 | 95 | 0 | 10 | 0 | 3 | 0 | 2,057 |
| [October](https://search.google.com/search-console/index?resource_id=sc-domain%3Adailymattr.com&pages=SITEMAP&sitemap=https%3A%2F%2Fwww.dailymattr.com%2Fnews%2Fsitemap-2026-10.xml) | 2,610 | 530 | 11 | 0 | 0 | 0 | 0 | 0 | 541 |
| Static pages | 12 | 5 | 1 | 0 | 5 | 4 | 5 | 0 | 20 |

**Where is the backlog?** Main sitemap minus news archive leaves 2,321 pending URLs. Static pages account for only five in their own filter. Studio likely accounts for much of the gap given the sitemap structure and the examples Google lists. Do not infer an exact Studio count by subtraction. Submit [Studio XML](https://www.dailymattr.com/news-studio/sitemap.xml) separately for a direct filter. The repository shows Studio returning on Dec 21. That timing cannot explain the earlier Google News decline.

**Examples** — [Nov 2 election story](https://search.google.com/search-console/inspect?resource_id=sc-domain%3Adailymattr.com&id=xIFg3uVEYE_NwENj8tyB-Q) was known from two sitemap indexes with last crawl N/A. Its live page returned 200 and [the day archive](https://www.dailymattr.com/news/day/2026-11-02) links to it. An old Vercel referrer now returns 404. [Dec 29 Ronaldo story](https://search.google.com/search-console/inspect?resource_id=sc-domain%3Adailymattr.com&id=7khd2npI3VRPk2s2Cqq9IA) was published at 08:19 IST, had a recorded crawl at 08:58 and was indexed when checked. Last crawl does not reveal exact first crawl or indexing time.

[90-day crawl stats](https://search.google.com/search-console/settings/crawl-stats?resource_id=sc-domain%3Adailymattr.com) through Dec 27 showed 54,812 requests, 82% refresh, 18% discovery, 32% HTML, 95% HTTP 200 and 465 ms average response. The main host showed no problems. Requests include assets. The percentage is not a daily article quota. [Manual actions](https://search.google.com/search-console/manual-actions?resource_id=sc-domain%3Adailymattr.com) and [security](https://search.google.com/search-console/security-issues?resource_id=sc-domain%3Adailymattr.com) were clear. [Core Web Vitals](https://search.google.com/search-console/core-web-vitals?resource_id=sc-domain%3Adailymattr.com) had insufficient mobile and desktop field data.

## 2. News visibility and video eligibility

| 30 Nov – 27 Dec | Impressions | Clicks | Average position |
|---|---:|---:|---:|
| [Google News app and site](https://search.google.com/search-console/performance/google-news?resource_id=sc-domain%3Adailymattr.com&num_of_days=28) | 0 | 0 | — |
| [Google Search News tab](https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Adailymattr.com&num_of_days=28&search_type=NEWS) | 9 | 0 | 6.8 |
| [Web search, /news/ only](https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Adailymattr.com&num_of_days=28&page=*www.dailymattr.com%2Fnews%2F) | 70,900 | 179 | 14.4 |

All 239 Google News impressions from Oct 6 to Dec 27 fell on three days. Oct 11 had 45, Oct 17 had 4 and Nov 3 had 190. Both clicks came on Nov 3. Visibility was sporadic even before the zero period. No specific algorithmic reason or ban was reported. On Web, “freelancing second income india gen z” had 6,575 impressions at position 8.3 and just 9 clicks. Review the headline and search intent on that story.

**[Video indexing, Dec 28](https://search.google.com/search-console/video-index/drilldown?resource_id=sc-domain%3Adailymattr.com&item_key=CAQYJiAD)** — Google detected three pages and reported “Video isn't on a watch page” for all three. Home had no video URL listed. Qix had fevicol.webm and Pix had pix-entry.webm. This covers detected pages only. Qix HTML contained multiple videos. The public code reviewed had no dedicated per-video routes, VideoObject markup or XML video entries.

Give five original explainers permanent watch URLs first. Put one prominent player above the fold, with the media discoverable before a click or hover. Include a unique title, summary, captions or transcript, stable thumbnail and accessible media URL. Add VideoObject with name, thumbnailUrl, uploadDate, description, duration and contentUrl or embedUrl matching the video. Link from Qix and related articles. Include watch pages in a video sitemap. Verify the watch page itself is indexed before checking video eligibility. Leave decorative animations alone. [Google video requirements](https://developers.google.com/search/docs/appearance/video)

## 3. Metadata, images and reporting

38 articles checked, 25 regular and 13 Studio. All returned HTTP 200 with one H1, self-canonical, index/follow, distinct titles and descriptions within each group, parseable NewsArticle, dates, author, publisher, source reference and breadcrumbs. This checks the returned HTML and JSON, not full rich-result eligibility.

**Image issue** — All 74 NewsArticle image entries and 25 og:image entries across the regular sample returned HTTP 200 with X-Robots-Tag set to none. [Google interprets none as noindex, nofollow](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag). The first optimized in-page image checked on each of the 25 pages returned 200 without this header. The restriction on direct files does not block the article HTML or explain the entire crawl queue. [Example](https://www.dailymattr.com/news/14-mbbs-students-suspended-in-telangana-over-ragging-at-kamareddy-college-18156) · [Schema image](https://coggfnbqqyiqfsxvtaym.supabase.co/storage/v1/object/public/pix-media/b239e43f-dcc4-4b54-b77e-905aa2e5c488/f23bf819-258b-479b-8bd1-2346a1baf410.png) · [OG image](https://coggfnbqqyiqfsxvtaym.supabase.co/storage/v1/render/image/public/pix-media/web/edec4d7a-e380-4a57-bb02-e3027cb23af9/1-2ab3d867-7a18-4baf-b611-b87490c637d3.jpg?width=1200&resize=contain&quality=72)

In dailymattr/lib/news.ts and components/news/seo.ts, reference owned or licensed images on stable public URLs without restrictive headers. Align lead artwork, schema, OG and Twitter. [Google article guidelines](https://developers.google.com/search/docs/appearance/structured-data/article) recommend crawlable, indexable, representative images. Provide 16:9, 4:3 and 1:1 crops. Sample regular share cards were portrait 1200×2218. Check availability and rights for third-party Studio images separately.

**Titles and snippets** — Regular titles were 75–108 characters including brand after entity decoding. Google has no fixed character cutoff. All 38 descriptions ended in an ellipsis. The regular template cuts the opening points near 155 characters. Use complete summaries and lead with the main fact. Keep H1 and title consistent. [Titles](https://developers.google.com/search/docs/appearance/title-link) · [Snippets](https://developers.google.com/search/docs/appearance/snippet)

Example for article 24917

- Title — Anthropic rejects engineer’s comments on lethal AI use | dailymattr
- Description — Anthropic rejected an engineer’s suggestion that Claude could use lethal force under government oversight. The engineer made the comparison on X.

**Editorial** — Median schema articleBody was 63 words for regular stories and 53 for Studio. These are summary counts, not total visible words. All 38 used the same editorial team author and cited sources. No fixed minimum applies. Preserve brevity while adding primary documents, original quotes, independently verified facts and local implications. Give accurate author or reviewer attribution and a relevant profile. Keep the existing newsroom, corrections and support links. Studio can use reviewed_at or scraped_at for datePublished. Persist actual first public time and update dateModified for substantive edits. [News policies](https://support.google.com/news/publisher-center/answer/6204050?hl=en) · [Original reporting](https://developers.google.com/search/blog/2019/01/ways-to-succeed-in-google-news)

## 4. Discovery and technical fixes

- All 11 XML files parsed. Main index 9 child files, news archive index 6. Aug–Dec monthly files had 13,680 distinct links, day archive 134, static 32 and Studio 2,978 including topics. [48-hour feed](https://www.dailymattr.com/news/sitemap.xml) contained 223 unique URLs, 223 distinct headlines and 223 publication dates. All appeared in the monthly files too. This overlap is expected. [News sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap)
- [Robots rules](https://www.dailymattr.com/robots.txt) allow news, disallow /api/ and /__save. Regular news has clickable pagination, day archives and 18–20 news links per sampled article. Studio uses a Load more button backed by /api/news-studio in components/news-studio/feed.tsx. Add server-rendered page URLs with next and previous anchors and self-canonicals. Keep the button for visitors. Verify page 2 works without JavaScript. [Google pagination guidance](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading)
- In lib/news-studio.ts the sitemap accepts non-null summaries while the page requires meaningful text after cleanup. Use one eligibility check. The sitemap route catches failed queries and substitutes empty arrays. Serve a last known good file or temporary error instead of silently publishing partial XML. The rolling 30-day sitemap window by itself does not remove public pages.
- All 32 current static sitemap URLs returned 200 with index allowed. Reinspect older GSC exclusions before changing them. All ten sampled GSC missing URLs still ended in 404, including eight Studio stories, one regular story and /nia/ask/. The eight were absent from the current Studio sitemap. Restore accidentally lost stories, redirect moved pages only to true replacements, and leave genuinely removed content 404 or 410 with stale references removed.
- lib/xml.ts allows 300 seconds of News sitemap caching plus 600 seconds stale while revalidating. The current monthly file allows 1,800 seconds plus 3,600 stale. Studio uses an hours data cache. The CMS revalidation route expires data tags. Verify that publishing refreshes XML and listing pages at the CDN as well. Story 24917 appeared in XML within 72 seconds in one observation. This is not a sitewide guarantee.

## 5. Verification plan

1. Fix image headers and Studio pagination. Check all media and canonical URLs again. At publication, verify the live article, homepage, category and XML show the new link in under 60 seconds from two locations.
2. Submit Studio and rolling news XML separately for reporting. Keep the existing indexes. Recheck the 75 sitemap 404 and 15 noindex records against current membership. Avoid bulk deletion.
3. Record publication, first visible link, first verified Googlebot HTML request, first indexed inspection and first impression separately. Use production logs and Search Console. Compare shares crawled, indexed and shown at 15 minutes, 1 hour, 24 hours and 7 days. Track October separately.
4. Compare ten original reports with ten standard summaries on comparable subjects over 2–4 weeks. Measure News, Search News tab and Web separately. Reinspect five watch pages. [Crawl scheduling](https://developers.google.com/crawling/docs/crawl-budget) and [recrawl requests](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) do not guarantee minute-level indexing.

**Scope** — Read-only production audit. The CSV covers 38 article pages, 32 static sitemap entries, two additional archive/list pages and ten GSC missing-page examples. HTTP checks used ordinary requests, not verified Googlebot visits. Counts are snapshots. No production edits, URL submissions, paid actions or indexing requests during this audit.

