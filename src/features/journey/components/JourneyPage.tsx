import { useRef, useState } from "react";
import { useHashSelection } from "../hooks/useHashSelection";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useJourney } from "../state/journey-context";
import { JourneyProvider } from "../state/JourneyProvider";
import { AddEventPanel } from "./AddEventPanel";
import { EventList } from "./EventList";
import { JourneyGlobe } from "./JourneyGlobe";
import { LiveRegion } from "./LiveRegion";
import { StatusFilter } from "./StatusFilter";
import { ViewToggle } from "./ViewToggle";
import "../journey.css";

function JourneyShell() {
  useHashSelection();
  const reducedMotion = useReducedMotion();
  const { view, events } = useJourney();
  const [addOpen, setAddOpen] = useState(false);
  const addButtonRef = useRef<HTMLButtonElement>(null);

  function handleCloseAdd() {
    setAddOpen(false);
    addButtonRef.current?.focus();
  }

  return (
    <main
      className="journey-page"
      data-motion={reducedMotion ? "reduced" : "normal"}
      data-view={view}
    >
      <div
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
              <div className="journey-sidebar__title-row">
                <div>
                  <div className="journey-sidebar__heading-group">
                    <h1
                      id="journey-page-title"
                      className="journey-sidebar__title"
                    >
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

                <button
                  ref={addButtonRef}
                  type="button"
                  className="journey-add-trigger"
                  aria-expanded={addOpen}
                  onClick={() => setAddOpen((prev) => !prev)}
                >
                  + Add event
                </button>
              </div>
            </div>

            <div className="journey-sidebar__controls">
              <StatusFilter />
              <ViewToggle />
            </div>
          </header>

          <div className="journey-sidebar__body">
            {addOpen ? (
              <AddEventPanel onClose={handleCloseAdd} />
            ) : (
              <EventList />
            )}
          </div>

          <footer className="journey-sample-note">
            <p>Sample data for design review. Not real event records.</p>
          </footer>
        </aside>
      </div>

      <LiveRegion />
    </main>
  );
}

export function JourneyPage() {
  return (
    <JourneyProvider>
      <JourneyShell />
    </JourneyProvider>
  );
}
