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
  type NewEventInput,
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
  | { type: "toggleMotion" }
  | { type: "announce"; announcement: string };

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
    case "announce":
      return {
        ...state,
        liveAnnouncement: action.announcement,
      };
  }
}

function isGlobeForcedOff(search: string): boolean {
  if (!search) return false;
  const params = new URLSearchParams(search);
  return params.get("globe") === "off";
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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

  const [groups, setGroups] = useState<JourneyGroup[]>(() => [...initialGroups]);
  const [venues, setVenues] = useState<JourneyVenue[]>(() => [...initialVenues]);
  const [rawEvents, setRawEvents] = useState<JourneyEvent[]>(() => [
    ...initialEvents,
  ]);

  const validEvents = useMemo(
    () => getValidEvents(rawEvents, groups, venues),
    [rawEvents, groups, venues],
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
    () => new Map(groups.map((g) => [g.id, g])),
    [groups],
  );
  const venueMap = useMemo(
    () => new Map(venues.map((v) => [v.id, v])),
    [venues],
  );

  const groupedSections = useMemo(
    () => groupEvents(validEvents, groups, state.filter, today),
    [validEvents, groups, state.filter, today],
  );

  const pins = useMemo(
    () => buildPins(validEvents, venues, state.filter, today),
    [validEvents, venues, state.filter, today],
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
  const [pickingLocation, setPickingLocation] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const triggerGlobeCommand = useCallback((type: GlobeCommand) => {
    setGlobeCommand((prev) => ({ type, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const toggleMotion = useCallback(() => {
    dispatch({ type: "toggleMotion" });
  }, []);

  const startPickingLocation = useCallback(() => {
    setPickingLocation(true);
  }, []);

  const stopPickingLocation = useCallback(() => {
    setPickingLocation(false);
  }, []);

  const addEvent = useCallback(
    (input: NewEventInput): JourneyEvent | null => {
      const title = input.title.trim();
      const locationLabel = input.locationLabel.trim();
      const sourceUrl = input.sourceUrl.trim();
      if (!title || !locationLabel || !sourceUrl.startsWith("https://")) {
        return null;
      }

      let resolvedGroupId = input.groupId;
      let nextGroups = groups;
      if (resolvedGroupId === "__new__") {
        const groupName = input.newGroupName?.trim();
        if (!groupName) return null;
        const baseGroupId = slugify(groupName) || "group";
        let candidateGroupId = baseGroupId;
        let suffix = 2;
        while (nextGroups.some((g) => g.id === candidateGroupId)) {
          candidateGroupId = `${baseGroupId}-${suffix}`;
          suffix += 1;
        }
        const newGroup: JourneyGroup = {
          id: candidateGroupId,
          name: groupName,
          kind:
            input.format === "online"
              ? "online"
              : (input.newGroupKind ?? "community"),
        };
        nextGroups = [...groups, newGroup];
        resolvedGroupId = candidateGroupId;
      }

      let resolvedVenueId: string | null = null;
      let nextVenues = venues;

      if (input.format === "in-person") {
        if (input.venueId && input.venueId !== "__new__") {
          resolvedVenueId = input.venueId;
        } else {
          const lat = input.lat;
          const lng = input.lng;
          if (
            lat === undefined ||
            lng === undefined ||
            !Number.isFinite(lat) ||
            lat < -90 ||
            lat > 90 ||
            !Number.isFinite(lng) ||
            lng < -180 ||
            lng > 180
          ) {
            return null;
          }
          const venueName = input.newVenueName?.trim() || locationLabel;
          const baseVenueId = slugify(venueName) || "venue";
          let candidateVenueId = baseVenueId;
          let suffix = 2;
          while (nextVenues.some((v) => v.id === candidateVenueId)) {
            candidateVenueId = `${baseVenueId}-${suffix}`;
            suffix += 1;
          }
          const newVenue: JourneyVenue = {
            id: candidateVenueId,
            name: venueName,
            city: input.newVenueCity?.trim() || locationLabel,
            country: input.newVenueCountry?.trim() || "",
            lat,
            lng,
          };
          nextVenues = [...venues, newVenue];
          resolvedVenueId = candidateVenueId;
        }
      }

      const baseId = slugify(title) || "event";
      let candidateId = baseId;
      let suffix = 2;
      while (rawEvents.some((e) => e.id === candidateId)) {
        candidateId = `${baseId}-${suffix}`;
        suffix += 1;
      }

      const newEvent: JourneyEvent = {
        id: candidateId,
        title,
        groupId: resolvedGroupId,
        format: input.format,
        venueId: input.format === "online" ? null : resolvedVenueId,
        date: input.date,
        hostRole: input.hostRole,
        locationLabel,
        sourceUrl,
        summary: input.summary?.trim() || undefined,
        isMock: true,
      };

      const check = getValidEvents([newEvent], nextGroups, nextVenues);
      if (check.length === 0) return null;

      setGroups(nextGroups);
      setVenues(nextVenues);
      setRawEvents((prev) => [...prev, newEvent]);
      setPickingLocation(false);
      setPickedCoords(null);

      dispatch({
        type: "selectEvent",
        id: newEvent.id,
        source: "list",
        announcement: `Added event: ${newEvent.title}, ${newEvent.locationLabel}.`,
      });

      return newEvent;
    },
    [groups, venues, rawEvents],
  );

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
      groups,
      venues,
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
      pickingLocation,
      pickedCoords,
      startPickingLocation,
      stopPickingLocation,
      setPickedCoords,
      addEvent,
      getVenueById,
      getGroupById,
      getVenueEventCount,
    }),
    [
      today,
      groups,
      venues,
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
      pickingLocation,
      pickedCoords,
      startPickingLocation,
      stopPickingLocation,
      addEvent,
      getVenueById,
      getGroupById,
      getVenueEventCount,
    ],
  );

  return (
    <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>
  );
}
