import { getTranslations } from "next-intl/server";
import { HeaderServer } from "@/components/layout/header-server";
import { SiteFooter } from "@/components/layout/site-footer";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("common");
  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded-full bg-gold px-4 py-2 font-semibold text-navy-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        {t("skipToContent")}
      </a>
      <HeaderServer />
      <main id="main" tabIndex={-1} className="focus:outline-none">{children}</main>
      <SiteFooter />
    </>
  );
}
