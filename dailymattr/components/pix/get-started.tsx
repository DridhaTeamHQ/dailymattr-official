import { PhotoCta } from "@/components/shared/photo-cta"
import { getStarted } from "./content"
import { PixButton } from "./primitives"

/**
 * Closing CTA as a full-bleed banner, the same layout as Trax and Qix (PhotoCta), over the
 * hand-and-phone photo. The light wall on its left keeps the dark heading readable. The crops
 * keep the phone and the floating card in frame: a little above centre on wide screens (the
 * phone's top sits near the photo's top edge), centred on the pair in the tall phone box.
 */
export function PixGetStarted() {
  return (
    <PhotoCta
      image={getStarted.image}
      phoneFocus="object-[52%_50%]"
      tallFocus="max-sm:object-[53%_50%]"
      // From md up the photo starts further in (24% on tablets, 16% from lg), so the phone
      // clears the heading; the strip to its left takes the photo's own wall colour, fading
      // into the photo's plain wall over the seam (overlay).
      wideFocus="md:object-[50%_20%] md:left-[24%]! md:w-[76%]! lg:left-[16%]! lg:w-[84%]!"
      overlay="linear-gradient(90deg, rgb(228, 211, 195) 0%, rgb(228, 211, 195) 24.5%, rgba(228, 211, 195, 0) 31%)"
    >
      <p className="text-sm leading-4 font-medium tracking-[0.0488rem] text-[#3979ff] uppercase lg:text-md">
        {getStarted.eyebrow}
      </p>
      <h2 className="max-w-[8em] text-3xl leading-none font-bold tracking-[-0.0625rem] text-[#1c1c1e] sm:text-display xl:text-5xl xl:leading-13 xl:tracking-[-0.0938rem]">
        {getStarted.title}
      </h2>
      <PixButton href={getStarted.cta.href}>{getStarted.cta.label}</PixButton>
    </PhotoCta>
  )
}
