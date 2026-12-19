"use client"

import { useState, useTransition } from "react"
import { format } from "date-fns"
import { ExternalLink, Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import type { Inspection } from "@/lib/search-console"

import { inspectPage } from "./actions"

/** Google's enum values in plain words ("PASS" → "Passed", "INDEXING_ALLOWED" → "Indexing allowed"). */
function words(value: string | null) {
  if (!value) return "—"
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

/** Check one page's index status with Google: enter a path or a full URL. */
export function InspectForm() {
  const [value, setValue] = useState("")
  const [result, setResult] = useState<Inspection | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [checking, startChecking] = useTransition()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startChecking(async () => {
      setError(null)
      const res = await inspectPage(value)
      if (res.ok) setResult(res.inspection)
      else {
        setResult(null)
        setError(res.error)
      }
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="/news or https://www.dailymattr.com/news"
          aria-label="Page to check"
          className="sm:max-w-md"
          required
        />
        <Button type="submit" disabled={checking}>
          {checking ? <Spinner data-icon="inline-start" /> : <Search data-icon="inline-start" />}
          {checking ? "Checking…" : "Check index status"}
        </Button>
      </form>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {result && <InspectionCard inspection={result} />}
    </div>
  )
}

function InspectionCard({ inspection: r }: { inspection: Inspection }) {
  const indexed = r.verdict === "PASS"
  const rows: [string, React.ReactNode][] = [
    ["Coverage", r.coverageState ?? "—"],
    ["Last crawled", r.lastCrawlTime ? format(new Date(r.lastCrawlTime), "d MMM yyyy, h:mm a") : "Never"],
    ["Crawled as", words(r.crawledAs)],
    ["Page fetch", words(r.pageFetchState)],
    ["robots.txt", words(r.robotsTxtState)],
    ["Indexing", words(r.indexingState)],
    ["Google's canonical", r.googleCanonical ?? "—"],
    ["Your canonical", r.userCanonical ?? "—"],
    ["In sitemaps", r.sitemaps.length ? r.sitemaps.join(", ") : "—"],
    ["Mobile usability", words(r.mobileVerdict)],
    ["Rich results", words(r.richResultsVerdict)],
  ]

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{r.url}</p>
            <div className="mt-1 flex items-center gap-2">
              <Badge variant={indexed ? "success" : r.verdict === "FAIL" ? "destructive" : "warning"}>
                {indexed ? "Indexed" : "Not indexed"}
              </Badge>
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
