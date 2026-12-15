export type GroupKind = "university" | "community" | "online";

export type HostRole =
  | "Speaker"
  | "Organizer"
  | "Facilitator"
  | "Mentor"
  | "Partner"
  | (string & {});

export type EventFormat = "in-person" | "online";

export type EventStatus = "live" | "upcoming" | "past";

export type StatusFilterValue = "all" | "live" | "upcoming" | "past";

export interface JourneyGroup {
  id: string;
  name: string;
  shortName?: string;
  kind: GroupKind;
}

export interface JourneyVenue {
  id: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
}

export interface JourneyEvent {
  id: string;
  title: string;
  groupId: string;
  format: EventFormat;
  venueId: string | null;
  date: string;
  endDate?: string;
  hostRole: HostRole;
  locationLabel: string;
  sourceUrl: string;
  summary?: string;
  isMock?: true;
}

export interface JourneyPin {
  venueId: string;
  lat: number;
  lng: number;
  count: number;
  hasLive: boolean;
  hasUpcoming: boolean;
  eventIds: string[];
}

export interface GroupedEvents {
  group: JourneyGroup;
  events: JourneyEvent[];
  liveCount: number;
  upcomingCount: number;
  pastCount: number;
}
