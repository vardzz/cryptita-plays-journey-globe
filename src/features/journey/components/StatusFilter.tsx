import { useJourney } from "../state/journey-context";
import type { StatusFilterValue } from "../types";

const FILTER_OPTIONS: { value: StatusFilterValue; label: string }[] = [
  { value: "all", label: "All" },
  { value: "live", label: "Live" },
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
];

export function StatusFilter() {
  const { filter, setFilter } = useJourney();

  return (
    <div
      className="journey-segmented journey-segmented--light"
      role="group"
      aria-label="Filter events by status"
    >
      {FILTER_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className="journey-segmented__btn"
          aria-pressed={filter === option.value}
          onClick={() => setFilter(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
