"use client";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "./place-map.css";
import { useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useRouter } from "next/navigation";
import { BedDouble, Dumbbell, Laptop, MapPin, PartyPopper, Star, Stethoscope, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { CategoryId } from "@/lib/db/schema";

export type MapPlace = {
  slug: string;
  name: string;
  category: CategoryId;
  categoryLabel: string;
  lat: number;
  lng: number;
  photo: string | null;
  priceLevel: number | null;
  street: string | null;
  /** Rating for the profile being viewed, when someone of that profile voted. */
  rating: { avg: number; votes: number; label: string } | null;
  href: string;
};

const ICON: Record<CategoryId, LucideIcon> = {
  sleep: BedDouble,
  food: UtensilsCrossed,
  fun: PartyPopper,
  work: Laptop,
  community: Users,
  wellness: Dumbbell,
  health: Stethoscope,
};

function Pin({ category }: { category: CategoryId }) {
  const Icon = ICON[category];
  return (
    <span className="nv-pin">
      <Icon className="size-4" strokeWidth={2} />
    </span>
  );
}

/** Card size used to place it next to a pin without leaving the map. */
const CARD_WIDTH = 240;
const CARD_HEIGHT = 250;
const PIN_GAP = 24;

type Hover = { place: MapPlace; left: number; top?: number; bottom?: number };

/** The card that appears when a pin is hovered or focused. */
function PinCard({ place }: { place: MapPlace }) {
  return (
    <>
      {place.photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- small decorative thumbnail; next/image adds nothing here
        <img src={place.photo} alt="" className="aspect-[16/10] w-full object-cover" />
      ) : null}
      <div className="space-y-1 p-3">
        <p className="text-[11px] text-white/55">
          {place.categoryLabel}
          {place.priceLevel ? <span className="ml-1.5 text-white/80">{"$".repeat(place.priceLevel)}</span> : null}
        </p>
        <p className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-white">{place.name}</p>
        {place.rating ? (
          <p className="flex items-center gap-1 text-xs text-white/75">
            <Star className="size-3.5 fill-amber-400 text-amber-400" /> {place.rating.avg.toFixed(1)} · {place.rating.votes} {place.rating.label}
          </p>
        ) : null}
        {place.street ? (
          <p className="flex items-center gap-1 text-xs text-white/55">
            <MapPin className="size-3.5 shrink-0" /> {place.street}
          </p>
        ) : null}
      </div>
    </>
  );
}

/**
 * Dark map with one pin per place. Hover (or tab to) a pin for a card with the photo; click it to open the place.
 * The card lives outside Leaflet so it can extend past the map edge, and flips below the pin near the top.
 * Pins close together are grouped into a numbered bubble; click it to zoom in.
 * Zooming works like Google Maps on a website: ⌘/Ctrl + scroll (or a trackpad pinch) zooms, a plain scroll keeps
 * scrolling the page and shows a hint; on phones one finger scrolls the page and two fingers move the map.
 * Leaflet with OpenStreetMap tiles (darkened in CSS), so no API key is needed.
 */
