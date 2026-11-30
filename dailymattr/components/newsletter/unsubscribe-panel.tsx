"use client"

import { useEffect, useRef, useState } from "react"

import { DarkArrowButton } from "@/components/shared/dark-arrow-link"

type Action = "unsubscribe" | "delete" | "resubscribe"

const SUCCESS: Record<Action, { title: string; text: string }> = {
  unsubscribe: { title: "You have unsubscribed", text: "You will no longer receive emails from dailymattr." },
  resubscribe: { title: "You're subscribed again", text: "Your next newsletter arrives tomorrow morning." },
  delete: {
    title: "Your data has been deleted",
    text: "Your dailymattr subscriber record and delivery history have been removed.",
  },
}

type State =
  | { kind: "loading" }
  | { kind: "done"; action: Action; canResubscribe: boolean }
  | { kind: "error"; message: string }

/**
 * Reads email, token and action from the link once, then clears them from the address bar so
 * they don't stay in history, and posts them to /api/newsletter/unsubscribe. Nothing here
 * creates, checks or stores the token.
 */
export function UnsubscribePanel() {
  const [state, setState] = useState<State>({ kind: "loading" })
  const [email, setEmail] = useState("")
  const link = useRef<{ email: string; token: string } | null>(null)
  const inFlight = useRef(false)
  const started = useRef(false)

  async function run(action: Action) {
    if (inFlight.current || !link.current) return
    inFlight.current = true
    setState({ kind: "loading" })
    try {
      const response = await fetch("/api/newsletter/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...link.current, action }),
        referrerPolicy: "no-referrer",
      })
      const body = await response.json().catch(() => null)
      if (response.ok && body?.ok) {
        setState({ kind: "done", action, canResubscribe: body.canResubscribe !== false })
      } else {
        setState({ kind: "error", message: body?.error || "Invalid or expired unsubscribe link." })
      }
    } catch {
      setState({
        kind: "error",
        message: "We couldn't reach our servers. Check your connection and open the link again.",
      })
    } finally {
      inFlight.current = false
    }
  }

  useEffect(() => {
    // Once only: a second run (React dev re-runs effects) would read the already-cleared URL.
    if (started.current) return
    started.current = true
    const params = new URLSearchParams(window.location.search)
    const linkEmail = (params.get("email") ?? "").trim()
    const token = (params.get("token") ?? "").trim()
    const requested = (params.get("action") ?? "unsubscribe").trim().toLowerCase()
    const action: Action = requested === "delete" || requested === "resubscribe" ? requested : "unsubscribe"
    if (window.location.search) {
      history.replaceState(history.state, "", window.location.pathname + window.location.hash)
    }
    if (linkEmail && token) link.current = { email: linkEmail, token }
    // Runs once, on the link the page was opened with (after this commit, not inside it).
    queueMicrotask(() => {
      setEmail(linkEmail)
      if (link.current) run(action)
      else setState({ kind: "error", message: "This link is missing its email or token." })
    })
  }, [])

  return (
    <section
      aria-live="polite"
      className="flex w-full max-w-[32rem] flex-col items-start gap-4 rounded-[1rem] bg-white p-8 shadow-[0px_1px_1px_0px_rgba(16,24,40,0.04),0px_12px_32px_0px_rgba(16,24,40,0.06)] lg:p-10"
    >
      {state.kind === "loading" && (
        <h1 className="text-2xl leading-8 font-bold tracking-[-0.05rem] text-[#1c1c1e]">Updating your subscription...</h1>
      )}

      {state.kind === "done" && (
        <>
          <h1 className="text-2xl leading-8 font-bold tracking-[-0.05rem] text-[#1c1c1e] lg:text-[1.75rem] lg:leading-9">
            {SUCCESS[state.action].title}
          </h1>
          <p className="text-base leading-7 text-[#696969]">{SUCCESS[state.action].text}</p>
          {state.action === "unsubscribe" && state.canResubscribe && (
            <DarkArrowButton type="button" onClick={() => run("resubscribe")} className="mt-2">
              Resubscribe
            </DarkArrowButton>
          )}
        </>
      )}

      {state.kind === "error" && (
        <>
          <h1 className="text-2xl leading-8 font-bold tracking-[-0.05rem] text-[#1c1c1e] lg:text-[1.75rem] lg:leading-9">
            This link didn&apos;t work
          </h1>
          <p className="text-base leading-7 text-[#696969]">{state.message}</p>
          <p className="text-base leading-7 text-[#696969]">
            If you keep getting dailymattr emails, reply to any of them and we&apos;ll remove you.
          </p>
        </>
      )}

      {email && (
        <p className="mt-2 max-w-full truncate text-sm leading-5 text-[#696969]">
          Email address: <strong className="font-medium text-[#1c1c1e]">{email}</strong>
        </p>
      )}
    </section>
  )
}
