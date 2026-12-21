"use client"

import { useState } from "react"
import Image from "next/image"

import { cn } from "@/lib/utils"

/**
 * An outlet's photo, hotlinked from its own site (so next/image doesn't resize it). A picture
 * that fails to load takes its frame with it, and the card reads as text.
 */
export function StudioImage({
  src,
  className,
  sizes,
  priority,
}: {
  src: string
  /** The frame: its size and corners. */
  className?: string
  sizes: string
  priority?: boolean
}) {
  const [broken, setBroken] = useState(false)
  if (broken) return null
  return (
    <span className={cn("relative block overflow-hidden bg-[#ececf0]", className)}>
      <Image
        src={src}
        alt=""
        fill
        unoptimized
        preload={priority}
        sizes={sizes}
        onError={() => setBroken(true)}
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </span>
  )
}
