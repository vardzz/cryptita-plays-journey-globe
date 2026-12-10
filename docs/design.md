# WD3 Design: Journey Globe UI

Visual and interaction spec. It extends the existing **Learning Constellation** system in the site's `index.css` (editorial humanism, soft depth, Cryptita Violet as the connective signal). Reuse its variables; do not introduce a second palette.

---

## 1. Design intent

The page should feel like a **night-sky map of where Cryptita Plays has shown up**: a dark, calm globe stage with violet signals, beside a warm, readable editorial list. The globe is the invitation; the list is the reference. Neither is decoration for the other.

Principles:

1. **Two views, one dataset.** Anything on the globe can be found in the list and vice versa.
2. **The list is complete on its own.** Never make a fact globe-only.
3. **Never color alone.** Status uses shape, text, and order as well as color.
4. **Quiet motion.** The globe moves slowly and stops the moment someone touches it.
5. **Phone first.** The mobile layout is the primary design; desktop expands it.

---

## 2. Tokens (from `index.css`)

| Token             | Value                                        | Use here                                                     |
| ----------------- | -------------------------------------------- | ------------------------------------------------------------ |
| `--violet`        | `#971CE6`                                    | Upcoming pins, primary accents, focus ring on light surfaces |
| `--violet-deep`   | `#6c16a7`                                    | Hover/pressed states                                         |
| `--ink`           | `#17131d`                                    | Globe stage background, group header on dark                 |
| `--paper`         | `#f8f5f0`                                    | List background                                              |
| `--paper-bright`  | `#fffdfa`                                    | Event cards                                                  |
| `--lilac`         | `#ede4f7`                                    | Past badge fill, soft surfaces                               |
| `--lilac-deep`    | `#d9c8ed`                                    | Past pin outline, dividers on dark                           |
| `--muted`         | `#6b6473`                                    | Secondary text on light                                      |
| `--line`          | `rgba(23,19,29,.13)`                         | Borders on light                                             |
| `--line-light`    | `rgba(248,245,240,.2)`                       | Borders on dark                                              |
| Light violet text | `#d1a1f4` (already used in `.partners-hero`) | Violet text on dark surfaces                                 |
| `--radius`        | `1rem`                                       | Cards                                                        |
| `--ease-out`      | `cubic-bezier(0.23, 1, 0.32, 1)`             | All transitions                                              |

**Contrast notes (approximate, verify with a checker before shipping):**

- `--violet` on `--ink` is about 3.2:1. Fine for pins and large graphics (3:1), **not** for small text. Use `#d1a1f4` (about 8.9:1) for text on the dark stage.
- `--violet` on `--paper` is about 5.4:1, fine for text.
- `--muted` on `--paper` is about 5.3:1, fine.

**Typography:** Poppins (already the site font). Reuse the existing patterns: 10px uppercase labels with `.12em` tracking (`.chapter-label` style), headings with tight negative tracking (`-.06em` to `-.075em`), body 15px / 1.6.

---

## 3. Page structure

```
[ Site header (existing, solid variant) ]

[ Intro band, ink background ]
  chapter-label:  ● LEARNING JOURNEY
  h1:             Where Cryptita Plays has been, and where it's going next
  p:              A globe and a list of the universities and communities we've
                  learned with. Pick a pin or pick an event.
  controls row:   [ Status: All | Upcoming | Past ]   [ View: Globe + list | List only ]   [ Pause motion ]

[ Main: split layout ]
  Globe stage (ink)          |  Event list (paper)
  legend + skip link         |  grouped sections

[ Footer note: "Sample data for design review. Not real event records." ]
[ Site footer (existing) ]
```

The intro band follows the site's dark-section pattern (see `.partners-hero`): ink background, `chapter-label` in light violet, h1 with the last phrase wrapped in `<em>` colored violet (consistent with other headings).

---

## 4. Layouts

### Mobile (default, under 720px)

```
┌──────────────────────────┐
│ header                   │
├──────────────────────────┤
│ ● LEARNING JOURNEY       │
│ Where Cryptita Plays...  │
│ [All|Upcoming|Past]      │
│ [Globe+list|List only]   │
├──────────────────────────┤  ← sticky below header
│                          │
│        ( globe )         │   about 42svh
│                          │
│ ● Upcoming  ○ Past  ③ n  │   legend, over the globe
│ [Pause motion]           │
├──────────────────────────┤
│ UPLB · University        │  group header
│  ▸ Hands-on session      │
│  ▸ Orientation talk      │
│  ▸ Workshop recap        │
│ DLSU · University        │
│  ...                     │
│ Cryptita Online · Online │
│  ▸ Webinar  (No map pin) │
└──────────────────────────┘
```

