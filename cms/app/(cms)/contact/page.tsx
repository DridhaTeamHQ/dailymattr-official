import { redirect } from "next/navigation"

/** Old address: contact messages now live on the Messages page. */
export default function ContactPage() {
  redirect("/messages?from=contact")
}
