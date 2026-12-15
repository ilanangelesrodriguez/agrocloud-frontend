"use client";
import type { ReactNode } from "react";

import { useState } from "react";
import Link from "next/link";
import { Button, Chip, Input, Label, TextField, Tabs } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import {
  EmptyState,
  ErrorState,
  InlineNotice,
  LoadingState,
  PageHeader,
  StatusBadge,
  PagePagination,
} from "@agrocloud/ui";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { canManageCompany } from "@/features/company/navigation";
export type OperationRow<T = unknown> = {
  id: number;
  title: string;
  detail: string;
  status: string;
  href: string;
  record?: T;
  actionLabel?: string;
};
export type OperationPage<T = unknown> = {
  meta: { current_page: number; last_page: number };
  rows: OperationRow<T>[];
};
export function OperationWorkspace({
  title,
  description,
  permission,
  children,
}: {
  title: string;
  description: string;
  permission: string;
  children: ReactNode;
}) {
  const session = useCurrentUser();

  if (session.isPending) return <LoadingState label="Verificando permisos" />;
  if (session.isError) return <ErrorState error={session.error} retry={() => session.refetch()} />;
  if (!canManageCompany(session.data, permission))
    return (
      <InlineNotice
        description="Tu cuenta no tiene permiso para consultar este módulo."
        status="warning"
        title="Acceso restringido"
      />
    );

  return (
    <section className="min-w-0 space-y-5">
      <PageHeader description={description} title={title} />
      {children}
    </section>
  );
}
export function OperationList<T = unknown>({
  queryKey,
  fetchPage,
  renderContent,
  layout = "default",
  emptyTitle = "No hay registros para esta vista",
  emptyDescription = "Los nuevos registros aparecerán aquí cuando estén disponibles.",
  emptyAction,
  filterStates,
}: {
  queryKey: string[];
  fetchPage: (page: number, signal: AbortSignal) => Promise<OperationPage<T>>;
  renderContent?: (record: T) => ReactNode;
  layout?: "default" | "sampling" | "inspection" | "incident";
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  filterStates?: { id: string; label: string }[];
}) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const query = useQuery({
    queryKey: ["agricultural", ...queryKey, page],
    queryFn: ({ signal }) => fetchPage(page, signal),
    retry: false,
  });

  if (query.isPending) return <LoadingState label="Cargando operaciones" />;
  if (query.isError) return <ErrorState error={query.error} retry={() => query.refetch()} />;
  const term = search
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
  const visible =
    layout !== "default"
      ? query.data.rows.filter(
          (row) =>
            (row.title + " " + row.detail)
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLocaleLowerCase("es")
              .includes(term) &&
            ((layout !== "inspection" && layout !== "incident") ||
              status === "all" ||
              row.status === status),
        )
      : query.data.rows;

  return (
    <div className="min-w-0 space-y-5">
      {layout !== "default" ? (
        <div className="grid min-w-0 gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <TextField
            className="min-w-0 w-full"
            value={search}
            variant="secondary"
            onChange={setSearch}
          >
            <Label>
              {layout === "incident"
                ? "Buscar incidencia en esta página"
                : layout === "inspection"
                  ? "Buscar inspección en esta página"
                  : "Buscar muestreo en esta página"}
            </Label>
            <Input
              placeholder={
                layout === "incident"
                  ? "Título, identificador de lote o responsable"
                  : layout === "inspection"
                    ? "Código de lote o número de inspección"
                    : "Código de lote o número de muestreo"
              }
              variant="secondary"
            />
          </TextField>
          <p className="text-xs leading-5 text-muted" role="status">
            {visible.length}{" "}
            {layout === "incident"
              ? visible.length === 1
                ? "incidencia visible"
                : "incidencias visibles"
              : layout === "inspection"
                ? visible.length === 1
                  ? "inspección visible"
                  : "inspecciones visibles"
                : visible.length === 1
                  ? "muestreo visible"
                  : "muestreos visibles"}{" "}
            en la página {page}. La búsqueda y los filtros se limitan a los registros cargados;
            revisa las demás páginas para consultar otros registros.
          </p>
        </div>
      ) : null}
      {layout === "inspection" || layout === "incident" ? (
        <Tabs
          selectedKey={status}
          variant="secondary"
          onSelectionChange={(key) => setStatus(String(key))}
        >
          <Tabs.ListContainer className="max-w-full">
            <Tabs.List aria-label="Filtrar registros de la página">
              {(filterStates
                ? filterStates.map((state) => [state.id, state.label])
                : [
                    ["all", "Todas"],
                    ["En captura", "En captura"],
                    ["Validada", "Validadas"],
                  ]
              ).map(([key, label]) => (
                <Tabs.Tab key={key} id={key}>
                  {label}
                  {layout === "incident" ? (
                    <span className="ml-2 text-xs tabular-nums text-muted">
                      {key === "all"
                        ? query.data.rows.length
                        : query.data.rows.filter((row) => row.status === key).length}
                    </span>
                  ) : null}
                  <Tabs.Indicator />
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs.ListContainer>
        </Tabs>
      ) : null}
      {search || status !== "all" ? (
        <Button
          size="sm"
          variant="secondary"
          onPress={() => {
            setSearch("");
            setStatus("all");
          }}
        >
          Limpiar filtros
        </Button>
      ) : null}
      <ul
        className={
          layout !== "default" ? "grid min-w-0 items-start gap-4 xl:grid-cols-2" : "space-y-3"
        }
      >
        {visible.map((row) => (
          <li
            key={row.id}
            className="min-w-0 space-y-3 rounded-card border border-border bg-surface p-5 [overflow-wrap:anywhere]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link className="min-w-0 break-words font-semibold text-accent" href={row.href}>
                {row.title}
              </Link>
              {layout !== "default" ? (
                <Chip
                  color={
                    row.status === "Completado" || row.status === "Validada"
                      ? "success"
                      : row.status === "En inspección" || row.status === "En captura"
                        ? "accent"
                        : "default"
                  }
                  size="sm"
                  variant="soft"
                >
                  {row.status}
                </Chip>
              ) : (
                <StatusBadge tone="neutral">{row.status}</StatusBadge>
              )}
            </div>
            <p className="break-words text-sm text-muted">{row.detail}</p>
            {layout !== "default" ? (
              <Link
                className="inline-flex min-h-10 max-w-full items-center rounded-xl border border-border px-3 py-2 text-sm font-medium text-accent hover:bg-default"
                href={row.href}
              >
                {row.actionLabel ??
                  (layout === "incident"
                    ? "Ver lote"
                    : layout === "inspection"
                      ? "Ver inspección"
                      : "Ver muestreo")}{" "}
                →
              </Link>
            ) : null}
            {row.record !== undefined && renderContent ? renderContent(row.record) : null}
          </li>
        ))}
      </ul>
      {visible.length === 0 ? (
        <div className="space-y-3">
          <EmptyState
            action={emptyAction}
            description={
              search || status !== "all"
                ? "Cambia los filtros o revisa las demás páginas."
                : emptyDescription !==
                    "Los nuevos registros aparecerán aquí cuando estén disponibles."
                  ? emptyDescription
                  : layout === "sampling"
                    ? "El muestreo se registra desde un lote con recepción confirmada. Aquí podrás consultar las muestras y sus inspecciones."
                    : layout === "inspection"
                      ? "Las inspecciones se vinculan a los frutos de un muestreo. Completa la recepción y registra la muestra del lote para continuar."
                      : emptyDescription
            }
            title={
              search || status !== "all"
                ? "No hay coincidencias en esta página"
                : emptyTitle !== "No hay registros para esta vista"
                  ? emptyTitle
                  : layout === "sampling"
                    ? "Aún no hay muestreos registrados"
                    : layout === "inspection"
                      ? "Aún no hay inspecciones registradas"
                      : emptyTitle
            }
          />
        </div>
      ) : null}
      <PagePagination
        isDisabled={query.isFetching}
        last={query.data.meta.last_page}
        page={page}
        onChange={setPage}
      />
    </div>
  );
}
