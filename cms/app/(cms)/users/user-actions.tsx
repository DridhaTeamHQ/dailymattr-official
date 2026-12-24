"use client"

import { useState, useTransition } from "react"
import { Check, Ellipsis, Newspaper, ShieldCheck, UserRound, X } from "lucide-react"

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import type { UserRole, UserStatus } from "@/lib/generated/prisma/enums"

import { approveUser, changeUserRole, rejectUser } from "./actions"

const ROLES: Record<UserRole, { name: string; action: string; icon: typeof UserRound; description: string }> = {
  admin: {
    name: "an admin",
    action: "Make admin",
    icon: ShieldCheck,
    description: "Admins can open the Users page, approve and reject sign-ins, change roles and revoke access.",
  },
  member: {
    name: "a member",
    action: "Make member",
    icon: UserRound,
    description: "Members use every CMS page, but not the Users page: they can't approve people or change roles.",
  },
  content_creator: {
    name: "a content creator",
    action: "Make content creator",
    icon: Newspaper,
    description: "Content creators see only the News, News Studio and Messages pages. They can mark messages as done, but not delete them.",
  },
}

/**
 * The ⋯ menu at the end of an approved user's row: make them an admin, a member or a
 * content creator. Asks before changing, since each role opens or closes parts of the CMS.
 */
export function RoleMenu({ userId, label, role }: { userId: string; label: string; role: UserRole }) {
  const [pending, setPending] = useState<UserRole | null>(null)
  const [saving, startSaving] = useTransition()

  function confirm() {
    const next = pending
    if (!next) return
    setPending(null)
    startSaving(async () => {
      const result = await changeUserRole(userId, next)
      if (result.ok) {
        toast.add({ type: "success", title: `${label} is now ${ROLES[next].name}` })
      } else {
        toast.add({ type: "error", title: "Role not changed", description: result.error })
      }
    })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button size="icon-sm" variant="ghost" disabled={saving} aria-label={`More options for ${label}`} />}
        >
          {saving ? <Spinner /> : <Ellipsis />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {(Object.keys(ROLES) as UserRole[])
            .filter((r) => r !== role)
            .map((r) => {
              const Icon = ROLES[r].icon
              return (
                <DropdownMenuItem key={r} onClick={() => setPending(r)}>
                  <Icon />
                  {ROLES[r].action}
                </DropdownMenuItem>
              )
            })}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending && `Make ${label} ${ROLES[pending].name}?`}</AlertDialogTitle>
            <AlertDialogDescription>{pending && ROLES[pending].description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirm}>{pending && ROLES[pending].action}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

type Busy = "approve" | "reject" | null

export function UserActions({
  userId,
  label,
  status,
}: {
  userId: string
  label: string
  status: UserStatus
}) {
  const [busy, setBusy] = useState<Busy>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [, startTransition] = useTransition()

  function run(kind: Exclude<Busy, null>) {
    setBusy(kind)
    startTransition(async () => {
      try {
        await (kind === "approve" ? approveUser(userId) : rejectUser(userId))
      } finally {
        setBusy(null)
      }
    })
  }

  if (status === "pending") {
    return (
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" disabled={!!busy} onClick={() => run("reject")}>
          {busy === "reject" ? <Spinner data-icon="inline-start" /> : <X data-icon="inline-start" />}
          Reject
        </Button>
        <Button size="sm" disabled={!!busy} onClick={() => run("approve")}>
          {busy === "approve" ? <Spinner data-icon="inline-start" /> : <Check data-icon="inline-start" />}
          Accept
        </Button>
      </div>
    )
  }

  if (status === "rejected") {
    return (
      <div className="flex justify-end">
        <Button size="sm" variant="outline" disabled={!!busy} onClick={() => run("approve")}>
          {busy === "approve" ? <Spinner data-icon="inline-start" /> : <Check data-icon="inline-start" />}
          Approve
        </Button>
      </div>
    )
  }

  return (
    <div className="flex justify-end">
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogTrigger render={<Button size="sm" variant="outline" disabled={!!busy} />}>
          {busy === "reject" && <Spinner data-icon="inline-start" />}
          Revoke access
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke access for {label}?</AlertDialogTitle>
            <AlertDialogDescription>
              They&apos;ll be moved to Rejected and can&apos;t use the CMS until an admin approves
              them again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setConfirmOpen(false)
                run("reject")
              }}
            >
              Revoke access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
