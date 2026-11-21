import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { AlertTriangle } from "lucide-react";
import { PageHero, Section } from "@/components/sections/common";
import { LEGAL } from "@/lib/content/legal";

type Params = Promise<{ doc: string }>;

export function generateStaticParams() {
  return Object.keys(LEGAL).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { doc } = await params;
  const d = LEGAL[doc];
  return d ? { title: d[(await getLocale()) === "fr" ? "fr" : "en"].title } : {};
}

export default async function LegalDoc({ params }: { params: Params }) {
  const { doc } = await params;
  const d = LEGAL[doc];
  if (!d) notFound();
  const t = await getTranslations("legal");
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const content = d[locale];
  return (
    <>
      <PageHero eyebrow={t("title")} title={content.title} />
      <Section>
        <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[220px_1fr]">
          <nav aria-label={t("title")} className="lg:sticky lg:top-28 lg:self-start">
            <ul className="space-y-1 text-sm">
              {Object.entries(LEGAL).map(([slug, x]) => (
                <li key={slug}><Link href={`/legal/${slug}`} aria-current={slug === doc ? "page" : undefined} className="block rounded-lg px-3 py-2 hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:font-semibold aria-[current=page]:text-primary">{x[locale].title}</Link></li>
              ))}
            </ul>
          </nav>
          <article className="prose-ata">
            <p className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm !text-warning-foreground"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{t("draft")}</p>
            {content.sections.map(([h, ps]) => (
              <section key={h}>
                <h2>{h}</h2>
                {ps.length > 1 ? <ul>{ps.map((p) => <li key={p}>{p}</li>)}</ul> : <p>{ps[0]}</p>}
              </section>
            ))}
          </article>
        </div>
      </Section>
    </>
  );
}
