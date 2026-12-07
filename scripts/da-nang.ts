/**
 * Da Nang: the first city with real places (is_sample = false), picked by Felipe, who lives there.
 * Descriptions only say what public listings confirm; ratings come from real votes, never from here.
 * Re-running is safe: the city and places are upserted by slug.
 * Run: pnpm db:da-nang
 */
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { cities, places, type CategoryId } from "../lib/db/schema";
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
    website: "https://wonderfitness.vn",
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
];

/**
 * Photos published by each place on its own website, stored in public/img/places/da-nang and credited
 * to the place. Places that only have a Facebook page show a designed fallback until a photo is added.
 */
const PHOTOS: Record<string, { credit: string; url: string }> = {
  "roots-plant-based-cafe": { credit: "Roots Plant-based Cafe", url: "https://rootsplantbasedcafe.com" },
  kurumi: { credit: "Kurumi", url: "https://kurumi.vn" },
  ivegan: { credit: "iVegan", url: "https://ivegansupershop.com" },
  mesala: { credit: "Mesala", url: "https://mesala.vn" },
  "cham-riverside": { credit: "Cham Riverside", url: "https://chamriverside.com" },
  "hideout-wellness-venue-spa": { credit: "Hideout Wellness", url: "https://hideoutwellness.com" },
  tamtaygym: { credit: "TamTay Gym", url: "https://tamtaygym.com" },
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
      photo: photo ? `/img/places/da-nang/${slug}.jpg` : null,
      photoCredit: photo?.credit ?? null,
      photoCreditUrl: photo?.url ?? null,
      isSample: false,
    };
    await db
      .insert(places)
      .values(values)
      .onConflictDoUpdate({ target: [places.cityId, places.slug], set: values });
  }

  const n = await db.$count(places, eq(places.cityId, city.id));
  console.log(`Da Nang: ${n} places`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
