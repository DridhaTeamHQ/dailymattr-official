"use client"

import { useId, useState } from "react"
import { Loader2, Mail, MailCheck } from "lucide-react"

import { form } from "@/components/newsletter/content"
import { cn } from "@/lib/utils"

type Outcome = "created" | "existing" | "resubscribed"

/**
 * News Studio's newsletter sign-up: an email box that posts to /api/newsletter/subscribe, the
 * same route and list as the /newsletter page (the email agent's daily newsletter, which is
 * News Studio's stories). `compact` fits a sidebar. The hidden `website` field is a honeypot.
 */
export function NewsletterSignup({ compact }: { compact?: boolean }) {
  const id = useId()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ email: string; outcome: Outcome } | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending) return
    const data = new FormData(e.currentTarget)
    const email = String(data.get("email") ?? "").trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(form.errors.email)
      return
    }
    setError(null)
    setPending(true)
    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website: String(data.get("website") ?? "") }),
      })
      const body = await response.json().catch(() => null)
      if (!response.ok || !body?.outcome) {
        setError(typeof body?.error === "string" ? body.error : form.errors.generic)
        return
      }
      setDone({ email, outcome: ["existing", "resubscribed"].includes(body.outcome) ? body.outcome : "created" })
    } catch {
      setError(form.errors.generic)
    } finally {
      setPending(false)
    }
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn(
        "rounded-2xl bg-[#eef3ff] p-5",
        !compact && "flex flex-col gap-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between lg:gap-10",
      )}
    >
      <div className={cn("flex gap-3", !compact && "lg:max-w-[30rem]")}>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-blue-deep text-white">
          <Mail className="size-5" aria-hidden />
        </span>
        <div>
          <h2 id={`${id}-title`} className="text-[1.0625rem] leading-6 font-bold tracking-[-0.01em] text-[#141417]">
            Get News Studio in your inbox
          </h2>
          <p className="mt-1 text-sm leading-5 text-[#4a4a52]">The day&apos;s biggest stories, fact-checked and summarised. Every morning, free.</p>
        </div>
      </div>

      <div role="status" className={cn(compact ? "mt-4" : "lg:w-[26rem] lg:shrink-0")}>
        {done ? (
          <div className="flex gap-2.5 rounded-xl bg-white p-3.5">
            <MailCheck className="mt-0.5 size-5 shrink-0 text-brand-blue-deep" aria-hidden />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#141417]">{form.success[done.outcome].title}</p>
              <p className="mt-0.5 text-[0.8125rem] leading-5 text-[#4a4a52]">{form.success[done.outcome].body}</p>
              <p className="mt-1 truncate text-xs text-[#6b6b73]">{done.email}</p>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate aria-label="News Studio newsletter sign-up" className="relative flex flex-col gap-2">
            <div className={cn("flex gap-2", compact && "flex-col")}>
              <label htmlFor={`${id}-email`} className="sr-only">
                {form.labels.email}
              </label>
              <input
                id={`${id}-email`}
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder={form.placeholders.email}
                aria-invalid={!!error || undefined}
                aria-describedby={error ? `${id}-error` : `${id}-fine`}
                className="h-11 min-w-0 flex-1 rounded-full border border-[#d4dbea] bg-white px-4 text-sm text-[#141417] outline-none placeholder:text-[#9a9aa2] focus:border-[#3979ff]"
              />
              <button
                type="submit"
                disabled={pending}
                className="flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#141417] px-5 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-wait disabled:opacity-70"
              >
                {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
                {pending ? "Subscribing" : "Subscribe"}
              </button>
            </div>
            {/* Honeypot: off screen and out of the tab order, so only bots fill it in */}
            <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor={`${id}-website`}>Website</label>
              <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>
            {error ? (
              <p id={`${id}-error`} role="alert" className="px-1 text-[0.8125rem] text-[#d92d20]">
                {error}
              </p>
            ) : (
              <p id={`${id}-fine`} className="px-1 text-xs text-[#6b6b73]">
                Unsubscribe anytime.
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  )
}
