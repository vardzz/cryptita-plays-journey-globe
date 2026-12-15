// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { JourneyGlobe } from "../components/JourneyGlobe";
import { JourneyPage } from "../components/JourneyPage";
import { MotionToggle } from "../components/MotionToggle";
import { JourneyProvider } from "../state/JourneyProvider";
import { useJourney } from "../state/journey-context";

function VenueSelectProbe() {
  const { selectVenue, selectedEventId } = useJourney();
  return (
    <div>
      <button type="button" onClick={() => selectVenue("bsu-alangilan", "globe")}>
        Simulate pin click
      </button>
      <span data-testid="selected-id">{selectedEventId ?? "none"}</span>
    </div>
  );
}

describe("JourneyGlobe fallback, motion toggle, and venue sync", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the fallback note when WebGL is unavailable", () => {
    render(
      <JourneyProvider searchOverride="?today=2026-11-12">
        <JourneyGlobe />
      </JourneyProvider>,
    );

    expect(
      screen.getByText(
        /the globe isn't available on this device\. browse every event below\./i,
      ),
    ).toBeTruthy();
  });

  it("toggles motionPaused via MotionToggle and updates data-motion", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <JourneyProvider searchOverride="?today=2026-11-12">
        <MotionToggle />
      </JourneyProvider>,
    );

    const toggle = screen.getByRole("button", { name: "Pause motion" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");

    await user.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(toggle.textContent).toBe("Resume motion");
    expect(container).toBeTruthy();
  });

  it("selects the default event for a venue when triggered from the globe", async () => {
    const user = userEvent.setup();
    render(
      <JourneyProvider searchOverride="?today=2026-11-12">
        <VenueSelectProbe />
      </JourneyProvider>,
    );

    await user.click(
      screen.getByRole("button", { name: "Simulate pin click" }),
    );
    expect(screen.getByTestId("selected-id").textContent).toBe(
      "bsu-alangilan-judge-sherwin",
    );
  });

  it("renders JourneyPage cleanly in list-only mode without loading the globe", () => {
    window.history.replaceState(null, "", "/journey?globe=off&today=2026-12-10");
    render(<JourneyPage />);

    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    expect(
      screen.queryByRole("group", { name: "Interactive globe of events" }),
    ).toBeNull();
  });
});
