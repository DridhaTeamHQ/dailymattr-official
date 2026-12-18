"use client"

import { Field, Select, field } from "@/components/advertise/enquiry-form"
import { DarkArrowButton } from "@/components/shared/dark-arrow-link"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { FormError, Honeypot, SentPanel, useSavedForm } from "@/components/shared/saved-form"
import { cn } from "@/lib/utils"
import { industries, inviteEmail, inviteForm } from "./content"

const industryOptions = [...industries.map((i) => i.name), inviteForm.otherIndustry]

/**
 * dailymattr Circle invite request. Same fields and styling as the Support and Advertise forms.
 * Submitting posts to /api/forms/circle, which saves it for the CMS's Circle page (lib/forms.ts).
 */
export function InviteForm() {
  const { onSubmit, pending, error, sent, reset } = useSavedForm("/api/forms/circle")

  return (
    <form
      onSubmit={onSubmit}
      aria-labelledby="circle-form-title"
      className="relative flex flex-col gap-6 rounded-[1rem] bg-white p-6 shadow-[0px_1px_1px_0px_rgba(16,24,40,0.04),0px_12px_32px_0px_rgba(16,24,40,0.06)] max-sm:gap-5 max-sm:px-5 sm:p-8 lg:p-10"
    >
      <div className="border-b border-[#ececf0] pb-6">
        <p className="text-xs leading-[1.3125rem] font-bold tracking-[0.15625rem] text-[#3979ff] uppercase">
          {inviteForm.kicker}
        </p>
        <h3
          id="circle-form-title"
          className="pt-1.5 text-2xl leading-8 font-bold tracking-[-0.05rem] text-[#1c1c1e] lg:text-[1.75rem] lg:leading-9"
        >
          {inviteForm.title}
        </h3>
      </div>

      {sent ? (
        <SentPanel
          title={inviteForm.sent.title}
          body={inviteForm.sent.body}
          again={inviteForm.sent.again}
          onAgain={reset}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 max-sm:gap-5 sm:grid-cols-2">
            <Field id="circle-name" text="Full name">
              <Input id="circle-name" name="name" autoComplete="name" required placeholder={inviteForm.placeholders.name} className={field} />
            </Field>
            <Field id="circle-email" text="Email address">
              <Input
                id="circle-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder={inviteForm.placeholders.email}
                className={field}
              />
            </Field>
            <Field id="circle-phone" text="Mobile number">
              <Input
                id="circle-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                pattern="\+?[0-9 ]{7,19}"
                title="Enter a valid mobile number"
                placeholder={inviteForm.placeholders.phone}
                className={field}
              />
            </Field>
            <Field id="circle-role" text="Role">
              <Input
                id="circle-role"
                name="role"
                autoComplete="organization-title"
                required
                placeholder={inviteForm.placeholders.role}
                className={field}
              />
            </Field>
            <Field id="circle-company" text="Company">
              <Input
                id="circle-company"
                name="company"
                autoComplete="organization"
                placeholder={inviteForm.placeholders.company}
                className={field}
              />
            </Field>
            <Field id="circle-industry" text="Industry">
              <Select
                id="circle-industry"
                name="industry"
                options={industryOptions}
                placeholder={inviteForm.placeholders.industry}
                required
              />
            </Field>
            <Field id="circle-expertise" text="Area of expertise">
              <Input
                id="circle-expertise"
                name="expertise"
                required
                placeholder={inviteForm.placeholders.expertise}
                className={field}
              />
            </Field>
            <Field id="circle-profile" text="LinkedIn profile">
              <Input
                id="circle-profile"
                name="profile"
                autoComplete="url"
                required
                placeholder={inviteForm.placeholders.profile}
                className={field}
              />
            </Field>
          </div>

          <Field id="circle-share" text="What you'd like to share with the circle">
            <Textarea
              id="circle-share"
              name="share"
              required
              placeholder={inviteForm.placeholders.share}
              className={cn(field, "field-sizing-fixed h-[7.5rem] resize-y py-3")}
            />
          </Field>

          <Honeypot id="circle-website" />
          <FormError error={error} fallbackEmail={inviteEmail} />

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <DarkArrowButton
              type="submit"
              disabled={pending}
              aria-busy={pending || undefined}
              className="disabled:cursor-wait disabled:opacity-70"
            >
              {pending ? inviteForm.sending : inviteForm.submit}
            </DarkArrowButton>
            <p className="text-sm leading-5 text-[#696969]">{inviteForm.note}</p>
          </div>
        </>
      )}
    </form>
  )
}
