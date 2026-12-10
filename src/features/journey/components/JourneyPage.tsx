import { useHashSelection } from "../hooks/useHashSelection";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useJourney } from "../state/journey-context";
import { JourneyProvider } from "../state/JourneyProvider";
import { EventList } from "./EventList";
import { JourneyGlobe } from "./JourneyGlobe";
import { LiveRegion } from "./LiveRegion";
import { StatusFilter } from "./StatusFilter";
import { ViewToggle } from "./ViewToggle";
import "../journey.css";

function JourneyShell() {
  useHashSelection();
  const reducedMotion = useReducedMotion();
  const { view } = useJourney();

  return (
    <main
      className="journey-page"
      data-motion={reducedMotion ? "reduced" : "normal"}
      data-view={view}
    >
      <section className="journey-hero" aria-labelledby="journey-page-title">
        <div className="container">
          <p className="chapter-label journey-hero__label">
            <span className="journey-hero__dot" aria-hidden="true" />
            <span>Learning Journey</span>
          </p>

          <h1 id="journey-page-title" className="journey-hero__title">
            Where Cryptita Plays has been, and{" "}
            <em>where it&apos;s going next</em>
          </h1>

          <p className="journey-hero__subtitle">
            A globe and a list of the universities and communities we&apos;ve
            learned with. Pick a pin or pick an event.
          </p>

          <div className="journey-controls">
            <StatusFilter />
            <ViewToggle />
          </div>
        </div>
      </section>

      <div
        className={`container journey-main ${
          view === "split" ? "journey-main--split" : "journey-main--list"
        }`}
      >
        {view === "split" && <JourneyGlobe />}
        <EventList />
      </div>

      <div className="container journey-sample-note">
        <p>Sample data for design review. Not real event records.</p>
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
