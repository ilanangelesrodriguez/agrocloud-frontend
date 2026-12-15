"use client";

import { useState } from "react";
import { EmptyState, LoadingState, PagePagination, ErrorState, PageHeader } from "@agrocloud/ui";

import { useAccessRequests } from "../hooks";

import { RequestDetails } from "./request-details";

import { AdminFilterBar, matchesSearch } from "@/features/admin/components/admin-filter-bar";

export function AccessRequests() {
  const [page, setPage] = useState(1);
  const requests = useAccessRequests(page);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const priority: Record<string, number> = {
    PENDIENTE: 0,
    EN_REVISION: 1,
    APROBADA: 2,
    RECHAZADA: 3,
  };
  const rows = (requests.data?.data ?? [])
    .filter(
      (request) =>
        (status === "all" || request.estado === status) &&
        matchesSearch([request.ruc, request.razon_social, request.correo], search),
    )
    .sort((a, b) => (priority[a.estado] ?? 4) - (priority[b.estado] ?? 4));

  return (
    <section className="min-w-0 space-y-5">
      <PageHeader
        description="Revisa los datos de cada empresa y gestiona su solicitud de acceso a AgroCloud."
        title="Solicitudes empresariales"
      />
      <AdminFilterBar
        mobileStatusSelect
        placeholder="RUC, razón social o correo"
        scopeNote="Filtros de la página actual. Las solicitudes pendientes y en revisión aparecen primero."
        search={search}
        states={[
          { id: "all", label: "Todas" },
          { id: "PENDIENTE", label: "Pendientes" },
          { id: "EN_REVISION", label: "En revisión" },
          { id: "APROBADA", label: "Aprobadas" },
          { id: "RECHAZADA", label: "Rechazadas" },
        ]}
        status={status}
        onSearch={setSearch}
        onStatus={setStatus}
      />
      {requests.isPending ? (
        <LoadingState label="Cargando solicitudes" />
      ) : requests.isError ? (
        <ErrorState
          error={requests.error}
          retry={() => {
            void requests.refetch();
          }}
        />
      ) : (
        <div className="paginated-content">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <p>
              <span className="font-semibold text-foreground">{rows.length}</span>{" "}
              {rows.length === 1 ? "solicitud visible" : "solicitudes visibles"}
            </p>
            <p>
              Página {page} de {requests.data.last_page}
            </p>
          </div>
          {rows.length ? (
            rows.map((request) => <RequestDetails key={request.id} request={request} />)
          ) : (
            <EmptyState
              description={
                search || status !== "all"
                  ? "Prueba con otro estado o limpia los filtros para consultar las solicitudes de esta página."
                  : "Las nuevas solicitudes aparecerán aquí cuando se reciban."
              }
              title={
                search || status !== "all"
                  ? "No hay coincidencias"
                  : "No hay solicitudes en esta página"
              }
            />
          )}
          <PagePagination last={requests.data.last_page} page={page} onChange={setPage} />
        </div>
      )}
    </section>
  );
}
