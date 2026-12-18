import { handleFormPost, saveContactMessage } from "@/lib/forms"

/** POST /api/forms/contact: the Support page's contact form (lib/forms.ts). Replies { ok: true }. */
export async function POST(request: Request) {
  return handleFormPost(request, "contact", saveContactMessage)
}
