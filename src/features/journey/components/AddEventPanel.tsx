import { CalendarIcon } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Calendar } from "@/components/ui/calendar";
import {
  geocodePlaceName,
  isShortGoogleMapsUrl,
  parseGoogleMapsLocation,
  type Coordinates,
} from "../locationParser";
import { useJourney } from "../state/journey-context";
import type { EventFormat, GroupKind } from "../types";

interface AddEventPanelProps {
  onClose: () => void;
}

function parseIsoDateLocal(iso: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return undefined;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function formatIsoDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(iso: string): string {
  const parsed = parseIsoDateLocal(iso);
  if (!parsed) return iso;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function AddEventPanel({ onClose }: AddEventPanelProps) {
  const {
    today,
    groups,
    venues,
    view,
    pickingLocation,
    pickedCoords,
    startPickingLocation,
    stopPickingLocation,
    setPickedCoords,
    addEvent,
  } = useJourney();

  const titleInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [format, setFormat] = useState<EventFormat>("in-person");
  const [groupName, setGroupName] = useState("");
  const [groupKind, setGroupKind] = useState<GroupKind>("university");
  const [locationLabel, setLocationLabel] = useState("");
  const [mapsLink, setMapsLink] = useState("");
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [shortLinkHint, setShortLinkHint] = useState(false);
  const [locating, setLocating] = useState(false);
  const [date, setDate] = useState(today);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [hostRole, setHostRole] = useState<string>("Speaker");
  const [sourceUrl, setSourceUrl] = useState("https://example.com/events/new");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState<string | null>(null);
  const dateFieldRef = useRef<HTMLDivElement>(null);
  const dateButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!calendarOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        dateFieldRef.current &&
        !dateFieldRef.current.contains(e.target as Node)
      ) {
        setCalendarOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [calendarOpen]);

  useEffect(() => {
    if (pickedCoords) {
      setFormat("in-person");
      setCoords(pickedCoords);
      setShortLinkHint(false);
      setError(null);
    }
  }, [pickedCoords]);

  const matchedGroup = groups.find((g) => {
    const query = groupName.trim().toLowerCase();
    if (!query) return false;
    return (
      g.name.toLowerCase() === query ||
      g.shortName?.toLowerCase() === query
    );
  });

  function handleFormatChange(nextFormat: EventFormat) {
    setFormat(nextFormat);
    setError(null);
    if (nextFormat === "online") {
      stopPickingLocation();
      setPickedCoords(null);
      setCoords(null);
      setShortLinkHint(false);
      if (!locationLabel.trim()) setLocationLabel("Online (Zoom)");
      if (!groupName.trim()) setGroupName("Cryptita Online");
    } else if (locationLabel === "Online (Zoom)") {
      setLocationLabel("");
    }
  }

  function handleMapsLinkChange(value: string) {
    setMapsLink(value);
    setError(null);

    if (isShortGoogleMapsUrl(value)) {
      setShortLinkHint(true);
      return;
    }

    setShortLinkHint(false);
    const parsed = parseGoogleMapsLocation(value);
    if (parsed) {
      setCoords(parsed);
    }
  }

  async function handleFindFromLocation() {
    const query = locationLabel.trim();
    if (!query) {
      setError("Type a location or campus name first.");
      return;
    }

    // Check existing venues first for instant offline match
    const localMatch = venues.find(
      (v) =>
        query.toLowerCase().includes(v.name.toLowerCase()) ||
        query.toLowerCase().includes(v.city.toLowerCase()),
    );
    if (localMatch) {
      setCoords({ lat: localMatch.lat, lng: localMatch.lng });
      setError(null);
      return;
    }

    setLocating(true);
    setError(null);
    const result = await geocodePlaceName(query);
    setLocating(false);

    if (result) {
      setCoords({ lat: result.lat, lng: result.lng });
      setShortLinkHint(false);
    } else {
      setError(
        "Could not find that place automatically. Try pasting the full google.com/maps/... link or click Pick on map.",
      );
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (calendarOpen) {
        setCalendarOpen(false);
        dateButtonRef.current?.focus();
        return;
      }
      stopPickingLocation();
      onClose();
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Please enter an event name.");
      return;
    }

    if (!groupName.trim()) {
      setError("Please enter a university or community name.");
      return;
    }

    const resolvedLocation =
      locationLabel.trim() || (format === "online" ? "Online (Zoom)" : "");
    if (!resolvedLocation) {
      setError("Please enter the event location.");
      return;
    }

    if (!hostRole.trim()) {
      setError("Please enter the host's role.");
      return;
    }

    if (!sourceUrl.trim().startsWith("https://")) {
      setError("Source link must start with https://");
      return;
    }

    let resolvedCoords = coords;
    if (format === "in-person" && !resolvedCoords) {
      const fromLink = parseGoogleMapsLocation(mapsLink);
      if (fromLink) {
        resolvedCoords = fromLink;
      } else {
        setLocating(true);
        const geocoded = await geocodePlaceName(resolvedLocation);
        setLocating(false);
        if (geocoded) {
          resolvedCoords = { lat: geocoded.lat, lng: geocoded.lng };
        }
      }

      if (!resolvedCoords) {
        setError(
          "Could not pin that location yet. Paste a full google.com/maps/... URL or click Pick on map.",
        );
        return;
      }
    }

    const created = addEvent({
      title,
      format,
      groupId: matchedGroup ? matchedGroup.id : "__new__",
      newGroupName: matchedGroup ? undefined : groupName,
      newGroupKind: format === "online" ? "online" : groupKind,
      venueId: format === "online" ? null : "__new__",
      newVenueName: resolvedLocation,
      lat: format === "online" ? undefined : resolvedCoords?.lat,
      lng: format === "online" ? undefined : resolvedCoords?.lng,
      date,
      hostRole: hostRole.trim(),
      locationLabel: resolvedLocation,
      sourceUrl,
      summary,
    });

    if (!created) {
      setError("Could not add event. Please check all fields.");
      return;
    }

    onClose();
  }

  return (
    <section
      className="journey-add-panel"
      aria-label="Add new event"
      onKeyDown={handleKeyDown}
    >
      <div className="journey-add-panel__head">
        <h2 className="journey-add-panel__title">Add event</h2>
        <button
          type="button"
          className="journey-add-panel__close"
          onClick={() => {
            stopPickingLocation();
            onClose();
          }}
        >
          Cancel
        </button>
      </div>

      {error && (
        <p className="journey-add-panel__error" role="alert">
          {error}
        </p>
      )}

      <form className="journey-add-form" onSubmit={handleSubmit} noValidate>
        <div className="journey-field">
          <label htmlFor="journey-add-title">Event name</label>
          <input
            ref={titleInputRef}
            id="journey-add-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter the name of the event"
            required
          />
        </div>

        <div className="journey-field">
          <span className="journey-field__label">Format</span>
          <div className="journey-segmented">
            <button
              type="button"
              className="journey-segmented__btn"
              aria-pressed={format === "in-person"}
              onClick={() => handleFormatChange("in-person")}
            >
              In-person
            </button>
            <button
              type="button"
              className="journey-segmented__btn"
              aria-pressed={format === "online"}
              onClick={() => handleFormatChange("online")}
            >
              Online
            </button>
          </div>
        </div>

        <div className="journey-field">
          <label htmlFor="journey-add-group">University or community</label>
          <input
            id="journey-add-group"
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Enter the host university or community name"
            required
          />
        </div>

        {format === "in-person" && !matchedGroup && (
          <div className="journey-field">
            <span className="journey-field__label">Group type</span>
            <div className="journey-segmented">
              <button
                type="button"
                className="journey-segmented__btn"
                aria-pressed={groupKind === "university"}
                onClick={() => setGroupKind("university")}
              >
                University
              </button>
              <button
                type="button"
                className="journey-segmented__btn"
                aria-pressed={groupKind === "community"}
                onClick={() => setGroupKind("community")}
              >
                Community
              </button>
            </div>
          </div>
        )}

        <div className="journey-field">
          <label htmlFor="journey-add-location">Location</label>
          <input
            id="journey-add-location"
            type="text"
            value={locationLabel}
            onChange={(e) => setLocationLabel(e.target.value)}
            placeholder={
              format === "online"
                ? "Enter the online platform or meeting channel"
                : "Enter the venue, city, and country"
            }
            required
          />
        </div>

        {format === "in-person" && (
          <div className="journey-coords-block">
            <div className="journey-field">
              <label htmlFor="journey-add-maps-link">
                Google Maps link (optional)
              </label>
              <input
                id="journey-add-maps-link"
                type="url"
                value={mapsLink}
                onChange={(e) => handleMapsLinkChange(e.target.value)}
                placeholder="Paste the full Google Maps link for this venue"
              />
            </div>

            {shortLinkHint && (
              <p className="journey-add-panel__hint" role="note">
                Short <code>maps.app.goo.gl</code> links cannot be expanded in
                the browser. Paste the full <code>google.com/maps/...</code> URL
                from your address bar, or use the buttons below.
              </p>
            )}

            <div className="journey-pin-actions">
              <button
                type="button"
                className="journey-pick-btn"
                disabled={locating}
                onClick={handleFindFromLocation}
              >
                {locating ? "Locating…" : "Find from location"}
              </button>

              {view === "split" && (
                <button
                  type="button"
                  className="journey-pick-btn"
                  aria-pressed={pickingLocation}
                  onClick={() =>
                    pickingLocation
                      ? stopPickingLocation()
                      : startPickingLocation()
                  }
                >
                  {pickingLocation ? "Click on map… (Cancel)" : "Pick on map"}
                </button>
              )}
            </div>

            {coords && (
              <p className="journey-pin-ready" role="status">
                Pinned at {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </p>
            )}
          </div>
        )}

        <div className="journey-field-row">
          <div className="journey-field journey-field--date" ref={dateFieldRef}>
            <label htmlFor="journey-add-date">Date</label>
            <button
              ref={dateButtonRef}
              id="journey-add-date"
              type="button"
              className="journey-date-trigger"
              aria-expanded={calendarOpen}
              aria-haspopup="dialog"
              onClick={() => setCalendarOpen((open) => !open)}
            >
              <span>{formatDisplayDate(date)}</span>
              <CalendarIcon className="journey-date-trigger__icon" aria-hidden="true" />
            </button>
            {calendarOpen && (
              <div
                className="journey-calendar-popover"
                role="dialog"
                aria-label="Choose event date"
              >
                <Calendar
                  mode="single"
                  selected={parseIsoDateLocal(date)}
                  defaultMonth={parseIsoDateLocal(date)}
                  captionLayout="dropdown"
                  onSelect={(selected) => {
                    if (!selected) return;
                    setDate(formatIsoDateLocal(selected));
                    setCalendarOpen(false);
                    dateButtonRef.current?.focus();
                  }}
                />
                <div className="journey-calendar-popover__footer">
                  <button
                    type="button"
                    className="journey-calendar-popover__today"
                    onClick={() => {
                      setDate(today);
                      setCalendarOpen(false);
                      dateButtonRef.current?.focus();
                    }}
                  >
                    Today
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="journey-field">
            <label htmlFor="journey-add-role">Host role</label>
            <input
              id="journey-add-role"
              type="text"
              value={hostRole}
              onChange={(e) => setHostRole(e.target.value)}
              placeholder="Enter your role (Host, Speaker, Partner, Facilitator)"
              required
            />
          </div>
        </div>

        <div className="journey-field">
          <label htmlFor="journey-add-source">Source link</label>
          <input
            id="journey-add-source"
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="Paste the official event page or announcement URL"
            required
          />
        </div>

        <div className="journey-field">
          <label htmlFor="journey-add-summary">Summary (optional)</label>
          <textarea
            id="journey-add-summary"
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Write a brief description of what will happen at this event"
          />
        </div>

        <button
          type="submit"
          className="journey-add-submit"
          disabled={locating}
        >
          {locating ? "Pinning location…" : "Save event"}
        </button>
      </form>
    </section>
  );
}