export function PlaceMap({ places }: { places: MapPlace[] }) {
  const el = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [hover, setHover] = useState<Hover | null>(null);
  const [hint, setHint] = useState<{ text: string; visible: boolean }>({ text: "", visible: false });

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | undefined;
    const roots: Root[] = [];

    let hintTimer: ReturnType<typeof setTimeout> | undefined;
    const flashHint = (text: string) => {
      setHint({ text, visible: true });
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => setHint((h) => ({ ...h, visible: false })), 1400);
    };
    // A plain wheel scrolls the page: stop it before Leaflet sees it. With ⌘/Ctrl held (a trackpad pinch also
    // sends Ctrl), let it through so Leaflet zooms and keeps the browser from zooming the page.
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      e.stopPropagation();
      flashHint(/Mac|iPhone|iPad/.test(navigator.userAgent) ? "Use ⌘ + scroll to zoom the map" : "Use Ctrl + scroll to zoom the map");
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) flashHint("Use two fingers to move the map");
    };
    const box = wrap.current;
    box?.addEventListener("wheel", onWheel, { capture: true });
    box?.addEventListener("touchmove", onTouchMove, { passive: true });

    (async () => {
      const L = (await import("leaflet")).default;
      // The cluster plugin extends the global L, so expose it before loading the plugin.
      Object.assign(window, { L });
      await import("leaflet.markercluster");
      if (cancelled || !el.current) return;

      // On touch screens one finger is left to the page (Leaflet then sets touch-action: pan-x pan-y) and two
      // fingers pinch and move the map.
      const touch = window.matchMedia("(pointer: coarse)").matches;
      map = L.map(el.current, { scrollWheelZoom: true, dragging: !touch, zoomControl: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      const cluster = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 44,
        spiderfyDistanceMultiplier: 1.6,
        iconCreateFunction: (c) =>
          L.divIcon({
            html: `<span class="nv-cluster">${c.getChildCount()}</span>`,
            className: "nv-pin-wrap",
            iconSize: [44, 44],
          }),
      });
      map.addLayer(cluster);
      map.on("movestart zoomstart", () => setHover(null));

      const bounds = L.latLngBounds([]);
      for (const place of places) {
        const pinEl = document.createElement("div");
        const pinRoot = createRoot(pinEl);
        pinRoot.render(<Pin category={place.category} />);
        roots.push(pinRoot);

        const marker = L.marker([place.lat, place.lng], {
          icon: L.divIcon({ html: pinEl, className: "nv-pin-wrap", iconSize: [36, 36], iconAnchor: [18, 18] }),
          title: place.name,
          keyboard: true,
          riseOnHover: true,
        });
        cluster.addLayer(marker);

        const show = () => {
          if (!map) return;
          const pt = map.latLngToContainerPoint(marker.getLatLng());
          const size = map.getSize();
          const left = Math.min(Math.max(pt.x - CARD_WIDTH / 2, 8), size.x - CARD_WIDTH - 8);
          // Above the pin when there is room inside the map, otherwise below it.
          setHover(pt.y > CARD_HEIGHT + PIN_GAP ? { place, left, bottom: size.y - pt.y + PIN_GAP } : { place, left, top: pt.y + PIN_GAP });
        };
        const hide = () => setHover((h) => (h?.place.slug === place.slug ? null : h));
        marker.on("mouseover", show).on("mouseout", hide).on("click", () => router.push(place.href));
        // Keyboard users get the same card when a pin takes focus. The icon element is recreated each time the
        // cluster shows the marker again, so listen on every add.
        marker.on("add", () => {
          const icon = marker.getElement();
          icon?.addEventListener("focus", show);
          icon?.addEventListener("blur", hide);
        });
        bounds.extend([place.lat, place.lng]);
      }
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
    })();

    return () => {
      cancelled = true;
      clearTimeout(hintTimer);
      box?.removeEventListener("wheel", onWheel, { capture: true });
      box?.removeEventListener("touchmove", onTouchMove);
      map?.remove();
      // Unmount after the current render pass; React warns when a root unmounts synchronously during one.
      setTimeout(() => roots.forEach((r) => r.unmount()));
    };
  }, [places, router]);

  return (
    <div ref={wrap} className="relative">
      <div
        ref={el}
        role="region"
        aria-label="Map of the places"
        className="nv-map isolate h-[440px] w-full overflow-hidden rounded-3xl border border-white/10 bg-[#0b1410]"
      />
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 grid place-items-center rounded-3xl bg-black/50 px-6 text-center text-base font-medium text-white transition-opacity duration-300 ${hint.visible ? "opacity-100" : "opacity-0"}`}
      >
        {hint.text}
      </div>
      {hover ? (
        <div
          key={hover.place.slug}
          role="tooltip"
          className="pointer-events-none absolute z-10 overflow-hidden rounded-2xl border border-white/12 bg-[#0a1a11] text-[#eef6f0] shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)] animate-in fade-in-0 duration-150"
          style={{ width: CARD_WIDTH, left: hover.left, top: hover.top, bottom: hover.bottom }}
        >
          <PinCard place={hover.place} />
        </div>
      ) : null}
    </div>
  );
}
