import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"

import { PageHeader } from "@/components/cms/page-header"
import { SubmissionsView } from "@/components/cms/submissions/submissions-view"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { requireApprovedUser } from "@/lib/dal"
import { countNewSubmissions, type SubmissionKind } from "@/lib/submissions"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Messages" }

/** The two kinds of website form submission, in switch order. The first is the default. */
const sources: { kind: SubmissionKind; label: string; description: string; empty: string }[] = [
  {
    kind: "circle",
    label: "Circle",
    description: "Invite requests sent from the website's dailymattr Circle page.",
    empty: "No new invite requests.",
  },
  {
    kind: "contact",
    label: "Contact",
    description: "Messages sent from the website's Support page (the Contact link in its footer).",
    empty: "No new messages.",
  },
]

/**
 * Everything the website's forms send in, on one page: /messages shows Circle invite requests,
 * /messages?from=contact the Support page's contact messages. The switch shows how many are new.
 */
export default function MessagesPage({ searchParams }: PageProps<"/messages">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Messages" description="Invite requests and contact messages sent from the website." />
      <Suspense fallback={<MessagesSkeleton />}>
        <MessagesBody searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function MessagesBody({ searchParams }: Pick<PageProps<"/messages">, "searchParams">) {
  await requireApprovedUser()
  const { from } = await searchParams
  const current = sources.find((s) => s.kind === from) ?? sources[0]
  const counts = await Promise.all(sources.map((s) => countNewSubmissions(s.kind)))

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Message source" className="flex w-fit gap-1 rounded-full border bg-card p-1">
        {sources.map((source, i) => {
          const active = source.kind === current.kind
          return (
            <Link
              key={source.kind}
              href={i === 0 ? "/messages" : `/messages?from=${source.kind}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {source.label}
              <Badge
                variant={active ? "outline" : counts[i] ? "info" : "secondary"}
                className={cn("tabular-nums", active && "border-primary-foreground/40 text-primary-foreground")}
              >
                {counts[i]}
              </Badge>
            </Link>
          )
        })}
      </nav>
      <p className="text-sm text-muted-foreground">{current.description}</p>
      <SubmissionsView key={current.kind} kind={current.kind} empty={current.empty} />
    </div>
  )
}

function MessagesSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-11 w-64 rounded-full" />
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}
