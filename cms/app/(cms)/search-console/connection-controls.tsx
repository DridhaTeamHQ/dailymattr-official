"use client"

import { useTransition } from "react"
import { Unplug } from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"

import { chooseSite, disconnectSearchConsole } from "./actions"

/** Switch between the Search Console properties the connected account can see. */
export function SitePicker({ sites, current }: { sites: string[]; current: string | null }) {
  const [saving, startSaving] = useTransition()
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">Property</span>
      <select
        value={current ?? ""}
        disabled={saving}
        onChange={(e) => {
          const value = e.target.value
          if (!value) return
          startSaving(async () => {
            const res = await chooseSite(value)
            if (!res.ok) toast.add({ title: res.error ?? "Couldn't switch property", type: "error" })
          })
        }}
        className="h-9 max-w-72 rounded-md border bg-card px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {!current && <option value="">Choose a property…</option>}
        {sites.map((site) => (
          <option key={site} value={site}>
            {site}
          </option>
        ))}
      </select>
      {saving && <Spinner />}
    </label>
  )
}

/** Asks first, then forgets the connected account and revokes its access with Google. */
export function DisconnectButton({ email }: { email: string }) {
  const [pending, startPending] = useTransition()
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" size="sm" disabled={pending} />}>
        {pending ? <Spinner data-icon="inline-start" /> : <Unplug data-icon="inline-start" />}
        Disconnect
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Disconnect Search Console?</AlertDialogTitle>
          <AlertDialogDescription>
            The CMS will stop reading Search Console through {email}, and Google will revoke its access. Any admin can
            connect again later.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() =>
              startPending(async () => {
                await disconnectSearchConsole()
                toast.add({ title: "Search Console disconnected", type: "success" })
              })
            }
          >
            Disconnect
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
