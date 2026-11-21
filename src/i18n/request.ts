import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";

export const locales = ["en", "fr"] as const;
export type AppLocale = (typeof locales)[number];
export const LOCALE_COOKIE = "ATA_LOCALE";

export default getRequestConfig(async () => {
  const jar = await cookies();
  let locale = jar.get(LOCALE_COOKIE)?.value as AppLocale | undefined;
  if (!locale || !locales.includes(locale)) {
    const accept = (await headers()).get("accept-language") ?? "";
    locale = accept.toLowerCase().startsWith("fr") ? "fr" : "en";
  }
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    timeZone: "Africa/Douala",
  };
});
