"use client"

import { useState, useTransition } from "react"
import { ArrowUpRight, Eye, EyeOff, History, Link2, PenLine, ShieldCheck } from "lucide-react"

import { IconChip } from "@/components/cms/icon-chip"
import type { UploadSetup } from "@/components/cms/media/media-field"
import { showSaveToast } from "@/components/cms/seo/form-parts"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { NewsItem } from "@/lib/news/data"
import { emptyStorySeo, toStorySeoForm } from "@/lib/news/seo-fields"
import { cn } from "@/lib/utils"

import { saveStoryImage, saveStorySeoForm, setNewsVisibility } from "./actions"
import { StoryPhoto, VisibilityChip } from "./story-parts"
import { StorySeoFields } from "./story-seo-fields"

/**
 * Customize a story: a preview of its card in the website's news section with the story's
 * details, the switch that shows or hides it there, and its search and share settings.
 * Saving tells the website to refresh straight away.
 */
export function CustomizeDialog({
  item,
  onOpenChange,
  websiteUrl,
  uploads,
}: {
  item: NewsItem | null
  onOpenChange: (open: boolean) => void
  websiteUrl: string
  uploads: UploadSetup
}) {
  // The last story shown, so the dialog keeps its content while it animates closed.
  const [shown, setShown] = useState(item)
  const [show, setShow] = useState(item?.show ?? true)
  const [initialSeo, setInitialSeo] = useState(() => toStorySeoForm(item?.seo ?? emptyStorySeo))
  const [seo, setSeo] = useState(initialSeo)
  const [image, setImage] = useState(item?.seo.image ?? "")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [tab, setTab] = useState<"story" | "seo">("story")
  const [saving, startSaving] = useTransition()
  const [savingImage, startSavingImage] = useTransition()

  // A different story (or its saved setting changed): start from its saved setting. Set
  // during render, React's pattern for state that follows a prop.
  // Only the parts that changed are reset, so an image saved on its own keeps any unsaved
  // text edits.
  if (item && item !== shown) {
    const other = item.id !== shown?.id
    const form = toStorySeoForm(item.seo)
    setShown(item)
    if (other || item.show !== shown?.show) setShow(item.show)
    if (other || item.seo.image !== shown?.seo.image) setImage(item.seo.image ?? "")
    if (other || JSON.stringify(form) !== JSON.stringify(toStorySeoForm(shown!.seo))) {
      setInitialSeo(form)
      setSeo(form)
    }
    if (other) {
      setErrors({})
      setTab("story")
    }
  }

  const story = item ?? shown
  const visibilityChanged = story ? show !== story.show : false
  const seoChanged = JSON.stringify(seo) !== JSON.stringify(initialSeo)
  const changed = visibilityChanged || seoChanged
  const seoHasErrors = Object.values(errors).some(Boolean)

  function save() {
    if (!story) return
    const ref = { id: story.id, pixId: story.pixId }
    startSaving(async () => {
      if (seoChanged) {
        const result = await saveStorySeoForm(ref, seo)
        setErrors(result.ok ? {} : (result.fieldErrors ?? {}))
        if (!result.ok) {
          setTab("seo")
          return showSaveToast(result)
        }
        setInitialSeo(seo)
        if (!visibilityChanged) showSaveToast(result, "Story SEO saved")
      }
      if (visibilityChanged) {
        const result = await setNewsVisibility([ref], show)
        showSaveToast(result, show ? "Showing on the website" : "Hidden from the website")
        if (!result.ok) return
      }
      onOpenChange(false)
    })
  }

  /** The share image is stored as soon as it's uploaded or removed, so it stays until removed. */
  function changeImage(next: string) {
    if (!story) return
    const previous = image
    setImage(next)
    startSavingImage(async () => {
      const result = await saveStoryImage({ id: story.id, pixId: story.pixId }, next)
      showSaveToast(result, next ? "Share image saved" : "Share image removed")
      setErrors((current) => ({ ...current, image: result.ok ? "" : (result.fieldErrors?.image ?? "") }))
      if (!result.ok) setImage(previous)
    })
  }

  return (
    <Dialog open={item !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-3xl lg:max-w-5xl">
        {story && (
          <div className="grid md:grid-cols-[17rem_minmax(0,1fr)] lg:grid-cols-[19rem_minmax(0,1fr)]">
            {/* Website preview */}
            <div className="border-b bg-muted/60 p-5 md:border-r md:border-b-0">
              {/* Stays in view while the settings scroll. */}
              <div className="flex flex-col gap-3 md:sticky md:top-5">
                <p className="text-[0.6875rem] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                  Website preview
                </p>
                <div className="flex flex-col gap-2.5">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-muted">
                    <StoryPhoto
                      src={story.image}
                      sizes="272px"
                      className={cn("transition-[filter,opacity] duration-300", !show && "opacity-45 grayscale")}
                    />
                    <span className="absolute top-2.5 left-2.5">
                      <VisibilityChip show={show} />
                    </span>
                    {!show && (
                      <span className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-xl bg-background px-3 py-2 text-xs font-medium shadow-sm">
                        <EyeOff className="size-3.5 shrink-0 text-warning" aria-hidden />
                        Visitors won&apos;t see this story
                      </span>
                    )}
                  </div>
                  <p className="text-[0.9375rem] leading-[1.35] font-semibold tracking-[-0.01em]">{story.headline}</p>
                  <p className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground">{story.day}</span>
                    {story.section && <span className="font-semibold text-primary">{story.section.label}</span>}
                  </p>
                </div>
              </div>
            </div>

            {/* Settings */}
            <Tabs
              value={tab}
              onValueChange={(value) => setTab(value as "story" | "seo")}
              className="flex min-w-0 flex-col gap-5 p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 pr-8">
                <div className="min-w-0">
                  <DialogTitle className="text-lg font-semibold tracking-tight">Customize story</DialogTitle>
                  <DialogDescription className="mt-1">
                    Pix #{story.pixId} · Published {story.day}, {story.time}
                  </DialogDescription>
                </div>
                <TabsList>
                  <TabsTrigger value="story" className="px-3">
                    Story
                    {visibilityChanged && <TabDot />}
                  </TabsTrigger>
                  <TabsTrigger value="seo" className="px-3">
                    SEO
                    {seoHasErrors ? <TabDot className="bg-destructive" /> : seoChanged && <TabDot />}
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="story" keepMounted className="flex flex-col gap-5">
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl p-4 ring-1 transition-colors",
                    show ? "bg-success/8 ring-success/25" : "bg-warning/8 ring-warning/30"
                  )}
                >
                  <IconChip icon={show ? Eye : EyeOff} tone={show ? "green" : "amber"} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">Show in the website&apos;s news section</span>
                    <span className="mt-0.5 block text-muted-foreground">
                      {show
                        ? `Visitors see it under Latest${story.section ? ` and ${story.section.label}` : ""}, and its story page is open.`
                        : "It's left out of every news list, and its story page shows “not found”."}
                    </span>
                  </span>
                  <Switch checked={show} onCheckedChange={setShow} aria-label="Show in the website's news section" className="mt-1" />
                </label>

                {story.points.length > 0 && (
                  <section aria-labelledby="key-points">
                    <h3 id="key-points" className="text-[0.6875rem] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                      Key points
                    </h3>
                    <ul className="mt-2 flex max-h-44 flex-col gap-2.5 overflow-y-auto pr-1">
                      {story.points.map((point, i) => (
                        <li key={i} className="flex gap-2.5 leading-relaxed">
                          <span aria-hidden className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-brand-blue" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <section aria-labelledby="story-details">
                  <h3 id="story-details" className="text-[0.6875rem] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                    Details
                  </h3>
                  <dl className="mt-2 grid gap-3 rounded-2xl bg-muted/60 p-4 ring-1 ring-border sm:grid-cols-2">
                    {story.source && (
                      <Detail icon={Link2} label="Source">
                        <a href={story.source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
                          {story.source.label}
                        </a>
                      </Detail>
                    )}
                    {story.author && (
                      <Detail icon={PenLine} label="Made in Pix by">
                        {story.author}
                      </Detail>
                    )}
                    {story.approvedBy && (
                      <Detail icon={ShieldCheck} label="Approved by">
                        {story.approvedBy}
                      </Detail>
                    )}
                    <Detail icon={History} label="Website setting">
                      {story.changed ? (
                        <span>
                          <Badge variant={story.show ? "success" : "warning"} className="mr-1.5">
                            {story.show ? "Shown" : "Hidden"}
                          </Badge>
                          {story.changed.by ? `${story.changed.by}, ` : ""}
                          {story.changed.at}
                        </span>
                      ) : (
                        "Default (shown)"
                      )}
                    </Detail>
                  </dl>
                </section>
              </TabsContent>

              <TabsContent value="seo" keepMounted className="flex flex-col gap-5">
                <StorySeoFields
                  story={story}
                  form={seo}
                  onChange={setSeo}
                  image={image}
                  onImageChange={changeImage}
                  errors={errors}
                  websiteUrl={websiteUrl}
                  uploads={uploads}
                />
              </TabsContent>

              <div className="mt-auto flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center">
                {story.websiteHref && story.show && (
                  <a
                    href={story.websiteHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(buttonVariants({ variant: "link" }), "px-0 sm:mr-auto")}
                  >
                    Open on website
                    <ArrowUpRight data-icon="inline-end" />
                  </a>
                )}
                <div className="flex gap-2 sm:ml-auto">
                  <DialogClose render={<Button variant="outline" className="flex-1 sm:flex-none" />}>Cancel</DialogClose>
                  <Button onClick={save} disabled={!changed || saving || savingImage} className="flex-1 sm:flex-none">
                    {saving && <Spinner data-icon="inline-start" />}
                    {saving ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </div>
            </Tabs>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** A small dot on a tab with unsaved changes (red: a field to fix). */
function TabDot({ className }: { className?: string }) {
  return <span aria-hidden className={cn("size-1.5 rounded-full bg-brand-blue", className)} />
}

function Detail({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Eye
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex min-w-0 gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 truncate">{children}</dd>
      </div>
    </div>
  )
}
