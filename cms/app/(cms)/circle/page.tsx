import { redirect } from "next/navigation"

/** Old address: Circle invite requests now live on the Messages page. */
export default function CirclePage() {
  redirect("/messages")
}
