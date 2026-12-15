/**
 * Da Nang: the first city with real places (is_sample = false), picked by Felipe, who lives there.
 * Descriptions only say what public listings confirm; ratings come from real votes, never from here.
 * Re-running is safe: the city and places are upserted by slug.
 *
 * Real contacts (apartment-rental WhatsApp groups, people on Facebook) are not committed: CLAUDE.md keeps real
 * people and group links out of the public repo. They live in scripts/private/da-nang-rentals.json (git-ignored)
 * and are loaded as tips when that file exists: [{ profile, kind, title, body, url }].
 * Run: pnpm db:da-nang
 */
import { existsSync, readFileSync } from "node:fs";
import { and, eq } from "drizzle-orm";
import { db } from "../lib/db";
import { cities, places, tips, type CategoryId, type ProfileId, type TipKind } from "../lib/db/schema";
import { slugify } from "../lib/slug";

type RealPlace = {
  name: string;
  category: CategoryId;
  description: string | null;
  address?: string;
  website?: string;
  /** 1 = very cheap, 4 = luxury; null when not known yet */
  priceLevel: number | null;
};

const CITY = {
  slug: "da-nang",
  name: "Da Nang",
  country: "Vietnam",
  region: "Central Vietnam",
  tagline: "A long beach, low prices, and a My An / An Thuong grid full of vegan cafés, gyms and saunas.",
  latitude: 16.054,
  longitude: 108.202,
};

const PLACES: RealPlace[] = [
  // Food
  {
    name: "Roots Plant-based Cafe",
    category: "food",
    description: "Vegan café near My Khe Beach, open since 2018: smoothie bowls, buddha bowls, wraps, hummus toast and vegan burgers.",
    address: "266 Trần Bạch Đằng, Ngũ Hành Sơn",
    website: "https://rootsplantbasedcafe.com",
    priceLevel: 2,
  },
  {
    name: "Kurumi",
    category: "food",
    description: "All-vegan restaurant near the beach with Italian, Slavic and raw influences: poke and burrito bowls, tofu benedict, smoothie bowls and cheesecake. Cosy, but not fast.",
    address: "17/22 Mỹ Đa Đông 12, Ngũ Hành Sơn",
    website: "https://kurumi.vn",
    priceLevel: 2,
  },
  {
    name: "iVegan",
    category: "food",
    description: "Bright, minimal plant-based restaurant in the An Thuong area with a creative menu.",
    address: "Lô 31 An Thượng 4, Ngũ Hành Sơn",
    website: "https://ivegansupershop.com",
    priceLevel: 2,
  },
  {
    name: "Loving Vegan",
    category: "food",
    description: "Vegan Vietnamese and western dishes at low prices, with a big indoor space. Known for its mì Quảng and teriyaki tofu.",
    address: "61 Lê Quang Đạo, Ngũ Hành Sơn",
    priceLevel: 1,
  },
  {
    name: "Leafy Kitchen",
    category: "food",
    description: "Small healthy-food bistro with fresh juices and good coffee. Mains around 100,000–200,000 VND.",
    address: "42 An Mỹ, Ngũ Hành Sơn",
    priceLevel: 2,
  },
  {
    name: "Mesala",
    category: "food",
    description: "Healthy salad restaurant. Around 100,000–200,000 VND. Opens at 10am.",
    address: "01 An Thượng 11, Ngũ Hành Sơn",
    website: "https://mesala.vn",
    priceLevel: 2,
  },
  {
    name: "Mộc Quán Seafood",
    category: "food",
    description:
      "Rustic seafood restaurant near My Khe Beach, listed in the MICHELIN Guide. Live seafood from the tank, outdoor tables under fairy lights; known for lobster in garlic butter. Open 10:30am–10:30pm. Book ahead to skip the queue.",
    address: "26 Tô Hiến Thành, An Hải",
    website: "https://mocseafood.com",
    priceLevel: 2,
  },

  // Train & recover
  {
    name: "Cham Riverside",
    category: "wellness",
    description: "Big riverside spa by Hoa Xuan Bridge: Japanese-style onsen, a Korean jjimjilbang with 11 themed sauna rooms, a snow room and the Red Dao herbal bath. Packages from about 499,000 VND.",
    address: "05 Lê Quang Hòa, Hòa Xuân",
    website: "https://chamriverside.com",
    priceLevel: 2,
  },
  {
    name: "Hideout Wellness Venue & Spa",
    category: "wellness",
    description: "Co-ed social bathhouse: hybrid sauna, cold plunge (cold, but not an ice bath), hot bath and outdoor pool. Swimwear on; towels and lockers provided. Book ahead.",
    address: "FPT City, Lot 6 B3, 37 Residence, Ngũ Hành Sơn",
    website: "https://hideoutwellness.com",
    priceLevel: null,
  },
  {
    name: "Wonder Fitness",
    category: "wellness",
    description: "Gym with group classes: yoga, zumba, boxing and more.",
    address: "Ngũ Hành Sơn road, near Mỹ An (26RR+W7)",
    // No website: wonderfitness.vn does not load (checked 2026-12-07).
    priceLevel: 2,
  },
  {
    name: "My An Sport Center",
    category: "wellness",
    description: "Local sports centre in My An with a swimming pool.",
    address: "30 An Thượng 9, Ngũ Hành Sơn",
    priceLevel: 1,
  },
  {
    name: "TamTayGym",
    category: "wellness",
    description: "Well-rated, women-owned gym in the middle of An Thuong, open until 9pm.",
    address: "11 An Thượng 3, Ngũ Hành Sơn",
    website: "https://tamtaygym.com",
    priceLevel: null,
  },
  {
    name: "PIG GYM",
    category: "wellness",
    description: "Local gym in the middle of My An. Quieter around midday. Day pass around 100,000 VND, a month around 500,000 VND.",
    address: "33 Đỗ Bá, Ngũ Hành Sơn",
    priceLevel: 1,
  },
  {
    name: "Lotus Smile Dental Clinic",
    category: "health",
    description:
      "Modern dental clinic for locals and international visitors, with English-speaking staff. Teeth whitening, veneers and implants; book online on its website.",
    address: "104 Hoàng Hoa Thám, Thanh Khê",
    website: "https://lotussmiledental.com",
    priceLevel: null,
  },
];

