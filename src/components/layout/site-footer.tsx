import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Mail, MapPin, Clock } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitch } from "./switchers";

export async function SiteFooter() {
  const t = await getTranslations();
  const cols: { title: string; links: [string, string][] }[] = [
    {
      title: t("footer.platform"),
      links: [
        [t("nav.marketplace"), "/marketplace"],
        [t("nav.items.directory.0"), "/suppliers"],
        [t("nav.academy"), "/academy"],
        [t("nav.dealRoom"), "/deal-room"],
        [t("nav.items.services.0"), "/trade-services"],
        [t("membership.eyebrow"), "/membership"],
        [t("verificationPage.eyebrow"), "/verification"],
      ],
    },
    {
      title: t("footer.audiences"),
      links: [
        [t("topStrip.buyers"), "/for-buyers"],
        [t("topStrip.suppliers"), "/for-suppliers"],
        [t("topStrip.financiers"), "/for-financiers"],
        [t("nav.logistics"), "/for-logistics"],
      ],
    },
    {
      title: t("footer.resources"),
      links: [
        ["AGOA", "/resources#agoa"],
        [t("nav.items.afcfta.0"), "/resources#afcfta"],
        [t("nav.items.tools.0"), "/resources#tools"],
        [t("nav.items.events.0"), "/resources#events"],
        [t("nav.items.news.0"), "/resources#news"],
      ],
    },
    {
      title: t("footer.company"),
      links: [
        [t("about.eyebrow"), "/about"],
        [t("nav.contact"), "/contact"],
        [t("legal.terms"), "/legal/terms"],
        [t("legal.privacy"), "/legal/privacy"],
        [t("legal.rules"), "/legal/membership-rules"],
        [t("legal.complaints"), "/legal/complaints"],
      ],
    },
  ];

  return (
    <footer className="relative overflow-hidden bg-navy-950 text-white/75">
      <div aria-hidden className="pattern-dots absolute inset-0 opacity-40" />
      <div className="container-x relative grid gap-10 py-16 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="max-w-sm">
          <Logo onDark />
          <p className="mt-5 text-sm leading-relaxed">{t("footer.about")}</p>
          <h2 className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-white">{t("footer.talk")}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-sky" aria-hidden />{t("contact.address")}</li>
            <li className="flex gap-2"><Mail className="mt-0.5 size-4 shrink-0 text-sky" aria-hidden />{t("contact.emailValue")}</li>
            <li className="flex gap-2"><Clock className="mt-0.5 size-4 shrink-0 text-sky" aria-hidden />{t("contact.hours")}</li>
          </ul>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white">{c.title}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="inline-block py-0.5 transition-colors hover:text-sky">{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-col items-start justify-between gap-4 py-6 text-xs sm:flex-row sm:items-center">
          <p>{t("footer.rights", { year: new Date().getFullYear() })} · {t("footer.demoNotice")}</p>
          <LanguageSwitch onDark />
        </div>
      </div>
    </footer>
  );
}
