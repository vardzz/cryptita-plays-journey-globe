import { createContext, useContext } from "react";
import type {
  GroupedEvents,
  JourneyEvent,
  JourneyGroup,
  JourneyPin,
  JourneyVenue,
  StatusFilterValue,
} from "../types";

export type SelectionSource = "globe" | "list" | "hash";
export type JourneyViewMode = "split" | "list";
export type GlobeCommand = "zoomIn" | "zoomOut" | "reset";

export interface JourneyContextValue {
  today: string;
  groups: readonly JourneyGroup[];
  venues: readonly JourneyVenue[];
  events: readonly JourneyEvent[];
  groupedSections: GroupedEvents[];
  pins: JourneyPin[];
  selectedEventId: string | null;
  selectedEvent: JourneyEvent | null;
  selectedVenueId: string | null;
  selectionSource: SelectionSource | null;
  filter: StatusFilterValue;
  view: JourneyViewMode;
  forcedListOnly: boolean;
  motionPaused: boolean;
  liveAnnouncement: string;
  selectEvent: (id: string, source: SelectionSource) => void;
  selectVenue: (venueId: string, source: SelectionSource) => void;
  clearSelection: () => void;
  setFilter: (filter: StatusFilterValue) => void;
  setView: (view: JourneyViewMode) => void;
  toggleMotion: () => void;
  globeCommand: { type: GlobeCommand; seq: number } | null;
  triggerGlobeCommand: (type: GlobeCommand) => void;
  globeZoomedIn: boolean;
  setGlobeZoomedIn: (zoomed: boolean) => void;
  getVenueById: (venueId: string | null) => JourneyVenue | undefined;
  getGroupById: (groupId: string) => JourneyGroup | undefined;
  getVenueEventCount: (venueId: string | null) => number;
}

export const JourneyContext = createContext<JourneyContextValue | null>(null);

export function useJourney(): JourneyContextValue {
  const ctx = useContext(JourneyContext);
  if (!ctx) {
    throw new Error("useJourney must be used within a JourneyProvider");
  }
  return ctx;
}
