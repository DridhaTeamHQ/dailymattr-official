"use client"

import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const PROMPT = (page: string) => `Tell me about "${page}" — what is dailymattr and what does this page cover?`

const AI_TOOLS = [
  {
    name: "ChatGPT",
    url: (page: string) => `https://chatgpt.com/?q=${encodeURIComponent(PROMPT(page))}`,
    icon: ChatGPTIcon,
  },
  {
    name: "Claude",
    url: (page: string) => `https://claude.ai/new?q=${encodeURIComponent(PROMPT(page))}`,
    icon: ClaudeIcon,
  },
  {
    name: "Gemini",
    url: (page: string) => `https://gemini.google.com/app?q=${encodeURIComponent(PROMPT(page))}`,
    icon: GeminiIcon,
  },
  {
    name: "Perplexity",
    url: (page: string) => `https://www.perplexity.ai/search?q=${encodeURIComponent(PROMPT(page))}`,
    icon: PerplexityIcon,
  },
] as const

const SITE = "https://dailymattr.com"

export function SummarizeWithAI({ className }: { className?: string }) {
  const pathname = usePathname()
  const pageUrl = `${SITE}${pathname}`

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <p className="text-[12px] leading-5 text-foreground [.theme-nia_&]:text-white/70">
        Ask your AI about &quot;dailymattr&quot;
      </p>
      <div className="flex items-center gap-5">
        {AI_TOOLS.map((tool) => (
          <a
            key={tool.name}
            href={tool.url(pageUrl)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ask ${tool.name} about dailymattr`}
            className="-m-1 flex p-1 text-[#696969] transition-colors hover:text-foreground [.theme-nia_&]:text-white/55 [.theme-nia_&]:hover:text-white"
          >
            <tool.icon className="size-5" />
          </a>
        ))}
      </div>
    </div>
  )
}

/** OpenAI / ChatGPT — the "spark" mark, outlined to match the social icons. */
function ChatGPTIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className={className}>
      <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2z" />
      <path d="M8 12.5l2.5 2.5L16 9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Anthropic / Claude — stylised sunburst mark. */
function ClaudeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M15.1 4.3l5.09 12.65a.62.62 0 01-.57.85h-.66a.62.62 0 01-.57-.39l-1.31-3.26H6.92l-1.31 3.26a.62.62 0 01-.57.39h-.66a.62.62 0 01-.57-.85L8.9 4.3a1.24 1.24 0 012.2 0l.46 1.14h.88l.46-1.14a1.24 1.24 0 012.2 0zM7.52 12.55h8.96L12 3.72l-4.48 8.83z" />
    </svg>
  )
}

/** Google Gemini — four-pointed sparkle, filled like the X and LinkedIn icons. */
function GeminiIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M12 2C12 7.523 7.523 12 2 12c5.523 0 10 4.477 10 10 0-5.523 4.477-10 10-10-5.523 0-10-4.477-10-10z" />
    </svg>
  )
}

/** Perplexity — abstract scope/target mark, stroked like Instagram and YouTube. */
function PerplexityIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v18M3 12h18" strokeLinecap="round" />
      <circle cx="12" cy="12" r="3.5" />
    </svg>
  )
}
