import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ShieldCheck, Lock, Languages } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { StaticGlobe } from "@/components/brand/globe";
import { LanguageSwitch } from "@/components/layout/switchers";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="hero-surface mesh-navy relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col">
        <div aria-hidden className="pattern-dots absolute inset-0 opacity-50" />
        <Link href="/" className="relative w-fit"><Logo onDark /></Link>
        <div className="relative my-auto">
          <StaticGlobe label={t("hero.globeLabel")} className="mx-auto w-[min(100%,380px)] animate-float" />
          <h2 className="mt-8 max-w-md font-display text-3xl font-extrabold leading-tight">{t("hero.headline")}</h2>
          <ul className="mt-6 space-y-3 text-sm text-white/75">
            <li className="flex gap-2"><ShieldCheck className="size-5 text-trade-green" aria-hidden />{t("levels.sub")}</li>
            <li className="flex gap-2"><Lock className="size-5 text-sky" aria-hidden />{t("chat.masked")}</li>
            <li className="flex gap-2"><Languages className="size-5 text-gold" aria-hidden />English · Français</li>
          </ul>
        </div>
      </aside>
      <div className="flex flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <Link href="/" className="lg:invisible"><Logo /></Link>
          <LanguageSwitch />
        </div>
        <main id="main" className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
