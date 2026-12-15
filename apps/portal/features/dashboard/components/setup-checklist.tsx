"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ErrorState, LoadingState, StatusBadge } from "@agrocloud/ui";

import { setupSchema } from "../schema";

import { bffRequest } from "@/lib/api/bff-client";
export function SetupChecklist() {
  const query = useQuery({
    queryKey: ["agricultural", "setup"],
    queryFn: ({ signal }) => bffRequest("setup", setupSchema, { signal }, "agricultural"),
    staleTime: 60000,
    retry: false,
  });

  if (query.isPending) return <LoadingState label="Consultando preparación agrícola" />;
  if (query.isError) return <ErrorState error={query.error} retry={() => query.refetch()} />;
  const completed = query.data.checks.filter((item) => item.done).length;

  return (
    <section className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Preparación agrícola</h2>
        <span className="text-sm tabular-nums text-muted">
          {completed} de {query.data.checks.length} listos
        </span>
      </div>
      <p className="text-sm leading-6 text-muted">
        Completa los elementos pendientes para preparar la operación de tu empresa.
      </p>
      <progress
        aria-label="Configuración agrícola completada"
        className="h-2 w-full accent-accent"
        max={query.data.checks.length || 1}
        value={completed}
      />
      <ul className="grid min-w-0 gap-3 lg:grid-cols-2">
        {query.data.checks.map((item) => (
          <li
            key={item.key}
            className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border p-3"
          >
            <Link
              className="min-w-0 break-words text-sm font-medium text-accent hover:underline"
              href={item.href}
            >
              {item.label}
            </Link>
            <StatusBadge
              className="shrink-0 self-center whitespace-nowrap"
              tone={item.done ? "success" : "warning"}
            >
              {item.done ? "Listo" : "Pendiente"}
            </StatusBadge>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-4 border-t border-border pt-3">
        <Link className="text-sm font-medium text-accent hover:underline" href="/settings/company">
          Revisar información de la empresa
        </Link>
        <Link className="text-sm font-medium text-accent hover:underline" href="/settings/users">
          Configurar equipo operativo
        </Link>
      </div>
    </section>
  );
}
