"use client"

import { MediaField, type UploadSetup } from "@/components/cms/media/media-field"
import { Field } from "@/components/cms/seo/form-parts"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Textarea } from "@/components/ui/textarea"
import type { StudioItem } from "@/lib/news-studio/data"
import { cleanStudioSlug } from "@/lib/news-studio/seo"
import type { StorySeoForm } from "@/lib/news/seo-fields"
import { SHARE_IMAGE_TYPES } from "@/lib/seo/forms"

/**
 * A News Studio story's search and share settings in the Customize dialog. Blank fields keep
 * what the website works out from the story, shown in grey. The share image saves on its own as
 * soon as it's uploaded (onImageChange); the rest saves with the dialog's Save button.
 */
export function StudioSeoFields({
  story,
  form,
  onChange,
  image,
  onImageChange,
  errors,
  websiteUrl,
  uploads,
}: {
  story: StudioItem
  form: StorySeoForm
  onChange: (form: StorySeoForm) => void
  image: string
  onImageChange: (image: string) => void
  errors: Record<string, string>
  websiteUrl: string
  uploads: UploadSetup
}) {
  const defaults = story.seoDefaults
  const set = (key: keyof StorySeoForm) => (value: string) => onChange({ ...form, [key]: value })
  const title = form.title.trim() || defaults.title
  const description = form.description.trim() || defaults.description
  const slug = cleanStudioSlug(form.slug, story.id) || defaults.slug

  return (
    <section aria-labelledby="story-seo" className="flex flex-col gap-4">
      <div>
        <h3 id="story-seo" className="text-[0.6875rem] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
          Search &amp; share
        </h3>
        <p className="mt-1 text-muted-foreground">Leave a field blank to keep the story&apos;s own, shown in grey.</p>
      </div>

      <Field
        id="story-title"
        label="SEO title"
        custom={!!form.title.trim()}
        counter={`${`${title} | dailymattr`.length} / 60`}
        hint={<>Shown as “{title} | dailymattr”</>}
        error={errors.title}
      >
        <Input
          id="story-title"
          value={form.title}
          onChange={(event) => set("title")(event.target.value)}
          placeholder={defaults.title}
          aria-invalid={!!errors.title}
        />
      </Field>

      <Field
        id="story-description"
        label="Meta description"
        custom={!!form.description.trim()}
        counter={`${description.length} / 160`}
        error={errors.description}
      >
        <Textarea
          id="story-description"
          value={form.description}
          onChange={(event) => set("description")(event.target.value)}
          placeholder={defaults.description}
          rows={3}
          aria-invalid={!!errors.description}
        />
      </Field>

      <Field
        id="story-slug"
        label="URL slug"
        custom={!!form.slug.trim()}
        hint={
          <>
            The story&apos;s address and canonical URL: /news-studio/{slug}-&lt;story ID&gt;. The ID stays at the end.
            {form.slug.trim() && " The old address redirects to the new one."}
          </>
        }
        error={errors.slug}
      >
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>/news-studio/</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            id="story-slug"
            value={form.slug}
            onChange={(event) => set("slug")(event.target.value)}
            onBlur={() => form.slug && set("slug")(cleanStudioSlug(form.slug, story.id))}
            placeholder={defaults.slug}
            className="font-mono text-sm"
            aria-invalid={!!errors.slug}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupText className="font-mono" title={story.id}>-{story.id.slice(0, 8)}…</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </Field>

      <MediaField
        label="Share image"
        hint="JPG, PNG or WebP, 1200 × 630 px. Saved as soon as it's uploaded. Without one, the outlet's photo is used."
        kind="image"
        folder="news/share"
        accept={SHARE_IMAGE_TYPES}
        value={image}
        onChange={onImageChange}
        fallback={defaults.image ?? undefined}
        websiteUrl={websiteUrl}
        uploads={uploads}
        error={errors.image}
        previewClassName="aspect-[1200/630] w-40"
        optional
      />

      <Field
        id="story-categories"
        label="Categories"
        custom={!!form.categories.trim()}
        hint="Comma separated, e.g. World, Politics. Sent to search engines as the page's category."
        error={errors.categories}
      >
        <Input
          id="story-categories"
          value={form.categories}
          onChange={(event) => set("categories")(event.target.value)}
          placeholder={story.section?.label ?? "e.g. World, Politics"}
          aria-invalid={!!errors.categories}
        />
      </Field>

      <Field
        id="story-keywords"
        label="Focus keywords"
        custom={!!form.keywords.trim()}
        hint="Comma separated. The first is the main keyword."
        error={errors.keywords}
      >
        <Input
          id="story-keywords"
          value={form.keywords}
          onChange={(event) => set("keywords")(event.target.value)}
          placeholder="The main search phrase first"
          aria-invalid={!!errors.keywords}
        />
      </Field>

      <Field
        id="story-alt-keywords"
        label="Alternative keywords"
        custom={!!form.altKeywords.trim()}
        hint="Comma separated. Synonyms and related searches, added after the focus keywords."
        error={errors.altKeywords}
      >
        <Input
          id="story-alt-keywords"
          value={form.altKeywords}
          onChange={(event) => set("altKeywords")(event.target.value)}
          placeholder="Related searches, names, places"
          aria-invalid={!!errors.altKeywords}
        />
      </Field>
    </section>
  )
}
