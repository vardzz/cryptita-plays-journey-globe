import { useEffect, useRef, type KeyboardEvent } from "react";
import {
  formatDateBlock,
  formatFullDate,
  formatShortDate,
} from "../formatters";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { getStatus } from "../selectors";
import { useJourney } from "../state/journey-context";
import type { JourneyEvent } from "../types";
import { StatusBadge } from "./StatusBadge";

interface EventItemProps {
  event: JourneyEvent;
  siblingEvents: readonly JourneyEvent[];
}

export function EventItem({ event, siblingEvents }: EventItemProps) {
  const {
    today,
    selectedEventId,
    selectedVenueId,
    selectionSource,
    selectEvent,
    clearSelection,
    getVenueById,
  } = useJourney();
  const reducedMotion = useReducedMotion();

  const itemRef = useRef<HTMLLIElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const selected = selectedEventId === event.id;
  const related =
    !selected &&
    event.venueId !== null &&
    selectedVenueId !== null &&
    event.venueId === selectedVenueId;

  const status = getStatus(event, today);
  const venue = getVenueById(event.venueId);
  const isOnline = event.format === "online";
  const dateBlock = formatDateBlock(event.date);

  useEffect(() => {
    if (
      selected &&
      (selectionSource === "globe" || selectionSource === "hash") &&
      itemRef.current &&
      typeof itemRef.current.scrollIntoView === "function"
    ) {
      itemRef.current.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "nearest",
      });
    }
  }, [selected, selectionSource, reducedMotion]);

  function handleToggle() {
    if (selected) {
      clearSelection();
    } else {
      selectEvent(event.id, "list");
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLLIElement>) {
    if (e.key === "Escape" && selected) {
      e.stopPropagation();
      clearSelection();
      buttonRef.current?.focus();
    }
  }

  const detailsId = `details-${event.id}`;
  const locationDetail = venue
    ? `${venue.name}, ${venue.city}, ${venue.country}`
    : `${event.locationLabel}. No map pin.`;

  return (
    <li
      ref={itemRef}
      className="journey-event-card"
      data-selected={selected ? "true" : undefined}
      data-related={related ? "true" : undefined}
      onKeyDown={handleKeyDown}
    >
      <button
        ref={buttonRef}
        type="button"
        className="journey-event-btn"
        aria-expanded={selected}
        aria-controls={detailsId}
        aria-current={selected ? "true" : undefined}
        onClick={handleToggle}
      >
        <div className="journey-event-btn__dateblock" aria-hidden="true">
          <span className="journey-event-btn__month">{dateBlock.month}</span>
          <span className="journey-event-btn__day">{dateBlock.day}</span>
        </div>

        <div className="journey-event-btn__body">
          <div className="journey-event-btn__title">{event.title}</div>
          <div className="journey-event-btn__meta">
            {event.hostRole} · {event.locationLabel}
          </div>
          <div className="journey-event-btn__footer">
            <div className="journey-event-btn__badges">
              <StatusBadge status={status} />
              {isOnline && (
                <span className="journey-pin-tag">Online, no map pin</span>
              )}
              <span className="journey-sr-only">
                {formatShortDate(event.date)}
              </span>
            </div>
            <span className="journey-event-btn__toggle" aria-hidden="true">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className="journey-event-btn__chevron"
              >
                <path
                  d="M4 6l4 4 4-4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>
        </div>
      </button>

      <div id={detailsId} className="journey-event-details" hidden={!selected}>
        {event.summary && (
          <p className="journey-event-details__summary">{event.summary}</p>
        )}

        <dl className="journey-event-details__dl">
          <div className="journey-event-details__row">
            <dt>Host role</dt>
            <dd>{event.hostRole}</dd>
          </div>
          <div className="journey-event-details__row">
            <dt>Date</dt>
            <dd>{formatFullDate(event.date, event.endDate)}</dd>
          </div>
          <div className="journey-event-details__row">
            <dt>Location</dt>
            <dd>{locationDetail}</dd>
          </div>
          <div className="journey-event-details__row">
            <dt>Source</dt>
            <dd>
              <a
                href={event.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="journey-source-link"
              >
                <span>View source</span>
                <span className="journey-sr-only"> (opens in new tab)</span>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6.5 3.5H3.5v9h9v-3M9.5 3.5h3v3M7 9l5.5-5.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </dd>
          </div>
        </dl>

        {isOnline && (
          <p className="journey-online-note">
            This event is online, so it has no pin on the globe.
          </p>
        )}

        {!isOnline && siblingEvents.length > 0 && (
          <div className="journey-siblings">
            <p className="journey-siblings__label">
              {siblingEvents.length}{" "}
              {siblingEvents.length === 1
                ? "other event at this campus"
                : "other events at this campus"}
            </p>
            <div className="journey-siblings__list">
              {siblingEvents.map((sibling) => (
                <button
                  key={sibling.id}
                  type="button"
                  className="journey-siblings__btn"
                  onClick={() => selectEvent(sibling.id, "list")}
                >
                  {sibling.title} ({formatShortDate(sibling.date)})
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </li>
  );
}
