import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { formatShortDate } from "../formatters";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { pinStatus } from "../selectors";
import { useJourney } from "../state/journey-context";

function buildPinElement(options: {
  status: "live" | "upcoming" | "past";
  selected: boolean;
  count: number;
  ariaLabel: string;
  title: string;
  meta: string;
}): HTMLElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.tabIndex = -1;
  btn.className = "journey-pin journey-pin--street";
  btn.dataset.status = options.status;
  btn.dataset.selected = options.selected ? "true" : "false";
  btn.setAttribute("aria-label", options.ariaLabel);

  const dot = document.createElement("span");
  dot.className = "journey-pin__dot";
  dot.setAttribute("aria-hidden", "true");
  btn.appendChild(dot);

  if (options.count >= 2) {
    const count = document.createElement("span");
    count.className = "journey-pin__count";
    count.textContent = String(options.count);
    btn.appendChild(count);
  }

  const tooltip = document.createElement("span");
  tooltip.className = "journey-pin__tooltip";
  tooltip.setAttribute("aria-hidden", "true");
  const strong = document.createElement("strong");
  strong.textContent = options.title;
  const span = document.createElement("span");
  span.textContent = options.meta;
  tooltip.appendChild(strong);
  tooltip.appendChild(span);
  btn.appendChild(tooltip);

  return btn;
}

export default function StreetMapCanvas() {
  const {
    pins,
    events,
    selectedVenueId,
    selectionSource,
    selectVenue,
    getVenueById,
    streetCenter,
    globeCommand,
    exitStreetView,
  } = useJourney();
  const reducedMotion = useReducedMotion();

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = L.map(el, {
      center: [streetCenter.lat, streetCenter.lng],
      zoom: 13,
      minZoom: 6,
      maxZoom: 19,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: "abcd",
        maxZoom: 19,
      },
    ).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    const onZoomEnd = () => {
      if (map.getZoom() <= 7) {
        const c = map.getCenter();
        exitStreetView(c.lat, c.lng);
      }
    };

    map.on("zoomend", onZoomEnd);

    return () => {
      map.off("zoomend", onZoomEnd);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
    // Initial center only; subsequent moves handled by dedicated effects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exitStreetView]);

  // Sync venue pins
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    const eventById = new Map(events.map((e) => [e.id, e]));

    for (const pin of pins) {
      const status = pinStatus(pin);
      const venue = getVenueById(pin.venueId);
      const venueName = venue?.name ?? pin.venueId;
      const defaultEvent = eventById.get(pin.eventIds[0]);
      const dateText = defaultEvent ? formatShortDate(defaultEvent.date) : "";
      const statusWord =
        status === "live"
          ? "Happening now"
          : status === "upcoming"
            ? "Upcoming"
            : "Past";
      const cityLabel = venue ? `${venue.city}, ${venue.country}` : venueName;
      const eventWord = pin.count === 1 ? "event" : "events";

      const el = buildPinElement({
        status,
        selected: pin.venueId === selectedVenueId,
        count: pin.count,
        ariaLabel: `${venueName}, ${pin.count} ${eventWord}, ${dateText}`,
        title: defaultEvent?.title ?? venueName,
        meta: `${cityLabel} · ${dateText} · ${statusWord}`,
      });

      const icon = L.divIcon({
        className: "journey-leaflet-pin-wrap",
        html: el,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      });

      const marker = L.marker([pin.lat, pin.lng], {
        icon,
        zIndexOffset:
          pin.venueId === selectedVenueId
            ? 300
            : status === "live"
              ? 200
              : status === "upcoming"
                ? 100
                : 0,
      });

      marker.on("click", () => {
        selectVenue(pin.venueId, "globe");
      });

      marker.addTo(layer);
    }
  }, [pins, events, selectedVenueId, getVenueById, selectVenue]);

  // Fly to selected venue when triggered from list or hash
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedVenueId) return;
    if (selectionSource !== "list" && selectionSource !== "hash") return;

    const venue = getVenueById(selectedVenueId);
    if (!venue) return;

    map.setView([venue.lat, venue.lng], Math.max(map.getZoom(), 15), {
      animate: !reducedMotion,
    });
  }, [selectedVenueId, selectionSource, reducedMotion, getVenueById]);

  // Handle +, -, Reset controls while in Street View
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !globeCommand) return;

    if (globeCommand.type === "zoomIn") {
      map.zoomIn(undefined, { animate: !reducedMotion });
    } else if (globeCommand.type === "zoomOut") {
      if (map.getZoom() <= 8) {
        const c = map.getCenter();
        exitStreetView(c.lat, c.lng);
      } else {
        map.zoomOut(undefined, { animate: !reducedMotion });
      }
    } else {
      exitStreetView(10, 115, true);
    }
  }, [globeCommand, reducedMotion, exitStreetView]);

  return <div ref={containerRef} className="journey-street-canvas" />;
}
