import { createContext, useContext } from "react";
import type {
  EventFormat,
  GroupKind,
  GroupedEvents,
  HostRole,
  JourneyEvent,
  JourneyGroup,
  JourneyPin,
  JourneyVenue,
  StatusFilterValue,
} from "../types";

export type SelectionSource = "globe" | "list" | "hash";
export type JourneyViewMode = "split" | "list";
export type GlobeCommand = "zoomIn" | "zoomOut" | "reset";

export interface NewEventInput {
  title: string;
  format: EventFormat;
  groupId: string;
  newGroupName?: string;
  newGroupKind?: GroupKind;
  venueId: string | null;
  newVenueName?: string;
  newVenueCity?: string;
  newVenueCountry?: string;
  lat?: number;
  lng?: number;
  date: string;
  hostRole: HostRole;
  locationLabel: string;
  sourceUrl: string;
  summary?: string;
}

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
  pickingLocation: boolean;
  pickedCoords: { lat: number; lng: number } | null;
  startPickingLocation: () => void;
  stopPickingLocation: () => void;
  setPickedCoords: (coords: { lat: number; lng: number } | null) => void;
  addEvent: (input: NewEventInput) => JourneyEvent | null;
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
