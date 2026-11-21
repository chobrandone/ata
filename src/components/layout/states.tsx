"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle, Compass, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/primitives";

export function ErrorState({ reset, digest }: { reset: () => void; digest?: string }) {
  const t = useTranslations("common");
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-24 text-center" role="alert">
      <span className="pop-in inline-flex size-16 items-center justify-center rounded-2xl bg-danger-soft text-danger"><AlertTriangle className="size-8" aria-hidden /></span>
      <h1 className="mt-6 font-display text-2xl font-extrabold">{t("errorTitle")}</h1>
      <p className="mt-2 max-w-md text-muted-foreground">{t("errorBody")}</p>
      {digest ? <code className="mt-2 text-xs text-muted-foreground">{digest}</code> : null}
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}><RotateCcw aria-hidden /> {t("retry")}</Button>
        <Button asChild variant="outline"><Link href="/contact">{t("tradeDesk")}</Link></Button>
      </div>
    </div>
  );
}

export function NotFoundState() {
  const t = useTranslations("common");
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-32 text-center">
      <span className="pop-in inline-flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary"><Compass className="size-10 animate-[spin_1.2s_var(--ease-out)_1]" aria-hidden /></span>
      <p className="mt-6 font-display text-6xl font-extrabold text-primary/20">404</p>
      <h1 className="mt-2 font-display text-2xl font-extrabold">{t("notFoundTitle")}</h1>
      <p className="mt-2 text-muted-foreground">{t("notFoundBody")}</p>
      <Button asChild className="mt-6"><Link href="/">{t("goHome")}</Link></Button>
    </div>
  );
}

export function PageSkeleton({ hero = true }: { hero?: boolean }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      {hero ? <div className="mesh-navy h-80 w-full" /> : null}
      <div className="container-x space-y-6 py-12">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6">
      <Skeleton className="h-8 w-72" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  );
}
