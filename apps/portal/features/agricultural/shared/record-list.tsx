"use client";

import { FiBox, FiEye, FiUsers } from "react-icons/fi";
import Link from "next/link";
import { Table, Tooltip } from "@heroui/react";
import { EmptyState, PagePagination, StatusBadge } from "@agrocloud/ui";

export type RecordRow = {
  id: number;
  title: string;
  detail: string;
  product?: string;
  producer?: string;
  action?: { label: string; href: string };
  status?: { label: string; tone: "success" | "danger" | "warning" | "neutral" | "info" };
};

export function RecordList({
  resource,
  rows,
  page,
  last,
  onPageChange,
  filtered = false,
}: {
  resource: "producers" | "lots";
  rows: RecordRow[];
  page: number;
  last: number;
  onPageChange: (page: number) => void;
  filtered?: boolean;
}) {
  return (
    <div className="paginated-content  gap-4">
      <p aria-live="polite" className="text-sm text-muted">
        {rows.length} {rows.length === 1 ? "registro visible" : "registros visibles"} en esta
        página.
      </p>
      {rows.length ? (
        <div className="min-w-0">
          {resource === "lots" ? (
            <ul className="grid gap-3 md:hidden">
              {rows.map((row) => (
                <li
                  key={row.id}
                  className="min-w-0 space-y-3 rounded-2xl border border-border bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      className="min-w-0 break-words text-sm font-semibold text-accent [overflow-wrap:anywhere]"
                      href={`/lots/${row.id}`}
                    >
                      {row.title}
                    </Link>
                    {row.status ? (
                      <StatusBadge className="shrink-0" tone={row.status.tone}>
                        {row.status.label}
                      </StatusBadge>
                    ) : null}
                  </div>
                  <dl className="space-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-muted">Producto y variedad</dt>
                      <dd className="break-words [overflow-wrap:anywhere]">
                        {row.product || row.detail}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Productor</dt>
                      <dd className="break-words [overflow-wrap:anywhere]">
                        {row.producer || "Sin productor disponible"}
                      </dd>
                    </div>
                  </dl>
                  <Link
                    className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-accent"
                    href={row.action?.href ?? `/lots/${row.id}`}
                  >
                    <FiEye aria-hidden="true" />
                    {row.action?.label ?? "Ver detalle"}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          <div className={resource === "lots" ? "hidden min-w-0 md:block" : "min-w-0"}>
            <Table className="min-w-0 overflow-hidden shadow-sm">
              <Table.ScrollContainer>
                <Table.Content
                  aria-label={resource === "lots" ? "Lotes registrados" : "Productores registrados"}
                  className="w-full table-fixed"
                >
                  <Table.Header>
                    <Table.Column
                      isRowHeader
                      className={resource === "lots" ? "w-[26%]" : "w-[38%]"}
                    >
                      {resource === "lots" ? "Lote" : "Productor"}
                    </Table.Column>
                    <Table.Column className={resource === "lots" ? "w-[22%]" : "w-[44%]"}>
                      {resource === "lots" ? "Producto y variedad" : "Información"}
                    </Table.Column>
                    {resource === "lots" ? (
                      <Table.Column className="w-[24%]">Productor</Table.Column>
                    ) : null}
                    <Table.Column className={resource === "lots" ? "w-[17%]" : "w-[18%]"}>
                      {resource === "lots" ? "Estado" : "Acceso"}
                    </Table.Column>
                    {resource === "lots" ? (
                      <Table.Column className="w-[11%] text-center">Acción</Table.Column>
                    ) : null}
                  </Table.Header>
                  <Table.Body items={rows}>
                    {(row) => (
                      <Table.Row className="h-24" id={row.id}>
                        <Table.Cell className="whitespace-normal text-sm [overflow-wrap:anywhere]">
                          <Link
                            className="rounded-md font-semibold text-foreground transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
                            href={`/${resource}/${row.id}`}
                          >
                            <span className="flex min-w-0 items-center gap-3">
                              {resource === "lots" ? (
                                <FiBox aria-hidden="true" className="shrink-0 text-muted" />
                              ) : (
                                <FiUsers aria-hidden="true" className="shrink-0 text-muted" />
                              )}
                              <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                                {row.title}
                              </span>
                            </span>
                          </Link>
                        </Table.Cell>
                        <Table.Cell className="whitespace-normal text-sm text-muted [overflow-wrap:anywhere]">
                          {(resource === "lots" ? (row.product ?? row.detail) : row.detail) ||
                            "Sin información adicional"}
                        </Table.Cell>
                        {resource === "lots" ? (
                          <Table.Cell className="whitespace-normal text-sm [overflow-wrap:anywhere]">
                            {row.producer || "Sin productor disponible"}
                          </Table.Cell>
                        ) : null}
                        <Table.Cell>
                          {row.status ? (
                            <StatusBadge tone={row.status.tone}>{row.status.label}</StatusBadge>
                          ) : (
                            <Link
                              className="inline-flex min-h-9 items-center gap-2 whitespace-nowrap rounded-lg border border-border px-3 text-sm font-medium text-accent hover:bg-default"
                              href={`/${resource}/${row.id}`}
                            >
                              <FiEye aria-hidden="true" /> Ver detalle
                            </Link>
                          )}
                        </Table.Cell>
                        {resource === "lots" ? (
                          <Table.Cell className="text-center">
                            <Tooltip delay={300}>
                              <Tooltip.Trigger>
                                <Link
                                  aria-label={`${row.action?.label ?? "Ver detalle"}: ${row.title}`}
                                  className="inline-flex size-10 items-center justify-center rounded-full bg-default text-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent"
                                  href={row.action?.href ?? `/lots/${row.id}`}
                                >
                                  <FiEye aria-hidden="true" />
                                </Link>
                              </Tooltip.Trigger>
                              <Tooltip.Content>
                                <Tooltip.Arrow />
                                {row.action?.label ?? "Ver detalle"}
                              </Tooltip.Content>
                            </Tooltip>
                          </Table.Cell>
                        ) : null}
                      </Table.Row>
                    )}
                  </Table.Body>
                </Table.Content>
              </Table.ScrollContainer>
            </Table>
          </div>
        </div>
      ) : (
        <EmptyState
          description={
            filtered
              ? "Cambia los filtros o revisa otras páginas."
              : resource === "lots"
                ? "Usa Registrar lote para asociar un productor, indicar el producto y programar su llegada."
                : "Usa Registrar productor para completar su identificación y la ubicación de su fundo."
          }
          title={
            filtered
              ? "Ningún resultado en esta página"
              : resource === "lots"
                ? "Tus lotes aparecerán aquí"
                : "Tus productores aparecerán aquí"
          }
        />
      )}
      <PagePagination last={last} page={page} onChange={onPageChange} />
    </div>
  );
}
