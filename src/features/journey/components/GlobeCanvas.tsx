import { useEffect, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import countriesAtlas from "world-atlas/countries-50m.json";
import { formatShortDate } from "../formatters";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { pinStatus } from "../selectors";
import { useJourney } from "../state/journey-context";
import type { EventStatus, JourneyPin } from "../types";

interface PinDatum extends JourneyPin {
  status: EventStatus;
  isSelected: boolean;
  venueName: string;
  cityLabel: string;
  eventTitle: string;
  dateText: string;
  ariaLabel: string;
}

interface ArcDatum {
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
}

const LAND_FEATURES = (() => {
  const topology = countriesAtlas as unknown as Topology<{
    countries: GeometryCollection;
  }>;
  const geo = feature(topology, topology.objects.countries);
  return geo.features;
})();

const INK_GLOBE_TEXTURE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMQF5YFAACMAEgXZE5VAAAAAElFTkSuQmCC";

function drawRing(
  ctx: CanvasRenderingContext2D,
  ring: number[][],
  width: number,
  height: number,
) {
  for (let i = 0; i < ring.length; i += 1) {
    const [lng, lat] = ring[i];
    const x = ((lng + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      // Avoid horizontal wrap-around artifacts across the antimeridian
      const prevLng = ring[i - 1][0];
      if (Math.abs(lng - prevLng) > 180) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
  }
  ctx.closePath();
}

function createEarthTexture(): string {
  if (typeof document === "undefined") return INK_GLOBE_TEXTURE;
  const width = 8192;
  const height = 4096;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return INK_GLOBE_TEXTURE;

  // Dark ink ocean
  ctx.fillStyle = "#17131d";
  ctx.fillRect(0, 0, width, height);

  // Subtle baked graticule grid (zero GPU overhead)
  ctx.strokeStyle = "rgba(217, 200, 237, 0.08)";
  ctx.lineWidth = 1.5;
  for (let lng = -165; lng <= 180; lng += 15) {
    const x = ((lng + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Crisp 50m landmasses & coastlines
  ctx.fillStyle = "rgba(217, 200, 237, 0.18)";
  ctx.strokeStyle = "rgba(217, 200, 237, 0.5)";
  ctx.lineWidth = 1.6;

  for (const feat of LAND_FEATURES) {
    const geom = feat.geometry;
    if (!geom) continue;
    ctx.beginPath();
    if (geom.type === "Polygon") {
      for (const ring of geom.coordinates) {
        drawRing(ctx, ring, width, height);
      }
    } else if (geom.type === "MultiPolygon") {
      for (const poly of geom.coordinates) {
        for (const ring of poly) {
          drawRing(ctx, ring, width, height);
        }
      }
    }
    ctx.fill();
    ctx.stroke();
  }

  return canvas.toDataURL("image/png");
}

const EARTH_TEXTURE = createEarthTexture();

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
    mapMode,
    globeReturnTarget,
    enterStreetView,
  } = useJourney();
  const reducedMotion = useReducedMotion();

  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const hasInteractedRef = useRef(false);
  const lastCommandSeqRef = useRef(0);
  const lastReturnSeqRef = useRef(0);
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 480,
    height: 420,
  });
  const [globeReady, setGlobeReady] = useState(false);

  // Measure container with ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Configure controls, DPR cap, and initial pointOfView once ready
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !globeReady) return;

    const renderer = globe.renderer();
    if (renderer && typeof window !== "undefined") {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    }

    const controls = globe.controls();
    if (controls) {
      controls.enablePan = false;
      controls.enableZoom = true;
      controls.minDistance = 103;
      controls.maxDistance = 460;
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.autoRotateSpeed = 0.35;
      controls.autoRotate = !reducedMotion && !hasInteractedRef.current;
    }

    globe.pointOfView({ lat: 10, lng: 115, altitude: 1.6 }, 0);
  }, [globeReady, reducedMotion]);

  // Keep autoRotate synced with reducedMotion live
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !globeReady) return;
    const controls = globe.controls();
    if (controls) {
      controls.autoRotate = !reducedMotion && !hasInteractedRef.current;
    }
  }, [reducedMotion, globeReady]);

  // Fly to selected venue when triggered from list or hash
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !globeReady || !selectedVenueId) return;
    if (selectionSource !== "list" && selectionSource !== "hash") return;

    const venue = getVenueById(selectedVenueId);
    if (!venue) return;

    globe.pointOfView(
      { lat: venue.lat, lng: venue.lng, altitude: 1.8 },
      reducedMotion ? 0 : 900,
    );
  }, [
    selectedVenueId,
    selectionSource,
    globeReady,
    reducedMotion,
    getVenueById,
  ]);

  // Handle zoomIn / zoomOut / reset camera commands while in 3D globe mode
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !globeReady || !globeCommand || mapMode !== "globe") return;
    if (globeCommand.seq === lastCommandSeqRef.current) return;
    lastCommandSeqRef.current = globeCommand.seq;

    const current = globe.pointOfView();
    const duration = reducedMotion ? 0 : 450;

    if (globeCommand.type === "zoomIn") {
      const nextAlt = Math.max(0.05, current.altitude * 0.55);
      if (nextAlt < 0.25) {
        enterStreetView(current.lat, current.lng);
      } else {
        globe.pointOfView({ ...current, altitude: nextAlt }, duration);
      }
    } else if (globeCommand.type === "zoomOut") {
      globe.pointOfView(
        { ...current, altitude: Math.min(3.2, current.altitude + 0.35) },
        duration,
      );
    } else {
      globe.pointOfView({ lat: 10, lng: 115, altitude: 1.6 }, duration);
    }
  }, [globeCommand, globeReady, reducedMotion, mapMode, enterStreetView]);

  // Apply camera position when returning from 2D Street View back to 3D Globe
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !globeReady || !globeReturnTarget || mapMode !== "globe") {
      return;
    }
    if (globeReturnTarget.seq === lastReturnSeqRef.current) return;
    lastReturnSeqRef.current = globeReturnTarget.seq;

    globe.pointOfView(
      {
        lat: globeReturnTarget.lat,
        lng: globeReturnTarget.lng,
        altitude: globeReturnTarget.altitude,
      },
      reducedMotion ? 0 : 450,
    );
  }, [globeReturnTarget, globeReady, mapMode, reducedMotion]);

  // Pause rendering when offscreen, tab is hidden, or 2D Street View is active
  useEffect(() => {
    const el = containerRef.current;
    const globe = globeRef.current;
    if (!el || !globe || !globeReady) return;

    let isVisible = true;
    const syncAnimation = () => {
      const hidden = typeof document !== "undefined" && document.hidden;
      if (isVisible && !hidden && mapMode === "globe") {
        globe.resumeAnimation();
      } else {
        globe.pauseAnimation();
      }
    };

    syncAnimation();

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
              syncAnimation();
            },
            { threshold: 0.05 },
          )
        : null;

    observer?.observe(el);
    document.addEventListener("visibilitychange", syncAnimation);

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", syncAnimation);
    };
  }, [globeReady, mapMode]);

  // Dispose WebGL resources on unmount
  useEffect(() => {
    if (!globeReady) return;
    const globe = globeRef.current;
    return () => {
      if (!globe) return;
      try {
        globe.pauseAnimation();
        globe.renderer()?.dispose();
        const maybeDestructor = (
          globe as unknown as { _destructor?: () => void }
        )._destructor;
        maybeDestructor?.();
      } catch {
        // Ignore cleanup errors on already-disposed contexts
      }
    };
  }, [globeReady]);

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

    // Render past pins first, then upcoming, then live, then selected on top
    items.sort(
      (a, b) =>
        Number(a.isSelected) - Number(b.isSelected) ||
        statusOrder[a.status] - statusOrder[b.status],
    );
    return items;
  }, [pins, selectedVenueId, getVenueById, eventById]);

  const arcsData = useMemo<ArcDatum[]>(() => {
    if (pins.length < 2) return [];
    const arcs: ArcDatum[] = [];
    for (let i = 0; i < pins.length - 1; i += 1) {
      arcs.push({
        startLat: pins[i].lat,
        startLng: pins[i].lng,
        endLat: pins[i + 1].lat,
        endLng: pins[i + 1].lng,
      });
    }
    return arcs;
  }, [pins]);

  const ringsData = useMemo(() => {
    if (reducedMotion || !selectedVenueId) return [];
    const selectedPin = pinData.find((p) => p.venueId === selectedVenueId);
    return selectedPin ? [selectedPin] : [];
  }, [reducedMotion, selectedVenueId, pinData]);

  function stopAutoRotateForever() {
    if (hasInteractedRef.current) return;
    hasInteractedRef.current = true;
    const controls = globeRef.current?.controls();
    if (controls) {
      controls.autoRotate = false;
    }
  }

  return (
    <div
      ref={containerRef}
      className="journey-globe-canvas"
      onPointerDown={stopAutoRotateForever}
      onWheel={stopAutoRotateForever}
      onTouchStart={stopAutoRotateForever}
    >
      <Globe
        ref={globeRef}
        width={size.width}
        height={size.height}
        backgroundColor="rgba(0,0,0,0)"
        globeImageUrl={EARTH_TEXTURE}
        showGraticules={false}
        showAtmosphere={true}
        atmosphereColor="#971ce6"
        atmosphereAltitude={0.16}
        arcsData={arcsData}
        arcStartLat={(d) => (d as ArcDatum).startLat}
        arcStartLng={(d) => (d as ArcDatum).startLng}
        arcEndLat={(d) => (d as ArcDatum).endLat}
        arcEndLng={(d) => (d as ArcDatum).endLng}
        arcAltitudeAutoScale={0.45}
        arcColor={() => ["rgba(209, 161, 244, 0.65)", "rgba(151, 28, 230, 0.65)"]}
        arcStroke={0.16}
        arcDashLength={0.5}
        arcDashGap={0.2}
        arcDashAnimateTime={0}
        arcsTransitionDuration={0}
        htmlElementsData={pinData}
        htmlLat={(d) => (d as PinDatum).lat}
        htmlLng={(d) => (d as PinDatum).lng}
        htmlAltitude={(d) => {
          const pin = d as PinDatum;
          if (pin.isSelected) return 0.003;
          if (pin.status === "live") return 0.0025;
          if (pin.status === "upcoming") return 0.002;
          return 0.001;
        }}
        htmlElement={(d) => {
          const pin = d as PinDatum;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.tabIndex = -1;
          btn.className = "journey-pin";
          btn.dataset.status = pin.status;
          btn.dataset.selected = pin.isSelected ? "true" : "false";
          btn.setAttribute("aria-label", pin.ariaLabel);
          btn.title = pin.ariaLabel;

          const dot = document.createElement("span");
          dot.className = "journey-pin__dot";
          dot.setAttribute("aria-hidden", "true");
          btn.appendChild(dot);

          if (pin.count >= 2) {
            const count = document.createElement("span");
            count.className = "journey-pin__count";
            count.textContent = String(pin.count);
            btn.appendChild(count);
          }

          const tooltip = document.createElement("span");
          tooltip.className = "journey-pin__tooltip";
          tooltip.setAttribute("aria-hidden", "true");
          const statusWord =
            pin.status === "live"
              ? "Happening now"
              : pin.status === "upcoming"
                ? "Upcoming"
                : "Past";
          const tipTitle = document.createElement("strong");
          tipTitle.textContent = pin.eventTitle;
          const tipMeta = document.createElement("span");
          tipMeta.textContent = `${pin.cityLabel || pin.venueName} · ${pin.dateText} · ${statusWord}`;
          tooltip.appendChild(tipTitle);
          tooltip.appendChild(tipMeta);
          btn.appendChild(tooltip);

          btn.addEventListener("pointerdown", (e) => {
            e.stopPropagation();
          });

          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            stopAutoRotateForever();
            selectVenue(pin.venueId, "globe");
          });

          return btn;
        }}
        htmlElementVisibilityModifier={(el, isVisible) => {
          el.style.visibility = isVisible ? "visible" : "hidden";
          el.style.pointerEvents = isVisible ? "auto" : "none";
        }}
        ringsData={ringsData}
        ringLat={(d) => (d as PinDatum).lat}
        ringLng={(d) => (d as PinDatum).lng}
        ringAltitude={0.016}
        ringColor={() => (t: number) =>
          `rgba(248, 245, 240, ${Math.max(0, 1 - t)})`
        }
        ringMaxRadius={3.2}
        ringPropagationSpeed={1.4}
        ringRepeatPeriod={2400}
        rendererConfig={{ antialias: true, powerPreference: "default" }}
        onZoom={(pov) => {
          if (mapMode !== "globe") return;
          setGlobeZoomedIn(pov.altitude < 1.35);
          if (pov.altitude < 0.25) {
            enterStreetView(pov.lat, pov.lng);
          }
        }}
        onGlobeReady={() => setGlobeReady(true)}
      />
    </div>
  );
}
