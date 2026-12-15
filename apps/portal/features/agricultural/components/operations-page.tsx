"use client";
import Link from "next/link";

import { inspectionsPage, samplingsPage } from "../operations-schema";
import { OperationList, OperationWorkspace } from "../shared/operation-workspace";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { canManageCompany } from "@/features/company/navigation";
import { bffRequest } from "@/lib/api/bff-client";
export function OperationsPage({ mode }: { mode: "samplings" | "inspections" }) {
  const sampling = mode === "samplings";
  const { data: actor } = useCurrentUser();

  return (
    <OperationWorkspace
      description={
        sampling
          ? "Muestras de tu empresa, frutos seleccionados e inspecciones vinculadas."
          : "Continúa la captura de evidencias y consulta los resultados de las inspecciones vinculadas a tus muestreos."
      }
      permission={sampling ? "muestreos.ver" : "inspecciones.ver"}
      title={sampling ? "Muestreos registrados" : "Inspecciones"}
    >
      <OperationList
        key={mode}
        emptyAction={
          canManageCompany(actor, "lotes.ver") ? (
            <Link
              className="inline-flex min-h-10 items-center rounded-xl border border-border px-4 text-sm font-medium text-accent"
              href="/lots"
            >
              Consultar lotes →
            </Link>
          ) : undefined
        }
        fetchPage={async (page, signal) => {
          if (sampling) {
            const result = await bffRequest(
              `samplings?page=${page}`,
              samplingsPage,
              { signal },
              "agricultural",
            );

            return {
              meta: result.meta,
              rows: result.data.map((item) => ({
                id: item.id_muestreo,
                title: `Muestreo #${item.id_muestreo}`,
                detail: `${item.lote?.codigo_lote ?? "Lote #" + item.id_lote} · ${item.tamano_muestra} ${item.tamano_muestra === 1 ? "fruto" : "frutos"}`,
                status:
                  item.estado === "EN_INSPECCION"
                    ? "En inspección"
                    : item.estado === "COMPLETADO"
                      ? "Completado"
                      : item.estado.charAt(0) +
                        item.estado.slice(1).replaceAll("_", " ").toLocaleLowerCase("es"),
                actionLabel: "Ver muestreo",
                href: `/samplings/${item.id_muestreo}`,
              })),
            };
          }
          const result = await bffRequest(
            `inspections?page=${page}`,
            inspectionsPage,
            { signal },
            "agricultural",
          );

          return {
            meta: result.meta,
            rows: result.data.map((item) => ({
              id: item.id_inspeccion,
              title: `Inspección #${item.id_inspeccion}`,
              detail:
                (item.muestreo?.lote?.codigo_lote ?? `Muestreo #${item.id_muestreo}`) +
                (item.id_inspector ? " · Inspector #" + item.id_inspector : ""),
              status:
                item.estado === "EN_CAPTURA"
                  ? "En captura"
                  : item.estado === "VALIDADA"
                    ? "Validada"
                    : item.estado.replaceAll("_", " "),
              actionLabel:
                item.estado === "VALIDADA"
                  ? "Ver resultados"
                  : item.estado === "EN_CAPTURA" &&
                      actor?.rol?.codigo === "INSPECTOR" &&
                      canManageCompany(actor, "inspecciones.capturar") &&
                      (item.id_inspector == null || item.id_inspector === actor?.id_usuario)
                    ? "Continuar inspección"
                    : "Consultar inspección",
              href: `/inspections/${item.id_inspeccion}`,
            })),
          };
        }}
        layout={sampling ? "sampling" : "inspection"}
        queryKey={[mode, "all"]}
      />
    </OperationWorkspace>
  );
}
