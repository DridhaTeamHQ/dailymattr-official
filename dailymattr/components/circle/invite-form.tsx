"use client"

import { Field, Select, field } from "@/components/advertise/enquiry-form"
import { DarkArrowButton } from "@/components/shared/dark-arrow-link"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { industries, inviteEmail, inviteForm } from "./content"

const industryOptions = [...industries.map((i) => i.name), inviteForm.otherIndustry]

/**
 * dailymattr Circle invite request. Same fields and styling as the Support and Advertise forms.
 * There is no application backend yet, so submitting opens the visitor's email app with the
 * request filled in, addressed to the dailymattr inbox.
 */
export function InviteForm() {
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const value = (key: string) => String(data.get(key) ?? "").trim()
    const subject = `dailymattr Circle invite request – ${value("name")}`
    const body = [
      `Name: ${value("name")}`,
      `Email: ${value("email")}`,
      `Mobile: ${value("phone")}`,
      `Role: ${value("role")}`,
      `Company: ${value("company")}`,
      `Industry: ${value("industry")}`,
      `Area of expertise: ${value("expertise")}`,
      `LinkedIn: ${value("profile")}`,
      "",
      value("share"),
    ].join("\n")
    window.location.href = `mailto:${inviteEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <form
      onSubmit={onSubmit}
      aria-labelledby="circle-form-title"
      className="flex flex-col gap-6 rounded-[1rem] bg-white p-6 shadow-[0px_1px_1px_0px_rgba(16,24,40,0.04),0px_12px_32px_0px_rgba(16,24,40,0.06)] max-sm:gap-5 max-sm:px-5 sm:p-8 lg:p-10"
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

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <DarkArrowButton type="submit">{inviteForm.submit}</DarkArrowButton>
        <p className="text-sm leading-5 text-[#696969]">{inviteForm.note}</p>
      </div>
    </form>
  )
}
