import { Suspense } from "react"
import type { Metadata } from "next"
import { ArrowUpRight, CalendarDays, CircleAlert, Eye, EyeOff, Newspaper } from "lucide-react"

import { PageHeader } from "@/components/cms/page-header"
import { StatCard } from "@/components/cms/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { requireApprovedUser } from "@/lib/dal"
import { uploadSetup } from "@/lib/media/storage"
import { loadStudio, parseStudioFilters, STUDIO_PAGE_SIZE, StudioSetupError, type StudioOverview } from "@/lib/news-studio/data"
import { websiteUrl } from "@/lib/seo/website"

import { percent } from "../seo/load"
import { StudioBrowser } from "./studio-browser"

export const metadata: Metadata = { title: "News Studio" }

/**
 * Every News Studio story (the email agent's summaries), newest first, and whether each one
 * shows on the website's /news-studio. Customize switches a story on or off and sets its SEO.
 */
export default function NewsStudioPage({ searchParams }: PageProps<"/news-studio">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="News Studio"
        description="Every story on the website's News Studio. Choose which ones show, and set each story's search and share details."
        actions={
          websiteUrl ? (
            <a
              href={`${websiteUrl}/news-studio`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline" })}
            >
              View News Studio
              <ArrowUpRight data-icon="inline-end" />
            </a>
          ) : null
        }
      />
      <Suspense fallback={<StudioSkeleton />}>
        <StudioBoard searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function StudioBoard({ searchParams }: Pick<PageProps<"/news-studio">, "searchParams">) {
  await requireApprovedUser()
  const filters = parseStudioFilters(await searchParams)

  let studio: StudioOverview
  try {
    studio = await loadStudio(filters)
  } catch (error) {
    console.error("[news-studio] Couldn't load the stories:", error)
    return (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>Couldn&apos;t load News Studio</AlertTitle>
        <AlertDescription>
          {error instanceof StudioSetupError
            ? error.message
            : "The CMS database didn't answer, or its News Studio tables aren't set up yet (prisma migrate deploy)."}
        </AlertDescription>
      </Alert>
    )
  }

  const { totals } = studio
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="In News Studio"
          value={totals.published.toLocaleString("en-IN")}
          icon={Newspaper}
          tone="blue"
          footer={<span>Every finished story</span>}
        />
        <StatCard
          label="Showing on website"
          value={totals.showing.toLocaleString("en-IN")}
          icon={Eye}
          tone="green"
          footer={
            <>
              <Badge variant="success">{percent(totals.showing, totals.published)}</Badge>
              of stories
            </>
          }
        />
        <StatCard
          label="Hidden"
          value={totals.hidden.toLocaleString("en-IN")}
          icon={EyeOff}
          tone="amber"
          footer={
            <>
              <Badge variant="warning">{percent(totals.hidden, totals.published)}</Badge>
              turned off here
            </>
          }
        />
        <StatCard
          label="Added today"
          value={totals.today.toLocaleString("en-IN")}
          icon={CalendarDays}
          tone="violet"
          footer={<span>India time</span>}
        />
      </div>

      <StudioBrowser
        filters={filters}
        items={studio.items}
        matching={studio.matching}
        sectionCounts={studio.sectionCounts}
        pageSize={STUDIO_PAGE_SIZE}
        websiteUrl={websiteUrl}
        uploads={uploadSetup()}
      />
    </>
  )
}

function StudioSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-28 rounded-2xl" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />
        ))}
      </div>
    </div>
  )
}
