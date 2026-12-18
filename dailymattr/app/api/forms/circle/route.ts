import { handleFormPost, saveCircleInvite } from "@/lib/forms"

/** POST /api/forms/circle: the Circle page's "Request an invite" form (lib/forms.ts). Replies { ok: true }. */
export async function POST(request: Request) {
  return handleFormPost(request, "circle", saveCircleInvite)
}
