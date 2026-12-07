import Image from "next/image";
import type { ReactNode } from "react";

/** Contained photo banner used on city, place and tips pages. */
export function HeroBanner({
  image,
  alt,
  eyebrow,
  title,
  subtitle,
  children,
  compact = false,
  credit,
  inset,
}: {
  image: string;
  alt: string;
  eyebrow?: ReactNode;
  title: string;
  subtitle?: string | null;
  children?: ReactNode;
  compact?: boolean;
  /** Photographer credit, shown small in the corner. */
  credit?: { by: string; profile: string; source?: string };
  /**
   * A smaller photo (a place's own picture) shown framed on the right on wide screens, over `image`, so it is
   * never stretched past its resolution. On phones it fills the banner instead.
   */
  inset?: { src: string; alt: string; credit?: { by: string; profile: string } };
}) {
  const height = compact ? (inset ? "h-64 sm:h-72 md:h-80" : "h-64 sm:h-72") : "h-80 sm:h-[26rem]";
  const background = (
    <Image src={image} alt={alt} fill priority sizes="(min-width: 1400px) 1400px, 100vw" className="object-cover motion-safe:animate-[kenburns_38s_ease-in-out_infinite_alternate]" />
  );
  return (
    <section className={`relative overflow-hidden rounded-[32px] ring-1 ring-white/15 ${height}`}>
      {inset ? (
        <>
          <div className="absolute inset-0 hidden md:block">{background}</div>
          <div className="absolute inset-0 md:hidden">
            <Image src={inset.src} alt={inset.alt} fill priority sizes="100vw" className="object-cover" />
          </div>
        </>
      ) : (
        background
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#061109] via-[#061109]/40 to-transparent" />
      {inset ? (
        <figure className="absolute right-8 top-1/2 hidden aspect-[4/3] w-[340px] -translate-y-1/2 overflow-hidden rounded-2xl shadow-[0_30px_70px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/20 md:block lg:right-10">
          <Image src={inset.src} alt={inset.alt} fill sizes="340px" className="object-cover" />
          {inset.credit ? (
            <figcaption className="absolute bottom-2 left-2">
              <a
                href={inset.credit.profile}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-black/45 px-2.5 py-1 text-[10px] text-white/75 backdrop-blur transition-colors hover:text-white"
              >
                Photo: {inset.credit.by}
              </a>
            </figcaption>
          ) : null}
        </figure>
      ) : null}
      <div className={`absolute inset-x-0 bottom-0 p-6 text-white sm:p-10 ${inset ? "md:pr-[400px]" : ""}`}>
        {eyebrow ? <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-white/70">{eyebrow}</div> : null}
        <h1 className="font-sans text-4xl font-light leading-[1.02] tracking-[-0.04em] sm:text-6xl">{title}</h1>
        {subtitle ? <p className="mt-3 max-w-2xl text-base text-white/75 sm:text-lg">{subtitle}</p> : null}
        {children ? <div className="mt-5">{children}</div> : null}
      </div>
      {credit ? (
        <a
          href={credit.profile}
          target="_blank"
          rel="noopener noreferrer"
          className={`absolute right-4 top-4 rounded-full bg-black/35 px-2.5 py-1 text-[10px] text-white/70 backdrop-blur transition-colors hover:text-white sm:right-6 sm:top-5 ${inset ? "hidden md:block md:left-6 md:right-auto lg:left-10" : ""}`}
        >
          Photo: {credit.by}
          {credit.source ? ` / ${credit.source}` : null}
        </a>
      ) : null}
      {inset?.credit ? (
        <a
          href={inset.credit.profile}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute right-4 top-4 rounded-full bg-black/35 px-2.5 py-1 text-[10px] text-white/70 backdrop-blur transition-colors hover:text-white sm:right-6 sm:top-5 md:hidden"
        >
          Photo: {inset.credit.by}
        </a>
      ) : null}
    </section>
  );
}
