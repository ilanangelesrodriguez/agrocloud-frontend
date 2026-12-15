"use client";
import { fetchReleasedLots } from "../api";

import {
  OperationList,
  OperationWorkspace,
} from "@/features/agricultural/shared/operation-workspace";
export function ProductionPage() {
  return (
    <OperationWorkspace
      description="Lotes aprobados sin incidencias altas o críticas pendientes de cierre."
      permission="produccion.ver"
      title="Lotes liberados para producción"
    >
      <OperationList
        emptyDescription="Aquí aparecerán los lotes aprobados que cumplan los requisitos de liberación y no tengan incidencias altas o críticas pendientes de cierre."
        emptyTitle="Aún no hay lotes liberados"
        fetchPage={async (page, signal) => {
          const result = await fetchReleasedLots(page, signal);

          return {
            meta: result.meta,
            rows: result.data.map((lot) => ({
              id: lot.id_lote,
              title: lot.codigo_lote,
              detail: `${lot.producto} · ${lot.peso_kg} ${lot.unidad_medida}`,
              status: "Liberado",
              href: `/lots/${lot.id_lote}`,
            })),
          };
        }}
        queryKey={["production"]}
      />
    </OperationWorkspace>
  );
}
