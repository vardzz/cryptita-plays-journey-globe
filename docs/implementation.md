# WD3 Implementation: Journey Globe

Technical spec for the prototype. Read `plan.md` for scope and `design.md` for visuals. Repo-specific commands and paths live in `AGENTS.md`.

> Stack note: this assumes React + TypeScript + Tailwind v4 (inferred from the site's `index.css`). Phase 0 in `plan.md` confirms it. If the framework differs (for example Next.js), keep the same folder structure and make the globe a client-only component.

---

## 1. Dependencies

| Package                                                                          | Why                                                                                                |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `react-globe.gl`                                                                 | Globe renderer (wraps three-globe). Supports HTML element pins, hex land polygons, camera control. |
| `three`                                                                          | Peer dependency of the globe. Use the version `react-globe.gl` expects.                            |
| `world-atlas` + `topojson-client`                                                | Country shapes as local data for dotted land, so no external texture image is required.            |
| `@types/topojson-client` (dev)                                                   | Types.                                                                                             |
| `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom` (dev) | Unit and component tests.                                                                          |
| `@playwright/test`, `@axe-core/playwright` (dev)                                 | End-to-end and accessibility tests.                                                                |

Do not load textures or data from third-party CDNs at runtime. Everything ships with the app.

---

## 2. Folder structure

```
src/features/journey/
  types.ts                  Data types
  data/
    mock-journey.ts         Mock groups, venues, events (isMock: true)
  selectors.ts              Pure functions: status, grouping, pins, sorting
  state/
    JourneyProvider.tsx     Selection, filter, view mode (reducer + context)
  hooks/
    useReducedMotion.ts     OS preference + manual pause
    useWebGLSupport.ts      Feature detection
    useHashSelection.ts     #event=<id> deep linking
  components/
    JourneyPage.tsx         Page shell and layout
    JourneyGlobe.tsx        Lazy wrapper, fallback, legend, skip link
    GlobeCanvas.tsx         The only file that imports react-globe.gl
    EventList.tsx           Sections by group
    GroupSection.tsx        Group header and its events
    EventItem.tsx           Button, status badge, expandable details
    StatusBadge.tsx         Upcoming / Past (icon + text)
    ViewToggle.tsx          Globe + list / List only
    StatusFilter.tsx        All / Upcoming / Past
    MotionToggle.tsx        Pause / resume globe motion
    LiveRegion.tsx          Polite announcements
  journey.css               Scoped styles, journey-* classes
  __tests__/                Unit and component tests
e2e/
  journey.spec.ts           Playwright scenarios
```

Rules: only `GlobeCanvas.tsx` imports the globe library. Everything else is plain React and testable without WebGL.

---

## 3. Data model

```ts
// types.ts
export type GroupKind = "university" | "community" | "online";
export type HostRole =
  | "Speaker"
  | "Organizer"
  | "Facilitator"
  | "Mentor"
  | "Partner";
export type EventFormat = "in-person" | "online";
export type EventStatus = "upcoming" | "past";

export interface JourneyGroup {
  id: string;
  name: string; // "University of the Philippines Los Baños"
  shortName?: string; // "UPLB"
  kind: GroupKind;
}

export interface JourneyVenue {
  id: string;
  name: string; // "UPLB Main Campus"
  city: string;
  country: string;
  lat: number; // required, finite, -90..90
  lng: number; // required, finite, -180..180
}

export interface JourneyEvent {
  id: string;
  title: string;
  groupId: string;
  format: EventFormat;
  venueId: string | null; // null if and only if format === 'online'
  date: string; // 'YYYY-MM-DD' (Asia/Manila calendar date)
  endDate?: string; // multi-day events
  hostRole: HostRole;
  locationLabel: string; // human text: "Los Baños, Laguna, Philippines" or "Online (Zoom)"
  sourceUrl: string; // https only
  summary?: string;
  isMock?: true;
}
```

### Validation (run in dev and in unit tests)

- `format === 'online'` implies `venueId === null`. No coordinates anywhere on that event.
- `format === 'in-person'` implies `venueId` exists and the venue has finite `lat`/`lng` within range.
- Unique `id` values; every `groupId` and `venueId` resolves.
- `sourceUrl` starts with `https://`.
- If validation fails in production, **skip the bad event and keep rendering the rest**. Never throw because of a missing coordinate.

### Derived status

```ts
// today is Asia/Manila calendar date, overridable with ?today=YYYY-MM-DD
export function getStatus(event: JourneyEvent, today: string): EventStatus {
  const last = event.endDate ?? event.date;
  return last >= today ? "upcoming" : "past"; // ISO date strings compare lexically
}
```

An event happening today counts as upcoming.

### Selectors (`selectors.ts`, all pure)

- `groupEvents(events, groups, filter, today)` returns groups in display order, each with its events sorted: upcoming ascending by date, then past descending. Groups with at least one upcoming event come first, alphabetical within; `online` kind always last.
- `buildPins(events, venues, filter, today)` returns one pin per venue that has at least one visible event: `{ venueId, lat, lng, count, hasUpcoming, eventIds }`. Online events never produce a pin.
- `pinStatus(pin)` is `upcoming` if any event at the venue is upcoming, otherwise `past`.
- `defaultEventForVenue(venueId)` is the next upcoming event at that venue, otherwise the most recent past one.

---

## 4. Mock dataset (must cover every test case)

All events fictional. Dates are relative to the app's reference date of 2026-12-10.

| Group (kind)                                  | Venue                                               | Events                                                                                                                                              | Purpose                                         |
| --------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| UPLB (university)                             | UPLB Main Campus, Los Baños, PH (14.1653, 121.2411) | 3: Workshop recap (Speaker, 2026-09-18, past), Orientation talk (Organizer, 2026-11-05, past), Hands-on session (Facilitator, 2027-01-22, upcoming) | **Multiple events at one campus**, mixed status |
| De La Salle University (university)           | DLSU Manila (14.5648, 120.9932)                     | 1: Panel (Speaker, 2026-10-14, past)                                                                                                                | Past-only pin                                   |
| National University of Singapore (university) | NUS Kent Ridge (1.2966, 103.7764)                   | 1: Partner symposium (Partner, 2027-02-12, upcoming)                                                                                                | Upcoming-only pin, international spread         |
| Cebu Web3 Learners (community)                | Cebu IT Park, Cebu City (10.3270, 123.9060)         | 1: Community meetup (Mentor, 2026-08-29, past)                                                                                                      | **Community** (not a university)                |
| Cryptita Online (online)                      | none                                                | 2: Webinar (Speaker, 2026-12-18, upcoming), Study circle (Facilitator, 2026-10-02, past)                                                            | **Online, no coordinates**, both statuses       |

Each event has a fake `https://example.com/...` source URL. The page footer shows: "Sample data for design review. Not real event records."

---

## 5. State and synchronization

One reducer in `JourneyProvider`:

```ts
interface JourneyState {
  selectedEventId: string | null;
  selectionSource: "globe" | "list" | "hash" | null;
  filter: "all" | "upcoming" | "past";
  view: "split" | "list";
  motionPaused: boolean; // manual control; OS preference handled separately
}
```

Actions: `selectEvent(id, source)`, `selectVenue(venueId, source)` (resolves to `defaultEventForVenue`), `clearSelection`, `setFilter`, `setView`, `toggleMotion`.

### Sync rules

| Trigger                                | Result                                                                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Click pin                              | `selectVenue`. List scrolls the selected item into view, expands it, highlights every event at that venue. Focus is not moved. |
| Select list item (click, Enter, Space) | `selectEvent`. Globe rotates to that venue (instant when motion is reduced). Online event: globe does nothing, no error.       |
| Select event at a multi-event venue    | Globe pin stays one pin; list shows a "3 events at this campus" note on that group's items.                                    |
| Change filter                          | Pins and list update together. If the selected event is filtered out, clear selection.                                         |
| Switch to List only                    | Globe unmounts and is not downloaded if never opened. Selection is preserved.                                                  |
| Load with `#event=<id>`                | Select that event on first render. Invalid id is ignored silently.                                                             |

Use `selectionSource` so the effect that scrolls the list only runs for `globe` or `hash` selections, and the effect that moves the globe only runs for `list` or `hash`. This prevents feedback loops.

### Announcements

`LiveRegion` (`aria-live="polite"`) announces on selection: "Selected: Hands-on session, UPLB, upcoming, January 22 2027. 3 events at this campus." Online: "Selected: Webinar, online, no map pin."

---

## 6. Globe (`GlobeCanvas.tsx`)

Load it lazily:

```tsx
const GlobeCanvas = lazy(() => import("./GlobeCanvas"));
// render inside <Suspense fallback={<GlobeSkeleton />}> only when
// view === 'split' && webglSupported && !forcedOff
```

Configuration (react-globe.gl props, exact names to verify against the installed version):

- Land: `hexPolygonsData` from `world-atlas` countries, `hexPolygonResolution={3}`, `hexPolygonMargin={0.55}`, `hexPolygonColor` as a muted lilac at low opacity. No raster texture.
- Background: transparent (`backgroundColor="rgba(0,0,0,0)"`), the page provides the ink stage.
- Atmosphere: `showAtmosphere`, violet `atmosphereColor`, modest altitude.
- Pins: **HTML elements** (`htmlElementsData`, `htmlLat`, `htmlLng`, `htmlElement`). Each pin is a DOM `<button>` with the count badge, past/upcoming shape, 44px hit area, and `aria-label` like "UPLB Main Campus, 3 events, next: Jan 22 2027". Pins use `tabIndex={-1}`; the list is the keyboard route. Hide back-facing pins with the library's element visibility modifier.
- Selected highlight: a static outer ring on the selected pin. A pulsing `ringsData` ring is added **only** when motion is allowed.
- Interaction: `controls().enableZoom` limited with `minDistance`/`maxDistance`; `enablePan = false`; damping on; touch rotate and pinch zoom on.
- Auto-rotate: `controls().autoRotate = true`, speed about 0.35, **only when** motion is allowed and the user has not interacted. Stop permanently after the first pointer interaction.
- Fly-to: `globe.pointOfView({ lat, lng, altitude: 1.8 }, motionAllowed ? 900 : 0)`.
- Performance: `rendererConfig={{ antialias: true, powerPreference: 'low-power' }}`, cap DPR at 2, pause rendering when the globe is offscreen (IntersectionObserver) or the tab is hidden, dispose on unmount (`_destructor`).
- Size: pass explicit `width`/`height` from a `ResizeObserver` on the container.
- Error handling: wrap in an error boundary. On any thrown error, switch `view` to `'list'` and show the fallback note.

### Mobile scroll trap mitigation

- On screens under 720px the globe container is about 42svh tall and **sticky** at the top; the list scrolls beneath it, so a swipe that starts on the list always scrolls the page.
- Set `touch-action: none` on the canvas only (rotation), never on the list.
- Always show the "List only" toggle near the globe.
- Selected items get `scroll-margin-top` equal to the sticky globe height plus header so they are not hidden behind it.

---

## 7. Reduced motion

`useReducedMotion()` returns `true` if `matchMedia('(prefers-reduced-motion: reduce)')` matches **or** `motionPaused` is set in state. It listens for changes live.

When true:

- No auto-rotate (set `autoRotate = false` immediately, even if already spinning).
- Fly-to duration is `0`, so the globe jumps.
- No pulsing rings, no hover animations on pins or cards, no `.reveal` fade/translate.
- `scrollIntoView({ behavior: 'auto' })` instead of `'smooth'`.
- The existing `@media (prefers-reduced-motion: reduce)` block in `index.css` already neutralizes CSS transitions; the manual toggle adds a `data-motion="reduced"` attribute on the page root with equivalent rules, since a media query cannot see the manual toggle.

The manual "Pause motion" control satisfies the requirement for people who have not set an OS preference.

---

## 8. Accessibility implementation

**Structure**

- `<main>`, one `<h1>`, groups as `<section aria-labelledby>` with `<h2>`, events in `<ul>/<li>`.
- Skip link at the top of the globe region: "Skip globe, go to event list" (targets the list heading). Also a visually hidden description: "The globe shows the same events as the list. Use the list to browse with a keyboard."
- Globe container: `role="group"` with `aria-label="Interactive globe of events"`. Do not use `role="img"` because it would hide the pin buttons.

**Event item pattern (disclosure)**

```tsx
<li>
  <button
    aria-expanded={open}
    aria-controls={`details-${id}`}
    aria-current={selected ? "true" : undefined}
    onClick={() => select(id, "list")}
  >
    ...title, status badge, date, role...
  </button>
  <div id={`details-${id}`} hidden={!open}>
    ...full details and source link...
  </div>
</li>
```

- Native `<button>` gives Enter and Space for free.
- Source link text: "View source (opens in new tab)", `target="_blank" rel="noopener noreferrer"`.
- Escape inside expanded details collapses it and returns focus to its button.
- Focus ring: reuse the site's `3px solid var(--violet)`; on dark surfaces use the light lilac outline so contrast holds.
- Targets at least 44x44px on touch.
- Status is conveyed by text label, icon shape, and list order. Color is decoration only.

---

## 9. Without the globe

Three independent routes, all end in the same list:

1. **User choice:** `ViewToggle` set to "List only".
2. **Unsupported or failing WebGL:** `useWebGLSupport()` tries `canvas.getContext('webgl2') || getContext('webgl')`. If it fails, render the list with a short, non-alarming note: "The globe isn't available on this device. Browse every event below."
3. **Query override:** `?globe=off` forces list-only (used by tests and for reviewers).

The list never depends on the globe module being loaded.

---

## 10. Styling

- New file `journey.css`, imported by `JourneyPage.tsx`. All classes prefixed `journey-`.
- Use the site's CSS variables (`--violet`, `--ink`, `--paper`, `--lilac`, `--muted`, `--line`, `--radius`, `--ease-out`). Do not hard-code brand colors and do not modify existing selectors in `index.css`.
- Layout and component specs are in `design.md`.

---

## 11. Testing

### Unit (Vitest)

- `getStatus`: past, today, upcoming, multi-day spanning today.
- `groupEvents`: ordering, online last, filter behavior.
- `buildPins`: UPLB produces one pin with `count: 3`; online produces none; filter removes empty pins.
- Data validation rejects: online with a venue, in-person without coordinates, duplicate ids, non-https source.

### Component (Testing Library)

- List renders host role, date, location, source link for every event.
- Enter and Space expand an item; Escape collapses it.
- Selecting an item calls the globe focus handler with the right venue; selecting an online event does not.
- List-only mode renders without importing the globe module.

### End-to-end (Playwright)

1. **Campus event on both views:** click the UPLB pin, expect the UPLB group highlighted and an item expanded; click another UPLB item, expect the pin to have the selected state.
2. **Online event:** find "Cryptita Online", expect the "No map pin" label, expect the pin count on the globe to equal the number of venues (4).
3. **No globe:** run with `?globe=off`, and with WebGL disabled (`--disable-gpu --disable-webgl` flags), expect the list and the fallback note.
4. **Reduced motion:** `page.emulateMedia({ reducedMotion: 'reduce' })`, expect no auto-rotate (camera position unchanged after 2s) and instant fly-to.
5. **Keyboard only:** Tab through filter, list, expand with Enter, activate source link; no focus traps.
6. **Mobile viewport** (390x844): list scrolls under sticky globe; tapped item is not hidden behind the globe.
7. **Axe:** run `@axe-core/playwright` on the default, list-only, and expanded states.

Headless Chromium renders WebGL through software; keep pin assertions on the DOM buttons rather than canvas pixels.

### Manual

- Real phone (iOS Safari and Android Chrome): drag, pinch, scroll the list, tap pins.
- VoiceOver or TalkBack smoke test on the list.
- Grayscale screenshot: past vs upcoming still distinguishable.
- 200% browser zoom and 360px width.

---

## 12. Build order (what to do first)

1. Phase 0 repo inspection, update `AGENTS.md`.
2. `types.ts`, validation, `selectors.ts`, mock data, unit tests green.
3. List-only page, with filter and expandable items, route registered.
4. Provider and hash selection.
5. `GlobeCanvas` with pins, legend, WebGL detection, lazy loading.
6. Two-way sync and live region.
7. Reduced motion and manual pause.
8. Mobile layout and scroll-trap handling.
9. E2E and accessibility tests.
10. Deploy preview, write the reviewer script (checklist from `plan.md`, section 5) in the PR description.

---

## 13. Definition of done

- Every item in `plan.md` section 5 passes.
- `typecheck`, `lint`, unit and e2e tests pass.
- No console errors or warnings on load, on selecting every event, or on switching views.
- No new global CSS side effects on other pages (check `/`, `/partners`, `/stories`).
- Preview URL works on a phone.
