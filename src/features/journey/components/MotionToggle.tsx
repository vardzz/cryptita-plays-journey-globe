import { useJourney } from "../state/journey-context";

export function MotionToggle() {
  const { motionPaused, toggleMotion } = useJourney();

  return (
    <button
      type="button"
      className="button-outline journey-motion-toggle"
      aria-pressed={motionPaused}
      onClick={toggleMotion}
    >
      {motionPaused ? "Resume motion" : "Pause motion"}
    </button>
  );
}
