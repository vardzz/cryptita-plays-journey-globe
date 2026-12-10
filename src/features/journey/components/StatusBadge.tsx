import type { EventStatus } from "../types";

interface StatusBadgeProps {
  status: EventStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const isUpcoming = status === "upcoming";

  return (
    <span
      className={`journey-badge ${isUpcoming ? "journey-badge--upcoming" : "journey-badge--past"}`}
    >
      <svg
        width="10"
        height="10"
        viewBox="0 0 10 10"
        aria-hidden="true"
        className="journey-badge__icon"
      >
        {isUpcoming ? (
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
      <span>{isUpcoming ? "Upcoming" : "Past"}</span>
    </span>
  );
}
