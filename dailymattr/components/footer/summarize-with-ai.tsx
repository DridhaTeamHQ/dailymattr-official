"use client"

import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

/** The AI tools shown in the footer's "Summarize this page with AI" row. */
const AI_TOOLS = [
  {
    name: "ChatGPT",
    url: (page: string) => `https://chatgpt.com/?q=${encodeURIComponent(`Summarize this page: ${page}`)}`,
    icon: ChatGPTIcon,
  },
  {
    name: "Claude",
    url: (page: string) => `https://claude.ai/new?q=${encodeURIComponent(`Summarize this page: ${page}`)}`,
    icon: ClaudeIcon,
  },
  {
    name: "Gemini",
    url: (page: string) => `https://gemini.google.com/app?q=${encodeURIComponent(`Summarize this page: ${page}`)}`,
    icon: GeminiIcon,
  },
  {
    name: "Perplexity",
    url: (page: string) => `https://www.perplexity.ai/search?q=${encodeURIComponent(`Summarize this page: ${page}`)}`,
    icon: PerplexityIcon,
  },
] as const

const SITE = "https://dailymattr.com"

export function SummarizeWithAI({ className }: { className?: string }) {
  const pathname = usePathname()
  const pageUrl = `${SITE}${pathname}`

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <p className="text-[12px] leading-5 text-foreground [.theme-nia_&]:text-white/70">Summarize this page with AI</p>
      <div className="flex items-center gap-2.5">
        {AI_TOOLS.map((tool) => (
          <a
            key={tool.name}
            href={tool.url(pageUrl)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Summarize with ${tool.name}`}
            className="block text-muted-foreground/60 transition-colors hover:text-foreground [.theme-nia_&]:text-white/40 [.theme-nia_&]:hover:text-white/80"
          >
            <tool.icon className="size-5" />
          </a>
        ))}
      </div>
    </div>
  )
}

/** OpenAI / ChatGPT logo — the interlocking knot. */
function ChatGPTIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2a7.5 7.5 0 00-5.4 12.7L6 22l6-3 6 3-.6-7.3A7.5 7.5 0 0012 2z" fill="currentColor" stroke="none" opacity="0" />
      {/* Simplified ChatGPT "flower" mark */}
      <circle cx="12" cy="12" r="9" strokeWidth="1.8" fill="none" />
      <path d="M12 3v6m0 6v6M3 12h6m6 0h6" strokeWidth="1.8" />
      <path d="M6.34 6.34l4.24 4.24m2.84 2.84l4.24 4.24M17.66 6.34l-4.24 4.24m-2.84 2.84l-4.24 4.24" strokeWidth="1.2" />
    </svg>
  )
}

/** Anthropic / Claude logo — the stylised A. */
function ClaudeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      {/* Claude's double-stroke A mark */}
      <path d="M14.432 4.556l5.341 13.288a.65.65 0 01-.603.896h-.695a.65.65 0 01-.602-.408l-1.373-3.42H7.5l-1.373 3.42a.65.65 0 01-.602.408h-.695a.65.65 0 01-.603-.896l5.341-13.288a1.3 1.3 0 012.464 0l.4.996zM8.1 13.312h7.8L12 4.912l-3.9 8.4z" />
    </svg>
  )
}

/** Google Gemini sparkle logo — the four-pointed star. */
function GeminiIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2C12 7.523 7.523 12 2 12c5.523 0 10 4.477 10 10 0-5.523 4.477-10 10-10-5.523 0-10-4.477-10-10z" />
    </svg>
  )
}

/** Perplexity logo — the abstract compass. */
function PerplexityIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path fillRule="evenodd" clipRule="evenodd" d="M12 2L4 8v3.5l3-2v7L12 22l5-5.5v-7l3 2V8l-8-6zm0 2.5L7 8.4v1.7L12 6.5l5 3.6V8.4L12 4.5zM8 11.7l4 2.8 4-2.8v4.6L12 19.5l-4-3.2v-4.6z" />
    </svg>
  )
}
