import { useRef, useState, type PointerEvent } from "react";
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

type SheetSnap = "peek" | "half" | "full";

function JourneyShell() {
  useHashSelection();
  const reducedMotion = useReducedMotion();
  const { view, events } = useJourney();
  const [addOpen, setAddOpen] = useState(false);
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>("half");
  const [dragHeightPx, setDragHeightPx] = useState<number | null>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{
    startY: number;
    startHeight: number;
    moved: boolean;
  } | null>(null);

  function handleCloseAdd() {
    setAddOpen(false);
    addButtonRef.current?.focus();
  }

  function handleToggleAdd() {
    setAddOpen((prev) => {
      const next = !prev;
      if (next) setSheetSnap("full");
      return next;
    });
  }

  function cycleSheetSnap() {
    setSheetSnap((prev) =>
      prev === "half" ? "full" : prev === "full" ? "peek" : "half",
    );
  }

  function handleSheetPointerDown(e: PointerEvent<HTMLButtonElement>) {
    if (view !== "split" || window.innerWidth >= 1024) return;
    const currentHeight =
      sidebarRef.current?.getBoundingClientRect().height ??
      Math.round(window.innerHeight * 0.4);
    dragRef.current = {
      startY: e.clientY,
      startHeight: currentHeight,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleSheetPointerMove(e: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaY = drag.startY - e.clientY;
    if (Math.abs(deltaY) > 4) {
      drag.moved = true;
    }
    const maxH = Math.round(window.innerHeight * 0.88);
    const minH = 132;
    const nextH = Math.max(minH, Math.min(maxH, drag.startHeight + deltaY));
    setDragHeightPx(nextH);
  }

  function handleSheetPointerEnd(e: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!drag.moved) {
      setDragHeightPx(null);
      cycleSheetSnap();
      return;
    }

    const vh = window.innerHeight;
    const finalHeight = dragHeightPx ?? drag.startHeight;
    const snapTargets: Array<{ snap: SheetSnap; h: number }> = [
      { snap: "peek", h: 148 },
      { snap: "half", h: vh * 0.4 },
      { snap: "full", h: vh * 0.86 },
    ];
    let closest = snapTargets[0];
    for (const candidate of snapTargets) {
      if (
        Math.abs(candidate.h - finalHeight) <
        Math.abs(closest.h - finalHeight)
      ) {
        closest = candidate;
      }
    }
    setSheetSnap(closest.snap);
    setDragHeightPx(null);
  }

  return (
    <main
      className="journey-page"
      data-motion={reducedMotion ? "reduced" : "normal"}
      data-view={view}
      data-sheet-snap={sheetSnap}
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
          ref={sidebarRef}
          className="journey-sidebar"
          data-sheet-snap={sheetSnap}
          data-sheet-dragging={dragHeightPx !== null ? "true" : "false"}
          style={
            dragHeightPx !== null ? { height: `${dragHeightPx}px` } : undefined
          }
          aria-labelledby="journey-page-title"
        >
          {view === "split" && (
            <button
              type="button"
              className="journey-sheet-handle"
              aria-label={`Resize events drawer (currently ${sheetSnap})`}
              onPointerDown={handleSheetPointerDown}
              onPointerMove={handleSheetPointerMove}
              onPointerUp={handleSheetPointerEnd}
              onPointerCancel={handleSheetPointerEnd}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  cycleSheetSnap();
                }
              }}
            >
              <span className="journey-sheet-handle__bar" aria-hidden="true" />
            </button>
          )}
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
                  onClick={handleToggleAdd}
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
            <p>Cryptita Plays event records.</p>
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
