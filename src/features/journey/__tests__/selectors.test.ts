import { describe, expect, it, vi } from "vitest";
import {
  buildPins,
  defaultEventForVenue,
  getManilaToday,
  getStatus,
  getValidEvents,
  groupEvents,
  pinStatus,
} from "../selectors";
import {
  isShortGoogleMapsUrl,
  parseGoogleMapsLocation,
} from "../locationParser";
import {
  MOCK_EVENTS,
  MOCK_GROUPS,
  MOCK_VENUES,
} from "../data/mock-journey";
import type { JourneyEvent, JourneyVenue } from "../types";

const TODAY = "2026-11-12";

describe("getStatus", () => {
  const baseEvent: JourneyEvent = {
    id: "e1",
    title: "Test event",
    groupId: "uplb",
    format: "online",
    venueId: null,
    date: "2026-12-10",
    hostRole: "Speaker",
    locationLabel: "Online",
    sourceUrl: "https://example.com/e1",
  };

  it("treats an event before today as past", () => {
    expect(getStatus({ ...baseEvent, date: "2026-11-11" }, TODAY)).toBe("past");
  });

  it("treats an event happening today as live", () => {
    expect(getStatus({ ...baseEvent, date: TODAY }, TODAY)).toBe("live");
  });

  it("treats an event after today as upcoming", () => {
    expect(getStatus({ ...baseEvent, date: "2027-01-22" }, TODAY)).toBe(
      "upcoming",
    );
  });

  it("treats a multi-day event spanning today as live", () => {
    expect(
      getStatus({ ...baseEvent, date: "2026-11-10", endDate: "2026-11-12" }, TODAY),
    ).toBe("live");
    expect(
      getStatus({ ...baseEvent, date: "2026-11-10", endDate: "2026-11-14" }, TODAY),
    ).toBe("live");
  });
});

