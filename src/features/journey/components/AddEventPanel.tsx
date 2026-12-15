import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useJourney } from "../state/journey-context";
import type { EventFormat, GroupKind, HostRole } from "../types";

interface AddEventPanelProps {
  onClose: () => void;
}

const HOST_ROLES: HostRole[] = [
  "Speaker",
  "Organizer",
  "Facilitator",
  "Mentor",
  "Partner",
];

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
  const [groupId, setGroupId] = useState<string>(groups[0]?.id ?? "__new__");
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupKind, setNewGroupKind] = useState<GroupKind>("university");
  const [venueId, setVenueId] = useState<string>("__new__");
  const [locationLabel, setLocationLabel] = useState("");
  const [latText, setLatText] = useState("");
  const [lngText, setLngText] = useState("");
  const [date, setDate] = useState(today);
  const [hostRole, setHostRole] = useState<HostRole>("Speaker");
  const [sourceUrl, setSourceUrl] = useState("https://example.com/events/new");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (pickedCoords) {
      setFormat("in-person");
      setVenueId("__new__");
      setLatText(String(pickedCoords.lat));
      setLngText(String(pickedCoords.lng));
    }
  }, [pickedCoords]);

  function handleFormatChange(nextFormat: EventFormat) {
    setFormat(nextFormat);
    setError(null);
    if (nextFormat === "online") {
      stopPickingLocation();
      setPickedCoords(null);
      if (!locationLabel) setLocationLabel("Online (Zoom)");
      const onlineGroup = groups.find((g) => g.kind === "online");
      if (onlineGroup) setGroupId(onlineGroup.id);
    } else if (locationLabel === "Online (Zoom)") {
      setLocationLabel("");
    }
  }

  function handleVenueChange(nextVenueId: string) {
    setVenueId(nextVenueId);
    if (nextVenueId !== "__new__") {
      const v = venues.find((item) => item.id === nextVenueId);
      if (v && !locationLabel) {
        setLocationLabel(v.country ? `${v.city}, ${v.country}` : v.city);
      }
      stopPickingLocation();
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      stopPickingLocation();
      onClose();
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Please enter an event name.");
      return;
    }

    if (groupId === "__new__" && !newGroupName.trim()) {
      setError("Please enter a university or community name.");
      return;
    }

    const resolvedLocation =
      locationLabel.trim() ||
      (format === "online" ? "Online (Zoom)" : "");
    if (!resolvedLocation) {
      setError("Please enter the event location.");
      return;
    }

    if (!sourceUrl.trim().startsWith("https://")) {
      setError("Source link must start with https://");
      return;
    }

    let parsedLat: number | undefined;
    let parsedLng: number | undefined;
    if (format === "in-person" && venueId === "__new__") {
      parsedLat = Number(latText);
      parsedLng = Number(lngText);
      if (
        latText.trim() === "" ||
        lngText.trim() === "" ||
        !Number.isFinite(parsedLat) ||
        parsedLat < -90 ||
        parsedLat > 90 ||
        !Number.isFinite(parsedLng) ||
        parsedLng < -180 ||
        parsedLng > 180
      ) {
        setError(
          "Enter valid latitude (-90 to 90) and longitude (-180 to 180), or pick a location on the map.",
        );
        return;
      }
    }

    const created = addEvent({
      title,
      format,
      groupId,
      newGroupName,
      newGroupKind,
      venueId: format === "online" ? null : venueId,
      newVenueName: resolvedLocation,
      lat: parsedLat,
      lng: parsedLng,
      date,
      hostRole,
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
            placeholder="e.g. Campus Web3 Workshop"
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
          <select
            id="journey-add-group"
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
            <option value="__new__">+ New university or community</option>
          </select>
        </div>

        {groupId === "__new__" && (
          <div className="journey-field-row">
            <div className="journey-field">
              <label htmlFor="journey-add-group-name">Group name</label>
              <input
                id="journey-add-group-name"
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g. Ateneo Blockchain Club"
              />
            </div>
            {format === "in-person" && (
              <div className="journey-field">
                <label htmlFor="journey-add-group-kind">Kind</label>
                <select
                  id="journey-add-group-kind"
                  value={newGroupKind}
                  onChange={(e) => setNewGroupKind(e.target.value as GroupKind)}
                >
                  <option value="university">University</option>
                  <option value="community">Community</option>
                </select>
              </div>
            )}
          </div>
        )}

        {format === "in-person" && (
          <div className="journey-field">
            <label htmlFor="journey-add-venue">Map pin</label>
            <select
              id="journey-add-venue"
              value={venueId}
              onChange={(e) => handleVenueChange(e.target.value)}
            >
              <option value="__new__">New pin (enter or pick coordinates)</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.city})
                </option>
              ))}
            </select>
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
                ? "Online (Zoom)"
                : "e.g. Los Baños, Laguna, Philippines"
            }
            required
          />
        </div>

        {format === "in-person" && venueId === "__new__" && (
          <div className="journey-coords-block">
            <div className="journey-field-row">
              <div className="journey-field">
                <label htmlFor="journey-add-lat">Latitude</label>
                <input
                  id="journey-add-lat"
                  type="number"
                  step="any"
                  value={latText}
                  onChange={(e) => setLatText(e.target.value)}
                  placeholder="14.1653"
                />
              </div>
              <div className="journey-field">
                <label htmlFor="journey-add-lng">Longitude</label>
                <input
                  id="journey-add-lng"
                  type="number"
                  step="any"
                  value={lngText}
                  onChange={(e) => setLngText(e.target.value)}
                  placeholder="121.2411"
                />
              </div>
            </div>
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
                {pickingLocation
                  ? "Click on the map… (Cancel)"
                  : "Pick coordinates on map"}
              </button>
            )}
          </div>
        )}

        <div className="journey-field-row">
          <div className="journey-field">
            <label htmlFor="journey-add-date">Date</label>
            <input
              id="journey-add-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div className="journey-field">
            <label htmlFor="journey-add-role">Host role</label>
            <select
              id="journey-add-role"
              value={hostRole}
              onChange={(e) => setHostRole(e.target.value as HostRole)}
            >
              {HOST_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="journey-field">
          <label htmlFor="journey-add-source">Source link</label>
          <input
            id="journey-add-source"
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://example.com/events/..."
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
            placeholder="Short description of the event"
          />
        </div>

        <button type="submit" className="journey-add-submit">
          Save event
        </button>
      </form>
    </section>
  );
}
