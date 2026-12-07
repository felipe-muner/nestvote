import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Lightbulb, Plus } from "lucide-react";
import { coverFor, photoFor } from "@/lib/images";
import { CATEGORIES, PROFILES, isProfileId } from "@/lib/profiles";
import { getCityBoard, getCityBySlug, getCityCostSnapshot, getTips, rankForProfile } from "@/lib/queries";
import { HeroBanner } from "@/components/hero-banner";
import { PlaceCard } from "@/components/place-card";
import { PlaceMap, type MapPlace } from "@/components/place-map";
import { ProfileTabs } from "@/components/profile-tabs";
import { ContactCard } from "@/components/contact-card";
import { CityBoardSkeleton } from "@/components/skeletons";
import { StatStrip } from "@/components/stat-strip";
import { Button } from "@/components/ui/button";
import { accountsEnabled } from "@/lib/features";

export async function generateMetadata(props: PageProps<"/[city]">) {
  const { city: slug } = await props.params;
  const city = await getCityBySlug(slug);
  if (!city) return { title: "Not found" };
  return {
    title: `${city.name}, ${city.country}`,
    description: city.tagline ?? `Where to sleep, eat, work and have fun in ${city.name}, voted by nomads, volunteers, lush travelers and expats.`,
  };
}

export default function CityPage(props: PageProps<"/[city]">) {
  return (
    <Suspense fallback={<CityBoardSkeleton />}>
      <CityBoard params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function CityBoard({ params, searchParams }: Pick<PageProps<"/[city]">, "params" | "searchParams">) {
  const [{ city: citySlug }, sp] = await Promise.all([params, searchParams]);
  const city = await getCityBySlug(citySlug);
  if (!city) notFound();

  const profile = isProfileId(sp.profile) ? sp.profile : "nomad";
  const meta = PROFILES[profile];
  const [board, costs, cityTips] = await Promise.all([getCityBoard(city.id), getCityCostSnapshot(city.id), getTips(city.id)]);
  const cost = costs[profile];
  const ranked = rankForProfile(board, profile);
  const recommendedCount = ranked.filter((p) => p.stats[profile].recommended).length;
  const profileVotes = ranked.reduce((n, p) => n + p.stats[profile].votes, 0);
  // Without accounts nobody can vote or post tips, so zero counts and empty tip pages stay hidden.
  const showVotes = accountsEnabled || profileVotes > 0;
  const showTips = accountsEnabled || cityTips.length > 0;
  // Oldest first, so contacts keep the order they were added in.
  const rentals = cityTips
    .filter(({ tip }) => tip.kind === "rental" && tip.url)
    .sort((a, b) => a.tip.createdAt.getTime() - b.tip.createdAt.getTime());
  const stats = showVotes
    ? [
        { label: "Places", value: String(ranked.length) },
        { label: `Confirmed for ${meta.plural}`, value: String(recommendedCount) },
        { label: `${meta.label} votes`, value: String(profileVotes) },
        {
          label: "Median bed / month",
          value: cost.reports === 0 ? "—" : cost.medianMonthlyCostUsd === 0 ? "Free" : `$${cost.medianMonthlyCostUsd}`,
        },
      ]
    : [
        { label: "Places", value: String(ranked.length) },
        ...meta.needs.flatMap((cat) => {
          const n = ranked.filter((p) => p.category === cat).length;
          return n > 0 ? [{ label: CATEGORIES[cat].question, value: String(n) }] : [];
        }),
      ].slice(0, 4);
  const pins: MapPlace[] = ranked.flatMap((p) =>
    p.latitude !== null && p.longitude !== null
      ? [
          {
            slug: p.slug,
            name: p.name,
            category: p.category,
            categoryLabel: CATEGORIES[p.category].label,
            lat: p.latitude,
            lng: p.longitude,
            photo: p.photo,
            priceLevel: p.priceLevel,
            street: p.address ? p.address.split(",")[0].trim() : null,
            rating: p.stats[profile].votes > 0 ? { avg: p.stats[profile].avg, votes: p.stats[profile].votes, label: meta.plural } : null,
            href: `/${city.slug}/${p.slug}?profile=${profile}`,
          },
        ]
      : [],
  );

  return (
    <div className="space-y-8">
      <HeroBanner image={coverFor(city.slug)} credit={photoFor(city.slug)} alt={`${city.name}, ${city.country}`} eyebrow={city.country} title={city.name} subtitle={city.tagline}>
        <ProfileTabs basePath={`/${city.slug}`} active={profile} />
      </HeroBanner>

      <div className="space-y-4">
        <p className="text-lg">
          <span aria-hidden>{meta.emoji}</span> {meta.tagline}
        </p>
        <StatStrip items={stats} />
        <div className="flex flex-wrap items-center gap-2">
          {showTips ? (
            <Button variant="outline" render={<Link href={`/${city.slug}/tips?profile=${profile}`} />}>
              <Lightbulb className="size-4" /> Insider tips: groups, discounts, long-term deals
            </Button>
          ) : null}
          {accountsEnabled ? (
            <Button variant="ghost" render={<Link href={`/submit?city=${city.slug}`} />}>
              <Plus className="size-4" /> Add a place
            </Button>
          ) : null}
          {showVotes ? <span className="text-xs text-muted-foreground">Votes are weighted by stay length.</span> : null}
        </div>
      </div>

      {pins.length > 0 ? (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-sans text-3xl font-light tracking-[-0.03em]">On the map</h2>
            <span className="text-sm text-muted-foreground">Hover a pin to see the place</span>
          </div>
          <PlaceMap places={pins} />
        </section>
      ) : null}

      {rentals.length > 0 ? (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-sans text-3xl font-light tracking-[-0.03em]">
              <span aria-hidden>🏠</span> Where to rent an apartment
            </h2>
            <span className="text-sm text-muted-foreground">Channels to find a place</span>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rentals.map(({ tip }) => (
              <ContactCard key={tip.id} title={tip.title} body={tip.body} url={tip.url!} />
            ))}
          </div>
        </section>
      ) : null}

      {meta.needs.map((cat) => {
        const list = ranked.filter((p) => p.category === cat);
        if (list.length === 0) return null;
        return (
          <section key={cat} className="space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-sans text-3xl font-light tracking-[-0.03em]">
                <span aria-hidden>{CATEGORIES[cat].emoji}</span> {CATEGORIES[cat].question}
              </h2>
              <span className="text-sm text-muted-foreground">
                {list.filter((p) => p.stats[profile].recommended).length} of {list.length} confirmed
              </span>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((p) => (
                <PlaceCard key={p.id} place={p} citySlug={city.slug} profile={profile} />
              ))}
            </div>
          </section>
        );
      })}

      {ranked.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing here yet.{" "}
          {accountsEnabled ? (
            <>
              <Link className="underline" href={`/submit?city=${city.slug}`}>Add the first place</Link>.
            </>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
