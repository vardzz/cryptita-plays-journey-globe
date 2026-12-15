# WD3 Plan: University and Community Journey Globe

Ticket: **WD3, Design the university and community journey globe**
Status: prototype phase, **mock data only** (no access to real Cryptita Plays event records yet)
Reference for the feel of the globe: https://room-tba.uplb.tools/

---

## 1. What the ticket actually asks for

The globe is only half of it. The deliverable is a **left event sidebar + a right-side 3D globe** that are two views of the same data, styled with the light Cryptita Plays palette (`--paper`, `--ink`, `--violet`, `--lilac`), plus accessibility and edge-case handling.

| #   | Ticket requirement                                                | What we build                                                                                                                    |
| --- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Interactive globe and synchronized text list that work on a phone | Left sidebar listing events + right-side 3D globe (touch drag + pinch); selecting in one updates the other. Stacked on mobile.   |
| 2a  | Group events by university or community                           | Sidebar list is sectioned by group (University / Community / Online) and status (Past / Present / Upcoming).                     |
| 2b  | Distinguish past, present, and upcoming                           | Pin shape + badge text + list ordering (`Upcoming`, `Live` / `Present`, `Past`). Never color alone.                              |
| 2c  | Show host's role, date, location, source link                     | Every event shows all four, on the sidebar item and in the expanded/selected event details.                                      |
| 3a  | Multiple events at one campus                                     | One pin per venue with a count badge; selecting it highlights all events there.                                                  |
| 3b  | Online event with no coordinates                                  | No pin, no crash. Appears in an "Online" group with a clear "No map pin" label.                                                  |
| 3c  | Visitor browsing without the globe                                | List works alone: "List only" toggle, automatic fallback when WebGL is unavailable, `?globe=off`.                                |
| 4a  | Reduced-motion experience                                         | Honors `prefers-reduced-motion` plus a manual "Pause motion" control. No auto-rotate, no fly-to animation, no pulsing.           |
| 4b  | Keyboard access to event details                                  | Every event is a real button in the sidebar. Enter/Space expands details. Pins are not the keyboard path; the sidebar list is.   |
| D   | Working preview                                                   | A deployed URL where a reviewer can run the two checks in section 5.                                                             |

---

## 2. Decisions and assumptions

These are my working assumptions. Anything marked **CONFIRM** should be checked with whoever owns the ticket.

1. **Mock data, clearly labeled.** All events are fictional and flagged `isMock: true`. The UI shows a small "Sample data" note so nobody mistakes it for real records. Real campuses are used only as plausible coordinates.
2. **"Host's role"** is modeled as a fixed set: `Speaker`, `Organizer`, `Facilitator`, `Mentor`, `Partner`. **CONFIRM** what the real roles are.
3. **Source link** points to the original announcement or post for the event (opens in a new tab). **CONFIRM** which source is canonical (Facebook post, Luma page, article).
4. **Past, present, and upcoming are derived** from the event date versus today (`Asia/Manila`), not stored: `past` (ended before today), `live` / `present` (happening today or spanning today), and `upcoming` (starts in the future). A `?today=YYYY-MM-DD` query override exists so reviewers and tests can freeze the date.
5. **Simple sidebar + globe layout:** on desktop, a clean left sidebar holds the event list (with filter pills for All / Past / Live / Upcoming, compact date-block event rows, and selected event details), and the right side is dedicated solely to the 3D globe floating on the warm `--paper` (`#f8f5f0`) background with a soft `--violet` (`#971ce6`) atmosphere, zoom/motion controls, and legend.
6. **One pin per venue**, not per event. A venue is a physical place (a campus). Several events at the same venue share one pin.
7. **Online events have no venue**, therefore no coordinates and no pin. The data model forbids coordinates on online events.
8. **The sidebar list is the accessible equivalent of the globe.** A WebGL canvas cannot be tabbed through, so every fact and action available on the globe must also be available in the sidebar.
9. **Where it lives:** a new route (`/journey`) inside the Cryptita Plays site repo, reusing its Learning Constellation design tokens (`--paper`, `--paper-bright`, `--ink`, `--violet`, `--lilac`, `--muted`, `--line`). The feature is self-contained in one folder so it can be moved or removed cleanly. **CONFIRM** route name and nav placement.
10. **Stack:** React + TypeScript + Tailwind v4 with global `src/index.css` tokens.

---

## 3. Out of scope for this prototype

