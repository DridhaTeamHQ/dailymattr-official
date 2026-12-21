"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"

import type { StudioStory } from "@/lib/news-studio"
import { cn } from "@/lib/utils"
import { factBand } from "./format"

/**
 * The story text, with "Read it as" buttons for the other versions the agent wrote when the
 * story was approved: explained simply, a 60-second TL;DR, or a deep dive.
 */
export function ReadingModes({ story }: { story: StudioStory }) {
  const v = story.versions ?? {}
  const modes = [
    { id: "original", label: "Original", show: true },
    { id: "eli5", label: "Explain like I'm 5", show: !!v.eli5?.trim() },
    { id: "tldr", label: "60-sec TL;DR", show: Array.isArray(v.tldr) && v.tldr.length > 0 },
    { id: "deep_dive", label: "Deep dive", show: !!v.deep_dive?.trim() },
  ].filter((m) => m.show)
  const [mode, setMode] = useState("original")

  const text = mode === "eli5" ? v.eli5 : mode === "deep_dive" ? v.deep_dive : story.summary
  const paragraphs = (text ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)

  return (
    <>
      {modes.length > 1 && (
        <div className="mt-7">
          <p className="text-xs leading-4 font-semibold tracking-[0.08em] text-[#6b6b73] uppercase">Read it as</p>
          <div className="mt-2 flex flex-wrap gap-1.5 rounded-3xl bg-[#f3f3f6] p-1 sm:w-fit sm:rounded-full" role="group" aria-label="Read it as">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                onClick={() => setMode(m.id)}
                className={cn(
                  "h-8 cursor-pointer rounded-full px-3.5 text-[0.8125rem] font-semibold transition-colors",
                  mode === m.id ? "bg-[#141417] text-white" : "text-[#4a4a52] hover:text-[#141417]",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="mt-6 flex flex-col gap-4" aria-live="polite">
        {mode === "tldr" ? (
          <ul className="flex flex-col gap-3">
            {(v.tldr ?? []).map((point, i) => (
              <li key={i} className="flex gap-3 text-[1.0625rem] leading-[1.65] text-[#2b2b31]">
                <span className="mt-[0.7rem] size-1.5 shrink-0 rounded-full bg-[#141417]" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        ) : (
          paragraphs.map((p, i) => (
            <p key={i} className={i === 0 ? "text-[1.1875rem] leading-[1.6] text-[#141417]" : "text-[1.0625rem] leading-[1.7] text-[#2b2b31]"}>
              {p}
            </p>
          ))
        )}
      </div>
    </>
  )
}

const VERDICTS: Record<string, { label: string; text: string; bg: string }> = {
  supported: { label: "Supported", text: "#0f7a52", bg: "rgba(15,157,105,0.10)" },
  "partially-supported": { label: "Partially supported", text: "#8a6d00", bg: "rgba(196,159,23,0.12)" },
  unsupported: { label: "Unsupported", text: "#9a4a0f", bg: "rgba(217,126,66,0.12)" },
  contradicted: { label: "Contradicted", text: "#9d1f1f", bg: "rgba(224,96,96,0.12)" },
}

/** "indianexpress.com" from a link, or "Source". */
function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return "Source"
  }
}

const SIGNALS: Record<string, string> = { attribution: "Attribution", specificity: "Specificity", tone: "Tone" }

/** The AI fact check in full: the score, why, each claim's verdict, and the sources checked. */
export function FactPanel({ story }: { story: StudioStory }) {
  const [open, setOpen] = useState(false)
  if (story.factScore == null) return null
  const score = Math.round(story.factScore)
  const band = factBand(score)
  const notes = story.factNotes ?? {}
  const claims = Array.isArray(notes.claims) ? notes.claims.filter((c) => c?.claim) : []
  const sources = Array.isArray(notes.sources) ? notes.sources.filter((s) => s?.url) : []
  const checked = sources.length || notes.source_count || 0

  return (
    <section aria-label="AI fact check" className="mt-9 rounded-2xl border border-[#ececf0] bg-[#fafafb] p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span
          className="grid size-[3.25rem] shrink-0 place-items-center rounded-full text-lg font-bold"
          style={{ color: band.text, background: band.bg, border: `2px solid ${band.text}` }}
        >
          {score}
        </span>
        <div>
          <p className="text-sm font-bold tracking-[0.04em] uppercase" style={{ color: band.text }}>
            {band.label} · AI fact check
          </p>
          <p className="text-[0.8125rem] text-[#6b6b73]">
            {checked > 1 ? `Claims checked across ${checked} independent sources when published.` : "Every claim checked against the original source when published."}
          </p>
        </div>
      </div>
      {notes.rationale && <p className="mt-4 text-[0.9375rem] leading-[1.6] text-[#2b2b31]">{notes.rationale}</p>}

      {claims.length > 0 && (
        <div className="mt-4">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[#e0e0e6] bg-white px-4 text-[0.8125rem] font-semibold text-[#141417] transition-colors hover:border-[#141417]"
          >
            Claim by claim ({claims.length})
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
          </button>
          {open && (
            <>
              <ul className="mt-3 flex flex-col gap-2.5">
                {claims.map((c, i) => {
                  const verdict = VERDICTS[c.verdict] ?? VERDICTS.unsupported
                  return (
                    <li key={i} className="flex flex-col items-start gap-1.5 rounded-xl bg-white p-3">
                      <span className="rounded-full px-2.5 py-0.5 text-[0.6875rem] font-bold uppercase" style={{ color: verdict.text, background: verdict.bg }}>
                        {verdict.label}
                      </span>
                      <span className="text-sm leading-[1.55] text-[#141417]">{c.claim}</span>
                    </li>
                  )
                })}
              </ul>
              {notes.signals && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {Object.entries(SIGNALS).map(([key, label]) =>
                    notes.signals?.[key] != null ? (
                      <span key={key} className="rounded-full bg-black/5 px-3 py-1 text-xs font-medium text-[#2b2b31]">
                        {label} {notes.signals[key]}/2
                      </span>
                    ) : null,
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {sources.length > 0 && (
        <div className="mt-4 border-t border-[#ececf0] pt-4">
          <p className="text-xs font-bold tracking-[0.06em] text-[#6b6b73] uppercase">
            {sources.length > 1 ? `Checked across ${sources.length} sources` : "Source"}
          </p>
          <ol className="mt-2 flex flex-col gap-1.5">
            {sources.map((s, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                <span className="grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-[#e3e3e8] px-1 text-[0.6875rem] font-bold text-[#2b2b31]">
                  {i + 1}
                </span>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-[#2b2b31] underline decoration-[#c4c4cc] underline-offset-2 hover:text-[#141417]">
                  {s.source || hostOf(s.url)}
                </a>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  )
}
