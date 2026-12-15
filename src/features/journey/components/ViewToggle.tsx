import { useJourney, type JourneyViewMode } from "../state/journey-context";

const VIEW_OPTIONS: { value: JourneyViewMode; label: string }[] = [
  { value: "split", label: "Globe + list" },
  { value: "list", label: "List only" },
];

function GlobeIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.5" />
      <ellipse
        cx="9"
        cy="9"
        rx="3.2"
        ry="7"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <path d="M2.5 9h13" stroke="currentColor" strokeWidth="1.35" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="4" cy="5" r="1.1" fill="currentColor" />
      <circle cx="4" cy="9" r="1.1" fill="currentColor" />
      <circle cx="4" cy="13" r="1.1" fill="currentColor" />
      <path
        d="M7.2 5h7.3M7.2 9h7.3M7.2 13h7.3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ViewToggle() {
  const { view, setView, forcedListOnly } = useJourney();

  return (
    <div
      className="journey-segmented journey-segmented--light"
      role="group"
      aria-label="View mode"
    >
      {VIEW_OPTIONS.map((option) => {
        const disabled = forcedListOnly && option.value === "split";
        return (
          <button
            key={option.value}
            type="button"
            className="journey-segmented__btn journey-segmented__btn--icon"
            aria-label={option.label}
            title={option.label}
            aria-pressed={view === option.value}
            disabled={disabled}
            onClick={() => setView(option.value)}
          >
            {option.value === "split" ? <GlobeIcon /> : <ListIcon />}
          </button>
        );
      })}
    </div>
  );
}
