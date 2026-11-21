"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FileText, FlaskConical, Lock, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startInquiryAction } from "@/app/actions/chat";

/**
 * Chat / quote / sample buttons. Buyers who cannot trade see "Subscribe to chat",
 * linking to plans. The server re-checks access in startInquiryAction.
 */
export function ContactActions({ supplierId, productId, canChat, blockerText, isOwn }: { supplierId: string; productId?: string; canChat: boolean; blockerText?: string; isOwn?: boolean }) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, start] = React.useTransition();
  if (isOwn) return null;
  if (!canChat) {
    return (
      <div className="space-y-3">
        <Button asChild size="lg" variant="gold" className="w-full" data-testid="subscribe-to-chat">
          <Link href="/membership?audience=buyer"><Lock aria-hidden /> {t("gate.subscribeToChat")}</Link>
        </Button>
        {blockerText ? <p className="text-sm text-muted-foreground" role="note">{blockerText}</p> : null}
      </div>
    );
  }
  const go = (intent: "inquiry" | "quote" | "sample") =>
    start(async () => {
      const res = await startInquiryAction({ supplierId, productId, intent });
      if (!res.ok) {
        toast.error(res.error ?? t("common.errorTitle"));
        return;
      }
      router.push(`/messages/${res.threadId}`);
    });
  return (
    <div className="grid gap-2">
      <Button size="lg" onClick={() => go("inquiry")} disabled={pending} data-testid="chat-with-supplier"><MessageSquare aria-hidden /> {t("gate.chat")}</Button>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => go("quote")} disabled={pending}><FileText aria-hidden /> {t("marketplace.requestQuote")}</Button>
        <Button variant="outline" onClick={() => go("sample")} disabled={pending}><FlaskConical aria-hidden /> {t("marketplace.requestSample")}</Button>
      </div>
    </div>
  );
}
