import { getTranslations } from "next-intl/server";
import { ShieldCheck } from "lucide-react";

export default async function OversightIndex() {
  const t = await getTranslations("chat");
  return (
    <div className="hidden h-full flex-col items-center justify-center gap-3 p-8 text-center lg:flex">
      <ShieldCheck className="size-10 text-primary" aria-hidden />
      <p className="font-display text-xl font-bold">{t("selectThread")}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{t("staffView")}</p>
    </div>
  );
}
