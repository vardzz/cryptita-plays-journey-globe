import { useEffect, useRef } from "react";
import { useJourney } from "../state/journey-context";

function parseHashEventId(hash: string): string | null {
  if (!hash.startsWith("#")) return null;
  const params = new URLSearchParams(hash.slice(1));
  const id = params.get("event");
  return id && id.length > 0 ? id : null;
}

/**
 * Synchronizes #event=<id> in the URL hash with the selected journey event.
 */
export function useHashSelection(): void {
  const { events, selectedEventId, selectEvent } = useJourney();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current || typeof window === "undefined") return;
    initializedRef.current = true;

    const hashId = parseHashEventId(window.location.hash);
    if (hashId && events.some((e) => e.id === hashId)) {
      selectEvent(hashId, "hash");
    }
  }, [events, selectEvent]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const currentHashId = parseHashEventId(window.location.hash);
    if (selectedEventId && currentHashId !== selectedEventId) {
      window.history.replaceState(null, "", `#event=${encodeURIComponent(selectedEventId)}`);
    } else if (!selectedEventId && currentHashId !== null) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
  }, [selectedEventId]);
}
