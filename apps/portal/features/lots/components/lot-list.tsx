"use client";

import { Tabs } from "@heroui/react";
import { useState } from "react";
import { ErrorState, LoadingState } from "@agrocloud/ui";

import { useLotsPage } from "../hooks";
import { lotStatusLabel } from "../status-label";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { canManageCompany } from "@/features/company/navigation";
import { RecordList } from "@/features/agricultural/shared/record-list";
import { ListToolbar } from "@/features/agricultural/shared/list-toolbar";

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function LotList() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const { data: actor } = useCurrentUser();
  const query = useLotsPage(page, status);

  function changeStatus(next: string) {
    setStatus(next === "all" ? "" : next);
    setPage(1);
  }
  const term = normalize(search.trim());
  const available = [
    "PENDIENTE_RECEPCION",
    "RECIBIDO",
    "EN_MUESTREO",
    "EN_INSPECCION",
    "CLASIFICADO",
    "RECHAZADO",
    "RETENIDO",
    "ANULADO",
  ];

  return (
    <div className="min-w-0 space-y-5">
      <Tabs
        selectedKey={status || "all"}
        variant="secondary"
        onSelectionChange={(key) => changeStatus(String(key))}
      >
        <Tabs.ListContainer className="max-w-full">
          <Tabs.List aria-label="Estado de los lotes">
            {[
              ["all", "Todos"],
              ["PENDIENTE_RECEPCION", "Por recibir"],
              ["RECIBIDO", "Recibidos"],
              ["EN_MUESTREO", "En muestreo"],
              ["EN_INSPECCION", "En inspección"],
            ].map(([key, label]) => (
              <Tabs.Tab key={key} id={key}>
                {label}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
            {status &&
            !["PENDIENTE_RECEPCION", "RECIBIDO", "EN_MUESTREO", "EN_INSPECCION"].includes(
              status,
            ) ? (
              <Tabs.Tab id={status}>
                {lotStatusLabel(status)}
                <Tabs.Indicator />
              </Tabs.Tab>
            ) : null}
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
      <ListToolbar
        serverStatus
        placeholder="Código, producto, variedad o productor"
        refreshing={query.isFetching}
        search={search}
        status={status}
        statuses={available.map((value) => ({ value, label: lotStatusLabel(value) }))}
        onRefresh={() => void query.refetch()}
        onSearchChange={setSearch}
        onStatusChange={changeStatus}
      />
      {query.isPending ? (
        <LoadingState label="Cargando lotes" />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <RecordList
          filtered={Boolean(term || status)}
          last={query.data.meta.last_page}
          page={page}
          resource="lots"
          rows={query.data.data
            .filter((row) => {
              const values = [
                row.codigo_lote,
                row.producto,
                row.variedad ?? "",
                row.productor?.nombre_razon_social ?? "",
              ];

              return normalize(values.join(" ")).includes(term);
            })
            .map((row) => ({
              id: row.id_lote,
              title: row.codigo_lote,
              detail: [row.producto, row.variedad, row.productor?.nombre_razon_social]
                .filter(Boolean)
                .join(" · "),
              product: [row.producto, row.variedad].filter(Boolean).join(" · "),
              producer: row.productor?.nombre_razon_social ?? "Productor #" + row.id_productor,
              action:
                row.workflow?.nextAction &&
                row.workflow.nextAction.canExecute !== false &&
                canManageCompany(actor, row.workflow.nextAction.permission)
                  ? { label: row.workflow.nextAction.label, href: row.workflow.nextAction.href }
                  : !row.workflow &&
                      row.estado === "RECIBIDO" &&
                      actor?.rol?.codigo === "INSPECTOR" &&
                      canManageCompany(actor, "muestreos.crear")
                    ? { label: "Ir al muestreo", href: `/lots/${row.id_lote}/sampling` }
                    : !row.workflow &&
                        row.estado === "PENDIENTE_RECEPCION" &&
                        actor?.rol?.codigo === "RECEPCION" &&
                        canManageCompany(actor, "recepciones.crear")
                      ? { label: "Confirmar recepción", href: `/lots/${row.id_lote}/reception` }
                      : undefined,
              status: {
                label: lotStatusLabel(row.estado),
                tone: (row.estado === "RECIBIDO"
                  ? "success"
                  : row.estado === "PENDIENTE_RECEPCION"
                    ? "warning"
                    : "neutral") as "success" | "warning" | "neutral",
              },
            }))}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
