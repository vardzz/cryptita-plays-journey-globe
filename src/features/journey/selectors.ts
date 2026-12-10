import type {
  EventStatus,
  GroupedEvents,
  JourneyEvent,
  JourneyGroup,
  JourneyPin,
  JourneyVenue,
  StatusFilterValue,
} from "./types";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function warnInvalid(message: string): void {
  if (import.meta.env?.DEV) {
    console.warn(`[journey] Skipping invalid record: ${message}`);
  }
}

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function isValidVenue(venue: JourneyVenue): boolean {
  return (
    typeof venue.id === "string" &&
    venue.id.length > 0 &&
    Number.isFinite(venue.lat) &&
    venue.lat >= -90 &&
    venue.lat <= 90 &&
    Number.isFinite(venue.lng) &&
    venue.lng >= -180 &&
    venue.lng <= 180
  );
}

function hasUnexpectedCoords(event: JourneyEvent): boolean {
  const raw = event as unknown as Record<string, unknown>;
  return "lat" in raw || "lng" in raw || "coordinates" in raw;
}

/**
 * Validates raw journey records and returns only valid events.
 * Invalid records are skipped with a dev-only console warning.
 */
export function getValidEvents(
  events: readonly JourneyEvent[],
  groups: readonly JourneyGroup[],
  venues: readonly JourneyVenue[],
): JourneyEvent[] {
  const groupIds = new Set(groups.map((g) => g.id));
  const venueMap = new Map<string, JourneyVenue>();
  for (const venue of venues) {
    if (isValidVenue(venue) && !venueMap.has(venue.id)) {
      venueMap.set(venue.id, venue);
    }
  }

  const seenIds = new Set<string>();
  const valid: JourneyEvent[] = [];

  for (const event of events) {
    if (!event.id || seenIds.has(event.id)) {
      warnInvalid(`duplicate or empty event id "${event.id}"`);
      continue;
    }

    if (!groupIds.has(event.groupId)) {
      warnInvalid(`event "${event.id}" references unknown group "${event.groupId}"`);
      continue;
    }

    if (!isValidIsoDate(event.date)) {
      warnInvalid(`event "${event.id}" has invalid date "${event.date}"`);
      continue;
    }

    if (event.endDate !== undefined) {
      if (!isValidIsoDate(event.endDate) || event.endDate < event.date) {
        warnInvalid(`event "${event.id}" has invalid endDate "${event.endDate}"`);
        continue;
      }
    }

    if (!event.sourceUrl.startsWith("https://")) {
      warnInvalid(`event "${event.id}" sourceUrl must start with https://`);
      continue;
    }

    if (event.format === "online") {
      if (event.venueId !== null || hasUnexpectedCoords(event)) {
        warnInvalid(`online event "${event.id}" must have venueId: null and no coordinates`);
        continue;
      }
    } else {
      if (!event.venueId || !venueMap.has(event.venueId)) {
        warnInvalid(`in-person event "${event.id}" missing valid venueId`);
        continue;
      }
    }

    seenIds.add(event.id);
    valid.push(event);
  }

  return valid;
}

/**
 * Returns today's YYYY-MM-DD calendar date in Asia/Manila,
 * or the ?today=YYYY-MM-DD query override when valid.
 */
