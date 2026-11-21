import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { OnboardingWizard } from "@/components/onboarding/wizard";
import { PageTitle } from "@/components/dashboard/bits";

export const metadata = { title: "Onboarding" };

export default async function Onboarding() {
  const v = await getViewer();
  if (!v) redirect("/login");
  if (v.isStaff) redirect("/admin");
  const t = await getTranslations();
  const d = db();
  const c = v.company!;
  const docs = d.documents.filter((x) => x.companyId === c.id).map((x) => ({ id: x.id, kind: x.kind, fileName: x.fileName, status: x.status, expiresAt: x.expiresAt }));
  const plans = d.plans.filter((p) => p.period !== "free").sort((a, b) => a.sort - b.sort);
  const tracker = [
    true,
    Boolean(c.city && c.legalName),
    Boolean(v.membership?.paid),
    docs.length > 0,
    c.state === "active" && Boolean(v.membership?.approvedAt),
  ];
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title={t("onboarding.title")} sub={c.displayName} />
      <OnboardingWizard
        company={{ roles: c.roles, legalName: c.legalName, city: c.city, description: c.description, monthlyCapacity: c.monthlyCapacity ?? "", categories: c.categories, state: c.state, level: c.verificationLevel }}
        membership={v.membership ? { planId: v.membership.planId, paid: v.membership.paid, approved: Boolean(v.membership.approvedAt) } : null}
        plans={plans.map((p) => ({ id: p.id, audience: p.audience, featured: Boolean(p.featured) }))}
        docs={docs}
        tracker={tracker}
        categories={d.categories.map((x) => x.id)}
        blocker={v.blocker ? t(`gate.blockers.${v.blocker}`) : null}
      />
    </div>
  );
}
