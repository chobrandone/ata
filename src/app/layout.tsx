import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { Providers } from "@/components/layout/providers";
import "./globals.css";

// Body font uses display:optional: on slow networks the metric-matched fallback stays,
// so text never re-paints late (protects LCP and avoids layout jumps).
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "optional" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", weight: ["600", "700", "800"], display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const locale = await getLocale();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: t("title"), template: "%s · ATA Trade Hub" },
    description: t("description"),
    applicationName: "ATA Trade Hub",
    openGraph: {
      type: "website",
      siteName: "ATA Trade Hub",
      title: t("title"),
      description: t("description"),
      locale: locale === "fr" ? "fr_FR" : "en_US",
      alternateLocale: locale === "fr" ? "en_US" : "fr_FR",
    },
    twitter: { card: "summary_large_image", title: t("title"), description: t("description") },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#071931" },
    { media: "(prefers-color-scheme: dark)", color: "#040f20" },
  ],
  width: "device-width",
  initialScale: 1,
};

/** Namespaces needed by Client Components. Server-only copy (page bodies) is not shipped to the browser. */
const CLIENT_NAMESPACES = ["common", "nav", "topStrip", "gate", "chat", "auth", "onboarding", "roles", "states", "membership", "dashboard", "marketplace", "levels", "contact", "academy", "resources", "categories", "instruments", "admin", "dealRoom", "legal", "audience", "home", "verify", "report", "service"] as const;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const all = await getMessages();
  const messages = Object.fromEntries(CLIENT_NAMESPACES.map((k) => [k, k === "home" ? { brief: (all.home as Record<string, unknown>).brief } : k === "audience" ? { logistics: { modes: (all.audience as Record<string, Record<string, unknown>>).logistics.modes }, financiers: { instruments: (all.audience as Record<string, Record<string, unknown>>).financiers.instruments } } : all[k]]));
  return (
    <html lang={locale} className={`${inter.variable} ${manrope.variable}`} suppressHydrationWarning>
      <head>
        {/* Marks JS as available before first paint, so scroll reveals never hide content for no-JS users or crawlers */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="min-h-dvh">
        <NextIntlClientProvider messages={messages}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
