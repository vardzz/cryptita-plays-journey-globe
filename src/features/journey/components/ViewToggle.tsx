import { useJourney, type JourneyViewMode } from "../state/journey-context";

const VIEW_OPTIONS: { value: JourneyViewMode; label: string }[] = [
  { value: "split", label: "Globe + list" },
  { value: "list", label: "List only" },
];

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
            className="journey-segmented__btn"
            aria-pressed={view === option.value}
            disabled={disabled}
            onClick={() => setView(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
