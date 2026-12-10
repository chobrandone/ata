import { getTranslations } from "next-intl/server";
import { GraduationCap } from "lucide-react";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel } from "@/components/dashboard/bits";
import { IssueCertificate } from "@/components/admin/controls";
import { EmptyState } from "@/components/sections/common";
import { Progress } from "@/components/ui/primitives";

/** Staff issue the ATA certificate after the final assessment; trainees cannot certify themselves. */
export default async function Assessments() {
  const t = await getTranslations();
  const d = db();
  return (
    <div>
      <PageTitle title={t("verify.assessments")} sub={t("verify.assessmentsSub")} />
      <Panel title={t("academy.eyebrow")}>
        <DataTable
          head={[t("auth.fullName"), t("auth.company"), t("dashboard.progress"), ""]}
          rows={d.enrolments.map((e) => {
            const u = d.users.find((x) => x.id === e.userId);
            const done = e.completedModules.length;
            return [
              u?.fullName ?? "—",
              d.companies.find((c) => c.id === u?.companyId)?.displayName ?? "—",
              <div key="p" className="flex items-center gap-3"><Progress value={(done / d.modules.length) * 100} className="w-28" label={t("dashboard.progress")} /><span className="text-xs tabular-nums">{done}/{d.modules.length}</span></div>,
              e.certificateSerial ? <code key="c" className="text-xs">{e.certificateSerial}</code> : done >= d.modules.length ? <IssueCertificate key="c" enrolmentId={e.id} /> : "—",
            ];
          })}
          empty={<EmptyState icon={<GraduationCap />} title={t("common.empty")} />}
        />
      </Panel>
    </div>
  );
}
