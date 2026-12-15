import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const BASE_QUERY = "?today=2026-11-12";

test.describe("WD3 Journey Globe", () => {
  test("syncs campus pin and list items in both directions", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on("pageerror", (err) => {
      if (!err.message.includes("more specific error is not available (code: 1)")) {
        errors.push(err.message);
      }
    });
    page.on("console", (msg) => {
      if (
        msg.type() === "error" &&
        !msg.text().includes("more specific error is not available (code: 1)")
      ) {
        errors.push(msg.text());
      }
    });

    await page.goto(`/journey${BASE_QUERY}`);

    const alangilanPastBtn = page.locator("button.journey-event-btn", {
      hasText: "Cryptita Plays: Web3 On Campus — BSU-TNEU Lipa Campus",
    });
    await alangilanPastBtn.click();
    await expect(alangilanPastBtn).toHaveAttribute("aria-expanded", "true");

    const alangilanPin = page.locator(
      'button.journey-pin[aria-label*="Batangas State University - Alangilan"]',
    );
    await expect(alangilanPin).toBeVisible({ timeout: 20_000 });
    await expect(alangilanPin).toHaveAttribute("data-selected", "true");

    // Clicking the multi-event pin on the globe selects its default (upcoming) event
    await alangilanPin.click();
    const alangilanJudgeBtn = page.locator("button.journey-event-btn", {
      hasText: "Batangas State University - Alangilan Judge + Sherwin",
    });
    await expect(alangilanJudgeBtn).toHaveAttribute("aria-expanded", "true");

    // Desktop page should be locked to 100svh with no navbar and only sidebar scrolling
    await expect(page.locator("header.site-header")).toHaveCount(0);
    const pageScrollable = await page.evaluate(
      () => document.documentElement.scrollHeight > window.innerHeight,
    );
    expect(pageScrollable).toBe(false);

    expect(errors).toEqual([]);
  });

  test("renders Cryptita Online with no map pin and 8 venue pins", async ({
    page,
  }) => {
    await page.goto(`/journey${BASE_QUERY}`);

    await expect(
      page.getByRole("heading", { name: "Cryptita Online" }),
    ).toBeVisible();

    const webinarBtn = page.getByRole("button", {
      name: /nu las piñas \(webinar\)/i,
    });
    await expect(webinarBtn).toContainText("Online, no map pin");
    await webinarBtn.click();
    await expect(webinarBtn).toHaveAttribute("aria-expanded", "true");

    const pins = page.locator("button.journey-pin");
    await expect(pins).toHaveCount(8, { timeout: 20_000 });
  });

  test("supports ?globe=off and WebGL-disabled fallback", async ({ page }) => {
    await page.goto(`/journey${BASE_QUERY}&globe=off`);
    await expect(
      page.getByRole("group", { name: "Interactive globe of events" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /builder workshop — sti global city/i }),
    ).toBeVisible();

    await page.addInitScript(() => {
      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        type: string,
        ...args: unknown[]
      ) {
        if (
          type === "webgl" ||
          type === "webgl2" ||
          type === "experimental-webgl"
        ) {
          return null;
        }
        return origGetContext.apply(this, [type, ...args] as never);
      };
    });

    await page.goto(`/journey${BASE_QUERY}`);
    await expect(
      page.getByText(
        "The globe isn't available on this device. Browse every event below.",
      ),
    ).toBeVisible();
  });

  test("respects prefers-reduced-motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/journey${BASE_QUERY}`);

    const root = page.locator(".journey-page");
    await expect(root).toHaveAttribute("data-motion", "reduced");
  });

  test("supports full keyboard navigation without traps", async ({ page }) => {
    await page.goto(`/journey${BASE_QUERY}&globe=off`);

    const stiBtn = page.getByRole("button", {
      name: /builder workshop — sti global city/i,
    });
    await stiBtn.focus();
    await page.keyboard.press("Enter");
    await expect(stiBtn).toHaveAttribute("aria-expanded", "true");

    const details = page.locator("#details-sti-builder-workshop");
    const sourceLink = details.getByRole("link", { name: /view source/i });
    await expect(sourceLink).toBeVisible();

    await sourceLink.focus();
    await page.keyboard.press("Escape");
    await expect(stiBtn).toHaveAttribute("aria-expanded", "false");
    await expect(stiBtn).toBeFocused();
  });

  test("works on mobile viewport (360px) without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`/journey${BASE_QUERY}`);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);

    const stiBtn = page.getByRole("button", {
      name: /builder workshop — sti global city/i,
    });
    await stiBtn.click();
    await expect(stiBtn).toBeVisible();
  });

  test("has no serious or critical axe accessibility violations", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto(`/journey${BASE_QUERY}&globe=off`);
    const listOnlyResults = await new AxeBuilder({ page }).analyze();
    const seriousListOnly = listOnlyResults.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(seriousListOnly).toEqual([]);

    await page
      .getByRole("button", { name: /builder workshop — sti global city/i })
      .click();
    const expandedResults = await new AxeBuilder({ page }).analyze();
    const seriousExpanded = expandedResults.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(seriousExpanded).toEqual([]);

    await page.goto(`/journey${BASE_QUERY}`);
    await expect(page.locator("button.journey-pin").first()).toBeVisible({
      timeout: 20_000,
    });
    const splitResults = await new AxeBuilder({ page }).analyze();
    const seriousSplit = splitResults.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(seriousSplit).toEqual([]);
  });

  test("allows adding a new event with typable fields and Google Maps link", async ({
    page,
  }) => {
    await page.goto(`/journey${BASE_QUERY}`);
    await expect(page.locator("button.journey-pin")).toHaveCount(8, {
      timeout: 20_000,
    });

    await page.getByRole("button", { name: "+ Add event" }).click();
    await page.getByLabel("Event name").fill("Pamantasan ng Cabuyao Talk");
    await page
      .getByLabel("University or community")
      .fill("Pamantasan ng Cabuyao");
    await page.getByLabel("Location").fill("Cabuyao, Laguna, Philippines");
    await page
      .getByLabel("Google Maps link (optional)")
      .fill("https://www.google.com/maps/@14.2588,121.1338,17z");
    await page.getByRole("button", { name: "Save event" }).click();

    await expect(
      page.getByRole("button", { name: /pamantasan ng cabuyao talk/i }),
    ).toBeVisible();
    await expect(page.locator("button.journey-pin")).toHaveCount(9);
  });
});
