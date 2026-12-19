"use client"

import { useState, useTransition } from "react"
import { format } from "date-fns"
import { ChevronRight, ExternalLink, Newspaper, Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import type { Inspection } from "@/lib/search-console"

import { inspectLatestStories, inspectPages, type InspectItem, type InspectResult } from "./actions"
import { DownloadCsv } from "./download-csv"

/** Google's enum values in plain words ("PASS" -> "Passed", "INDEXING_ALLOWED" -> "Indexing allowed"). */
function words(value: string | null) {
  if (!value) return "-"
  const known: Record<string, string> = {
    PASS: "Passed",
    PARTIAL: "Partly passed",
    FAIL: "Failed",
    NEUTRAL: "Not indexed",
    VERDICT_UNSPECIFIED: "Unknown",
    MOBILE: "Smartphone",
    DESKTOP: "Desktop",
  }
  if (known[value]) return known[value]
  const text = value.replace(/_/g, " ").toLowerCase()
  return text[0].toUpperCase() + text.slice(1)
}

const when = (iso: string | null) => (iso ? format(new Date(iso), "d MMM yyyy, h:mm a") : "Never")

function shortUrl(url: string) {
  try {
    const u = new URL(url)
    return `${u.pathname}${u.search}` || "/"
  } catch {
    return url
  }
}

function VerdictBadge({ verdict }: { verdict: string }) {
  const indexed = verdict === "PASS"
  return (
    <Badge variant={indexed ? "success" : verdict === "FAIL" ? "destructive" : "warning"}>
      {indexed ? "Indexed" : "Not indexed"}
    </Badge>
  )
}

/**
 * Check pages' index status with Google: paths or full URLs, one per line (up to 20), or the
 * newest stories in one click.
 */
export function InspectForm() {
  const [value, setValue] = useState("")
  const [results, setResults] = useState<InspectItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [checking, startChecking] = useTransition()
  const [which, setWhich] = useState<"pages" | "latest" | null>(null)

  function run(kind: "pages" | "latest", action: () => Promise<InspectResult>) {
    setWhich(kind)
    startChecking(async () => {
      setError(null)
      const res = await action()
      if (res.ok) setResults(res.results)
      else {
        setResults(null)
        setError(res.error)
      }
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run("pages", () => inspectPages(value))
        }}
        className="flex flex-col gap-2"
      >
        <Textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={"/news/\nhttps://www.dailymattr.com/news/some-story-23678"}
          aria-label="Pages to check, one per line"
          className="min-h-20 font-mono text-sm sm:max-w-2xl"
          rows={3}
          required
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={checking}>
            {checking && which === "pages" ? <Spinner data-icon="inline-start" /> : <Search data-icon="inline-start" />}
            {checking && which === "pages" ? "Checking..." : "Check index status"}
          </Button>
          <Button type="button" variant="outline" disabled={checking} onClick={() => run("latest", inspectLatestStories)}>
            {checking && which === "latest" ? <Spinner data-icon="inline-start" /> : <Newspaper data-icon="inline-start" />}
            {checking && which === "latest" ? "Checking the latest stories..." : "Check the 20 latest stories"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          One page per line, up to 20. Google allows about 2,000 checks a day for the website.
        </p>
      </form>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {results && results.length === 1 && results[0].ok && <InspectionCard inspection={results[0].inspection} />}
      {results && (results.length > 1 || !results[0]?.ok) && <ResultList results={results} />}
    </div>
  )
}

/** Several checks: one line each with the verdict, opening to the full details. */
function ResultList({ results }: { results: InspectItem[] }) {
  const indexed = results.filter((r) => r.ok && r.inspection.verdict === "PASS").length
  const csv = results.map((r) =>
    r.ok
      ? {
          url: r.inspection.url,
          verdict: r.inspection.verdict,
          coverage: r.inspection.coverageState ?? "",
          last_crawled: r.inspection.lastCrawlTime ?? "",
          google_canonical: r.inspection.googleCanonical ?? "",
          user_canonical: r.inspection.userCanonical ?? "",
        }
      : { url: r.url, verdict: "ERROR", coverage: r.error, last_crawled: "", google_canonical: "", user_canonical: "" }
  )
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {indexed} of {results.length} indexed
        </p>
        <DownloadCsv rows={csv} filename="index-status.csv" />
      </div>
      <div className="flex flex-col divide-y overflow-hidden rounded-xl border bg-card">
        {results.map((r) =>
          r.ok ? (
            <details key={r.inspection.url} className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-sm hover:bg-muted/50">
                <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" aria-hidden />
                <VerdictBadge verdict={r.inspection.verdict} />
                <span className="min-w-0 flex-1 truncate" title={r.inspection.url}>
                  {shortUrl(r.inspection.url)}
                </span>
                <span className="hidden shrink-0 text-muted-foreground md:inline">{r.inspection.coverageState ?? "-"}</span>
              </summary>
              <div className="px-4 pb-4">
                <InspectionCard inspection={r.inspection} />
              </div>
            </details>
          ) : (
            <div key={r.url} className="flex items-center gap-3 px-4 py-3 text-sm">
              <Badge variant="destructive">Error</Badge>
              <span className="min-w-0 flex-1 truncate" title={r.url}>
                {shortUrl(r.url)}
              </span>
              <span className="shrink-0 text-destructive">{r.error}</span>
            </div>
          )
        )}
      </div>
    </div>
  )
}

function InspectionCard({ inspection: r }: { inspection: Inspection }) {
  const rows: [string, React.ReactNode][] = [
    ["Coverage", r.coverageState ?? "-"],
    ["Last crawled", when(r.lastCrawlTime)],
    ["Crawled as", words(r.crawledAs)],
    ["Page fetch", words(r.pageFetchState)],
    ["robots.txt", words(r.robotsTxtState)],
    ["Indexing", words(r.indexingState)],
    ["Google's canonical", r.googleCanonical ?? "-"],
    ["Your canonical", r.userCanonical ?? "-"],
    ["In sitemaps", r.sitemaps.length ? r.sitemaps.join(", ") : "-"],
    ["Mobile usability", `${words(r.mobileVerdict)}${r.mobileIssues.length ? `: ${r.mobileIssues.join("; ")}` : ""}`],
    [
      "Rich results",
      r.richResults.length
        ? r.richResults.map((x) => `${x.type} (${x.items})${x.issues.length ? `: ${x.issues.join("; ")}` : ""}`).join(", ")
        : words(r.richResultsVerdict),
    ],
    [
      "Linked from",
      r.referringUrls.length ? (
        <span className="flex flex-col">
          {r.referringUrls.slice(0, 5).map((u) => (
            <span key={u} className="truncate" title={u}>
              {u}
            </span>
          ))}
        </span>
      ) : (
        "-"
      ),
    ],
  ]

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{r.url}</p>
            <div className="mt-1 flex items-center gap-2">
              <VerdictBadge verdict={r.verdict} />
              <span className="text-sm text-muted-foreground">{words(r.verdict)}</span>
            </div>
          </div>
          {r.inspectionLink && (
            <a
              href={r.inspectionLink}
              target="_blank"
              rel="noreferrer noopener"
              className="flex items-center gap-1.5 text-sm text-primary underline-offset-2 hover:underline"
            >
              Open in Search Console
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          )}
        </div>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
              <dd className="text-sm break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}
