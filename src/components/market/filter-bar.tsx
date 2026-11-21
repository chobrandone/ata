"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { Input, Select } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

/** URL-driven filters so results are server-rendered, shareable and work without JS for the initial load. */
export function FilterBar({ categories, countries }: { categories: { id: string; label: string }[]; countries: { code: string; label: string }[] }) {
  const t = useTranslations("marketplace");
  const tc = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = React.useTransition();
  const [q, setQ] = React.useState(params.get("q") ?? "");

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    start(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  React.useEffect(() => {
    const id = setTimeout(() => {
      if ((params.get("q") ?? "") !== q) update("q", q || null);
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const active = ["q", "category", "country", "level", "ata"].some((k) => params.get(k));

  return (
    <div className="glass sticky top-20 z-20 rounded-2xl p-3 shadow-soft" aria-busy={pending}>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-2 md:grid-cols-[1.6fr_1fr_1fr_1fr_auto] md:items-center">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="f-q" className="sr-only">{tc("search")}</label>
          <Input id="f-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-10" />
        </div>
        <div>
          <label htmlFor="f-cat" className="sr-only">{tc("category")}</label>
          <Select id="f-cat" value={params.get("category") ?? ""} onChange={(e) => update("category", e.target.value || null)}>
            <option value="">{t("allCategories")}</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </Select>
        </div>
        <div>
          <label htmlFor="f-country" className="sr-only">{tc("country")}</label>
          <Select id="f-country" value={params.get("country") ?? ""} onChange={(e) => update("country", e.target.value || null)}>
            <option value="">{t("allCountries")}</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
          </Select>
        </div>
        <div>
          <label htmlFor="f-level" className="sr-only">{t("minLevel")}</label>
          <Select id="f-level" value={params.get("level") ?? ""} onChange={(e) => update("level", e.target.value || null)}>
            <option value="">{t("anyLevel")}</option>
            <option value="2">L2+ · {t("minLevel")}</option>
            <option value="3">L3+ · {t("minLevel")}</option>
            <option value="4">L4 · {t("ataOnly")}</option>
          </Select>
        </div>
        {active ? (
          <Button type="button" variant="ghost" onClick={() => { setQ(""); start(() => router.replace(pathname, { scroll: false })); }}>
            <X aria-hidden /> {tc("clear")}
          </Button>
        ) : <span className="hidden md:block md:w-[88px]" />}
      </form>
    </div>
  );
}
