import type { Metadata } from "next"

import { UnsubscribePanel } from "@/components/newsletter/unsubscribe-panel"

export const metadata: Metadata = {
  title: "Manage your subscription",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

/**
 * /unsubscribe/?email=…&token=…&action=unsubscribe|delete|resubscribe: the personal link in
 * every newsletter and welcome email (the old site's /unsubscribe page). Not indexed.
 */
export default function UnsubscribePage() {
  return (
    <main className="flex min-h-[60svh] flex-1 items-center justify-center bg-white px-4 py-24">
      <UnsubscribePanel />
    </main>
  )
}
