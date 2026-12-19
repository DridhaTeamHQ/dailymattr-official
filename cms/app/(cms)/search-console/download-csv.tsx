"use client"

import { Download } from "lucide-react"

import { Button } from "@/components/ui/button"

/** A spreadsheet cell: quoted when needed, and never read as a formula. */
function cell(value: unknown) {
  let text = value == null ? "" : String(value)
  if (/^[=+\-@]/.test(text)) text = `'${text}`
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Downloads table rows as a CSV file (built in the browser; nothing is sent anywhere). */
export function DownloadCsv({ rows, filename }: { rows: Record<string, unknown>[]; filename: string }) {
  if (!rows.length) return null
  function download() {
    const headers = Object.keys(rows[0])
    const text = [headers.join(","), ...rows.map((row) => headers.map((h) => cell(row[h])).join(","))].join("\n")
    const url = URL.createObjectURL(new Blob([`\uFEFF${text}`], { type: "text/csv;charset=utf-8" }))
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }
  return (
    <Button type="button" variant="outline" size="sm" onClick={download}>
      <Download data-icon="inline-start" />
      CSV
    </Button>
  )
}
