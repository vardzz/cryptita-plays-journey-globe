import {
  Component,
  lazy,
  Suspense,
  type ReactNode,
  useState,
} from "react";
import { useWebGLSupport } from "../hooks/useWebGLSupport";
import { useJourney } from "../state/journey-context";

const GlobeCanvas = lazy(() => import("./GlobeCanvas"));

interface ErrorBoundaryProps {
  children: ReactNode;
  onError: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class GlobeErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function GlobeSkeleton() {
  return (
    <div className="journey-globe-skeleton" aria-busy="true">
      <div className="journey-globe-skeleton__orb" aria-hidden="true" />
      <p className="journey-globe-skeleton__text">Loading globe…</p>
    </div>
  );
}

export function GlobeFallbackNote() {
  return (
    <div className="journey-globe-fallback" role="note">
      <p>
        The globe isn&apos;t available on this device. Browse every event below.
      </p>
    </div>
  );
}

export function JourneyGlobe() {
  const webglSupported = useWebGLSupport();
  const {
    triggerGlobeCommand,
    globeZoomedIn,
    pickingLocation,
    stopPickingLocation,
  } = useJourney();
  const [globeFailed, setGlobeFailed] = useState(false);
  const [attrOpen, setAttrOpen] = useState(false);

  if (!webglSupported || globeFailed) {
    return <GlobeFallbackNote />;
  }

  return (
    <div className="journey-globe-column">
      <a href="#journey-event-list-heading" className="journey-skip-link">
        Skip globe, go to event list
      </a>

      <p className="journey-sr-only">
        The globe shows the same events as the list. Use the list to browse with
        a keyboard.
      </p>

      <div
        className="journey-globe-stage"
        data-zoomed={globeZoomedIn ? "true" : "false"}
        role="group"
        aria-label="Interactive globe of events"
      >
        <div className="journey-brand">
          <img
            src="/assets/banner.png"
            alt="Cryptita Plays"
            className="journey-brand__banner"
          />
        </div>

        <div className="journey-globe-intro">
          <p className="chapter-label journey-globe-intro__label">
            <span className="journey-globe-intro__slash" aria-hidden="true">
              /
            </span>
            <span>Events &amp; community</span>
          </p>
          <h2 className="journey-globe-intro__title">
            A world of <em>learning</em>, connected through events.
          </h2>
        </div>

        <div className="journey-globe-canvas-wrap">
          <GlobeErrorBoundary onError={() => setGlobeFailed(true)}>
            <Suspense fallback={<GlobeSkeleton />}>
              <GlobeCanvas />
            </Suspense>
          </GlobeErrorBoundary>
        </div>

        {pickingLocation && (
          <div className="journey-pick-banner" role="status">
            <span>Click anywhere on the map to set the pin location.</span>
            <button type="button" onClick={stopPickingLocation}>
              Cancel
            </button>
          </div>
        )}

        <div className="journey-globe-overlay">
          <div className="journey-globe-dock">
            <div
              className="journey-zoom-pill"
              role="group"
              aria-label="Globe camera controls"
            >
              <button
                type="button"
                className="journey-zoom-btn"
                aria-label="Zoom in"
                onClick={() => triggerGlobeCommand("zoomIn")}
              >
                +
              </button>
              <button
                type="button"
                className="journey-zoom-btn"
                aria-label="Zoom out"
                onClick={() => triggerGlobeCommand("zoomOut")}
              >
                −
              </button>
              <button
                type="button"
                className="journey-zoom-btn"
                aria-label="Reset globe view"
                onClick={() => triggerGlobeCommand("reset")}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="8"
                    cy="8"
                    r="4.5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          </div>

          <div className="journey-attribution">
            {attrOpen && (
              <p className="journey-tile-attribution" role="note">
                <a
                  href="https://openfreemap.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  OpenFreeMap
                </a>{" "}
                ©{" "}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  OpenStreetMap contributors
                </a>
              </p>
            )}
            <button
              type="button"
              className="journey-attribution__btn"
              aria-expanded={attrOpen}
              aria-label="Map attribution"
              onClick={() => setAttrOpen((prev) => !prev)}
            >
              i
            </button>
          </div>
        </div>

        <ul className="journey-legend" aria-label="Map legend">
          <li className="journey-legend__item">
            <span
              className="journey-legend__symbol journey-legend__symbol--upcoming"
              aria-hidden="true"
            />
            <span>Upcoming</span>
          </li>
          <li className="journey-legend__item">
            <span
              className="journey-legend__symbol journey-legend__symbol--live"
              aria-hidden="true"
            />
            <span>Happening now</span>
          </li>
          <li className="journey-legend__item">
            <span
              className="journey-legend__symbol journey-legend__symbol--past"
              aria-hidden="true"
            />
            <span>Past</span>
          </li>
          <li className="journey-legend__item">
            <span className="journey-legend__count" aria-hidden="true">
              3
            </span>
            <span>Campus count</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
