import type { EventStatus } from "../types";

interface StatusBadgeProps {
  status: EventStatus;
}

const LABELS: Record<EventStatus, string> = {
  live: "Happening now",
  upcoming: "Upcoming",
  past: "Past",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`journey-badge journey-badge--${status}`}>
      <svg
        width="10"
        height="10"
        viewBox="0 0 10 10"
        aria-hidden="true"
        className="journey-badge__icon"
      >
        {status === "live" ? (
          <>
            <circle
              cx="5"
              cy="5"
              r="4.2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <circle cx="5" cy="5" r="2.2" fill="currentColor" />
          </>
        ) : status === "upcoming" ? (
          <circle cx="5" cy="5" r="4" fill="currentColor" />
        ) : (
          <circle
            cx="5"
            cy="5"
            r="3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        )}
      </svg>
      <span>{LABELS[status]}</span>
    </span>
  );
}
