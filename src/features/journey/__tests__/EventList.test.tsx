// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EventList } from "../components/EventList";
import { JourneyPage } from "../components/JourneyPage";
import { LiveRegion } from "../components/LiveRegion";
import { StatusFilter } from "../components/StatusFilter";
import { ViewToggle } from "../components/ViewToggle";
import { MOCK_EVENTS } from "../data/mock-journey";
import { useHashSelection } from "../hooks/useHashSelection";
import { JourneyProvider } from "../state/JourneyProvider";

function TestHarness({ search = "?today=2026-11-12" }: { search?: string }) {
  return (
    <JourneyProvider searchOverride={search}>
      <HashBridge />
      <StatusFilter />
      <ViewToggle />
      <EventList />
      <LiveRegion />
    </JourneyProvider>
  );
}

function HashBridge() {
  useHashSelection();
  return null;
}

describe("Journey list experience", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/journey");
  });

  afterEach(() => {
    cleanup();
  });

  it("renders host role, date, location, and source link for every event", () => {
    render(<TestHarness />);

    for (const event of MOCK_EVENTS) {
      const btn = document.querySelector<HTMLButtonElement>(
        `button[aria-controls="details-${event.id}"]`,
      )!;
      expect(btn).toBeTruthy();
      expect(btn.textContent).toContain(event.title);
      expect(btn.textContent).toContain(event.hostRole);
      expect(btn.textContent).toContain(event.locationLabel);

      const detailsId = btn.getAttribute("aria-controls");
      expect(detailsId).toBeTruthy();
      const details = document.getElementById(detailsId!);
      expect(details).toBeTruthy();

      const sourceLink = within(details!).getByRole("link", {
        name: /view source/i,
        hidden: true,
      });
      expect(sourceLink.getAttribute("href")).toBe(event.sourceUrl);
      expect(sourceLink.getAttribute("target")).toBe("_blank");
      expect(sourceLink.getAttribute("rel")).toBe("noopener noreferrer");
    }
  }, 15_000);

  it("expands on Enter/Space and collapses on Escape returning focus to the button", async () => {
    const user = userEvent.setup();
    render(<TestHarness />);

    const btn = screen.getByRole("button", {
      name: /builder workshop — sti global city/i,
    });
    expect(btn.getAttribute("aria-expanded")).toBe("false");

    btn.focus();
    await user.keyboard("{Enter}");
    expect(btn.getAttribute("aria-expanded")).toBe("true");

    const details = document.getElementById(btn.getAttribute("aria-controls")!)!;
    expect(details.hidden).toBe(false);

    const sourceLink = within(details).getByRole("link", {
      name: /view source/i,
    });
    sourceLink.focus();
    await user.keyboard("{Escape}");

    expect(btn.getAttribute("aria-expanded")).toBe("false");
    expect(details.hidden).toBe(true);
    expect(document.activeElement).toBe(btn);
  });

  it("labels online events with 'Online, no map pin' and shows the online note", async () => {
    const user = userEvent.setup();
    render(<TestHarness />);

    const webinarBtn = screen.getByRole("button", {
      name: /nu las piñas \(webinar\)/i,
    });
    expect(webinarBtn.textContent).toContain("Online, no map pin");

    await user.click(webinarBtn);
    const details = document.getElementById(
      webinarBtn.getAttribute("aria-controls")!,
    )!;
    expect(details.textContent).toContain(
      "This event is online, so it has no pin on the globe.",
    );

    const liveRegion = document.querySelector('[aria-live="polite"]')!;
    expect(liveRegion.textContent).toContain(
      "Selected: Cryptita Plays: Web3 On Campus — NU Las Piñas (Webinar), online, no map pin.",
    );
  });

  it("clears selection and announces when the selected event is filtered out", async () => {
    const user = userEvent.setup();
    render(<TestHarness />);

    const pastBtn = screen.getByRole("button", {
      name: /harvest protocol/i,
    });
    await user.click(pastBtn);
    expect(pastBtn.getAttribute("aria-expanded")).toBe("true");

    const upcomingFilter = screen.getByRole("button", { name: "Upcoming" });
    await user.click(upcomingFilter);

    expect(
      screen.queryByRole("button", { name: /harvest protocol/i }),
    ).toBeNull();
    const liveRegion = document.querySelector('[aria-live="polite"]')!;
    expect(liveRegion.textContent).toBe("Selection cleared.");
  });

  it("forces list-only mode when ?globe=off is present", () => {
    render(<TestHarness search="?today=2026-12-10&globe=off" />);

    const listOnlyBtn = screen.getByRole("button", { name: "List only" });
    const splitBtn = screen.getByRole("button", { name: "Globe + list" });

    expect(listOnlyBtn.getAttribute("aria-pressed")).toBe("true");
    expect(splitBtn.hasAttribute("disabled")).toBe(true);
  });

  it("selects and expands an event from #event=<id> on initial render", () => {
    window.history.replaceState(
      null,
      "",
      "/journey#event=sti-builder-workshop",
    );
    render(<TestHarness />);

    const btn = screen.getByRole("button", {
      name: /builder workshop — sti global city/i,
    });
    expect(btn.getAttribute("aria-expanded")).toBe("true");
  });

  it("allows adding a new event with typable fields and a Google Maps link", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/journey?globe=off&today=2026-12-10");
    render(<JourneyPage />);

    await user.click(screen.getByRole("button", { name: "+ Add event" }));
    await user.type(
      screen.getByLabelText("Event name"),
      "Pamantasan ng Cabuyao Meetup",
    );
    await user.type(
      screen.getByLabelText("University or community"),
      "Pamantasan ng Cabuyao",
    );
    await user.type(
      screen.getByLabelText("Location"),
      "Cabuyao, Laguna, Philippines",
    );
    await user.type(
      screen.getByLabelText("Google Maps link (optional)"),
      "https://www.google.com/maps/@14.2588,121.1338,17z",
    );
    await user.click(screen.getByRole("button", { name: "Save event" }));

    const addedBtn = screen.getByRole("button", {
      name: /pamantasan ng cabuyao meetup/i,
    });
    expect(addedBtn).toBeTruthy();
    expect(addedBtn.textContent).toContain("Cabuyao, Laguna, Philippines");
    expect(addedBtn.getAttribute("aria-expanded")).toBe("true");
  });
});
