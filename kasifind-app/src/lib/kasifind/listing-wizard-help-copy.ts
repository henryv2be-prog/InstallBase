import { APPROXIMATE_MAP_RADIUS_M } from "@/lib/kasifind/location-display";

const approximateKm =
  APPROXIMATE_MAP_RADIUS_M >= 1000
    ? `${APPROXIMATE_MAP_RADIUS_M / 1000}km`
    : `${APPROXIMATE_MAP_RADIUS_M}m`;

export const LISTING_WIZARD_HELP = {
  displayName: {
    title: "Business name",
    content: "Use the name your customers know your business by.",
  },
  description: {
    title: "Business description",
    content: "Tell customers what your business does and what makes your services useful.",
  },
  phone: {
    title: "Phone number",
    content:
      "This number is shown on your public listing so customers can call you. It is not used for your sign-in account.",
  },
  whatsapp: {
    title: "WhatsApp number",
    content:
      "Customers can use this number to contact you through WhatsApp. If you leave it blank, your phone number may be used for WhatsApp on your listing.",
  },
  locationLabel: {
    title: "Business location",
    content:
      "Your area name helps customers discover businesses nearby. It is shown on your public listing, search cards, and listing page.",
  },
  mapPin: {
    title: "Map pin",
    content:
      "Position your pin as accurately as you can. Customers see this on your listing map and may use it for directions.",
  },
  mapPrivacy: {
    title: "Approximate or exact map",
    content: [
      `Approximate (default) shows a roughly ${approximateKm} area on your public listing — not your exact street address. Exact shows your pin where you placed it.`,
      "If you work from home, keep Approximate and drag the pin to a nearby landmark that still helps customers find you. Check the preview on the last step before publishing.",
      "Your area name is always public. Phone, WhatsApp, photos, and description are also visible on a published listing. Your sign-in email is not shown to the public.",
    ].join("\n\n"),
    policyHref: "/privacy",
  },
  categories: {
    title: "Categories",
    content:
      "Choose the categories that best describe your business. This helps customers find you when browsing KasiFind.",
  },
  services: {
    title: "Services",
    content:
      "Add the specific products or services you offer. Think about the words customers would use when searching.",
  },
  profilePhoto: {
    title: "Business logo",
    content:
      "Your logo or profile photo appears at the top of your public listing and helps customers recognise your business. Photos are public once your listing is approved.",
  },
  workPhotos: {
    title: "Business photos",
    content:
      "Real photographs of your work, products or premises help customers understand what you offer and build trust. They are public on your listing after approval.",
  },
  photoTips: {
    title: "Photo tips",
    content: "Clear, well-lit photographs work best. Professional photography is not required.",
  },
  publish: {
    title: "Before publishing",
    content:
      "Check your information carefully — use the preview below. After you submit, your listing is reviewed before it appears in search.",
  },
  registration: {
    title: "Registration",
    content:
      "Creating an account lets you manage your listing and receive important updates. One free listing per email.",
    policyHref: "/privacy",
  },
  email: {
    title: "Email address",
    content:
      "Your email is used for your KasiFind account and important listing communications. It is not shown on your public listing.",
    policyHref: "/privacy",
  },
} as const;