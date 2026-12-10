import {
  useCallback,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import { MOCK_EVENTS, MOCK_GROUPS, MOCK_VENUES } from "../data/mock-journey";
import { formatSelectionAnnouncement } from "../formatters";
import {
  buildPins,
  defaultEventForVenue,
  getManilaToday,
  getStatus,
  getValidEvents,
  groupEvents,
} from "../selectors";
import type {
  JourneyEvent,
  JourneyGroup,
  JourneyVenue,
  StatusFilterValue,
} from "../types";
import {
  JourneyContext,
  type GlobeCommand,
  type JourneyContextValue,
  type JourneyViewMode,
  type MapMode,
  type SelectionSource,
} from "./journey-context";

interface JourneyState {
  selectedEventId: string | null;
  selectionSource: SelectionSource | null;
  filter: StatusFilterValue;
  view: JourneyViewMode;
  motionPaused: boolean;
  liveAnnouncement: string;
}

type JourneyAction =
  | {
      type: "selectEvent";
      id: string;
      source: SelectionSource;
      announcement: string;
    }
  | { type: "clearSelection"; announcement?: string }
  | {
      type: "setFilter";
      filter: StatusFilterValue;
      clearSelected: boolean;
    }
  | { type: "setView"; view: JourneyViewMode }
  | { type: "toggleMotion" };

function journeyReducer(
  state: JourneyState,
  action: JourneyAction,
): JourneyState {
  switch (action.type) {
    case "selectEvent":
      return {
        ...state,
        selectedEventId: action.id,
        selectionSource: action.source,
        liveAnnouncement: action.announcement,
      };
    case "clearSelection":
      return {
        ...state,
        selectedEventId: null,
        selectionSource: null,
        liveAnnouncement: action.announcement ?? state.liveAnnouncement,
      };
    case "setFilter":
      return {
        ...state,
        filter: action.filter,
        selectedEventId: action.clearSelected ? null : state.selectedEventId,
        selectionSource: action.clearSelected ? null : state.selectionSource,
        liveAnnouncement: action.clearSelected
          ? "Selection cleared."
          : state.liveAnnouncement,
      };
    case "setView":
      return {
        ...state,
        view: action.view,
      };
    case "toggleMotion":
      return {
        ...state,
        motionPaused: !state.motionPaused,
      };
  }
}

function isGlobeForcedOff(search: string): boolean {
  if (!search) return false;
  const params = new URLSearchParams(search);
  return params.get("globe") === "off";
}

export interface JourneyProviderProps {
  children: ReactNode;
  initialEvents?: readonly JourneyEvent[];
  initialGroups?: readonly JourneyGroup[];
  initialVenues?: readonly JourneyVenue[];
  searchOverride?: string;
}

export function JourneyProvider({
  children,
  initialEvents = MOCK_EVENTS,
  initialGroups = MOCK_GROUPS,
  initialVenues = MOCK_VENUES,
  searchOverride,
}: JourneyProviderProps) {
  const search =
    searchOverride ??
    (typeof window !== "undefined" ? window.location.search : "");
  const forcedListOnly = isGlobeForcedOff(search);
  const today = useMemo(() => getManilaToday(search), [search]);

  const validEvents = useMemo(
    () => getValidEvents(initialEvents, initialGroups, initialVenues),
    [initialEvents, initialGroups, initialVenues],
  );

  const [state, dispatch] = useReducer(journeyReducer, {
    selectedEventId: null,
    selectionSource: null,
    filter: "all",
    view: forcedListOnly ? "list" : "split",
    motionPaused: false,
    liveAnnouncement: "",
  });

  const groupMap = useMemo(
    () => new Map(initialGroups.map((g) => [g.id, g])),
    [initialGroups],
  );
  const venueMap = useMemo(
    () => new Map(initialVenues.map((v) => [v.id, v])),
    [initialVenues],
  );

  const groupedSections = useMemo(
    () => groupEvents(validEvents, initialGroups, state.filter, today),
    [validEvents, initialGroups, state.filter, today],
  );

  const pins = useMemo(
    () => buildPins(validEvents, initialVenues, state.filter, today),
    [validEvents, initialVenues, state.filter, today],
  );

  const pinCountByVenue = useMemo(
    () => new Map(pins.map((p) => [p.venueId, p.count])),
    [pins],
  );

  const selectedEvent = useMemo(
    () => validEvents.find((e) => e.id === state.selectedEventId) ?? null,
    [validEvents, state.selectedEventId],
  );

  const selectedVenueId = selectedEvent?.venueId ?? null;

  const selectEvent = useCallback(
    (id: string, source: SelectionSource) => {
      const event = validEvents.find((e) => e.id === id);
      if (!event) return;

      const group = groupMap.get(event.groupId);
      const status = getStatus(event, today);
      const venueCount = event.venueId
        ? (pinCountByVenue.get(event.venueId) ?? 1)
        : 0;
      const announcement = formatSelectionAnnouncement(
        event,
        group,
        status,
        venueCount,
      );

      dispatch({ type: "selectEvent", id, source, announcement });
    },
    [validEvents, groupMap, today, pinCountByVenue],
  );

  const selectVenue = useCallback(
    (venueId: string, source: SelectionSource) => {
      const target = defaultEventForVenue(
        venueId,
        validEvents,
        today,
        state.filter,
      );
      if (!target) return;
      selectEvent(target.id, source);
    },
    [validEvents, today, state.filter, selectEvent],
  );

  const clearSelection = useCallback(() => {
    dispatch({ type: "clearSelection" });
  }, []);

  const setFilter = useCallback(
    (filter: StatusFilterValue) => {
      const stillVisible =
        state.selectedEventId !== null &&
        validEvents.some(
          (e) =>
            e.id === state.selectedEventId &&
            (filter === "all" || getStatus(e, today) === filter),
        );
      dispatch({
        type: "setFilter",
        filter,
        clearSelected: state.selectedEventId !== null && !stillVisible,
      });
    },
    [state.selectedEventId, validEvents, today],
  );

  const setView = useCallback(
    (view: JourneyViewMode) => {
      if (forcedListOnly && view === "split") return;
      dispatch({ type: "setView", view });
    },
    [forcedListOnly],
  );

  const [globeCommand, setGlobeCommand] = useState<{
    type: GlobeCommand;
    seq: number;
  } | null>(null);
  const [globeZoomedIn, setGlobeZoomedIn] = useState(false);
  const [mapMode, setMapMode] = useState<MapMode>("globe");
  const [streetCenter, setStreetCenter] = useState<{ lat: number; lng: number }>(
    { lat: 14.1653, lng: 121.2411 },
  );
  const [globeReturnTarget, setGlobeReturnTarget] = useState<{
    lat: number;
    lng: number;
    altitude: number;
    seq: number;
  } | null>(null);

  const enterStreetView = useCallback((lat: number, lng: number) => {
    setStreetCenter({ lat, lng });
    setGlobeZoomedIn(true);
    setMapMode("street");
  }, []);

  const exitStreetView = useCallback(
    (lat: number, lng: number, reset = false) => {
      setMapMode("globe");
      setGlobeZoomedIn(!reset);
      setGlobeReturnTarget((prev) => ({
        lat: reset ? 10 : lat,
        lng: reset ? 115 : lng,
        altitude: reset ? 1.6 : 0.45,
        seq: (prev?.seq ?? 0) + 1,
      }));
    },
    [],
  );

  const triggerGlobeCommand = useCallback((type: GlobeCommand) => {
    setGlobeCommand((prev) => ({ type, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const toggleMotion = useCallback(() => {
    dispatch({ type: "toggleMotion" });
  }, []);

  const getVenueById = useCallback(
    (venueId: string | null) =>
      venueId ? venueMap.get(venueId) : undefined,
    [venueMap],
  );

  const getGroupById = useCallback(
    (groupId: string) => groupMap.get(groupId),
    [groupMap],
  );

  const getVenueEventCount = useCallback(
    (venueId: string | null) =>
      venueId ? (pinCountByVenue.get(venueId) ?? 0) : 0,
    [pinCountByVenue],
  );

  const value = useMemo<JourneyContextValue>(
    () => ({
      today,
      groups: initialGroups,
      venues: initialVenues,
      events: validEvents,
      groupedSections,
      pins,
      selectedEventId: state.selectedEventId,
      selectedEvent,
      selectedVenueId,
      selectionSource: state.selectionSource,
      filter: state.filter,
      view: state.view,
      forcedListOnly,
      motionPaused: state.motionPaused,
      liveAnnouncement: state.liveAnnouncement,
      selectEvent,
      selectVenue,
      clearSelection,
      setFilter,
      setView,
      toggleMotion,
      globeCommand,
      triggerGlobeCommand,
      globeZoomedIn,
      setGlobeZoomedIn,
      mapMode,
      streetCenter,
      globeReturnTarget,
      enterStreetView,
      exitStreetView,
      getVenueById,
      getGroupById,
      getVenueEventCount,
    }),
    [
      today,
      initialGroups,
      initialVenues,
      validEvents,
      groupedSections,
      pins,
      state.selectedEventId,
      selectedEvent,
      selectedVenueId,
      state.selectionSource,
      state.filter,
      state.view,
      forcedListOnly,
      state.motionPaused,
      state.liveAnnouncement,
      selectEvent,
      selectVenue,
      clearSelection,
      setFilter,
      setView,
      toggleMotion,
      globeCommand,
      triggerGlobeCommand,
      globeZoomedIn,
      setGlobeZoomedIn,
      mapMode,
      streetCenter,
      globeReturnTarget,
      enterStreetView,
      exitStreetView,
      getVenueById,
      getGroupById,
      getVenueEventCount,
    ],
  );

  return (
    <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>
  );
}
