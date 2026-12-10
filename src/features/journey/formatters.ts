import type { EventStatus, JourneyEvent, JourneyGroup } from "./types";

function parseIsoDateUtc(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});

const fullDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

const spokenDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "long",
  day: "numeric",
  year: "numeric",
});

const monthFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
});

const dayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  day: "2-digit",
});

/** Formats YYYY-MM-DD as { month: "JAN", day: "22" } for compact sidebar date blocks. */
export function formatDateBlock(isoDate: string): { month: string; day: string } {
  const date = parseIsoDateUtc(isoDate);
  return {
    month: monthFormatter.format(date).toUpperCase(),
    day: dayFormatter.format(date),
  };
}

/** Formats YYYY-MM-DD as "Jan 22, 2027". */
export function formatShortDate(isoDate: string): string {
  return shortDateFormatter.format(parseIsoDateUtc(isoDate));
}

/** Formats YYYY-MM-DD (and optional endDate) as "Friday, January 22, 2027". */
export function formatFullDate(isoDate: string, endDate?: string): string {
  const start = fullDateFormatter.format(parseIsoDateUtc(isoDate));
  if (!endDate || endDate === isoDate) return start;
  const end = fullDateFormatter.format(parseIsoDateUtc(endDate));
  return `${start} – ${end}`;
}

/** Builds the polite live-region announcement for a selected event. */
export function formatSelectionAnnouncement(
  event: JourneyEvent,
  group: JourneyGroup | undefined,
  status: EventStatus,
  venueEventCount: number,
): string {
  if (event.format === "online") {
    return `Selected: ${event.title}, online, no map pin.`;
  }

  const groupLabel = group?.shortName ?? group?.name ?? "";
  const spokenDate = spokenDateFormatter.format(parseIsoDateUtc(event.date));
  const campusNote =
    venueEventCount > 1 ? ` ${venueEventCount} events at this campus.` : "";
  return `Selected: ${event.title}, ${groupLabel}, ${status}, ${spokenDate}.${campusNote}`;
}
