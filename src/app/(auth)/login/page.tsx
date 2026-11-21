import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { DemoAccounts, GoogleButton, LoginForm } from "@/components/auth/forms";
import { db } from "@/lib/data/store";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("loginTitle"), robots: { index: false } };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const t = await getTranslations();
  const demo = !process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.ATA_DEMO_LOGIN !== "false";
  const d = db();
  const accounts = demo
    ? d.users.map((u) => {
        const c = d.companies.find((x) => x.id === u.companyId);
        const role = u.staffRole ? t(`roles.${u.staffRole}`) : c ? `${c.roles.map((r) => t(`roles.${r}`)).join(", ")} · ${t(`states.${c.state}`)}` : "";
        return { id: u.id, label: c?.displayName.replace(/^Demo \w+ · /, "") ?? u.fullName, role };
      })
    : [];
  return (
    <div className="w-full max-w-lg animate-[fadeUp_400ms_var(--ease-out)]">
      <h1 className="font-display text-3xl font-extrabold">{t("auth.loginTitle")}</h1>
      <p className="mt-2 text-muted-foreground">{t("auth.loginSub")}</p>
      <div className="mt-8 space-y-4">
        <GoogleButton />
        <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
        <LoginForm next={next} />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">{t("auth.noAccount")} <Link href="/signup" className="font-semibold text-primary hover:underline">{t("common.joinNow")}</Link></p>
      {demo ? <div className="mt-8"><DemoAccounts accounts={accounts} /></div> : null}
    </div>
  );
}
