"use client";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "./place-map.css";
import { useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useRouter } from "next/navigation";
import { BedDouble, Dumbbell, Laptop, MapPin, PartyPopper, Star, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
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
 * Leaflet with OpenStreetMap tiles (darkened in CSS), so no API key is needed.
 */
export function PlaceMap({ places }: { places: MapPlace[] }) {
  const el = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [hover, setHover] = useState<Hover | null>(null);

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | undefined;
    const roots: Root[] = [];

    (async () => {
      const L = (await import("leaflet")).default;
      // The cluster plugin extends the global L, so expose it before loading the plugin.
      Object.assign(window, { L });
      await import("leaflet.markercluster");
      if (cancelled || !el.current) return;

      map = L.map(el.current, { scrollWheelZoom: false, zoomControl: true });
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
      map?.remove();
      // Unmount after the current render pass; React warns when a root unmounts synchronously during one.
      setTimeout(() => roots.forEach((r) => r.unmount()));
    };
  }, [places, router]);

  return (
    <div className="relative">
      <div
        ref={el}
        role="region"
        aria-label="Map of the places"
        className="nv-map isolate h-[440px] w-full overflow-hidden rounded-3xl border border-white/10 bg-[#0b1410]"
      />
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
