"use client"

import { CircleCheck } from "lucide-react"
import { useState } from "react"

import { cn } from "@/lib/utils"

/**
 * Shared by the Circle invite and Support forms: posts every field of the form as JSON to one of
 * this site's routes (app/api/forms/*, which save it for the CMS), and tracks pending, error and
 * sent. Pair the form with <Honeypot /> and <FormError />, and swap in <SentPanel /> once sent.
 */
export function useSavedForm(endpoint: string) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending) return
    const data = Object.fromEntries(
      [...new FormData(e.currentTarget).entries()].map(([key, value]) => [key, String(value)]),
    )
    setError(null)
    setPending(true)
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      const body = await response.json().catch(() => null)
      if (!response.ok || !body?.ok) {
        setError(typeof body?.error === "string" ? body.error : "We couldn't send this just now. Please try again.")
        return
      }
      setSent(true)
    } catch {
      setError("We couldn't reach our servers. Please check your connection and try again.")
    } finally {
      setPending(false)
    }
  }

  return { onSubmit, pending, error, sent, reset: () => setSent(false) }
}

/** Off screen and out of the tab order, so only bots fill it in (the route then saves nothing). */
export function Honeypot({ id }: { id: string }) {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label htmlFor={id}>Website</label>
      <input id={id} name="website" type="text" tabIndex={-1} autoComplete="off" />
    </div>
  )
}

export function FormError({ error, fallbackEmail }: { error: string | null; fallbackEmail: string }) {
  if (!error) return null
  return (
    <p role="alert" className="text-sm leading-5 text-[#d92d20]">
      {error} You can also email{" "}
      <a href={`mailto:${fallbackEmail}`} className="font-medium underline underline-offset-2">
        {fallbackEmail}
      </a>
      .
    </p>
  )
}

/** The confirmation that replaces the fields once the form is sent. */
export function SentPanel({
  title,
  body,
  again,
  onAgain,
  className,
}: {
  title: string
  body: string
  again: string
  onAgain: () => void
  className?: string
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-start gap-5 py-6",
        "animate-in duration-500 fade-in slide-in-from-bottom-2 motion-reduce:animate-none",
        className,
      )}
    >
      <span className="grid size-12 place-items-center rounded-full bg-[#22c55e]/12 text-[#16a34a]">
        <CircleCheck className="size-6" strokeWidth={1.75} aria-hidden />
      </span>
      <h3 className="text-2xl leading-8 font-medium tracking-[-0.05rem] text-[#1c1c1e] lg:text-[1.75rem] lg:leading-9">
        {title}
      </h3>
      <p className="max-w-[28rem] text-base leading-7 tracking-[-0.0125rem] text-[#696969]">{body}</p>
      <button
        type="button"
        onClick={onAgain}
        className="cursor-pointer text-base leading-6 font-medium text-[#3979ff] underline-offset-2 hover:underline"
      >
        {again}
      </button>
    </div>
  )
}
