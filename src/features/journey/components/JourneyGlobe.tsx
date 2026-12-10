import {
  Component,
  lazy,
  Suspense,
  type ReactNode,
  useState,
} from "react";
import { useWebGLSupport } from "../hooks/useWebGLSupport";
import { useJourney } from "../state/journey-context";
import { MotionToggle } from "./MotionToggle";

const GlobeCanvas = lazy(() => import("./GlobeCanvas"));
const StreetMapCanvas = lazy(() => import("./StreetMapCanvas"));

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
  const { triggerGlobeCommand, globeZoomedIn, mapMode, exitStreetView } =
    useJourney();
  const [globeFailed, setGlobeFailed] = useState(false);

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
        data-zoomed={globeZoomedIn || mapMode === "street" ? "true" : "false"}
        data-map-mode={mapMode}
        role="group"
        aria-label="Interactive globe of events"
      >
        <div className="journey-brand">
          <svg
            width="26"
            height="26"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="journey-brand__mark"
          >
            <path
              d="M14 2.5L23.5 8v12L14 25.5 4.5 20V8L14 2.5z"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M14 8.5l5 2.9v5.2l-5 2.9-5-2.9v-5.2l5-2.9z"
              fill="currentColor"
            />
          </svg>
          <span className="journey-brand__text">Cryptita Plays</span>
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

        <div
          className="journey-globe-canvas-wrap"
          hidden={mapMode === "street"}
        >
          <GlobeErrorBoundary onError={() => setGlobeFailed(true)}>
            <Suspense fallback={<GlobeSkeleton />}>
              <GlobeCanvas />
            </Suspense>
          </GlobeErrorBoundary>
        </div>

        {mapMode === "street" && (
          <div className="journey-street-wrap">
            <Suspense fallback={<GlobeSkeleton />}>
              <StreetMapCanvas />
            </Suspense>
            <button
              type="button"
              className="journey-back-globe-btn"
              onClick={() => exitStreetView(10, 115, true)}
            >
              Back to 3D globe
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

            <MotionToggle />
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
    </div>
  );
}
