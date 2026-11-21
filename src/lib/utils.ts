import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(iso: string | undefined, locale: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { timeZone: "Africa/Douala", ...opts }).format(new Date(iso));
}

export function formatMoney(amount: number | null | undefined, currency: string, locale: string) {
  if (amount == null) return null;
  return new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

export function isoDateInDays(days: number) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

export function relativeTime(iso: string, locale: string) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}

export const COUNTRY_NAMES: Record<string, { en: string; fr: string }> = {
  CM: { en: "Cameroon", fr: "Cameroun" },
  GH: { en: "Ghana", fr: "Ghana" },
  KE: { en: "Kenya", fr: "Kenya" },
  CI: { en: "Côte d'Ivoire", fr: "Côte d'Ivoire" },
  SN: { en: "Senegal", fr: "Sénégal" },
  TZ: { en: "Tanzania", fr: "Tanzanie" },
  NG: { en: "Nigeria", fr: "Nigéria" },
  UG: { en: "Uganda", fr: "Ouganda" },
  ET: { en: "Ethiopia", fr: "Éthiopie" },
  US: { en: "United States", fr: "États-Unis" },
  FR: { en: "France", fr: "France" },
};

export const countryName = (code: string, locale: string) =>
  COUNTRY_NAMES[code]?.[locale === "fr" ? "fr" : "en"] ?? code;

/** Flag emoji are not rendered on Windows (they show as letters), so flags are omitted; the country name is always shown. */
export const flag = (code: string) => (code ? "" : "");
