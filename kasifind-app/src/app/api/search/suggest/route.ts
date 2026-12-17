import { NextRequest } from "next/server";
import { filterSearchSuggestions } from "@/lib/kasifind/search-suggestions";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) {
    return Response.json({ suggestions: [] });
  }

  const suggestions = filterSearchSuggestions(q, 8);
  return Response.json({ suggestions });
}