import { useEffect, useState } from "react";
import { useJourney } from "../state/journey-context";

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Returns true if the OS prefers reduced motion or the user paused motion manually.
 */
export function useReducedMotion(): boolean {
  const { motionPaused } = useJourney();
  const [osReduced, setOsReduced] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia(QUERY);
    setOsReduced(mql.matches);

    const onChange = (event: MediaQueryListEvent) => {
      setOsReduced(event.matches);
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return osReduced || motionPaused;
}
