import { Suspense } from "react"
import type { Metadata } from "next"
import { format, parseISO } from "date-fns"
import { CircleAlert, CircleCheck, Eye, Hash, MousePointerClick, Percent } from "lucide-react"

import { PageHeader } from "@/components/cms/page-header"
import { StatCard } from "@/components/cms/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { requireAdmin } from "@/lib/dal"
import {
  getConnection,
  listSites,
  loadPerformance,
  loadSitemaps,
  oauthConfigured,
  SearchConsoleError,
  type Connection,
  type PerformanceRow,
  type Sitemap,
} from "@/lib/search-console"

import { DisconnectButton, SitePicker } from "./connection-controls"
import { InspectForm } from "./inspect-form"

export const metadata: Metadata = { title: "Search Console" }

const number = new Intl.NumberFormat("en-IN")
const percent = (ctr: number) => `${(ctr * 100).toFixed(1)}%`
const position = (value: number) => value.toFixed(1)

/** Admins only: the website's Google Search Console data (performance, sitemaps, index status). */
export default function SearchConsolePage({ searchParams }: PageProps<"/search-console">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Search Console"
        description="How the website does in Google Search: clicks, impressions, sitemaps and each page's index status."
      />
      <Suspense fallback={<PageSkeleton />}>
        <SearchConsoleBody searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

/** What the "Connect Google" round trip reports back in the address (?connected=1, ?error=…). */
const notices: Record<string, string> = {
  oauth: "The CMS's Google sign-in settings (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, AUTH_SECRET) aren't set.",
  denied: "Google access wasn't allowed, so nothing was connected.",
  state: "That sign-in link expired or didn't come from this browser. Please connect again.",
}

async function SearchConsoleBody({ searchParams }: Pick<PageProps<"/search-console">, "searchParams">) {
  await requireAdmin()
  const params = await searchParams
  const errorKey = typeof params.error === "string" ? params.error : null
  const errorText =
    errorKey === "connect" && typeof params.message === "string" ? params.message.slice(0, 400) : errorKey ? notices[errorKey] : null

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

  let data: Awaited<ReturnType<typeof loadAll>>
  try {
    data = await loadAll(site)
  } catch (error) {
    return <LoadError connection={connection} sites={sites} error={error} />
  }
  const { performance, sitemaps } = data
  const range = `${format(parseISO(performance.startDate), "d MMM")} – ${format(parseISO(performance.endDate), "d MMM yyyy")}`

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
      <section className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          Last 28 days of Google Search, {range}
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Clicks" value={number.format(performance.totals.clicks)} icon={MousePointerClick} tone="blue" />
          <StatCard label="Impressions" value={number.format(performance.totals.impressions)} icon={Eye} tone="violet" />
          <StatCard label="Click-through rate" value={percent(performance.totals.ctr)} icon={Percent} tone="teal" />
          <StatCard label="Average position" value={position(performance.totals.position)} icon={Hash} tone="orange" />
        </div>
      </section>

      <Section title="Check a page's index status" description="Asks Google whether a page is indexed, and why not if it isn't.">
        <InspectForm />
      </Section>

      <div className="grid gap-8 xl:grid-cols-2">
        <Section title="Top pages" description="Pages with the most clicks from Google Search.">
          <PerformanceTable rows={performance.pages} label="Page" isUrl empty="No search traffic yet." />
        </Section>
        <Section title="Top searches" description="What people searched for before they found the website.">
          <PerformanceTable rows={performance.queries} label="Search" empty="No searches recorded yet." />
        </Section>
      </div>

      <Section title="Sitemaps" description="Sitemaps submitted to Google, and when Google last read them.">
        <SitemapTable sitemaps={sitemaps} />
      </Section>
    </div>
  )
}

async function loadAll(site: string) {
  const [performance, sitemaps] = await Promise.all([loadPerformance(site), loadSitemaps(site)])
  return { performance, sitemaps }
}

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

/** The URL without the site's origin, so long addresses fit: "https://www.dailymattr.com/news" → "/news". */
function shortUrl(url: string) {
  try {
    const u = new URL(url)
    return `${u.pathname}${u.search}` || "/"
  } catch {
    return url
  }
}

function PerformanceTable({
  rows,
  label,
  isUrl = false,
  empty,
}: {
  rows: PerformanceRow[]
  label: string
  isUrl?: boolean
  empty: string
}) {
  if (!rows.length) return <EmptyCard text={empty} />
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{label}</TableHead>
            <TableHead className="text-right">Clicks</TableHead>
            <TableHead className="text-right">Impressions</TableHead>
            <TableHead className="text-right">CTR</TableHead>
            <TableHead className="text-right">Position</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.key}>
              <TableCell className="max-w-64 truncate" title={row.key}>
                {isUrl ? (
                  <a href={row.key} target="_blank" rel="noreferrer noopener" className="text-primary underline-offset-2 hover:underline">
                    {shortUrl(row.key)}
                  </a>
                ) : (
                  row.key
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">{number.format(row.clicks)}</TableCell>
              <TableCell className="text-right tabular-nums">{number.format(row.impressions)}</TableCell>
              <TableCell className="text-right tabular-nums">{percent(row.ctr)}</TableCell>
              <TableCell className="text-right tabular-nums">{position(row.position)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function SitemapTable({ sitemaps }: { sitemaps: Sitemap[] }) {
  if (!sitemaps.length) return <EmptyCard text="No sitemaps have been submitted for this property." />
  const when = (iso: string | null) => (iso ? format(new Date(iso), "d MMM yyyy, h:mm a") : "—")
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Sitemap</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">URLs</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead>Last read</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sitemaps.map((s) => (
            <TableRow key={s.path}>
              <TableCell className="max-w-72 truncate" title={s.path}>
                {s.path}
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
              <TableCell>{when(s.lastSubmitted)}</TableCell>
              <TableCell>{when(s.lastDownloaded)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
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
