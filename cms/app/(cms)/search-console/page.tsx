import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { format, parseISO } from "date-fns"
import { CircleAlert, CircleCheck, ExternalLink, Eye, Hash, MousePointerClick, Percent } from "lucide-react"

import { PageHeader } from "@/components/cms/page-header"
import { StatCard } from "@/components/cms/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { requireAdmin } from "@/lib/dal"
import {
  getConnection,
  listSites,
  loadReport,
  loadSitemaps,
  oauthConfigured,
  RANGES,
  SEARCH_TYPES,
  SearchConsoleError,
  type Connection,
  type Part,
  type PerformanceRow,
  type RangeKey,
  type SearchType,
  type Sitemap,
  type Totals,
} from "@/lib/search-console"
import { cn } from "@/lib/utils"

import { DisconnectButton, SitePicker } from "./connection-controls"
import { DownloadCsv } from "./download-csv"
import { InspectForm } from "./inspect-form"
import { TrendChart } from "./trend-chart"

export const metadata: Metadata = { title: "Search Console" }

const number = new Intl.NumberFormat("en-IN")
const percent = (ctr: number) => `${(ctr * 100).toFixed(1)}%`
const position = (value: number) => value.toFixed(1)

/** Admins only: everything Google's Search Console API gives about the website. */
export default function SearchConsolePage({ searchParams }: PageProps<"/search-console">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Search Console"
        description="How the website does in Google: Search, Discover and Google News traffic, index status and sitemaps."
      />
      <Suspense fallback={<PageSkeleton />}>
        <SearchConsoleBody searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

/** What the "Connect Google" round trip reports back in the address (?connected=1, ?error=...). */
const notices: Record<string, string> = {
  oauth: "The CMS's Google sign-in settings (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, AUTH_SECRET) aren't set.",
  denied: "Google access wasn't allowed, so nothing was connected.",
  state: "That sign-in link expired or didn't come from this browser. Please connect again.",
}

const isType = (v: unknown): v is SearchType => typeof v === "string" && v in SEARCH_TYPES
const isRange = (v: unknown): v is RangeKey => typeof v === "string" && v in RANGES

async function SearchConsoleBody({ searchParams }: Pick<PageProps<"/search-console">, "searchParams">) {
  await requireAdmin()
  const params = await searchParams
  const errorKey = typeof params.error === "string" ? params.error : null
  const errorText =
    errorKey === "connect" && typeof params.message === "string" ? params.message.slice(0, 400) : errorKey ? notices[errorKey] : null
  const type: SearchType = isType(params.type) ? params.type : "web"
  const range: RangeKey = isRange(params.range) ? params.range : "28d"

  if (!oauthConfigured()) return <NotConnected notice={notices.oauth} />
  const connection = await getConnection()
  if (!connection) return <NotConnected notice={errorText} />

  let sites: string[] = []
  try {
    sites = (await listSites()).map((s) => s.siteUrl)
  } catch (error) {
    return <LoadError connection={connection} sites={[]} error={error} />
  }
  const site = connection.siteUrl
  if (!site) {
    return (
      <div className="flex flex-col gap-6">
        <ConnectionBar connection={connection} sites={sites} />
        <Alert>
          <CircleAlert />
          <AlertTitle>Choose the website&apos;s property</AlertTitle>
          <AlertDescription>
            {sites.length
              ? "This Google account has no dailymattr property in Search Console. Choose one above, or connect an account that has dailymattr."
              : "This Google account can't see any Search Console property. Disconnect and connect the account that has dailymattr in Search Console."}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const [report, sitemaps] = await Promise.all([
    loadReport(site, type, range),
    loadSitemaps(site).then(
      (data) => ({ ok: true as const, data }),
      (error) => ({ ok: false as const, error: error instanceof SearchConsoleError ? error.message : "Couldn't load the sitemaps." })
    ),
  ])
  // Google refusing every part means the connection itself is the problem: show that once.
  if (!report.totals.ok && !report.pages.ok && !sitemaps.ok) {
    return <LoadError connection={connection} sites={sites} error={new SearchConsoleError(report.totals.error)} />
  }
  const hasQueries = SEARCH_TYPES[type].hasQueries
  const dates = `${format(parseISO(report.startDate), "d MMM yyyy")} - ${format(parseISO(report.endDate), "d MMM yyyy")}`
  const previous = report.previousTotals.ok ? report.previousTotals.data : null

  return (
    <div className="flex flex-col gap-8">
      {params.connected === "1" && (
        <Alert>
          <CircleCheck />
          <AlertTitle>Search Console connected</AlertTitle>
          <AlertDescription>The CMS now reads {site} through {connection.googleEmail}.</AlertDescription>
        </Alert>
      )}
      <ConnectionBar connection={connection} sites={sites} />

      <section className="flex flex-col gap-4">
        <Filters type={type} range={range} />
        <p className="text-sm text-muted-foreground">
          {SEARCH_TYPES[type].label}, {dates}. Compared with the {RANGES[range].label} before. The last two days are
          still being counted by Google.
        </p>
        <PartError part={report.totals} />
        {report.totals.ok && (
          <div className={cn("grid gap-4 sm:grid-cols-2", hasQueries ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
            <StatCard
              label="Clicks"
              value={number.format(report.totals.data.clicks)}
              icon={MousePointerClick}
              tone="blue"
              footer={<Change now={report.totals.data.clicks} before={previous?.clicks} />}
            />
            <StatCard
              label="Impressions"
              value={number.format(report.totals.data.impressions)}
              icon={Eye}
              tone="violet"
              footer={<Change now={report.totals.data.impressions} before={previous?.impressions} />}
            />
            <StatCard
              label="Click-through rate"
              value={percent(report.totals.data.ctr)}
              icon={Percent}
              tone="teal"
              footer={<Change now={report.totals.data.ctr} before={previous?.ctr} />}
            />
            {hasQueries && (
              <StatCard
                label="Average position"
                value={position(report.totals.data.position)}
                icon={Hash}
                tone="orange"
                footer={<Change now={report.totals.data.position} before={previous?.position} lowerIsBetter />}
              />
            )}
          </div>
        )}
      </section>

      <Section title="Day by day" description="Clicks and impressions each day.">
        <PartError part={report.daily} />
        {report.daily.ok &&
          (report.daily.data.length ? (
            <Card>
              <CardContent>
                <TrendChart rows={report.daily.data} />
              </CardContent>
            </Card>
          ) : (
            <EmptyCard text="No data for these dates." />
          ))}
      </Section>

      <Section title="Breakdown" description="Top searches, pages, countries, devices and result types. Download any table as CSV.">
        <Breakdown report={report} hasQueries={hasQueries} />
      </Section>

      <Section
        title="Index status"
        description="Ask Google whether pages are indexed, why not if they aren't, when they were last crawled, and which pages link to them."
      >
        <InspectForm />
      </Section>

      <Section title="Sitemaps" description="Sitemaps submitted to Google, what's in them, and when Google last read them.">
        {sitemaps.ok ? <SitemapTable sitemaps={sitemaps.data} /> : <PartError part={sitemaps} />}
      </Section>

      <OnlyInSearchConsole site={site} />
    </div>
  )
}

/** Search type and date range, as links so the page stays a plain server page. */
function Filters({ type, range }: { type: SearchType; range: RangeKey }) {
  const href = (t: SearchType, r: RangeKey) => `/search-console?type=${t}&range=${r}`
  const pill = (active: boolean) =>
    cn(
      "rounded-full border px-3 py-1 text-sm transition-colors",
      active ? "border-foreground bg-foreground text-background" : "bg-card text-muted-foreground hover:text-foreground"
    )
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" aria-label="Where in Google">
        {(Object.keys(SEARCH_TYPES) as SearchType[]).map((t) => (
          <Link key={t} href={href(t, range)} className={pill(t === type)} aria-current={t === type ? "page" : undefined}>
            {SEARCH_TYPES[t].label}
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" aria-label="Dates">
        {(Object.keys(RANGES) as RangeKey[]).map((r) => (
          <Link key={r} href={href(type, r)} className={pill(r === range)} aria-current={r === range ? "page" : undefined}>
            {RANGES[r].label}
          </Link>
        ))}
      </div>
    </div>
  )
}

/** "+12% vs before", green when it got better (for position, lower is better). */
function Change({ now, before, lowerIsBetter = false }: { now: number; before?: number; lowerIsBetter?: boolean }) {
  if (before == null) return null
  if (before === 0) return <span>{now === 0 ? "No change" : "New in this period"}</span>
  const change = (now - before) / before
  if (Math.abs(change) < 0.0005) return <span>No change</span>
  const better = lowerIsBetter ? change < 0 : change > 0
  return (
    <span className={better ? "text-success" : "text-destructive"}>
      {change > 0 ? "+" : ""}
      {(change * 100).toFixed(1)}% vs before
    </span>
  )
}

function PartError({ part }: { part: Part<unknown> | null }) {
  if (!part || part.ok) return null
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>Couldn&apos;t load this</AlertTitle>
      <AlertDescription>{part.error}</AlertDescription>
    </Alert>
  )
}

type Report = Awaited<ReturnType<typeof loadReport>>

/** The report's tables, one tab each. */
function Breakdown({ report, hasQueries }: { report: Report; hasQueries: boolean }) {
  const tabs: { key: string; label: string; part: Part<PerformanceRow[]>; column: string; show: (key: string) => React.ReactNode }[] = [
    ...(hasQueries && report.queries ? [{ key: "queries", label: "Searches", part: report.queries, column: "Search", show: (k: string) => k }] : []),
    { key: "pages", label: "Pages", part: report.pages, column: "Page", show: (k: string) => <PageLink url={k} /> },
    { key: "countries", label: "Countries", part: report.countries, column: "Country", show: countryName },
    ...(report.devices ? [{ key: "devices", label: "Devices", part: report.devices, column: "Device", show: words }] : []),
    ...(hasQueries && report.appearance
      ? [{ key: "appearance", label: "Search appearance", part: report.appearance, column: "Shown as", show: words }]
      : []),
    {
      key: "dates",
      label: "Days",
      part: report.daily.ok ? { ok: true as const, data: [...report.daily.data].reverse() } : report.daily,
      column: "Date",
      show: (k: string) => format(parseISO(k), "EEE d MMM yyyy"),
    },
  ]
  return (
    <Tabs defaultValue={tabs[0].key}>
      <TabsList className="flex-wrap">
        {tabs.map((t) => (
          <TabsTrigger key={t.key} value={t.key}>
            {t.label}
            {t.part.ok && <span className="text-muted-foreground tabular-nums">{t.part.data.length}</span>}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.key} value={t.key} className="mt-3">
          {t.part.ok ? (
            <PerformanceTable
              rows={t.part.data}
              label={t.column}
              show={t.show}
              showPosition={hasQueries}
              csvName={`search-console-${report.type}-${t.key}-${report.startDate}-to-${report.endDate}.csv`}
            />
          ) : (
            <PartError part={t.part} />
          )}
        </TabsContent>
      ))}
    </Tabs>
  )
}

function PerformanceTable({
  rows,
  label,
  show,
  showPosition,
  csvName,
}: {
  rows: PerformanceRow[]
  label: string
  show: (key: string) => React.ReactNode
  showPosition: boolean
  csvName: string
}) {
  if (!rows.length) return <EmptyCard text="No data for these dates." />
  const csv = rows.map((r) => ({
    [label.toLowerCase()]: r.key,
    clicks: r.clicks,
    impressions: r.impressions,
    ctr: r.ctr.toFixed(4),
    ...(showPosition && { position: r.position.toFixed(1) }),
  }))
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <DownloadCsv rows={csv} filename={csvName} />
      </div>
      <div className="max-h-[36rem] overflow-auto rounded-xl border bg-card">
        <Table>
          <TableHeader className="sticky top-0 bg-card">
            <TableRow>
              <TableHead>{label}</TableHead>
              <TableHead className="text-right">Clicks</TableHead>
              <TableHead className="text-right">Impressions</TableHead>
              <TableHead className="text-right">CTR</TableHead>
              {showPosition && <TableHead className="text-right">Position</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.key}>
                <TableCell className="max-w-96 truncate" title={row.key}>
                  {show(row.key)}
                </TableCell>
                <TableCell className="text-right tabular-nums">{number.format(row.clicks)}</TableCell>
                <TableCell className="text-right tabular-nums">{number.format(row.impressions)}</TableCell>
                <TableCell className="text-right tabular-nums">{percent(row.ctr)}</TableCell>
                {showPosition && <TableCell className="text-right tabular-nums">{position(row.position)}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

function PageLink({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer noopener" className="text-primary underline-offset-2 hover:underline">
      {shortUrl(url)}
    </a>
  )
}

/** The URL without the site's origin, so long addresses fit: "https://www.dailymattr.com/news/" -> "/news/". */
function shortUrl(url: string) {
  try {
    const u = new URL(url)
    return `${u.pathname}${u.search}` || "/"
  } catch {
    return url
  }
}

/** Google's enum values in plain words ("RICHCARD" -> "Richcard", "MOBILE" -> "Mobile"). */
function words(value: string) {
  const text = value.replace(/_/g, " ").toLowerCase()
  return text ? text[0].toUpperCase() + text.slice(1) : "-"
}

/** Search Console names countries by three-letter codes ("ind"); the common ones by name. */
const COUNTRIES: Record<string, string> = {
  ind: "India", usa: "United States", gbr: "United Kingdom", are: "United Arab Emirates", sau: "Saudi Arabia",
  can: "Canada", aus: "Australia", sgp: "Singapore", pak: "Pakistan", bgd: "Bangladesh", npl: "Nepal",
  lka: "Sri Lanka", qat: "Qatar", kwt: "Kuwait", omn: "Oman", bhr: "Bahrain", deu: "Germany", fra: "France",
  nld: "Netherlands", irl: "Ireland", ita: "Italy", esp: "Spain", che: "Switzerland", swe: "Sweden",
  nzl: "New Zealand", mys: "Malaysia", idn: "Indonesia", phl: "Philippines", tha: "Thailand", jpn: "Japan",
  kor: "South Korea", chn: "China", hkg: "Hong Kong", twn: "Taiwan", zaf: "South Africa", nga: "Nigeria",
  ken: "Kenya", egy: "Egypt", bra: "Brazil", mex: "Mexico", rus: "Russia", tur: "Turkey", isr: "Israel",
  irn: "Iran", afg: "Afghanistan", mmr: "Myanmar", vnm: "Vietnam", btn: "Bhutan", mdv: "Maldives", zzz: "Unknown region",
}
const countryName = (code: string) => COUNTRIES[code.toLowerCase()] ?? code.toUpperCase()

/** Who is connected, which property is shown, and Disconnect. */
function ConnectionBar({ connection, sites }: { connection: Connection; sites: string[] }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
      <p className="text-sm">
        <span className="text-muted-foreground">Connected as </span>
        <span className="font-medium">{connection.googleEmail}</span>
        <span className="text-muted-foreground"> · by {connection.connectedBy}</span>
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {sites.length > 0 && <SitePicker sites={sites} current={connection.siteUrl} />}
        <DisconnectButton email={connection.googleEmail} />
      </div>
    </div>
  )
}

function LoadError({ connection, sites, error }: { connection: Connection; sites: string[]; error: unknown }) {
  if (!(error instanceof SearchConsoleError)) console.error("[search-console] Loading failed:", error)
  const message = error instanceof SearchConsoleError ? error.message : "Couldn't reach Google Search Console. Please try again."
  return (
    <div className="flex flex-col gap-6">
      <ConnectionBar connection={connection} sites={sites} />
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>Couldn&apos;t load Search Console data</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
      </Alert>
    </div>
  )
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

function EmptyCard({ text }: { text: string }) {
  return <div className="rounded-xl border bg-card px-4 py-10 text-center text-sm text-muted-foreground">{text}</div>
}

function SitemapTable({ sitemaps }: { sitemaps: Sitemap[] }) {
  if (!sitemaps.length) return <EmptyCard text="No sitemaps have been submitted for this property." />
  const when = (iso: string | null) => (iso ? format(new Date(iso), "d MMM yyyy, h:mm a") : "-")
  return (
    <div className="overflow-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Sitemap</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">URLs</TableHead>
            <TableHead>Contains</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead>Last read</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sitemaps.map((s) => (
            <TableRow key={s.path}>
              <TableCell className="max-w-72 truncate" title={s.path}>
                {s.path}
                {s.isIndex && <span className="ml-2 text-xs text-muted-foreground">index</span>}
              </TableCell>
              <TableCell>
                {s.errors > 0 ? (
                  <Badge variant="destructive">{s.errors} errors</Badge>
                ) : s.warnings > 0 ? (
                  <Badge variant="warning">{s.warnings} warnings</Badge>
                ) : s.isPending ? (
                  <Badge variant="secondary">Pending</Badge>
                ) : (
                  <Badge variant="success">Success</Badge>
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">{number.format(s.submitted)}</TableCell>
              <TableCell className="text-muted-foreground">
                {s.contents.length ? s.contents.map((c) => `${words(c.type)} ${number.format(c.submitted)}`).join(", ") : "-"}
              </TableCell>
              <TableCell>{when(s.lastSubmitted)}</TableCell>
              <TableCell>{when(s.lastDownloaded)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/**
 * Reports Google doesn't offer through its API, so the CMS can't show them: links to them in
 * Search Console instead.
 */
function OnlyInSearchConsole({ site }: { site: string }) {
  const link = (path: string) => `https://search.google.com/search-console${path}?resource_id=${encodeURIComponent(site)}`
  const reports: [string, string, string][] = [
    ["Page indexing", "/index", "How many pages are indexed, and why the rest aren't"],
    ["Crawl stats", "/settings/crawl-stats", "How often Google crawls, response times and errors"],
    ["Core Web Vitals", "/core-web-vitals", "Loading speed and stability from real visitors"],
    ["Enhancements", "/r/breadcrumbs", "Structured data Google found (breadcrumbs, profile page)"],
    ["Links", "/links", "Sites and pages that link to the website"],
    ["Manual actions", "/manual-actions", "Penalties from Google's reviewers"],
    ["Security issues", "/security-issues", "Hacked content or malware Google found"],
    ["Removals", "/removals", "Pages hidden from Google on request"],
  ]
  return (
    <Section
      title="Only in Search Console"
      description="Google doesn't offer these reports through its API, so they can't be shown here. Open them in Search Console."
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {reports.map(([name, path, about]) => (
          <a
            key={name}
            href={link(path)}
            target="_blank"
            rel="noreferrer noopener"
            className="flex flex-col gap-1 rounded-xl border bg-card px-4 py-3 transition-colors hover:bg-muted/50"
          >
            <span className="flex items-center gap-1.5 text-sm font-medium">
              {name}
              <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden />
            </span>
            <span className="text-xs text-muted-foreground">{about}</span>
          </a>
        ))}
      </div>
    </Section>
  )
}

/** Before anyone has connected: the Connect Google button, and what Google needs set up once. */
function NotConnected({ notice }: { notice?: string | null }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        {notice && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Not connected</AlertTitle>
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="text-lg font-semibold">Connect Google Search Console</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign in with a Google account that has the dailymattr property in Search Console, and allow read-only
              access. The CMS only reads data; it can&apos;t change anything in Search Console.
            </p>
          </div>
          {/* A plain link, not next/link: it leaves the CMS for Google's sign-in page. */}
          <a href="/api/search-console/connect" className={buttonVariants()}>
            Connect Google
          </a>
        </div>
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">First time? One-off setup in Google Cloud</summary>
          <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 leading-6 text-muted-foreground">
            <li>
              Open the Google Cloud project of the CMS&apos;s Google sign-in, and enable the{" "}
              <span className="text-foreground">Google Search Console API</span> (APIs &amp; Services → Library).
            </li>
            <li>
              In <span className="text-foreground">Google Auth Platform → Data access</span> (OAuth consent screen), add
              the scope <span className="font-mono text-foreground">…/auth/webmasters.readonly</span>.
            </li>
            <li>
              In <span className="text-foreground">Clients</span>, open the CMS&apos;s OAuth client and add the redirect
              URI <span className="font-mono text-foreground">https://&lt;CMS address&gt;/api/search-console/callback</span>{" "}
              (and <span className="font-mono text-foreground">http://localhost:3001/api/search-console/callback</span>{" "}
              for local use).
            </li>
          </ol>
        </details>
      </CardContent>
    </Card>
  )
}

function PageSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}
