"use client";

import { useState } from "react";
import { ErrorState, LoadingState } from "@agrocloud/ui";

import { useProducersPage } from "../hooks";

import { RecordList } from "@/features/agricultural/shared/record-list";
import { ListToolbar } from "@/features/agricultural/shared/list-toolbar";

function normalized(value: string | null | undefined) {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function ProducerList() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const query = useProducersPage(page);
  const term = normalized(search.trim());

  return (
    <div className="space-y-4">
      <ListToolbar
        placeholder="Razón social, RUC, fundo o ubicación"
        refreshing={query.isFetching}
        search={search}
        onRefresh={() => void query.refetch()}
        onSearchChange={setSearch}
      />
      {query.isPending ? (
        <LoadingState label="Cargando productores" />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <RecordList
          filtered={Boolean(term)}
          last={query.data.meta.last_page}
          page={page}
          resource="producers"
          rows={query.data.data
            .filter((row) =>
              normalized(
                [row.nombre_razon_social, row.ruc, row.fundo, row.ubicacion].join(" "),
              ).includes(term),
            )
            .map((row) => ({
              id: row.id_productor,
              title: row.nombre_razon_social,
              detail: [
                row.ruc ? `RUC ${row.ruc}` : null,
                row.fundo ? `Fundo: ${row.fundo}` : null,
                row.ubicacion,
              ]
                .filter(Boolean)
                .join(" · "),
            }))}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
