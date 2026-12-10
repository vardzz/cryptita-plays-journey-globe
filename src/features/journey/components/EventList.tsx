import { useJourney } from "../state/journey-context";
import { GroupSection } from "./GroupSection";

export function EventList() {
  const { groupedSections, filter, setFilter } = useJourney();

  const emptyMessage =
    filter === "live"
      ? "No live events right now."
      : filter === "upcoming"
        ? "No upcoming events yet."
        : filter === "past"
          ? "No past events yet."
          : "No events found.";

  return (
    <section
      className="journey-list"
      aria-labelledby="journey-event-list-heading"
    >
      <h2
        id="journey-event-list-heading"
        tabIndex={-1}
        className="journey-sr-only"
      >
        Events by university and community
      </h2>

      {groupedSections.length === 0 ? (
        <div className="journey-empty">
          <p className="journey-empty__text">{emptyMessage}</p>
          <button
            type="button"
            className="journey-empty__btn"
            onClick={() => setFilter("all")}
          >
            Show all events
          </button>
        </div>
      ) : (
        groupedSections.map((section) => (
          <GroupSection key={section.group.id} section={section} />
        ))
      )}
    </section>
  );
}
