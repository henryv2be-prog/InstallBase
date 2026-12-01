import { isValidSaCoordinate } from "@/lib/kasifind/geo";

export type GeocodeHit = {
  label: string;
  latitude: number;
  longitude: number;
  placeId: string;
};

export function normalizeGeocodeQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export type NominatimAddressParts = {
  suburb?: string;
  neighbourhood?: string;
  quarter?: string;
  hamlet?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
};

/** Short customer-facing area line e.g. "Discovery, Roodepoort". */
export function formatAreaLabelFromReverseGeocode(payload: {
  display_name?: string;
  address?: NominatimAddressParts;
}): string | null {
  const addr = payload.address;
  if (addr) {
    const local =
      addr.suburb?.trim() ||
      addr.neighbourhood?.trim() ||
      addr.quarter?.trim() ||
      addr.hamlet?.trim() ||
      "";
    const city =
      addr.city?.trim() ||
      addr.town?.trim() ||
      addr.village?.trim() ||
      addr.municipality?.trim() ||
      "";
    if (local && city && local.toLowerCase() !== city.toLowerCase()) {
      return `${local}, ${city}`;
    }
    if (local) return local;
    if (city) return city;
  }
  const display = payload.display_name?.trim();
  if (!display) return null;
  const parts = display
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length >= 2) return `${parts[0]}, ${parts[1]}`;
  return parts[0] ?? null;
}

export function mapNominatimRow(row: {
  display_name?: string;
  lat?: string;
  lon?: string;
  place_id?: number | string;
}): GeocodeHit | null {
  const label = row.display_name?.trim();
  const latitude = Number.parseFloat(String(row.lat ?? ""));
  const longitude = Number.parseFloat(String(row.lon ?? ""));
  if (!label || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (!isValidSaCoordinate(latitude, longitude)) return null;
  const placeId = row.place_id != null ? String(row.place_id) : `${latitude},${longitude}`;
  return { label, latitude, longitude, placeId };
}
