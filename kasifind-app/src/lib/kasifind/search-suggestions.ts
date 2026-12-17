import { foldSearchText } from "@/lib/kasifind/search-normalize";
import { WIZARD_SERVICE_SUGGESTIONS_BY_SLUG } from "@/lib/kasifind/wizard-service-suggestions";

export type SearchSuggestion = {
  label: string;
  /** Text inserted into the search box / submitted as q */
  query: string;
  kind: "service" | "category" | "problem";
};

const CATEGORY_HINTS: readonly { label: string; query: string; slug: string }[] = [
  { label: "Plumbers", query: "plumber", slug: "plumbing" },
  { label: "Electricians", query: "electrician", slug: "electrical" },
  { label: "Gate repairs", query: "gate repairs", slug: "gates-security" },
  { label: "Welding", query: "welding", slug: "metalwork-welding" },
  { label: "Mechanics", query: "mechanic", slug: "automotive" },
  { label: "Aluminium windows", query: "aluminium windows", slug: "aluminium-windows" },
];

const PROBLEM_SUGGESTIONS: readonly SearchSuggestion[] = [
  { label: "Geyser leaking", query: "geyser leaking", kind: "problem" },
  { label: "Gate motor not working", query: "gate motor stopped", kind: "problem" },
  { label: "Car won't start", query: "car won't start", kind: "problem" },
  { label: "Install burglar bars", query: "burglar bars", kind: "problem" },
  { label: "Roof leaking", query: "roof leaking", kind: "problem" },
  { label: "Blocked drains", query: "blocked drains", kind: "problem" },
  { label: "DB board tripping", query: "db board tripping", kind: "problem" },
];

let catalogCache: SearchSuggestion[] | null = null;

function buildServiceCatalog(): SearchSuggestion[] {
  const seen = new Set<string>();
  const rows: SearchSuggestion[] = [];
  const add = (label: string, kind: SearchSuggestion["kind"] = "service") => {
    const key = foldSearchText(label);
    if (!key || seen.has(key)) return;
    seen.add(key);
    rows.push({ label, query: label, kind });
  };

  for (const hints of Object.values(WIZARD_SERVICE_SUGGESTIONS_BY_SLUG)) {
    for (const label of hints) add(label);
  }
  for (const c of CATEGORY_HINTS) add(c.label, "category");
  for (const p of PROBLEM_SUGGESTIONS) {
    const key = foldSearchText(p.label);
    if (!seen.has(key)) {
      seen.add(key);
      rows.push(p);
    }
  }
  return rows;
}

export function searchSuggestionCatalog(): SearchSuggestion[] {
  if (!catalogCache) catalogCache = buildServiceCatalog();
  return catalogCache;
}

function suggestionRelevance(suggestion: SearchSuggestion, foldedInput: string): number {
  const label = foldSearchText(suggestion.label);
  const query = foldSearchText(suggestion.query);
  if (!foldedInput) return 0;
  if (label.startsWith(foldedInput) || query.startsWith(foldedInput)) return 100;
  if (label.includes(foldedInput) || query.includes(foldedInput)) return 70;
  const tokens = foldedInput.split(/\s+/).filter(Boolean);
  if (tokens.every((t) => label.includes(t) || query.includes(t))) return 50;
  return 0;
}

export function filterSearchSuggestions(input: string, limit = 8): SearchSuggestion[] {
  const folded = foldSearchText(input.trim());
  if (folded.length < 2) return [];

  const scored = searchSuggestionCatalog()
    .map((s) => ({ s, score: suggestionRelevance(s, folded) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.s.label.localeCompare(b.s.label));

  return scored.slice(0, limit).map((row) => row.s);
}