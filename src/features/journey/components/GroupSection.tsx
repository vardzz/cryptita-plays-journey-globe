import { useJourney } from "../state/journey-context";
import type { GroupedEvents } from "../types";
import { EventItem } from "./EventItem";

interface GroupSectionProps {
  section: GroupedEvents;
}

const KIND_LABELS: Record<GroupedEvents["group"]["kind"], string> = {
  university: "University",
  community: "Community",
  online: "Online",
};

export function GroupSection({ section }: GroupSectionProps) {
  const { getVenueById } = useJourney();
  const { group, events, liveCount, upcomingCount, pastCount } = section;
  const isOnline = group.kind === "online";

  const firstVenueId = events.find((e) => e.venueId !== null)?.venueId ?? null;
  const venue = getVenueById(firstVenueId);
  const totalCount = events.length;

  const countParts: string[] = [];
  if (liveCount > 0) countParts.push(`${liveCount} live`);
  countParts.push(`${upcomingCount} upcoming`);
  countParts.push(`${pastCount} past`);
  countParts.push(
    `${totalCount} ${totalCount === 1 ? "event" : "events"} at this campus`,
  );

  return (
    <section
      className="journey-group"
      aria-labelledby={`group-${group.id}`}
    >
      <header className="journey-group__header">
        <span
          className={`chapter-label journey-group__kind ${
            isOnline ? "journey-group__kind--online" : ""
          }`}
        >
          {isOnline && (
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="8"
                cy="8"
                r="6"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              <path
                d="M2.5 2.5l11 11"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          )}
          <span>{KIND_LABELS[group.kind]}</span>
        </span>

        <h3 id={`group-${group.id}`} className="journey-group__title">
          {group.name}
        </h3>

        {isOnline ? (
          <p className="journey-group__meta">
            These events happen online and have no pin on the globe.
          </p>
        ) : (
          <div className="journey-group__meta-stack">
            {venue && (
              <p className="journey-group__meta">
                {venue.name} · {venue.city}, {venue.country}
              </p>
            )}
            <p className="journey-group__counts">{countParts.join(" · ")}</p>
          </div>
        )}
      </header>

      <ul className="journey-group__list">
        {events.map((event) => {
          const siblingEvents = events.filter(
            (other) =>
              other.id !== event.id &&
              event.venueId !== null &&
              other.venueId === event.venueId,
          );
          return (
            <EventItem
              key={event.id}
              event={event}
              siblingEvents={siblingEvents}
            />
          );
        })}
      </ul>
    </section>
  );
}