/**
 * Photos published by each place itself (its website, Facebook page or owner photos on Google Maps),
 * stored in public/img/places/da-nang and credited to the place.
 */
/** `file` overrides the default `<slug>.jpg`; a new name also skips image caches when a photo is replaced. */
const PHOTOS: Record<string, { credit: string; url: string; file?: string }> = {
  "loving-vegan": { credit: "Loving Vegan", url: "https://www.facebook.com/LovingVeganRestaurant/" },
  "pig-gym": { credit: "PIG GYM", url: "https://www.facebook.com/piggym1" },
  "lotus-smile-dental-clinic": { credit: "Lotus Smile Dental", url: "https://lotussmiledental.com" },
  "my-an-sport-center": { credit: "My An Sport Center", url: "https://www.facebook.com/myansportcenter/" },
  "leafy-kitchen": { credit: "Leafy Kitchen", url: "https://www.google.com/maps/search/Leafy+Kitchen+Healthy+Foods+%26+Drink+Da+Nang" },
  "wonder-fitness": { credit: "Wonder Fitness", url: "https://www.google.com/maps/search/Wonder+Fitness+Center+Da+Nang" },
  "roots-plant-based-cafe": { credit: "Roots Plant-based Cafe", url: "https://rootsplantbasedcafe.com" },
  kurumi: { credit: "Kurumi", url: "https://kurumi.vn" },
  ivegan: { credit: "iVegan", url: "https://ivegansupershop.com" },
  mesala: { credit: "Mesala", url: "https://mesala.vn" },
  "moc-quan-seafood": { credit: "Mộc Quán Seafood", url: "https://mocseafood.com/moc-da-nang" },
  "cham-riverside": { credit: "Cham Riverside", url: "https://chamriverside.com" },
  "hideout-wellness-venue-spa": { credit: "Hideout Wellness", url: "https://hideoutwellness.com", file: "hideout-pool.jpg" },
  tamtaygym: { credit: "TamTay Gym", url: "https://tamtaygym.com" },
};

/** Pin positions, read from each place's Google Maps listing. */
const COORDS: Record<string, [number, number]> = {
  "roots-plant-based-cafe": [16.0486741, 108.2477863],
  kurumi: [16.0456987, 108.2478571],
  ivegan: [16.0487676, 108.2464587],
  "loving-vegan": [16.0538197, 108.2445011],
  "leafy-kitchen": [16.0632408, 108.2310503],
  mesala: [16.0482612, 108.2426424],
  "moc-quan-seafood": [16.0640292, 108.2415578],
  "cham-riverside": [16.0240487, 108.2250006],
  "hideout-wellness-venue-spa": [15.9709569, 108.2644013],
  "wonder-fitness": [16.0422397, 108.2407284],
  "my-an-sport-center": [16.0482172, 108.2443527],
  tamtaygym: [16.0494093, 108.2468285],
  "pig-gym": [16.0514995, 108.2458504],
  "lotus-smile-dental-clinic": [16.0675314, 108.2098769],
};

async function main() {
  const [city] = await db
    .insert(cities)
    .values(CITY)
    .onConflictDoUpdate({ target: cities.slug, set: { ...CITY } })
    .returning();

  for (const p of PLACES) {
    const slug = slugify(p.name);
    const photo = PHOTOS[slug];
    const values = {
      cityId: city.id,
      slug,
      name: p.name,
      category: p.category,
      description: p.description,
      address: p.address ?? null,
      website: p.website ?? null,
      priceLevel: p.priceLevel,
      photo: photo ? `/img/places/da-nang/${photo.file ?? `${slug}.jpg`}` : null,
      photoCredit: photo?.credit ?? null,
      photoCreditUrl: photo?.url ?? null,
      latitude: COORDS[slug]?.[0] ?? null,
      longitude: COORDS[slug]?.[1] ?? null,
      isSample: false,
    };
    await db
      .insert(places)
      .values(values)
      .onConflictDoUpdate({ target: [places.cityId, places.slug], set: values });
  }

  const n = await db.$count(places, eq(places.cityId, city.id));
  console.log(`Da Nang: ${n} places`);

  const privateFile = new URL("./private/da-nang-rentals.json", import.meta.url);
  if (existsSync(privateFile)) {
    const contacts = JSON.parse(readFileSync(privateFile, "utf8")) as { profile: ProfileId; kind: TipKind; title: string; body: string; url: string }[];
    for (const c of contacts) {
      const values = { cityId: city.id, profile: c.profile, kind: c.kind, title: c.title, body: c.body, url: c.url, isSample: false };
      const [existing] = await db.select({ id: tips.id }).from(tips).where(and(eq(tips.cityId, city.id), eq(tips.url, c.url)));
      if (existing) await db.update(tips).set(values).where(eq(tips.id, existing.id));
      else await db.insert(tips).values(values);
    }
    console.log(`Da Nang: ${contacts.length} contacts from scripts/private`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
