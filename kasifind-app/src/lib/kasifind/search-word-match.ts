import { foldSearchText } from "@/lib/kasifind/search-normalize";

/** Minimum length for prefix-of-word matching (e.g. plumb → plumbing). */
export const SEARCH_WORD_PREFIX_MIN_LEN = 3;

/** Substrings shorter than this must be a word prefix/exact/suffix, not an internal match (ider → provider). */
export const SEARCH_SUBSTRING_MIN_LEN = 5;

export type FieldMatchKind =
  | "none"
  | "weak_substring"
  | "word_suffix"
  | "word_prefix"
  | "word_exact"
  | "phrase";

function wordsFromField(field: string): string[] {
  return foldSearchText(field)
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

/** Classify how a folded needle relates to field text (relevance + inclusion). */
export function classifyNeedleInField(field: string, needle: string): FieldMatchKind {
  const hay = foldSearchText(field);
  const n = foldSearchText(needle);
  if (!n || !hay) return "none";

  if (n.includes(" ")) {
    return hay.includes(n) ? "phrase" : "none";
  }

  const words = wordsFromField(field);
  for (const w of words) {
    if (w === n) return "word_exact";
    if (n.length >= SEARCH_WORD_PREFIX_MIN_LEN && w.startsWith(n)) return "word_prefix";
    if (
      n.length >= SEARCH_WORD_PREFIX_MIN_LEN &&
      w.endsWith(n) &&
      w.length > n.length &&
      w.length <= n.length + 2
    ) {
      return "word_suffix";
    }
  }

  if (!hay.includes(n)) return "none";
  if (n.length >= SEARCH_SUBSTRING_MIN_LEN) return "phrase";
  return "weak_substring";
}

/** True when the needle should count toward listing inclusion (not arbitrary internal substring). */
export function fieldMatchesSearchNeedle(field: string, needle: string): boolean {
  const kind = classifyNeedleInField(field, needle);
  return kind !== "none" && kind !== "weak_substring";
}

export function fieldMatchTier(kind: FieldMatchKind): number {
  switch (kind) {
    case "word_exact":
      return 100;
    case "word_prefix":
      return 85;
    case "phrase":
      return 75;
    case "word_suffix":
      return 65;
    case "weak_substring":
      return 10;
    default:
      return 0;
  }
}