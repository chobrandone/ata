import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { PageHero, Section } from "@/components/sections/common";
import { db } from "@/lib/data/store";
import { formatDate } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const a = db().articles.find((x) => x.slug === slug);
  const locale = await getLocale();
  if (!a) return {};
  const fr = locale === "fr";
  return { title: fr ? a.titleFr : a.titleEn, description: fr ? a.summaryFr : a.summaryEn, openGraph: { type: "article", publishedTime: a.publishedAt } };
}

export default async function Article({ params }: { params: Params }) {
  const { slug } = await params;
  const a = db().articles.find((x) => x.slug === slug);
  if (!a) notFound();
  const t = await getTranslations();
  const locale = await getLocale();
  const fr = locale === "fr";
  const body = fr ? a.bodyFr : a.bodyEn;
  return (
    <>
      <PageHero eyebrow={`${a.kind} · ${formatDate(a.publishedAt, locale)}`} title={fr ? a.titleFr : a.titleEn} sub={fr ? a.summaryFr : a.summaryEn} />
      <Section>
        <div className="prose-ata mx-auto max-w-2xl">
          {body ? body.split("\n\n").map((p, i) => <p key={i}>{p}</p>) : (
            <p className="rounded-2xl border border-dashed border-border p-6 text-center">{fr ? "Article complet en cours de rédaction par le trade desk." : "Full article being written by the trade desk."}</p>
          )}
          <Link href="/resources#news" className="mt-8 inline-flex items-center gap-1.5 font-semibold text-primary"><ArrowLeft className="size-4" aria-hidden /> {t("resources.news")}</Link>
        </div>
      </Section>
    </>
  );
}
