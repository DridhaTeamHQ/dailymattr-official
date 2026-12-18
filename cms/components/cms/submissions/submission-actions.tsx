"use client"

import { useState, useTransition } from "react"
import { Check, RotateCcw, Trash2 } from "lucide-react"

import { markSubmission, removeSubmission } from "@/app/(cms)/submission-actions"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import type { SubmissionKind } from "@/lib/submissions"

/** Mark done / mark as new, and (admins) delete with a confirmation. */
export function SubmissionActions({
  kind,
  id,
  name,
  handled,
  canDelete,
}: {
  kind: SubmissionKind
  id: string
  name: string
  handled: boolean
  canDelete: boolean
}) {
  const [saving, startSaving] = useTransition()
  const [confirming, setConfirming] = useState(false)

  function toggle() {
    startSaving(async () => {
      const result = await markSubmission(kind, id, !handled)
      if (result.ok) toast.add({ type: "success", title: handled ? "Moved back to New" : "Marked as done" })
      else toast.add({ type: "error", title: "Not changed", description: result.error })
    })
  }

  function remove() {
    setConfirming(false)
    startSaving(async () => {
      const result = await removeSubmission(kind, id)
      if (result.ok) toast.add({ type: "success", title: `Deleted ${name}'s ${kind === "circle" ? "request" : "message"}` })
      else toast.add({ type: "error", title: "Not deleted", description: result.error })
    })
  }

  return (
    <div className="flex items-center gap-1">
      <Button size="sm" variant={handled ? "ghost" : "outline"} disabled={saving} onClick={toggle}>
        {saving ? <Spinner /> : handled ? <RotateCcw /> : <Check />}
        {handled ? "Mark as new" : "Mark done"}
      </Button>
      {canDelete && (
        <Button
          size="icon-sm"
          variant="ghost"
          disabled={saving}
          onClick={() => setConfirming(true)}
          aria-label={`Delete ${name}'s ${kind === "circle" ? "request" : "message"}`}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 />
        </Button>
      )}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {name}&apos;s {kind === "circle" ? "invite request" : "message"}?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be removed from the CMS for good. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
