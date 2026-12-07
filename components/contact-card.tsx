import { ArrowUpRight, ExternalLink, MessageCircle, UserRound, type LucideIcon } from "lucide-react";

/** What a contact link is, from its address, so the card can say where it leads. */
function platformOf(url: string): { label: string; cta: string; icon: LucideIcon; tone: string } {
  const host = new URL(url).hostname;
  if (host === "chat.whatsapp.com" || host.endsWith("whatsapp.com"))
    return { label: "WhatsApp group", cta: "Join the group", icon: MessageCircle, tone: "bg-emerald-500/15 text-emerald-300" };
  if (host.endsWith("facebook.com"))
    return { label: "Facebook", cta: "Message on Facebook", icon: UserRound, tone: "bg-sky-500/15 text-sky-300" };
  return { label: host.replace(/^www\./, ""), cta: "Open link", icon: ExternalLink, tone: "bg-white/10 text-white/80" };
}

/** A person or group to contact (e.g. for renting an apartment), opening the link in a new tab. */
export function ContactCard({ title, body, url }: { title: string; body: string | null; url: string }) {
  const p = platformOf(url);
  const Icon = p.icon;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="group flex items-start gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-5 transition duration-300 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.05]"
    >
      <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${p.tone}`}>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] uppercase tracking-wide text-white/45">{p.label}</span>
        <span className="mt-0.5 block text-lg font-semibold leading-snug tracking-[-0.02em] text-white">{title}</span>
        {body ? <span className="mt-1 block text-sm leading-relaxed text-white/60">{body}</span> : null}
        <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-300 transition-colors group-hover:text-emerald-200">
          {p.cta} <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </span>
    </a>
  );
}
