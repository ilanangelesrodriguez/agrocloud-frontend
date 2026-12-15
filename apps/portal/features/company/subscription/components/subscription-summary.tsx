"use client";

import { ErrorState, InlineNotice, LoadingState, PageHeader, StatusBadge } from "@agrocloud/ui";

import { useCompanySubscription } from "../hooks";

function expiryLabel(value: string) {
  const date = new Date(value.length === 10 ? `${value}T12:00:00-05:00` : value);

  if (!Number.isFinite(date.getTime())) return "Fecha por confirmar";

  return new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(
    date,
  );
}

/** Resumen de derechos provistos por Identity; el checkout sigue en Billing. */
export function CompanySubscription() {
  const plan = useCompanySubscription();
  const subscription = plan.data?.subscription;

  return (
    <section className="min-w-0 space-y-5">
      <PageHeader
        description="Consulta la vigencia de tu acceso y los cupos utilizados por tu empresa."
        title="Suscripción"
      />
      {plan.isError ? (
        <ErrorState error={plan.error} retry={() => void plan.refetch()} />
      ) : plan.isPending ? (
        <LoadingState label="Cargando suscripción" />
      ) : subscription ? (
        <div className="grid min-w-0 gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted">ACCESO ACTUAL</p>
              <h2 className="mt-2 break-words text-2xl font-semibold">
                {subscription.plan === "GRATUITO" ? "Acceso gratuito" : subscription.plan}
              </h2>
            </div>
            <StatusBadge tone={plan.data.active ? "success" : "warning"}>
              {plan.data.active ? "Vigente" : "Sin vigencia"}
            </StatusBadge>
          </div>
          <p className="text-sm text-muted">
            Vence el{" "}
            <span className="font-medium text-foreground">
              {expiryLabel(subscription.vence_en)}
            </span>
          </p>
          <ul className="grid min-w-0 gap-3 border-t border-border pt-5 sm:grid-cols-3">
            {plan.data.rights.map((right) => {
              const label =
                (
                  { usuarios: "Usuarios", lotes: "Lotes", analisis_ia: "Análisis IA" } as Record<
                    string,
                    string
                  >
                )[right.recurso] ?? right.recurso.replaceAll("_", " ");

              return (
                <li key={right.recurso} className="min-w-0 space-y-3 rounded-xl bg-default/50 p-4">
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-2xl font-semibold tabular-nums">
                    {right.consumido}
                    <span className="text-sm font-normal text-muted"> / {right.limite}</span>
                  </p>
                  <progress
                    aria-label={`${label} utilizados`}
                    className="h-2 w-full accent-accent"
                    max={right.limite || 1}
                    value={Math.min(right.consumido, right.limite)}
                  />
                  <p className="text-xs text-muted">
                    {Math.max(0, right.limite - right.consumido)} disponibles
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <InlineNotice
          description="Tu empresa no tiene una suscripción asignada actualmente."
          status="warning"
          title="Sin suscripción asignada"
        />
      )}
    </section>
  );
}
