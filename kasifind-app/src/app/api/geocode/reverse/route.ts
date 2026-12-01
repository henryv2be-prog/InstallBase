import { NextRequest } from "next/server";
import { reverseGeocodeAreaLabel } from "@/lib/kasifind/geocode";
import { isValidSaCoordinate } from "@/lib/kasifind/geo";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = new URL(request.url).searchParams;
  const latitude = Number.parseFloat(params.get("lat") ?? "");
  const longitude = Number.parseFloat(params.get("lon") ?? params.get("lng") ?? "");

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !isValidSaCoordinate(latitude, longitude)) {
    return Response.json({ label: null });
  }

  try {
    const label = await reverseGeocodeAreaLabel(latitude, longitude);
    return Response.json({ label });
  } catch (error) {
    console.error("[kasifind] reverse geocode failed:", error);
    return Response.json({ error: "Could not read area from map pin." }, { status: 502 });
  }
}