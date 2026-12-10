import { useHashSelection } from "../hooks/useHashSelection";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useJourney } from "../state/journey-context";
import { JourneyProvider } from "../state/JourneyProvider";
import { EventList } from "./EventList";
import { EventsNavigation } from "./EventsNavigation";
import { JourneyGlobe } from "./JourneyGlobe";
import { LiveRegion } from "./LiveRegion";
import { StatusFilter } from "./StatusFilter";
import { ViewToggle } from "./ViewToggle";
import "../journey.css";

function JourneyShell() {
  useHashSelection();
  const reducedMotion = useReducedMotion();
  const { view, events } = useJourney();

  return (
    <div
      id="top"
      className="journey-page"
      data-motion={reducedMotion ? "reduced" : "normal"}
      data-view={view}
    >
      <EventsNavigation />

      <main
        className={`journey-layout ${
          view === "split" ? "journey-layout--split" : "journey-layout--list"
        }`}
      >
        {view === "split" && (
          <div className="journey-globe-pane">
            <JourneyGlobe />
          </div>
        )}

        <aside
          className="journey-sidebar"
          aria-labelledby="journey-page-title"
        >
          <header className="journey-sidebar__header">
            <div className="journey-sidebar__top">
              <div>
                <div className="journey-sidebar__title-row">
                  <h1 id="journey-page-title" className="journey-sidebar__title">
                    Events
                  </h1>
                  <span className="journey-sidebar__count">
                    {events.length} events
                  </span>
                </div>
                <p className="journey-sidebar__subtitle">
                  Explore our learning experiences around the world.
                </p>
              </div>
              <ViewToggle />
            </div>

            <div className="journey-sidebar__filters">
              <StatusFilter />
            </div>
          </header>

          <div className="journey-sidebar__body">
            <EventList />
          </div>

          <footer className="journey-sample-note">
            <p>Sample data for design review. Not real event records.</p>
          </footer>
        </aside>
      </main>

      <LiveRegion />
    </div>
  );
}

export function JourneyPage() {
  return (
    <JourneyProvider>
      <JourneyShell />
    </JourneyProvider>
  );
}
