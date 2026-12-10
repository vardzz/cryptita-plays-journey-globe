# AGENTS.md

Instructions for AI coding agents (Antigravity, Claude Code, or similar) working on **WD3: the university and community journey globe** in the Cryptita Plays site.

Read these first, in order: `/docs/plan.md` (scope and acceptance), `/docs/implementation.md` (how to build it), `/docs/design.md` (how it should look). If this file and those disagree, ask the human instead of guessing.

---

## 1. Project in one paragraph

Build an interactive 3D globe plus a synchronized text list showing Cryptita Plays events grouped by university or community. Past and upcoming events must be distinguishable, and each event shows host role, date, location, and a source link. The list must work without the globe. The feature must have a reduced-motion experience and full keyboard access. This is a **prototype with mock data**: real event records are not available yet.

---

## 2. Repo facts (fill in during Phase 0, then keep current)

Do this before writing feature code. Inspect the repo and replace each `TODO`.

- Framework and version: React 19.3.1 + TypeScript 5.8.3 + Vite 7.3.8 + Tailwind CSS 4.3.5 (`@tailwindcss/vite`)
- Router and how pages are registered: `react-router-dom` 7.18.7 (`BrowserRouter` + `<Routes>` / `<Route>` in `src/App.tsx`)
- Package manager (lockfile): `npm` (`package-lock.json`)
- Dev command: `npm run dev`
- Build command: `npm run build`
- Typecheck command: `npm run typecheck`
- Lint command: `npm run lint`
- Unit test command: `npm test` (Vitest 5.1.2)
- E2E test command: `npm run test:e2e` (Playwright + `@axe-core/playwright`)
- Where fonts are loaded (Poppins): `index.html` (Google Fonts `<link>` for `Poppins`)
- Global stylesheet path: `src/index.css`
- Deploy and preview process: Local preview via `npm run preview` (hosted preview TBD)

Do not assume Next.js. Do not assume commands. Read `package.json` and the config files.

---

## 3. Where code goes

All new code lives in `src/features/journey/` (see the tree in `implementation.md`, section 2) plus `e2e/journey.spec.ts` and one route registration.

- Only `GlobeCanvas.tsx` may import `react-globe.gl` or `three`.
- Selectors and state are plain TypeScript and must be testable without WebGL.
- Styles go in `src/features/journey/journey.css` with classes prefixed `journey-`.

---

## 4. Hard rules

### Data

- All mock events carry `isMock: true`. Never invent real-sounding claims about Cryptita Plays hosting a specific real event. Use `https://example.com/...` for source links.
- Online events have `venueId: null` and **no coordinates, ever**. They produce no pin.
- One pin per venue, not per event.
- A bad record must be skipped with a dev-only console warning, never crash the page.

### Accessibility (non-negotiable)

- The list is the keyboard path. Every event is a native `<button>` with `aria-expanded` and `aria-controls`. Enter and Space work with no custom key handlers.
- Past vs upcoming must use **text + shape + order**, never color alone.
- Respect `prefers-reduced-motion` and the manual "Pause motion" toggle: no auto-rotate, instant camera jumps, no pulsing, instant scrolling.
- Visible focus indicator on every interactive element, on light and dark surfaces.
- Touch targets at least 44x44px.
- No keyboard traps. Escape collapses expanded details and returns focus to their button.
- Announce selection changes through the polite live region.
- Never use `tabindex` greater than 0.

### Performance and robustness

- Lazy-load the globe. The list must render without the globe module.
- Feature-detect WebGL. On failure, show the list with a friendly note.
- Wrap the globe in an error boundary that falls back to list-only.
- No third-party runtime assets except approved map tiles (OpenStreetMap / CARTO) for the zoomed-in 2D street map view.
- Cap device pixel ratio at 2. Pause rendering when offscreen or when the tab is hidden. Dispose of the globe on unmount.

### Styling

