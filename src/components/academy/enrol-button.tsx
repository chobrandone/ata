"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { enrolAction } from "@/app/actions/member";
import { celebrate } from "@/lib/confetti";

export function EnrolButton({ cohortId, enrolled, signedIn }: { cohortId: string; enrolled: boolean; signedIn: boolean }) {
  const t = useTranslations("academy");
  const router = useRouter();
  const [pending, start] = React.useTransition();
  if (!signedIn) return <Button asChild className="w-full"><Link href={`/signup?role=trainee`}>{t("register")}</Link></Button>;
  if (enrolled) return <Button variant="success" disabled className="w-full"><Check aria-hidden /> {t("registered")}</Button>;
  return (
    <Button
      className="w-full"
      disabled={pending}
      onClick={() => start(async () => {
        const r = await enrolAction(cohortId);
        if (r.ok) {
          celebrate();
          toast.success(t("registered"));
          router.refresh();
        } else toast.error(r.error);
      })}
    >
      {t("register")}
    </Button>
  );
}
