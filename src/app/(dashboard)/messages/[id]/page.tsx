import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getViewer } from "@/lib/auth/session";
import { ChatError, getThreadForViewer } from "@/lib/chat/service";
import { db } from "@/lib/data/store";
import { canSeeCompanyInThread } from "@/lib/data/queries";
import { ChatThread } from "@/components/chat/chat-thread";
import { isDealRoomEligible } from "@/lib/domain/access";

export const metadata = { title: "Conversation" };

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await getViewer();
  if (!v) notFound();
  let data;
  try {
    data = getThreadForViewer(v, id);
  } catch (e) {
    if (e instanceof ChatError) notFound();
    throw e;
  }
  const t = await getTranslations();
  const d = db();
  const { thread, messages } = data;
  const participants = thread.participantCompanyIds.filter((cid) => canSeeCompanyInThread(v, thread, cid)).map((cid) => {
    const c = d.companies.find((x) => x.id === cid);
    return { id: cid, name: c?.displayName ?? "", level: c?.verificationLevel ?? 1 };
  });
  const dealRoom = d.dealRooms.find((x) => x.threadId === thread.id);
  const requests = dealRoom ? d.financeRequests.filter((f) => f.dealRoomId === dealRoom.id) : [];
  const offers = d.financeOffers.filter((o) => requests.some((r) => r.id === o.requestId)).map((o) => ({ ...o, financier: d.companies.find((c) => c.id === o.financierCompanyId)?.displayName ?? "" }));
  const financeThreadOffers = thread.kind === "finance" ? d.financeOffers.filter((o) => o.requestId === thread.rfqId) : [];
  const canPost = v.isStaff ? !thread.frozen : !thread.frozen && (thread.kind === "support" || v.canTrade);
  const quotes = thread.rfqId && thread.kind === "rfq"
    ? d.quotes.filter((q) => q.rfqId === thread.rfqId && canSeeCompanyInThread(v, thread, q.supplierCompanyId)).map((q) => ({ ...q, supplier: d.companies.find((c) => c.id === q.supplierCompanyId)?.displayName ?? "" }))
    : [];
  const isBuyerOfRfq = thread.rfqId ? d.rfqs.some((r) => r.id === thread.rfqId && r.buyerCompanyId === v.company?.id) : false;

  return (
    <ChatThread
      thread={{ id: thread.id, kind: thread.kind, subject: thread.subject, frozen: thread.frozen, readAt: thread.readAt }}
      initialMessages={messages}
      me={{ companyId: v.company?.id ?? null, userId: v.user.id, staff: v.isStaff, locale: v.user.locale }}
      participants={participants}
      canPost={canPost}
      blockerText={!canPost && !thread.frozen && v.blocker ? t(`gate.blockers.${v.blocker}`) : undefined}
      dealRoom={dealRoom ? { id: dealRoom.id, summary: dealRoom.productSummary, stage: dealRoom.stage, milestones: dealRoom.milestones, eligible: v.company ? isDealRoomEligible(v.company) || v.company.verificationLevel >= 3 || v.company.roles.some((r) => r.includes("buyer")) : false } : null}
      financeOffers={[...offers, ...financeThreadOffers.map((o) => ({ ...o, financier: d.companies.find((c) => c.id === o.financierCompanyId)?.displayName ?? "" }))]}
      financeRequested={requests.length > 0}
      quotes={quotes}
      canAcceptQuotes={isBuyerOfRfq}
    />
  );
}
