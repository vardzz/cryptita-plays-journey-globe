export interface Coordinates {
  lat: number;
  lng: number;
}

function isValidCoordPair(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    Number.isFinite(lng) &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Returns true when the input is a shortened Google Maps share link
 * whose coordinates can only be resolved after an HTTP redirect.
 */
export function isShortGoogleMapsUrl(input: string): boolean {
  const trimmed = input.trim();
  return /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(trimmed);
}

/**
 * Extracts latitude and longitude from common Google Maps URLs or "lat, lng" text:
 * - /@14.2588,121.1338,17z
 * - !3d14.2588!4d121.1338
 * - ?q=14.2588,121.1338 or ?ll=14.2588,121.1338
 * - Raw "14.2588, 121.1338"
 */
export function parseGoogleMapsLocation(input: string): Coordinates | null {
  const text = input.trim();
  if (!text) return null;

  // Prefer !3d<lat>!4d<lng> (exact pin coordinates in place URLs)
  const bangMatch = text.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (bangMatch) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (isValidCoordPair(lat, lng)) return { lat, lng };
  }

  // /@lat,lng,zoom
  const atMatch = text.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidCoordPair(lat, lng)) return { lat, lng };
  }

  // ?q=lat,lng or ?ll=lat,lng
  const queryMatch = text.match(/[?&](?:q|ll)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (queryMatch) {
    const lat = Number(queryMatch[1]);
    const lng = Number(queryMatch[2]);
    if (isValidCoordPair(lat, lng)) return { lat, lng };
  }

  // Plain "lat, lng"
  const plainMatch = text.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (plainMatch) {
    const lat = Number(plainMatch[1]);
    const lng = Number(plainMatch[2]);
    if (isValidCoordPair(lat, lng)) return { lat, lng };
  }

  return null;
}

/**
 * Geocodes a place name (e.g. "Pamantasan ng Cabuyao") via OpenStreetMap Nominatim.
 */
export async function geocodePlaceName(
  query: string,
): Promise<(Coordinates & { displayName: string }) | null> {
  const trimmed = query.trim();
  if (!trimmed || typeof fetch === "undefined") return null;

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
      trimmed,
    )}`;
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;

    const results = (await response.json()) as Array<{
      lat?: string;
      lon?: string;
      display_name?: string;
    }>;
    const first = results[0];
    if (!first?.lat || !first?.lon) return null;

    const lat = Number(first.lat);
    const lng = Number(first.lon);
    if (!isValidCoordPair(lat, lng)) return null;

    return {
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
      displayName: first.display_name ?? trimmed,
    };
  } catch {
    return null;
  }
}
