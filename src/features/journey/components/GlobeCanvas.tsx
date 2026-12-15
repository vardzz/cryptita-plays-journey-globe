import * as maplibregl from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatShortDate } from "../formatters";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { pinStatus } from "../selectors";
import { useJourney } from "../state/journey-context";
import type { EventStatus, JourneyPin } from "../types";

maplibregl.setWorkerUrl(maplibreWorkerUrl);
maplibregl.setMaxParallelImageRequests(12);

interface PinDatum extends JourneyPin {
  status: EventStatus;
  isSelected: boolean;
  venueName: string;
  cityLabel: string;
  eventTitle: string;
  dateText: string;
  ariaLabel: string;
}

interface MarkerEntry {
  marker: maplibregl.Marker;
  btn: HTMLButtonElement;
  countEl: HTMLSpanElement | null;
  tipTitle: HTMLElement;
  tipMeta: HTMLElement;
}

const DEFAULT_CENTER: [number, number] = [115, 10];
const DEFAULT_ZOOM = 2.3;
const STYLE_URL = "https://tiles.openfreemap.org/styles/bright";

export default function GlobeCanvas() {
  const {
    pins,
    events,
    selectedVenueId,
    selectionSource,
    selectVenue,
    getVenueById,
    globeCommand,
    setGlobeZoomedIn,
    pickingLocation,
    setPickedCoords,
    stopPickingLocation,
  } = useJourney();
  const reducedMotion = useReducedMotion();

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerMapRef = useRef<Map<string, MarkerEntry>>(new Map());
  const selectVenueRef = useRef(selectVenue);
  selectVenueRef.current = selectVenue;
  const pickingRef = useRef(pickingLocation);
  pickingRef.current = pickingLocation;

  const hasInteractedRef = useRef(false);
  const lastCommandSeqRef = useRef(0);
  const [mapLoaded, setMapLoaded] = useState(false);

  const eventById = useMemo(
    () => new Map(events.map((e) => [e.id, e])),
    [events],
  );

  const pinData = useMemo<PinDatum[]>(() => {
    const statusOrder: Record<EventStatus, number> = {
      past: 0,
      upcoming: 1,
      live: 2,
    };

    const items = pins.map((pin) => {
      const status = pinStatus(pin);
      const venue = getVenueById(pin.venueId);
      const venueName = venue?.name ?? pin.venueId;
      const defaultEvent = eventById.get(pin.eventIds[0]);
      const dateText = defaultEvent ? formatShortDate(defaultEvent.date) : "";
      const eventWord = pin.count === 1 ? "event" : "events";
      const statusLabel =
        status === "live" ? "live" : status === "upcoming" ? "next" : "latest";
      const ariaLabel = dateText
        ? `${venueName}, ${pin.count} ${eventWord}, ${statusLabel}: ${dateText}`
        : `${venueName}, ${pin.count} ${eventWord}`;

      return {
        ...pin,
        status,
        isSelected: pin.venueId === selectedVenueId,
        venueName,
        cityLabel: venue ? `${venue.city}, ${venue.country}` : "",
        eventTitle: defaultEvent?.title ?? venueName,
        dateText,
        ariaLabel,
      };
    });

    items.sort(
      (a, b) =>
        Number(a.isSelected) - Number(b.isSelected) ||
        statusOrder[a.status] - statusOrder[b.status],
    );
    return items;
  }, [pins, selectedVenueId, getVenueById, eventById]);

  // Initialize MapLibre GL v5 with globe projection
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = new maplibregl.Map({
      container: el,
      style: STYLE_URL,
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: 1,
      maxZoom: 20,
      pixelRatio:
        typeof window !== "undefined"
          ? Math.min(window.devicePixelRatio || 1, 1.5)
          : 1,
      fadeDuration: 0,
      maxTileCacheSize: 120,
      refreshExpiredTiles: false,
      cancelPendingTileRequestsWhileZooming: true,
      attributionControl: false,
      dragRotate: true,
      touchPitch: false,
    });

    mapRef.current = map;
    const markers = markerMapRef.current;

    const onStyleLoad = () => {
      const layers = map.getStyle()?.layers ?? [];
      for (const layer of layers) {
        if (layer.type === "fill-extrusion") {
          map.removeLayer(layer.id);
        }
      }
      map.setProjection({ type: "globe" });
      setMapLoaded(true);
    };

    const onZoom = () => {
      setGlobeZoomedIn(map.getZoom() >= 2.65);
    };

    const stopRotation = () => {
      hasInteractedRef.current = true;
    };

    const onMapClick = (e: maplibregl.MapMouseEvent) => {
      if (!pickingRef.current) return;
      setPickedCoords({
        lat: Number(e.lngLat.lat.toFixed(4)),
        lng: Number(e.lngLat.lng.toFixed(4)),
      });
      stopPickingLocation();
    };

    map.on("style.load", onStyleLoad);
    map.on("zoom", onZoom);
    map.on("mousedown", stopRotation);
    map.on("touchstart", stopRotation);
    map.on("wheel", stopRotation);
    map.on("click", onMapClick);

    return () => {
      map.off("style.load", onStyleLoad);
      map.off("zoom", onZoom);
      map.off("mousedown", stopRotation);
      map.off("touchstart", stopRotation);
      map.off("wheel", stopRotation);
      map.off("click", onMapClick);
      for (const entry of markers.values()) {
        entry.marker.remove();
      }
      markers.clear();
      map.remove();
      mapRef.current = null;
      setMapLoaded(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setGlobeZoomedIn]);

  // Update cursor when picking coordinates on map
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = pickingLocation ? "crosshair" : "";
  }, [pickingLocation]);

  // Reuse and update HTML pin markers in place (zero DOM churn on selection)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const markerMap = markerMapRef.current;
    const activeIds = new Set(pinData.map((p) => p.venueId));

    // Remove markers no longer in the filtered set
    for (const [id, entry] of markerMap) {
      if (!activeIds.has(id)) {
        entry.marker.remove();
        markerMap.delete(id);
      }
    }

    for (const pin of pinData) {
      const statusWord =
        pin.status === "live"
          ? "Happening now"
          : pin.status === "upcoming"
            ? "Upcoming"
            : "Past";
      const metaText = `${pin.cityLabel || pin.venueName} · ${pin.dateText} · ${statusWord}`;
      const zIndex = pin.isSelected
        ? "4"
        : pin.status === "live"
          ? "3"
          : pin.status === "upcoming"
            ? "2"
            : "1";

      let entry = markerMap.get(pin.venueId);
      if (!entry) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.tabIndex = -1;
        btn.className = "journey-pin";

        const dot = document.createElement("span");
        dot.className = "journey-pin__dot";
        dot.setAttribute("aria-hidden", "true");
        btn.appendChild(dot);

        let countEl: HTMLSpanElement | null = null;
        if (pin.count >= 2) {
          countEl = document.createElement("span");
          countEl.className = "journey-pin__count";
          btn.appendChild(countEl);
        }

        const tooltip = document.createElement("span");
        tooltip.className = "journey-pin__tooltip";
        tooltip.setAttribute("aria-hidden", "true");
        const tipTitle = document.createElement("strong");
        const tipMeta = document.createElement("span");
        tooltip.appendChild(tipTitle);
        tooltip.appendChild(tipMeta);
        btn.appendChild(tooltip);

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          hasInteractedRef.current = true;
          selectVenueRef.current(pin.venueId, "globe");
        });

        const marker = new maplibregl.Marker({
          element: btn,
          anchor: "center",
        })
          .setLngLat([pin.lng, pin.lat])
          .addTo(map);

        entry = { marker, btn, countEl, tipTitle, tipMeta };
        markerMap.set(pin.venueId, entry);
      }

      entry.btn.dataset.status = pin.status;
      entry.btn.dataset.selected = pin.isSelected ? "true" : "false";
      entry.btn.setAttribute("aria-label", pin.ariaLabel);
      entry.btn.title = pin.ariaLabel;
      entry.btn.style.zIndex = zIndex;

      if (pin.count >= 2) {
        if (!entry.countEl) {
          const countEl = document.createElement("span");
          countEl.className = "journey-pin__count";
          entry.btn.appendChild(countEl);
          entry.countEl = countEl;
        }
        entry.countEl.textContent = String(pin.count);
      } else if (entry.countEl) {
        entry.countEl.remove();
        entry.countEl = null;
      }

      entry.tipTitle.textContent = pin.eventTitle;
      entry.tipMeta.textContent = metaText;
    }
  }, [pinData]);

  // Frame-rate independent auto-rotate at global zoom until first interaction
  useEffect(() => {
    const el = containerRef.current;
    const map = mapRef.current;
    if (!el || !map || !mapLoaded || reducedMotion) return;

    let rafId = 0;
    let isVisible = true;
    let isReady = map.loaded();
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (hasInteractedRef.current) {
        rafId = 0;
        return;
      }

      const elapsed = now - lastTime;
      if (elapsed >= 32) {
        const dt = Math.min(elapsed, 100);
        lastTime = now;

        if (
          isReady &&
          isVisible &&
          !document.hidden &&
          map.loaded() &&
          map.getZoom() < 3.5 &&
          !map.isMoving()
        ) {
          const center = map.getCenter();
          map.setCenter([center.lng + (dt / 1000) * 2.4, center.lat]);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const startRotation = () => {
      isReady = true;
      if (!rafId && !hasInteractedRef.current) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.05 },
          )
        : null;

    observer?.observe(el);
    if (isReady) {
      startRotation();
    } else {
      map.once("idle", startRotation);
    }

    return () => {
      map.off("idle", startRotation);
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [mapLoaded, reducedMotion]);

  // Fly to selected venue when triggered from list or hash
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedVenueId) return;
    if (selectionSource !== "list" && selectionSource !== "hash") return;

    const venue = getVenueById(selectedVenueId);
    if (!venue) return;

    map.flyTo({
      center: [venue.lng, venue.lat],
      zoom: Math.max(map.getZoom(), 14),
      duration: reducedMotion ? 0 : 900,
    });
  }, [selectedVenueId, selectionSource, reducedMotion, getVenueById]);

  // Handle +, -, Reset controls
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !globeCommand) return;
    if (globeCommand.seq === lastCommandSeqRef.current) return;
    lastCommandSeqRef.current = globeCommand.seq;

    const duration = reducedMotion ? 0 : 400;
    if (globeCommand.type === "zoomIn") {
      map.zoomIn({ duration });
    } else if (globeCommand.type === "zoomOut") {
      map.zoomOut({ duration });
    } else {
      map.flyTo({
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        duration: reducedMotion ? 0 : 600,
      });
    }
  }, [globeCommand, reducedMotion]);

  return <div ref={containerRef} className="journey-globe-canvas" />;
}
