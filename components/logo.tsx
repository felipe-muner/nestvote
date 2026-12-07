import { cn } from "@/lib/utils";

/**
 * NestVote mark: a nest (bowl) with a checkmark rising out of it, in one colour.
 * The notch in the bowl is part of the path, not a mask, so the mark sits on any background
 * and renders inside next/og share images.
 */
export const MARK_BOWL = "M6 34H19.3L23.9 38.6A6.5 6.5 0 0 0 33.35 38.32L37.2 34H58A26 22 0 0 1 6 34Z";
export const MARK_CHECK = "M20 25.5L28.5 34L49 11";
export const BRAND_GREEN = "#34D399";

export function LogoMark({ size = 28, color = BRAND_GREEN, className }: { size?: number; color?: string; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="NestVote"
      className={className}
    >
      <path d={MARK_BOWL} fill={color} />
      <path d={MARK_CHECK} stroke={color} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Mark + wordmark, one colour for the word so it reads as a single logo. */
export function Logo({ className, markSize = 26 }: { className?: string; markSize?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark size={markSize} />
      <span className="font-sans text-[18px] font-bold tracking-[-0.035em]">NestVote</span>
    </span>
  );
}
