"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@heroui/react";
import { FiCheckCircle, FiArrowUpRight, FiArrowRight, FiClipboard } from "react-icons/fi";
import { ErrorState, LoadingState } from "@agrocloud/ui";

import { InspectorWorkDashboard } from "./inspector-work-dashboard";

import { bffRequest } from "@/lib/api/bff-client";
import { dashboardResponse } from "@/features/agricultural/operations-schema";
export function WorkDashboard({ inspector = false }: { inspector?: boolean }) {
  const query = useQuery({
    queryKey: ["agricultural", "dashboard"],
    queryFn: ({ signal }) => bffRequest("dashboard", dashboardResponse, { signal }, "agricultural"),
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
    retry: false,
  });

  if (query.isPending)
    return inspector ? (
      <section aria-label="Cargando actividades pendientes" className="space-y-5" role="status">
        <span className="sr-only">Cargando actividades pendientes</span>
        <div aria-hidden="true" className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-48 rounded-2xl" />
          ))}
        </div>
        <Skeleton aria-hidden="true" className="h-24 rounded-2xl" />
        <Skeleton aria-hidden="true" className="h-56 rounded-2xl" />
      </section>
    ) : (
      <LoadingState label="Cargando actividades pendientes" />
    );
  if (query.isError) return <ErrorState error={query.error} retry={() => query.refetch()} />;
  if (inspector)
    return <InspectorWorkDashboard data={query.data} updatedAt={query.dataUpdatedAt} />;

  return (
    <section aria-label="Bandeja de trabajo" className="min-w-0 space-y-5">
      <h2 className="text-xl font-semibold">Tu trabajo pendiente</h2>
      <div
        className={
          "grid min-w-0 gap-4 sm:grid-cols-2 " +
          (query.data.metrics.length > 2 ? "xl:grid-cols-4" : "")
        }
      >
        {query.data.metrics.map((metric) => (
          <Link
            key={metric.key}
            className="group relative min-w-0 overflow-hidden rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-accent sm:p-6"
            href={metric.href}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 break-words text-sm text-muted">{metric.label}</p>
              <FiArrowUpRight aria-hidden="true" className="shrink-0 text-accent" />
            </div>
            <div className="mt-4 flex items-end justify-between gap-3">
              <p className="text-4xl font-semibold tracking-tight tabular-nums">{metric.value}</p>
              <span className="text-xs font-medium text-accent">Consultar →</span>
            </div>
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Actividades que requieren atención</h3>
        <span className="text-xs tabular-nums text-muted">
          {query.data.tasks.length} {query.data.tasks.length === 1 ? "actividad" : "actividades"}
        </span>
      </div>
      {query.data.tasks.length ? (
        <ul className="divide-y divide-border rounded-card border border-border bg-surface">
          {query.data.tasks.map((task) => (
            <li key={task.href + task.label}>
              <Link
                className="group flex min-w-0 flex-wrap items-center gap-3 p-4 transition-colors hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-accent sm:p-5"
                href={task.href}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/5 text-accent">
                  <FiClipboard aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 basis-48 break-words text-sm font-semibold [overflow-wrap:anywhere]">
                  {task.label}
                </span>
                <span className="inline-flex items-center gap-2 text-sm font-medium text-accent">
                  Continuar
                  <FiArrowRight aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-5">
          <FiCheckCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent" />
          <div>
            <p className="text-sm font-semibold">Sin actividades pendientes</p>
            <p className="mt-1 text-sm leading-6 text-muted">
              Esta bandeja está al día. Puedes consultar los lotes y las operaciones desde los
              accesos de abajo.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
