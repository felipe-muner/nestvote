/**
 * Real photography for city covers, stored in public/img/cities (free Unsplash License, credited below).
 * A city without its own photo falls back to a general travel photo until one is added.
 */
type Photo = { src: string; by: string; profile: string; source: string };

const unsplash = (username: string) => `https://unsplash.com/@${username}?utm_source=nestvote&utm_medium=referral`;

export const CITY_PHOTOS: Record<string, Photo> = {
  "da-nang": { src: "/img/cities/da-nang.jpg", by: "Thach Tran", source: "Unsplash", profile: unsplash("thachtranvn") },
  "koh-phangan": { src: "/img/cities/koh-phangan.jpg", by: "Max Böttinger", source: "Unsplash", profile: unsplash("maxboettinger") },
  "chiang-mai": { src: "/img/cities/chiang-mai.jpg", by: "CJ", source: "Unsplash", profile: unsplash("c_j_") },
  lisbon: { src: "/img/cities/lisbon.jpg", by: "Liam McKay", source: "Unsplash", profile: unsplash("liammckay") },
  canggu: { src: "/img/cities/canggu.jpg", by: "Mentari Fbc", source: "Unsplash", profile: unsplash("mentari_fbc") },
  medellin: { src: "/img/cities/medellin.jpg", by: "Jimmy Hu", source: "Unsplash", profile: unsplash("woomantsing") },
};

const FALLBACK: Photo = { src: "/img/cities/hero.jpg", by: "Felix Rostig", source: "Unsplash", profile: unsplash("felixrstg") };

export function photoFor(slug: string): Photo {
  return CITY_PHOTOS[slug] ?? FALLBACK;
}

export function coverFor(slug: string): string {
  return photoFor(slug).src;
}

/** First slide of the home carousel (cities are listed by name), so the fallback and the carousel match. */
export const HERO_IMAGE = CITY_PHOTOS.canggu.src;
