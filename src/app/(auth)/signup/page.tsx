import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { GoogleButton, SignupForm } from "@/components/auth/forms";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("signupTitle"), description: t("signupSub") };
}

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ role?: string; plan?: string }> }) {
  const { role, plan } = await searchParams;
  const t = await getTranslations();
  return (
    <div className="w-full max-w-2xl py-6 animate-[fadeUp_400ms_var(--ease-out)]">
      <h1 className="font-display text-3xl font-extrabold">{t("auth.signupTitle")}</h1>
      <p className="mt-2 text-muted-foreground">{t("auth.signupSub")}</p>
      <div className="mt-8 space-y-5">
        <GoogleButton />
        <SignupForm defaultRole={role} plan={plan} />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">{t("auth.haveAccount")} <Link href="/login" className="font-semibold text-primary hover:underline">{t("common.login")}</Link></p>
    </div>
  );
}