- Globe is **sticky** under the header so a pin tap and the matching list item are visible together.
- List scrolls beneath it. Selected items have `scroll-margin-top` to clear the sticky globe.
- Filter and view controls are horizontally scrollable chips if they overflow; each at least 44px tall.
- "List only" collapses the globe region entirely and reclaims the space.

### Tablet (720 to 1024px)

Same stacked order. Globe height about 50svh, not sticky if the viewport is shorter than 700px.

### Desktop (1024px and up)

```
┌───────────────────────────────┬──────────────────────┐
│                               │ UPLB · University    │
│                               │  ▸ Hands-on session  │
│          ( globe )            │  ▸ Orientation talk  │
│        sticky, full height    │  ▸ Workshop recap    │
│                               │ DLSU · University    │
│  ● Upcoming ○ Past ③ events   │  ...                 │
└───────────────────────────────┴──────────────────────┘
        about 58%                      about 42%, scrolls
```

Grid `minmax(0, 1.4fr) minmax(360px, 1fr)`, gap 32px, container max 1240px (matches `.container`). Globe is `position: sticky; top: 108px; height: calc(100svh - 140px)`. The list scrolls with the page.

---

## 5. Globe stage

- **Surface:** `--ink` with a faint radial violet glow behind the sphere (echoing `.hero-section::before`: `radial-gradient(circle at 65% 35%, rgba(151,28,230,.2), transparent 30%)`).
- **Land:** dotted hex land in lilac at about 35% opacity, ocean is the dark stage. No satellite texture; it keeps the look minimal and the bundle light.
- **Atmosphere:** thin violet halo, low intensity.
- **Radius:** the stage has `border-radius: 24px` on desktop and mobile, with a 1px `--line-light` border, like `.partners-hero__photo`.
- **Legend:** bottom-left on the stage, text in `#f8f5f0`, 10px uppercase label style.
- **Controls on stage:** "Pause motion" at bottom-right, pill button in the site's outline style (`.button-outline`).

---

## 6. Pins

One pin per venue. Pins are DOM buttons placed on the globe, so they can carry text, shape, and a count.

| State                                                | Shape                                                        | Fill                                   | Outline                      | Extra                                        |
| ---------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------- | ---------------------------- | -------------------------------------------- |
| **Upcoming** (venue has at least one upcoming event) | Filled circle, 16px                                          | `--violet`                             | 2px `--paper`                | Soft violet glow (static)                    |
| **Past** (all events at venue are past)              | Hollow ring, 16px                                            | transparent                            | 2px `--lilac-deep`           | Inner dot omitted                            |
| **Multiple events**                                  | Same as above plus a count badge at top-right                | Badge: paper fill, ink text, 11px bold | none                         | Badge only when count is 2 or more           |
| **Selected**                                         | Pin scales to 22px, adds a second outer ring (2px `--paper`) | unchanged                              | unchanged                    | Static ring; pulse only if motion is allowed |
| **Hover / focus**                                    | Slight scale 1.15                                            | unchanged                              | focus: 3px `#d1a1f4` outline | Respect reduced motion                       |

Rules:

- Hit area is a transparent 44x44px button around the visible 16px shape.
- Back-facing pins are hidden.
- Pin label tooltip (desktop hover only): venue name and "3 events, next Jan 22". Tooltips are a convenience; the same info is in the list.
- A venue with both past and upcoming events shows as **upcoming** (filled). The list tells the full story.

**Legend (always visible):**
`●  Upcoming    ○  Past    ③  Events at one campus`
The symbols match the pins exactly, and each has text.

---

## 7. Event list

### Group section

```
UPLB                                  ← 10px uppercase label: UNIVERSITY
University of the Philippines Los Baños   ← h2, 22px, -.045em tracking
UPLB Main Campus · Los Baños, Philippines
2 upcoming · 1 past · 3 events at this campus
```

- Divider: 1px `--line` above each group, matching the site's editorial rows.
- Kind label colors: University and Community use `--violet`; Online uses `--muted` with a small globe-off icon.
- Online group header adds the line: "These events happen online and have no pin on the globe."

### Event item (collapsed)

```
┌────────────────────────────────────────────────┐
│ ● UPCOMING                       Jan 22, 2027   │
│ Hands-on session                                │
│ Facilitator · Los Baños, Laguna, Philippines    │
│                                         Details ▾│
└────────────────────────────────────────────────┘
```

- Whole row is one button (`aria-expanded`).
- Top line: status badge (left), date (right).
- Title: 17px, weight 600, `-.03em`.
- Meta line: host role, then location, in `--muted`, 12px.
- Chevron rotates 180 degrees when open (same pattern as `.faq-item button svg`).
- Surface: `--paper-bright`, 1px `--line` border, radius 14px, padding 16px 18px.

