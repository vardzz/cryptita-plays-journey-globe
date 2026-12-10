import { useJourney } from "../state/journey-context";

export function LiveRegion() {
  const { liveAnnouncement } = useJourney();

  return (
    <div
      className="journey-sr-only"
      aria-live="polite"
      aria-atomic="true"
    >
      {liveAnnouncement}
    </div>
  );
}
