"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { FiArrowUpRight } from "react-icons/fi";
import { ErrorState, LoadingState, PageHeader } from "@agrocloud/ui";

import { WorkDashboard } from "./work-dashboard";
import { SetupChecklist } from "./setup-checklist";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { canManageCompany } from "@/features/company/navigation";
import { navigationFor } from "@/config/navigation";
import { getCompanySubscription } from "@/features/company/subscription/api";
export function OperationalDashboard() {
  const session = useCurrentUser();
  const user = session.data;
  const router = useRouter();
  const subscription = useQuery({
    queryKey: ["company", "subscription"],
    queryFn: ({ signal }) => getCompanySubscription(signal),
    enabled: canManageCompany(user, "suscripciones.ver"),
    staleTime: 60000,
    retry: false,
  });

  useEffect(() => {
    if (user?.rol?.codigo === "SUPERADMIN") router.replace("/admin");
  }, [user?.rol?.codigo, router]);
  if (session.isPending) return <LoadingState label="Cargando panel" />;
  if (session.isError) return <ErrorState error={session.error} retry={() => session.refetch()} />;
  if (!user || user.rol?.codigo === "SUPERADMIN")
    return <LoadingState label="Abriendo plataforma" />;
  const links =
    navigationFor(user)
      .find((section) => section.title === "Operaciones")
      ?.items.filter((item) => item.href !== "/dashboard") ?? [];

  return (
    <section className="min-w-0 space-y-6">
      <div className="rounded-2xl border border-accent/15 bg-accent/5 p-5 sm:p-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-accent">
          {user.rol?.nombre ?? "Mi espacio de trabajo"}
        </p>
        <PageHeader
          description={
            user.rol?.codigo === "INSPECTOR"
              ? "Revisa los pendientes del equipo, continúa tus inspecciones y atiende los análisis que requieren revisión."
              : "Revisa lo que requiere atención y continúa con las operaciones de tu empresa."
          }
          title={user.rol?.codigo === "INSPECTOR" ? "Mi jornada de inspección" : "Panel principal"}
        />
      </div>
      <WorkDashboard inspector={user.rol?.codigo === "INSPECTOR"} />
      {user.rol?.codigo === "ADMIN" && canManageCompany(user, "empresa.editar") ? (
        <SetupChecklist />
      ) : null}
      {links.length ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">Accesos a operaciones</h2>
          <nav
            aria-label="Accesos operativos"
            className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3"
          >
            {links.map((item) => (
              <Link
                key={item.href}
                className="flex min-w-0 items-center justify-between gap-3 rounded-card border border-border bg-surface p-5 text-sm font-medium text-accent transition-colors hover:border-accent"
                href={item.href}
              >
                <span className="min-w-0 break-words">{item.label}</span>
                <FiArrowUpRight aria-hidden="true" className="shrink-0" />
              </Link>
            ))}
          </nav>
        </section>
      ) : null}
      {canManageCompany(user, "suscripciones.ver") ? (
        <section className="space-y-3 rounded-card border border-border bg-surface p-5">
          <h2 className="text-xl font-semibold">Suscripción y consumo</h2>
          {subscription.isPending ? (
            <LoadingState label="Consultando cupos" />
          ) : subscription.isError ? (
            <ErrorState error={subscription.error} retry={() => subscription.refetch()} />
          ) : (
            <>
              <p>
                {subscription.data.subscription?.plan ?? "Sin plan"} ·{" "}
                {subscription.data.active ? "Activo" : "Requiere atención"}
              </p>
              <div className="grid min-w-0 gap-3 sm:grid-cols-3">
                {subscription.data.rights.map((right) => (
                  <div
                    key={right.recurso}
                    className="min-w-0 space-y-3 rounded-xl bg-default/50 p-4 text-sm"
                  >
                    <p className="text-muted">
                      {(
                        {
                          usuarios: "Usuarios",
                          lotes: "Lotes",
                          analisis_ia: "Análisis IA",
                        } as Record<string, string>
                      )[right.recurso] ?? right.recurso}
                    </p>
                    <p className="text-xl font-semibold tabular-nums">
                      {right.consumido}
                      <span className="text-sm font-normal text-muted"> / {right.limite}</span>
                    </p>
                    <progress
                      aria-label={`Consumo de ${right.recurso}`}
                      className="h-2 w-full accent-accent"
                      max={right.limite || 1}
                      value={Math.min(right.consumido, right.limite)}
                    />
                    <p className="text-xs text-muted">
                      {Math.max(0, right.limite - right.consumido)} disponibles
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
          <Link
            className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-accent hover:underline"
            href="/settings/subscription"
          >
            Gestionar suscripción
          </Link>
        </section>
      ) : null}
    </section>
  );
}
