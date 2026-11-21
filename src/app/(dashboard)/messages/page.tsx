import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Lock, MessagesSquare } from "lucide-react";
import { getViewer } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Messages" };

export default async function MessagesIndex() {
  const t = await getTranslations();
  const v = await getViewer();
  const gated = v && !v.isStaff && !v.canTrade;
  return (
    <div className="hidden h-full flex-col items-center justify-center gap-4 p-8 text-center lg:flex">
      <div className="relative">
        <span aria-hidden className="absolute inset-0 animate-[pulseRing_2.4s_ease-out_infinite] rounded-full bg-primary/20" />
        <span className="relative inline-flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">{gated ? <Lock className="size-7" /> : <MessagesSquare className="size-7" />}</span>
      </div>
      <p className="font-display text-xl font-bold">{t("chat.selectThread")}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{gated && v?.blocker ? t(`gate.blockers.${v.blocker}`) : t("chat.banner")}</p>
      {gated ? <Button asChild data-testid="subscribe-to-chat"><Link href="/membership?audience=buyer">{t("gate.subscribeToChat")}</Link></Button> : null}
    </div>
  );
}