### Event item (expanded)

Reveals below the row, same card:

- **Summary** (if present), 13px muted.
- **Details list** as a definition list:
  - Host role: Facilitator
  - Date: Friday, January 22, 2027
  - Location: UPLB Main Campus, Los Baños, Philippines (or "Online (Zoom). No map pin.")
  - Source: **View source** link (opens in new tab) with an external-link icon
- If the venue has other events: "2 other events at this campus" with small text buttons that select them.
- Online event: a bordered note "This event is online, so it has no pin on the globe."

### Status badge

| Status   | Look                                                                                           |
| -------- | ---------------------------------------------------------------------------------------------- |
| Upcoming | Filled dot (violet) + text "UPCOMING", text color `--violet-deep`, fill `--lilac`, no border   |
| Past     | Hollow ring (muted) + text "PAST", text color `--muted`, transparent fill, 1px `--line` border |

Pill shape, 10px uppercase, `.12em` tracking, 6px 10px padding. The icon shapes match the pin shapes.

### Item states

| State                            | Treatment                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------- |
| Default                          | `--paper-bright`, `--line` border                                               |
| Hover                            | Border `rgba(151,28,230,.35)`, `translateY(-2px)` (skipped when motion reduced) |
| Focus-visible                    | `3px solid var(--violet)`, offset 4px (existing site rule)                      |
| Selected                         | 2px violet left border, `--lilac` tint at about 40%                             |
| Related (same venue as selected) | 2px lilac-deep left border, no tint                                             |
| Expanded                         | Selected styling plus visible details                                           |

---

## 8. Controls

**Status filter** and **view toggle** are segmented controls built from real buttons (`aria-pressed`) or a radio group, styled like `.partner-filters button`: pill, 11px weight 600, active state ink fill with paper text. On the dark intro band, invert: transparent with `--line-light` border, active state paper fill with ink text.

**Pause motion**: toggle button with `aria-pressed`, label changes to "Resume motion". Appears on the globe stage (and is the only motion control).

All controls: min 44px height, visible label (no icon-only).

---

## 9. Motion spec

| Element                                      | Normal                                                           | Reduced (OS preference or paused)                                                                             |
| -------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Globe idle                                   | Auto-rotate about 0.35, stops forever after first touch or click | Static                                                                                                        |
| Select from list                             | Camera flies to venue in about 900ms with `--ease-out` feel      | Instant jump                                                                                                  |
| Selected pin                                 | Slow pulsing ring (2.4s loop)                                    | Static ring                                                                                                   |
| List scroll to item                          | Smooth                                                           | Instant                                                                                                       |
| Card hover lift, chevron rotate, page reveal | 200 to 800ms eased                                               | Disabled or near-zero (existing `@media (prefers-reduced-motion: reduce)` rules plus `data-motion="reduced"`) |

No parallax, no autoplaying loops other than the globe rotation, nothing that flashes.

---

## 10. States and edge cases

| Case                        | Design                                                                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Venue with 3 events         | One pin with "3" badge. Selecting it highlights all 3 list items; the default event is expanded.                                  |
| Online event                | No pin. List item shows a "No map pin" tag next to the status badge. Selecting it only expands details.                           |
| Globe loading               | Dark stage with a soft violet circle placeholder and text "Loading globe…" (not an infinite spinner).                             |
| Globe unavailable           | Stage is replaced by a bordered note: "The globe isn't available on this device. Browse every event below." List goes full width. |
| List only                   | Globe region removed; list centered at max-width 760px.                                                                           |
| Filter returns nothing      | Empty state card: "No upcoming events yet." with a "Show all events" button.                                                      |
| Selected event filtered out | Selection clears quietly; live region says "Selection cleared."                                                                   |
| Long titles                 | Wrap up to 3 lines, never truncate silently.                                                                                      |
| Very small screens (360px)  | Controls wrap; globe 38svh; no horizontal scroll anywhere.                                                                        |

---

## 11. Content style

- Plain, warm, specific. Sentence case for UI text, uppercase only for the tiny labels.
- Dates: "Jan 22, 2027" in cards, "Friday, January 22, 2027" in details.
- Source link text: "View source". Never "click here".
- Sample data note is required: "Sample data for design review. Not real event records."

---

## 12. Accessibility checklist for the design

- [ ] Past vs upcoming distinguishable in grayscale (shape + text).
- [ ] All text meets 4.5:1 on its surface; graphics meet 3:1.
- [ ] Focus ring visible on both light and dark surfaces.
- [ ] Touch targets at least 44x44px.
- [ ] Layout holds at 200% zoom and 360px width.
- [ ] Reading order matches visual order: intro, controls, globe (skippable), list.
- [ ] Nothing depends on hover.
