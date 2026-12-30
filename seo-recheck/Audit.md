# DailyMattr indexing recheck · 30 December 2026

Google can fetch both the excluded Studio story and the new Amaron watch page tested today. Both were still awaiting a recorded crawl in URL Inspection. The live tests establish current access only. Neither test puts a URL in the index.

## Where the 5,051 exclusions come from

[Search Console Pages](https://search.google.com/search-console/index?resource_id=sc-domain%3Adailymattr.com) still reports 25 December data, about 12,500 indexed and 5,051 excluded across all known URLs. Changes deployed since then cannot be evaluated from this snapshot.

| Google reason | URLs | What to do |
|---|---:|---|
| [Discovered, awaiting crawl](https://search.google.com/search-console/index/drilldown?resource_id=sc-domain%3Adailymattr.com&item_key=CAMYFiAC) | 4,270 | Prioritize first crawl. Validation began Dec 29. |
| Missing (404) | 488 | Validation failed. Compare current XML and internal links against missing URLs. Restore accidentally removed stories or redirect genuine moves. Keep intentional removals as 404 or 410. |
| Crawled, currently excluded | 232 | Compare originality, source material and overlap with indexed stories on the same topic. |
| Noindex | 28 | Check intent and remove excluded URLs from XML. |
| Redirect | 19 | Link to the final destination. |
| Different Google canonical | 13 | Compare Google's choice with internal links and sitemap URLs. |
| Other 4xx | 1 | Check access logs for the specific URL. |

84.5% of exclusions were awaiting crawl. The first ten examples were Studio stories, an ordered sample unsuitable for estimating the section's share. The [Samba story](https://search.google.com/search-console/inspect?resource_id=sc-domain%3Adailymattr.com&id=As-BErLqylRG-fjPtJm-kA) is still in Studio XML with Dec 13 lastmod. Google reported the main sitemap and Studio XML, last crawl N/A. [Live test](https://search.google.com/search-console/inspect?resource_id=sc-domain%3Adailymattr.com&id=KOW03NV2yOJL2ODkduzf1A&alt_id=As-BErLqylRG-fjPtJm-kA) passed. News story 25050 was in both feeds but still unknown minutes after publication, too soon to diagnose a persistent problem.

The [Dec 29 breakdown](../DailyMattr-SEO-Audit-2026-12-29.md) for this same reporting date counted 1,949 pending in the news archive including 530 in October. Main sitemap exclusions included 75 missing URLs and 15 noindex records. Those filtered totals overlap and reflect historical membership. The earlier crawl report showed 18% discovery and 82% refresh with no main-host issue. Google does not give a per-URL explanation for scheduling. [Crawl demand](https://developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget) depends partly on update rate, relevance and quality.

## Video

The [Dec 28 report](https://search.google.com/search-console/video-index?resource_id=sc-domain%3Adailymattr.com) shows zero indexed and three excluded because video was secondary on the page. The previous drilldown identified Home, Qix and Pix. This predates the Dec 30 successful watch sitemap submission. [Sitemaps](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Adailymattr.com) shows five discovered videos. [Live XML](https://www.dailymattr.com/watch/sitemap.xml) now has eight.

* [Amaron](https://search.google.com/search-console/inspect?resource_id=sc-domain%3Adailymattr.com&id=ZnkyGhq1dm0dSsbtA8aT4Q) was discovered via watch XML, last crawl N/A. [Google's live test](https://search.google.com/search-console/inspect?resource_id=sc-domain%3Adailymattr.com&id=UkguDI6zx5jJOpiA7iNUWA&alt_id=ZnkyGhq1dm0dSsbtA8aT4Q) found one valid video and an indexable page.
* [Reading short news](https://search.google.com/search-console/inspect?resource_id=sc-domain%3Adailymattr.com&id=_DySSGRlfQmZBDQF4yxnGw) was unknown to Google. All three interviews link to one another, but no sampled non-watch page linked directly to them in returned HTML. The homepage supplies ItemList markup. Add visible title links in components/explainers/index.tsx to /watch/reading-short-news, /watch/finding-credible-news and /watch/following-banking-and-markets. Qix already links to all five Qix pages.
* Eight watch pages returned 200 with one video element each and VideoObject metadata. All eight MP4s and eight posters served byte ranges (206). [Google video guidance](https://developers.google.com/search/docs/appearance/video) requires an indexed watch page performing well in Search before video consideration. Track pages and videos separately.

## Production checks

All 12 XML files parsed. The [main index](https://www.dailymattr.com/sitemap.xml) lists ten children. The separate news index lists six. There were 16,797 unique page URLs. Five monthly files contain 13,771 distinct stories, plus 135 day archives. All 220 rolling News entries occur in monthly XML. Studio contains 2,822 stories, 29 topics and its landing page, which also occurs in the 32 static entries. Eight watch pages complete the inventory. [Robots](https://www.dailymattr.com/robots.txt) allows public content, blocks /api/ and /__save and lists five feeds. Add the main index there for consistency. Google already has it submitted.

[155 checks](checks.csv) include 81 HTML pages, 58 distinct same-host article images and 16 video assets. All HTML returned 200 with one H1, index allowed and matching canonical after root normalization. News and Studio page two had distinct canonicals and next links. The 58 images served 206 without X-Robots-Tag. The prior image issue did not recur in this sample. External images were outside the media check. Median NewsArticle summary lengths were 67 words for 25 News stories and 54 for 13 Studio stories. These are schema excerpts, not a ranking threshold.

[48 additional Studio pages](review.csv) returned 200 with self-canonicals. Of 24 matching slug pairs after removing UUIDs, 18 had identical schema headlines. All summaries differed. Review the source, event and reporting before consolidating. These matches alone cannot account for thousands of exclusions.

## Next steps in order

1. Add the three interview links. After the next sitemap read check for eight discovered videos, inspect each watch URL, then check the updated video report.
2. Submit [Studio](https://www.dailymattr.com/news-studio/sitemap.xml) and [rolling News](https://www.dailymattr.com/news/sitemap.xml) separately for reporting. Keep current indexes. Cross-check the 404 and noindex examples against today's links before editing.
3. Link older valuable Studio stories from relevant News articles and persistent topic archives. Studio XML covers a rolling 30 days. Prioritize original facts, direct sources and substantive updates over multiple similar summaries.
4. Compare 20 News and 20 Studio URLs by age and topic weekly. Record publication, first verified Googlebot HTML fetch, URL Inspection status and impressions at 24 hours and seven days. Recheck the October backlog independently.

Read-only audit. The inventory covered all listed URLs at XML level. HTTP and Search Console checks were samples. No production changes, submissions, indexing requests or validation restarts.
