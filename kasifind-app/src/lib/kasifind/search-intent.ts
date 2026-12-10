function foldIntentText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[''`]/g, "")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Intent expansions: when a user types a trigger term, also match related trade vocabulary.
 * Conservative — avoid linking unrelated categories (relevance over recall).
 */
type IntentGroup = { triggers: readonly string[]; also: readonly string[] };

const INTENT_GROUPS: readonly IntentGroup[] = [
  {
    triggers: ["plumber", "plumbing", "plumbers"],
    also: ["geyser", "geysers", "pipe", "pipes", "leak", "leaks", "leaking", "drain", "drains", "toilet"],
  },
  {
    triggers: ["leak", "leaks", "leaking", "pipe", "pipes", "geyser", "geysers"],
    also: ["plumber", "plumbing", "plumbers", "drain"],
  },
  {
    triggers: ["electrician", "electricians", "electrical", "electricity"],
    also: ["wiring", "wire", "db", "breaker", "power", "lights", "lighting", "earth", "leakage"],
  },
  {
    triggers: ["welder", "welding", "weld", "welders", "fabrication", "fabricator", "steel"],
    also: ["gate", "gates", "burglar", "security", "metalwork"],
  },
  {
    triggers: ["gate", "gates", "burglar"],
    also: ["welding", "welder", "weld", "security", "steel"],
  },
  {
    triggers: ["locksmith", "locksmiths", "lock", "locks"],
    also: ["key", "keys", "cutting", "locksmith", "security"],
  },
  {
    triggers: ["mechanic", "mechanics", "automotive", "vehicle", "vehicles", "car", "cars"],
    also: ["servicing", "service", "brakes", "clutch", "panel", "beating"],
  },
  {
    triggers: ["servicing", "service", "services"],
    also: ["mechanic", "mechanics", "car", "automotive", "vehicle"],
  },
  {
    triggers: ["gas", "lpg", "lp"],
    also: ["refill", "refills", "bottle", "bottles", "cylinder"],
  },
  {
    triggers: ["aluminium", "aluminum", "window", "windows"],
    also: ["sliding", "glass", "doors", "installation", "install"],
  },
  {
    triggers: ["repair", "repairs", "fix", "fixing", "fixed"],
    also: ["repairs", "repair", "maintenance"],
  },
  {
    triggers: ["paint", "painting", "painter", "painters"],
    also: ["paintwork", "roof", "roofing"],
  },
  {
    triggers: ["tiler", "tiling", "tiles", "tile"],
    also: ["bathroom", "kitchen", "flooring"],
  },
  {
    triggers: ["builder", "building", "construction", "renovation", "renovations"],
    also: ["brick", "bricklaying", "plaster", "plastering", "extensions"],
  },
  {
    triggers: ["gardener", "gardening", "garden", "lawn"],
    also: ["grass", "cutting", "landscaping", "tree", "felling"],
  },
  {
    triggers: ["cleaner", "cleaning", "clean"],
    also: ["domestic", "office", "deep"],
  },
  {
    triggers: ["pest", "pests", "fumigation", "fumigate"],
    also: ["exterminator", "rodent", "cockroaches"],
  },
  {
    triggers: ["aircon", "airconditioning", "air-conditioning", "hvac"],
    also: ["cooling", "refrigeration", "fridge"],
  },
];

/** Common South African misspellings → canonical folded forms (extra needles only). */
const MISSPELLING_ALIASES: Record<string, readonly string[]> = {
  electrician: ["electrition", "electritian", "electrcian"],
  plumbing: ["plumbing", "plummer", "plumbimg"],
  locksmith: ["locksmyth", "locksmit", "lockmith"],
  aluminium: ["aliminium", "aluminiom"],
  geyser: ["geezer", "geiser"],
  mechanic: ["mecanic", "mechaninc"],
  welding: ["weilding", "wellding"],
};

const intentIndex = buildIntentIndex();

function buildIntentIndex(): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const group of INTENT_GROUPS) {
    const folded = [...group.triggers, ...group.also].map((t) => foldIntentText(t));
    const universe = new Set(folded.filter(Boolean));
    for (const term of universe) {
      const existing = map.get(term) ?? new Set<string>();
      for (const u of universe) existing.add(u);
      map.set(term, existing);
    }
  }
  return map;
}

/** Extra folded needles from trade intent and typos (merged with plural variants). */
export function intentNeedlesForToken(token: string): string[] {
  const folded = foldIntentText(token);
  if (!folded) return [];

  const needles = new Set<string>();

  const intentSet = intentIndex.get(folded);
  if (intentSet) {
    for (const n of intentSet) needles.add(n);
  }

  for (const [canonical, typos] of Object.entries(MISSPELLING_ALIASES)) {
    const c = foldIntentText(canonical);
    if (folded === c || typos.some((t) => foldIntentText(t) === folded)) {
      needles.add(c);
      const intentSet = intentIndex.get(c);
      if (intentSet) {
        for (const n of intentSet) needles.add(n);
      }
      for (const t of typos) {
        const f = foldIntentText(t);
        if (f) needles.add(f);
      }
    }
  }

  needles.delete(folded);
  return [...needles];
}