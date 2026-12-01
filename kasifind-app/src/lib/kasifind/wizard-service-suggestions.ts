/** Suggested services per category slug — wizard chips only (not enforced in DB). */
export const WIZARD_SERVICE_SUGGESTIONS_BY_SLUG: Record<string, readonly string[]> = {
  "gates-security": [
    "Steel gates",
    "Motor gates",
    "Burglar bars",
    "Security gates",
    "Gate motors",
    "Welding",
    "Palisade fencing",
  ],
  "metalwork-welding": [
    "Steel gates",
    "Welding",
    "Burglar bars",
    "Steel structures",
    "Custom metalwork",
    "Staircases",
    "Balustrades",
  ],
  "aluminium-windows": [
    "Aluminium windows",
    "Sliding doors",
    "Shopfronts",
    "Shower doors",
    "Glass repairs",
    "Window replacement",
  ],
  plumbing: [
    "Blocked drains",
    "Geyser installation",
    "Leak detection",
    "Toilet repairs",
    "Pipe repairs",
    "Bathroom plumbing",
  ],
  electrical: [
    "House wiring",
    "DB board",
    "Socket installations",
    "Lighting",
    "Fault finding",
    "Prepaid meter",
  ],
  automotive: [
    "Minor car repairs",
    "Brakes",
    "Suspension",
    "Diagnostics",
    "Service & oil change",
    "Tyre fitment",
  ],
  construction: [
    "Building extensions",
    "Plastering",
    "Roofing repairs",
    "Tiling",
    "Painting",
    "Brickwork",
  ],
  gas: [
    "Gas stove installation",
    "Gas certificate of compliance",
    "Gas leak checks",
    "Gas hob connection",
  ],
  "hair-beauty": [
    "Haircuts",
    "Braiding",
    "Nails",
    "Make-up",
    "Beard trim",
  ],
  cleaning: [
    "House cleaning",
    "Deep cleaning",
    "Carpet cleaning",
    "Move-in / move-out cleaning",
    "Garden refuse removal",
  ],
  "food-shops": [
    "Catering",
    "Home meals",
    "Baking",
    "Event platters",
  ],
  other: [
    "General repairs",
    "Handyman",
    "Consultation",
    "Call-out service",
  ],
};

export function mergeWizardServiceSuggestions(selectedSlugs: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const slug of selectedSlugs) {
    const rows = WIZARD_SERVICE_SUGGESTIONS_BY_SLUG[slug];
    if (!rows) continue;
    for (const label of rows) {
      const key = label.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(label);
    }
  }
  return out;
}