export function getManilaToday(search?: string): string {
  const query =
    search ?? (typeof window !== "undefined" ? window.location.search : "");
  if (query) {
    const params = new URLSearchParams(query);
    const override = params.get("today");
    if (override && isValidIsoDate(override)) {
      return override;
    }
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/**
 * Derives event status against the given YYYY-MM-DD reference date:
 * - "live": happening today or multi-day spanning today
 * - "upcoming": starts after today
 * - "past": ended before today
 */
export function getStatus(event: JourneyEvent, today: string): EventStatus {
  const last = event.endDate ?? event.date;
  if (event.date <= today && last >= today) return "live";
  return event.date > today ? "upcoming" : "past";
}

const STATUS_RANK: Record<EventStatus, number> = {
  live: 0,
  upcoming: 1,
  past: 2,
};

function compareEventsForList(
  a: JourneyEvent,
  b: JourneyEvent,
  today: string,
): number {
  const statusA = getStatus(a, today);
  const statusB = getStatus(b, today);

  if (statusA !== statusB) {
    return STATUS_RANK[statusA] - STATUS_RANK[statusB];
  }

  if (statusA === "past") {
    const dateDiff = b.date.localeCompare(a.date);
    return dateDiff !== 0 ? dateDiff : a.title.localeCompare(b.title);
  }

  const dateDiff = a.date.localeCompare(b.date);
  return dateDiff !== 0 ? dateDiff : a.title.localeCompare(b.title);
}

/**
 * Filters and groups events by group in display order:
 * - Events within each group: upcoming ascending, then past descending.
 * - Groups with at least one upcoming event first (alphabetical),
 *   then past-only groups (alphabetical), with online groups always last.
 */
export function groupEvents(
  events: readonly JourneyEvent[],
  groups: readonly JourneyGroup[],
  filter: StatusFilterValue,
  today: string,
  venues: readonly JourneyVenue[] = [],
): GroupedEvents[] {
  const validEvents =
    venues.length > 0 ? getValidEvents(events, groups, venues) : [...events];

  const byGroup = new Map<string, JourneyEvent[]>();
  for (const event of validEvents) {
    const status = getStatus(event, today);
    if (filter !== "all" && status !== filter) continue;

    const list = byGroup.get(event.groupId);
    if (list) {
      list.push(event);
    } else {
      byGroup.set(event.groupId, [event]);
    }
  }

  const sections: GroupedEvents[] = [];
  for (const group of groups) {
    const groupItems = byGroup.get(group.id);
    if (!groupItems || groupItems.length === 0) continue;

    const sorted = [...groupItems].sort((a, b) =>
      compareEventsForList(a, b, today),
    );
    let liveCount = 0;
    let upcomingCount = 0;
    let pastCount = 0;
    for (const item of sorted) {
      const s = getStatus(item, today);
      if (s === "live") liveCount += 1;
      else if (s === "upcoming") upcomingCount += 1;
      else pastCount += 1;
    }

    sections.push({
      group,
      events: sorted,
      liveCount,
      upcomingCount,
      pastCount,
    });
  }

  sections.sort((a, b) => {
    const aOnline = a.group.kind === "online";
    const bOnline = b.group.kind === "online";
    if (aOnline !== bOnline) return aOnline ? 1 : -1;

    const aActive = a.liveCount + a.upcomingCount > 0;
    const bActive = b.liveCount + b.upcomingCount > 0;
    if (aActive !== bActive) return aActive ? -1 : 1;

    return a.group.name.localeCompare(b.group.name);
  });

  return sections;
}

/**
 * Builds one map pin per venue with at least one visible event.
 * Online events never produce pins.
 */
export function buildPins(
  events: readonly JourneyEvent[],
  venues: readonly JourneyVenue[],
  filter: StatusFilterValue,
  today: string,
): JourneyPin[] {
  const venueMap = new Map<string, JourneyVenue>();
  for (const venue of venues) {
    if (isValidVenue(venue)) {
      venueMap.set(venue.id, venue);
    }
  }

  const eventsByVenue = new Map<string, JourneyEvent[]>();
  for (const event of events) {
    if (event.format === "online" || event.venueId === null) continue;
    if (!venueMap.has(event.venueId)) continue;

    const status = getStatus(event, today);
    if (filter !== "all" && status !== filter) continue;

    const list = eventsByVenue.get(event.venueId);
    if (list) {
      list.push(event);
    } else {
      eventsByVenue.set(event.venueId, [event]);
    }
  }

  const pins: JourneyPin[] = [];
  for (const [venueId, venueEvents] of eventsByVenue) {
    const venue = venueMap.get(venueId);
    if (!venue) continue;

    const sorted = [...venueEvents].sort((a, b) =>
      compareEventsForList(a, b, today),
    );
    const hasLive = sorted.some((e) => getStatus(e, today) === "live");
    const hasUpcoming = sorted.some((e) => getStatus(e, today) === "upcoming");

    pins.push({
      venueId,
      lat: venue.lat,
      lng: venue.lng,
      count: sorted.length,
      hasLive,
      hasUpcoming,
      eventIds: sorted.map((e) => e.id),
    });
  }

  return pins;
}

export function pinStatus(
  pin: Pick<JourneyPin, "hasLive" | "hasUpcoming">,
): EventStatus {
  if (pin.hasLive) return "live";
  return pin.hasUpcoming ? "upcoming" : "past";
}

/**
 * Returns the default event to expand when a venue pin is selected:
 * the next upcoming event at that venue, or the most recent past event.
 */
export function defaultEventForVenue(
  venueId: string,
  events: readonly JourneyEvent[],
  today: string,
  filter: StatusFilterValue = "all",
): JourneyEvent | null {
  const matching = events
    .filter((event) => {
      if (event.venueId !== venueId) return false;
      if (filter !== "all" && getStatus(event, today) !== filter) return false;
      return true;
    })
    .sort((a, b) => compareEventsForList(a, b, today));

  return matching[0] ?? null;
}