- Real data ingestion, CMS, spreadsheet sync, or backend persistence (in-browser "Add event" saves locally as mock data).
- Search or external geocoding APIs (new in-person events use existing venues, manual coordinates, or map-click picking).
- Clustering algorithms for hundreds of pins (we have a handful of venues).
- Server-side rendering of the globe (the list is server/first-paint friendly; the globe is client-only).
- Translations.

---

## 4. Phases

### Phase 0: Inspect the repo (before writing code)

- Identify framework, router, package manager, how fonts (Poppins) are loaded, how pages are registered, existing header/footer components.
- Read `index.css` tokens and reuse them. Do not edit existing global rules.
- Output: a short note appended to `AGENTS.md` under "Repo facts" with the real commands and paths.

### Phase 1: Data model and mock dataset

- Types, validation helpers, derived status, grouping and venue selectors.
- Mock dataset covering every test case (see `implementation.md`).
- Unit tests for the selectors.

### Phase 2: List-only experience (ships first, works without the globe)

- Page shell, status filter, group sections, event items with inline expandable details.
- Keyboard and screen reader behavior complete here, before the globe exists.
- This is the fallback, so it must be good on its own.

### Phase 3: Globe

- Lazy-loaded globe, venue pins with count badge, past/upcoming pin styles, legend.
- Shared selection state: pin to list and list to globe.
- WebGL detection and fallback.

### Phase 4: Motion, reduced motion, mobile polish

- `prefers-reduced-motion` plus manual pause control.
- Mobile layout: sticky globe, scroll margins, 44px touch targets, scroll-trap mitigation.

### Phase 5: Verification and preview

- Automated tests and an accessibility scan.
- Manual device pass (real phone, screen reader smoke test).
- Deploy a preview URL and write the reviewer script in the PR description.

---

## 5. Acceptance checklist (this is what the reviewer will do)

**Reviewer check A: same campus event on globe and in list**

- [ ] Open the preview. A pin labeled with a count of 3 sits over Los Baños.
- [ ] Click the pin. The list scrolls to the UPLB group, highlights its events, and expands one.
- [ ] Click a different UPLB event in the list. The globe rotates to the same pin and the pin shows selected.
- [ ] The event shows host role, date, location, and a working source link in both interactions.

**Reviewer check B: online event without a map pin**

- [ ] The "Online" group is visible in the list with its events.
- [ ] Each online event is labeled "Online, no map pin".
- [ ] Selecting an online event opens its details and does not move or break the globe.
- [ ] The globe has no pin for it and the console shows no errors.

**Edge-case tests (from the ticket)**

- [ ] Multiple events at one campus (UPLB, 3 events).
- [ ] Online event with no coordinates.
- [ ] Visitor browsing without the globe: "List only" toggle, `?globe=off`, and WebGL disabled.

**Accessibility**

- [ ] Past, present (live), and upcoming are distinguishable with color removed (grayscale test).
- [ ] Full keyboard path: Tab to filter, list, expand with Enter/Space, follow source link, no traps.
- [ ] Reduced motion: no auto-rotate, no animated fly-to, no pulsing, instant scroll.
- [ ] Axe scan has no serious or critical violations.
- [ ] Works at 360px width and 200% zoom.

---

## 6. Risks and mitigations

| Risk                                                                   | Mitigation                                                                                                                      |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Globe canvas captures vertical swipes on mobile and blocks page scroll | Limit globe height on mobile (about 42svh), keep the list outside the canvas, provide "List only" toggle, test on a real phone. |
| WebGL missing or slow on low-end phones                                | Feature-detect, lazy-load the globe chunk, cap pixel ratio, fall back to list-only automatically.                               |
| Pins on the far side of the globe are clickable or visible             | Use the library's visibility modifier so back-facing pins are hidden.                                                           |
| Two venues very close together overlap                                 | Data rule: one venue per physical campus. Revisit if real data needs clustering.                                                |
| Bundle size from three.js                                              | Dynamic import, only when the globe view is active and supported.                                                               |
| Real data differs from the mock shape                                  | Keep a single adapter boundary (`selectors.ts`) so only the loader changes.                                                     |

---

## 7. Open questions for the ticket owner

1. Where will real event records come from (spreadsheet, CMS, hardcoded file)?
2. What roles can a host have?
3. Which URL is the canonical "source link" for an event?
4. Should past events from the same campus stay on the globe indefinitely?
5. Route name and navigation placement for the page.
6. How are previews deployed for review (platform and branch convention)?
