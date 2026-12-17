import { foldSearchText } from "@/lib/kasifind/search-normalize";

/** Folded substring → extra search tokens for natural-language queries (Part 3). */
const PROBLEM_PHRASE_EXTRA_TOKENS: readonly { whenIncludes: string; tokens: readonly string[] }[] = [
  { whenIncludes: "geyser leak", tokens: ["geyser", "leak", "plumber", "plumbing"] },
  { whenIncludes: "geyser", tokens: ["geyser", "plumber", "plumbing"] },
  { whenIncludes: "leaking", tokens: ["leak", "plumber", "plumbing"] },
  { whenIncludes: "geyser burst", tokens: ["geyser", "plumber", "plumbing"] },
  { whenIncludes: "won t start", tokens: ["car", "mechanic", "automotive", "battery"] },
  { whenIncludes: "wont start", tokens: ["car", "mechanic", "automotive", "battery"] },
  { whenIncludes: "gate motor", tokens: ["gate", "gates", "motor", "welding", "security"] },
  { whenIncludes: "burglar bar", tokens: ["burglar", "bars", "welding", "security", "gates"] },
  { whenIncludes: "roof leak", tokens: ["roof", "leaking", "waterproofing", "painting", "roofing"] },
  { whenIncludes: "blocked drain", tokens: ["blocked", "drains", "drain", "plumber", "plumbing"] },
  { whenIncludes: "no power", tokens: ["electrician", "electrical", "power", "db"] },
  { whenIncludes: "tripping", tokens: ["electrician", "electrical", "db", "breaker"] },
  { whenIncludes: "idler", tokens: ["idler", "automotive", "mechanic", "pulley"] },
];

export function extraTokensFromProblemQuery(query: string): string[] {
  const folded = foldSearchText(query);
  if (!folded) return [];
  const out = new Set<string>();
  for (const row of PROBLEM_PHRASE_EXTRA_TOKENS) {
    if (folded.includes(row.whenIncludes)) {
      for (const t of row.tokens) out.add(t);
    }
  }
  return [...out];
}