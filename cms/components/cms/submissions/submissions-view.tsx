import { Suspense } from "react"
import { format, formatDistanceToNow } from "date-fns"
import { Mail } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { requireApprovedUser } from "@/lib/dal"
import { listSubmissions, type Submission, type SubmissionKind } from "@/lib/submissions"

import { SubmissionActions } from "./submission-actions"

/**
 * The Messages page's list: the website's form submissions, newest first, in New and Done
 * tabs. Each card shows every answer; "Mark done" moves it to Done, and admins can delete it.
 */
export function SubmissionsView({ kind, empty }: { kind: SubmissionKind; empty: string }) {
  return (
    <Suspense fallback={<SubmissionsSkeleton />}>
      <SubmissionTabs kind={kind} empty={empty} />
    </Suspense>
  )
}

async function SubmissionTabs({ kind, empty }: { kind: SubmissionKind; empty: string }) {
  const viewer = await requireApprovedUser()
  const all = await listSubmissions(kind)
  const open = all.filter((s) => !s.handled)
  const done = all.filter((s) => s.handled)
  const canDelete = viewer.role === "admin"

  return (
    <Tabs defaultValue="new">
      <TabsList>
        <TabsTrigger value="new">
          New
          <Badge variant={open.length ? "info" : "secondary"} className="tabular-nums">
            {open.length}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="done">
          Done
          <Badge variant="secondary" className="tabular-nums">
            {done.length}
          </Badge>
        </TabsTrigger>
      </TabsList>
      <TabsContent value="new">
        <SubmissionList items={open} kind={kind} canDelete={canDelete} empty={empty} />
      </TabsContent>
      <TabsContent value="done">
        <SubmissionList items={done} kind={kind} canDelete={canDelete} empty="Nothing marked as done yet." />
      </TabsContent>
    </Tabs>
  )
}

function SubmissionList({
  items,
  kind,
  canDelete,
  empty,
}: {
  items: Submission[]
  kind: SubmissionKind
  canDelete: boolean
  empty: string
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border bg-card px-4 py-12 text-center text-sm text-muted-foreground">{empty}</div>
    )
  }
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id}>
          <SubmissionCard item={item} kind={kind} canDelete={canDelete} />
        </li>
      ))}
    </ul>
  )
}

function SubmissionCard({ item, kind, canDelete }: { item: Submission; kind: SubmissionKind; canDelete: boolean }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{item.name}</p>
            <a
              href={`mailto:${item.email}`}
              className="flex items-center gap-1.5 text-sm text-primary underline-offset-2 hover:underline"
            >
              <Mail className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{item.email}</span>
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <time
              dateTime={item.createdAt.toISOString()}
              title={format(item.createdAt, "d MMM yyyy, h:mm a")}
              className="text-sm text-muted-foreground"
            >
              {format(item.createdAt, "d MMM yyyy")} · {formatDistanceToNow(item.createdAt, { addSuffix: true })}
            </time>
            <SubmissionActions kind={kind} id={item.id} name={item.name} handled={item.handled} canDelete={canDelete} />
          </div>
        </div>

        {item.fields.length > 0 && (
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {item.fields.map((field) => (
              <div key={field.label} className="min-w-0">
                <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{field.label}</dt>
                <dd className="truncate text-sm">
                  {field.href ? (
                    <a
                      href={field.href}
                      target={field.href.startsWith("http") ? "_blank" : undefined}
                      rel="noreferrer noopener"
                      className="text-primary underline-offset-2 hover:underline"
                    >
                      {field.value}
                    </a>
                  ) : (
                    field.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{item.message.label}</p>
          <p className="mt-1 text-sm leading-6 break-words whitespace-pre-wrap">{item.message.text}</p>
        </div>

        {item.handled && item.handledBy && (
          <p className="text-xs text-muted-foreground">Marked done by {item.handledBy}</p>
        )}
      </CardContent>
    </Card>
  )
}

function SubmissionsSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}
