import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, BedDouble, Dumbbell, Laptop, MapPin, PartyPopper, Sprout, Star, Stethoscope, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { CategoryId, ProfileId } from "@/lib/db/schema";
import { PROFILES, PROFILE_IDS, RECOMMEND_MIN_VOTES } from "@/lib/profiles";
import type { PlaceWithStats } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { accountsEnabled } from "@/lib/features";

const CATEGORY_ICON: Record<CategoryId, LucideIcon> = {
  sleep: BedDouble,
  food: UtensilsCrossed,
  fun: PartyPopper,
  work: Laptop,
  community: Users,
  wellness: Dumbbell,
  health: Stethoscope,
};

/** First part of the address: the street, which is what people recognise. */
function street(address: string | null): string | null {
  if (!address) return null;
  return address.split(",")[0].trim();
}

export function PlaceCard({ place, citySlug, profile }: { place: PlaceWithStats; citySlug: string; profile: ProfileId }) {
  const s = place.stats[profile];
  const meta = PROFILES[profile];
  const Icon = CATEGORY_ICON[place.category];
  const others = PROFILE_IDS.filter((p) => p !== profile && place.stats[p].votes > 0);
  const where = street(place.address);

  return (
    <Link
      href={`/${citySlug}/${place.slug}?profile=${profile}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition duration-300 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.05]",
        s.recommended && "border-emerald-400/50",
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[#0b1a14]">
        {place.photo ? (
          <Image
            src={place.photo}
            alt={place.name}
            fill
            sizes="(min-width: 1024px) 440px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          <div aria-hidden className="absolute inset-0 grid place-items-center bg-[radial-gradient(120%_90%_at_30%_10%,rgba(52,211,153,0.22),transparent_60%),linear-gradient(160deg,#0f2a22,#08130f)]">
            <div className="flex flex-col items-center gap-3">
              <span className="grid size-14 place-items-center rounded-2xl border border-white/15 bg-white/5 text-emerald-300 backdrop-blur">
                <Icon className="size-6" strokeWidth={1.6} />
              </span>
              <span className="max-w-[80%] text-center text-sm font-medium tracking-tight text-white/60">{place.name}</span>
            </div>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {place.priceLevel ? (
            <span className="rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
              {"$".repeat(place.priceLevel)}
              <span className="text-white/35">{"$".repeat(4 - place.priceLevel)}</span>
            </span>
          ) : null}
          {s.recommended ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-white">
              <BadgeCheck className="size-3.5" /> Confirmed
            </span>
          ) : null}
        </div>

        {s.votes > 0 ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
            <Star className="size-3.5 fill-amber-400 text-amber-400" /> {s.avg.toFixed(1)}
          </span>
        ) : null}

        {where ? (
          <span className="absolute bottom-3 left-3 inline-flex max-w-[85%] items-center gap-1 truncate text-xs font-medium text-white/90">
            <MapPin className="size-3.5 shrink-0" /> <span className="truncate">{where}</span>
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-lg font-semibold leading-snug tracking-[-0.02em] text-white">{place.name}</h3>
        {place.description ? <p className="line-clamp-2 text-sm leading-relaxed text-white/60">{place.description}</p> : null}

        {place.acceptsVolunteers || place.workFriendly || s.medianMonthlyCostUsd !== null ? (
          <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
            {s.medianMonthlyCostUsd !== null ? (
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-white/70">
                {s.medianMonthlyCostUsd === 0 ? "Free" : `~$${s.medianMonthlyCostUsd}/mo`}
              </span>
            ) : null}
            {place.acceptsVolunteers ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-0.5 text-white/70">
                <Sprout className="size-3" /> Takes volunteers
              </span>
            ) : null}
            {place.workFriendly ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-0.5 text-white/70">
                <Laptop className="size-3" /> Work-friendly
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Without accounts nobody can vote, so the vote line only appears when there are votes to show. */}
        {accountsEnabled || s.votes > 0 || others.length > 0 ? (
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-white/55">
            <span>
              {s.votes === 0
                ? accountsEnabled
                  ? `Be the first ${meta.label.toLowerCase()} to vote`
                  : null
                : s.votes < RECOMMEND_MIN_VOTES && accountsEnabled
                  ? `${s.votes} ${s.votes === 1 ? meta.label.toLowerCase() : meta.plural} · ${RECOMMEND_MIN_VOTES - s.votes} more to confirm`
                  : `${s.votes} ${s.votes === 1 ? meta.label.toLowerCase() : meta.plural} rated it`}
            </span>
            {others.length > 0 ? (
              <span className="flex shrink-0 gap-2">
                {others.map((p) => (
                  <span key={p} title={`${PROFILES[p].plural}: ${place.stats[p].avg.toFixed(1)} from ${place.stats[p].votes}`}>
                    {PROFILES[p].emoji} {place.stats[p].avg.toFixed(1)}
                  </span>
                ))}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
