"use client"

import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion"
import { Plus } from "lucide-react"
import { useEffect, useState } from "react"

import { FadeIn } from "@/components/shared/fade-in"
import { cn } from "@/lib/utils"

type FaqItem = { q: string; a: string }

const cardShadow = "shadow-[0px_1px_1px_0px_rgba(16,24,40,0.04),0px_12px_32px_0px_rgba(16,24,40,0.06)]"

/**
 * The Circle FAQ as two cards side by side (one card each on phones, stacked). One answer is
 * open at a time across both cards; it closes when its question is clicked again or when the
 * visitor clicks or taps anywhere outside it. The icon is a "+" that turns into a "×" when open.
 */
export function FaqColumns({ columns }: { columns: FaqItem[][] }) {
  const [open, setOpen] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.('[data-slot="circle-faq-item"][data-open]')) setOpen(null)
    }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [open])

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      {columns.map((items, col) => (
        <FadeIn key={col} delay={0.2 + 0.1 * col}>
          <AccordionPrimitive.Root
            value={open && items.some((i) => i.q === open) ? [open] : []}
            onValueChange={(value) => setOpen((value[0] as string | undefined) ?? null)}
            className={cn(
              "flex w-full flex-col rounded-[1.25rem] border border-[#ececf0] bg-white px-6 sm:px-8",
              cardShadow,
            )}
          >
            {items.map((item) => (
              <AccordionPrimitive.Item
                key={item.q}
                value={item.q}
                data-slot="circle-faq-item"
                className="border-[#ececf0] not-last:border-b"
              >
                <AccordionPrimitive.Header className="flex">
                  <AccordionPrimitive.Trigger className="group flex flex-1 items-center justify-between gap-4 rounded-md py-5 text-left text-base leading-6 font-semibold text-[#1c1c1e] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-lg">
                    {item.q}
                    <Plus
                      aria-hidden
                      strokeWidth={2}
                      className="size-5 shrink-0 text-[#3979ff] transition-transform duration-200 group-aria-expanded:rotate-45"
                    />
                  </AccordionPrimitive.Trigger>
                </AccordionPrimitive.Header>
                <AccordionPrimitive.Panel className="overflow-hidden data-open:animate-accordion-down data-closed:animate-accordion-up">
                  <div className="h-(--accordion-panel-height) pb-5 text-base leading-7 text-[#696969] data-ending-style:h-0 data-starting-style:h-0">
                    {item.a}
                  </div>
                </AccordionPrimitive.Panel>
              </AccordionPrimitive.Item>
            ))}
          </AccordionPrimitive.Root>
        </FadeIn>
      ))}
    </div>
  )
}