- Use the site's CSS variables from `index.css` (`--violet`, `--ink`, `--paper`, `--paper-bright`, `--lilac`, `--lilac-deep`, `--muted`, `--line`, `--radius`, `--ease-out`). Do not hard-code brand hex values. The one allowed literal is the light violet text color `#d1a1f4` already used on dark sections.
- Do **not** edit existing selectors in `index.css`. Add new rules only in `journey.css`.
- Follow `design.md` for sizes, states, and copy.
- Match existing conventions: Poppins, negative letter-spacing on headings, 10px uppercase labels, pill buttons.

### Scope

- Do not touch other pages, the header, the footer, or shared components except to register the route and (if needed) add one nav link. Ask first.
- Do not add real data, a backend, a CMS integration, or analytics.
- Do not add features not in `plan.md`. Put ideas in a "Follow-ups" note instead.

---

## 5. Dependencies

Pre-approved for this feature: `react-globe.gl`, `three` (version required by the globe library), `world-atlas`, `topojson-client`, `@types/topojson-client`, `leaflet`, `@types/leaflet`, `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `@playwright/test`, `@axe-core/playwright`.

Anything else needs a human's approval. Before adding a package, check that it is maintained and compatible with the installed React and three versions. Record installed versions in the PR description.

Verify library prop names against the **installed** version's types or docs. Do not rely on memory for the globe API.

---

## 6. Terminal commands

**Run without asking** (safe for this repo):

- Reading and searching: `ls`, `cat`, `grep`, `rg`, `find`, `git status`, `git diff`, `git log`
- Project scripts: dev server, build, typecheck, lint, unit tests, e2e tests
- Installing the pre-approved dependencies above
- Creating and editing files inside `src/features/journey/`, `e2e/`, and the route registration

**Ask first:**

- Installing any other dependency
- Editing config files (`vite.config`, `tsconfig`, CI, deploy settings)
- Deleting files outside `src/features/journey/`
- `git push`, force operations, rebases, branch deletion
- Anything that touches environment variables, secrets, or production deploys

**Never:** commit secrets, run destructive commands (`rm -rf` outside the feature folder, `git reset --hard` on shared work), or disable lint/type/test checks to make something pass.

---

## 7. Workflow

1. Phase 0: inspect the repo and fill in section 2.
2. Work in the build order from `implementation.md`, section 12. Finish and verify each step before starting the next.
3. After each step run typecheck, lint, and the relevant tests.
4. Commit in small, working increments with clear messages, for example `feat(journey): add event selectors and mock data`.
5. When a decision is not covered by the docs, choose the simplest option that satisfies the accessibility rules, note it in the PR description under "Assumptions," and keep going. If it changes scope, stop and ask.

---

## 8. Definition of done

- Every box in `plan.md`, section 5 passes, including reviewer checks A and B.
- Typecheck, lint, unit tests, and e2e tests pass.
- No console errors or warnings on load, when selecting every event, or when toggling views.
- Other pages (`/`, `/partners`, `/stories`) look unchanged.
- Works at 360px width, at 200% zoom, with reduced motion on, with `?globe=off`, and with WebGL disabled.
- A preview URL is deployed and works on a phone.
- The PR description contains: what was built, assumptions, installed versions, open questions from `plan.md` section 7, and the reviewer script.

---

## 9. Reviewer script (paste into the PR description)

1. Open the preview. Find the pin over Los Baños with a "3" badge.
2. Click it. The list scrolls to the UPLB group, highlights its events, and expands one. Note its host role, date, location, and source link.
3. Click a different UPLB event in the list. The globe rotates to the same pin.
4. Find the "Cryptita Online" group in the list. Each event says "No map pin." Confirm the globe has no pin for it.
5. Switch to "List only" and reload with `?globe=off`. Everything is still reachable.
6. Turn on reduced motion (OS setting or "Pause motion"). The globe is static and selection jumps instantly.
7. Using only the keyboard, Tab to an event, press Enter to expand it, and follow the source link.