describe("getManilaToday", () => {
  it("uses ?today=YYYY-MM-DD when valid", () => {
    expect(getManilaToday("?today=2027-01-15")).toBe("2027-01-15");
  });

  it("falls back to Asia/Manila date when override is invalid", () => {
    const result = getManilaToday("?today=not-a-date");
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("groupEvents", () => {
  it("orders active (live/upcoming) groups first (alphabetical), past-only groups next, and online always last", () => {
    const sections = groupEvents(MOCK_EVENTS, MOCK_GROUPS, "all", TODAY, MOCK_VENUES);
    expect(sections.map((s) => s.group.id)).toEqual([
      "bsu",
      "sti-global-city",
      "umak",
      "cryptita-community",
      "mmcl",
      "marsu",
      "uphsl",
      "cryptita-online",
    ]);
  });

  it("sorts events within a group: upcoming ascending, then past descending", () => {
    const sections = groupEvents(MOCK_EVENTS, MOCK_GROUPS, "all", TODAY, MOCK_VENUES);
    const bsu = sections.find((s) => s.group.id === "bsu");
    expect(bsu?.events.map((e) => e.id)).toEqual([
      "bsu-lipa-web3-on-campus",
      "bsu-alangilan-judge-sherwin",
      "bsu-web3-on-campus-sep",
    ]);
    expect(bsu?.upcomingCount).toBe(2);
    expect(bsu?.pastCount).toBe(1);
  });

  it("filters to live only", () => {
    const sections = groupEvents(
      MOCK_EVENTS,
      MOCK_GROUPS,
      "live",
      TODAY,
      MOCK_VENUES,
    );
    expect(sections.map((s) => s.group.id)).toEqual(["umak"]);
    expect(sections[0]?.liveCount).toBe(1);
  });

  it("filters to upcoming only and omits past-only and live-only groups", () => {
    const sections = groupEvents(
      MOCK_EVENTS,
      MOCK_GROUPS,
      "upcoming",
      TODAY,
      MOCK_VENUES,
    );
    expect(sections.map((s) => s.group.id)).toEqual([
      "bsu",
      "sti-global-city",
      "cryptita-online",
    ]);
    expect(sections.every((s) => s.pastCount === 0 && s.liveCount === 0)).toBe(true);
  });

  it("filters to past only and omits upcoming-only groups", () => {
    const sections = groupEvents(MOCK_EVENTS, MOCK_GROUPS, "past", TODAY, MOCK_VENUES);
    expect(sections.map((s) => s.group.id)).toEqual([
      "bsu",
      "cryptita-community",
      "mmcl",
      "marsu",
      "uphsl",
      "cryptita-online",
    ]);
    expect(sections.every((s) => s.upcomingCount === 0)).toBe(true);
  });
});

describe("buildPins & pin helpers", () => {
  it("creates one pin per physical venue (8 total) and never includes online events", () => {
    const pins = buildPins(MOCK_EVENTS, MOCK_VENUES, "all", TODAY);
    expect(pins).toHaveLength(8);

    const bsuAlangilanPin = pins.find((p) => p.venueId === "bsu-alangilan");
    expect(bsuAlangilanPin).toEqual({
      venueId: "bsu-alangilan",
      lat: 13.7843,
      lng: 121.0743,
      count: 2,
      hasLive: false,
      hasUpcoming: true,
      eventIds: [
        "bsu-alangilan-judge-sherwin",
        "bsu-web3-on-campus-sep",
      ],
    });
    expect(pinStatus(bsuAlangilanPin!)).toBe("upcoming");

    const umakPin = pins.find((p) => p.venueId === "umak-campus");
    expect(umakPin?.hasLive).toBe(true);
    expect(pinStatus(umakPin!)).toBe("live");
  });

  it("removes venues with no matching events when filtered", () => {
    const upcomingPins = buildPins(MOCK_EVENTS, MOCK_VENUES, "upcoming", TODAY);
    expect(upcomingPins.map((p) => p.venueId).sort()).toEqual([
      "bsu-alangilan",
      "bsu-lipa",
      "sti-bgc",
    ]);
    expect(upcomingPins.find((p) => p.venueId === "bsu-alangilan")?.count).toBe(1);

    const pastPins = buildPins(MOCK_EVENTS, MOCK_VENUES, "past", TODAY);
    const mmclPin = pastPins.find((p) => p.venueId === "mmcl-cabuyao");
    expect(mmclPin).toBeDefined();
    expect(pinStatus(mmclPin!)).toBe("past");
  });

  it("selects the next upcoming event as default for a mixed venue, or most recent past otherwise", () => {
    expect(
      defaultEventForVenue("bsu-alangilan", MOCK_EVENTS, TODAY, "all")?.id,
    ).toBe("bsu-alangilan-judge-sherwin");
    expect(
      defaultEventForVenue("bsu-alangilan", MOCK_EVENTS, TODAY, "past")?.id,
    ).toBe("bsu-web3-on-campus-sep");
    expect(
      defaultEventForVenue("mmcl-cabuyao", MOCK_EVENTS, TODAY, "upcoming"),
    ).toBeNull();
  });
});

describe("getValidEvents", () => {
  it("accepts the entire mock dataset", () => {
    const valid = getValidEvents(MOCK_EVENTS, MOCK_GROUPS, MOCK_VENUES);
    expect(valid).toHaveLength(MOCK_EVENTS.length);
  });

  it("skips invalid records without throwing", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const badVenues: JourneyVenue[] = [
      ...MOCK_VENUES,
      {
        id: "bad-coords",
        name: "Invalid",
        city: "Nowhere",
        country: "XX",
        lat: 95,
        lng: 120,
      },
    ];

    const onlineEvent = MOCK_EVENTS.find((e) => e.format === "online")!;

    const onlineWithCoords = {
      ...onlineEvent,
      id: "online-with-coords",
      lat: 14.1,
      lng: 121.2,
    } as unknown as JourneyEvent;

    const candidates: JourneyEvent[] = [
      MOCK_EVENTS[0],
      // Duplicate id
      { ...MOCK_EVENTS[0], title: "Duplicate" },
      // Online with a venue
      { ...onlineEvent, id: "online-with-venue", venueId: "bsu-alangilan" },
      // Online with unexpected coordinates
      onlineWithCoords,
      // In-person without venueId
      { ...MOCK_EVENTS[0], id: "in-person-no-venue", venueId: null },
      // In-person referencing venue with out-of-range coordinates
      { ...MOCK_EVENTS[0], id: "in-person-bad-coords", venueId: "bad-coords" },
      // Unknown group
      { ...MOCK_EVENTS[0], id: "unknown-group", groupId: "missing" },
      // Non-https source
      {
        ...MOCK_EVENTS[0],
        id: "http-source",
        sourceUrl: "http://example.com/insecure",
      },
      // Invalid endDate before date
      {
        ...MOCK_EVENTS[0],
        id: "bad-end-date",
        date: "2026-12-10",
        endDate: "2026-12-09",
      },
    ];

    const valid = getValidEvents(candidates, MOCK_GROUPS, badVenues);
    expect(valid.map((e) => e.id)).toEqual([MOCK_EVENTS[0].id]);
    warnSpy.mockRestore();
  });
});

describe("parseGoogleMapsLocation", () => {
  it("extracts coordinates from full Google Maps place and query URLs", () => {
    expect(
      parseGoogleMapsLocation(
        "https://www.google.com/maps/place/Pamantasan+ng+Cabuyao/@14.2588,121.1338,17z/data=!3m1!4b1!4m6!3m5!1s0x3397d88!8m2!3d14.2591!4d121.1342",
      ),
    ).toEqual({ lat: 14.2591, lng: 121.1342 });

    expect(
      parseGoogleMapsLocation(
        "https://www.google.com/maps/@14.1653,121.2411,15z",
      ),
    ).toEqual({ lat: 14.1653, lng: 121.2411 });

    expect(
      parseGoogleMapsLocation("https://maps.google.com/?q=10.3296,123.9059"),
    ).toEqual({ lat: 10.3296, lng: 123.9059 });
  });

  it("detects short maps.app.goo.gl URLs", () => {
    expect(
      isShortGoogleMapsUrl("https://maps.app.goo.gl/1JiysDHCD8SbySACA"),
    ).toBe(true);
    expect(
      isShortGoogleMapsUrl("https://www.google.com/maps/@14.16,121.24,15z"),
    ).toBe(false);
  });
});
