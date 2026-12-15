"use client";
import { useState } from "react";
import Link from "next/link";
import { Avatar, Table, Tooltip } from "@heroui/react";
import { FiEye } from "react-icons/fi";
import { EmptyState, LoadingState, StatusBadge, ErrorState, PagePagination } from "@agrocloud/ui";

import { useCompaniesPage } from "../hooks";
import { companyStatus, companyTone } from "../status";

import { AdminHeading } from "@/features/admin/components/admin-ui";
import { AdminFilterBar, matchesSearch } from "@/features/admin/components/admin-filter-bar";
export function Companies() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const companies = useCompaniesPage(page);
  const rows = (companies.data?.data ?? []).filter(
    (company) =>
      matchesSearch([company.ruc, company.razon_social, company.nombre_comercial], search) &&
      (status === "all" ||
        (status === "Activa"
          ? companyTone(company.estado) === "success"
          : companyTone(company.estado) === "danger")),
  );

  return (
    <section className="space-y-4">
      <AdminHeading title="Empresas registradas" />
      <AdminFilterBar
        placeholder="Empresa, nombre comercial o RUC"
        search={search}
        states={[
          { id: "all", label: "Todas" },
          { id: "Activa", label: "Activas" },
          { id: "Inactiva", label: "Inactivas" },
        ]}
        status={status}
        onSearch={setSearch}
        onStatus={setStatus}
      />
      {companies.isPending ? (
        <LoadingState label="Cargando empresas" />
      ) : companies.isError ? (
        <ErrorState error={companies.error} retry={() => companies.refetch()} />
      ) : (
        <div className="paginated-content">
          {rows.length ? (
            <Table className="overflow-hidden">
              <Table.ScrollContainer>
                <Table.Content aria-label="Empresas registradas" className="min-w-[720px]">
                  <Table.Header>
                    <Table.Column isRowHeader>Empresa</Table.Column>
                    <Table.Column>RUC</Table.Column>
                    <Table.Column>Estado</Table.Column>
                    <Table.Column>Verificación tributaria</Table.Column>
                    <Table.Column className="w-20 text-center">Acciones</Table.Column>
                  </Table.Header>
                  <Table.Body items={rows}>
                    {(company) => (
                      <Table.Row id={company.id_empresa}>
                        <Table.Cell>
                          <div className="flex items-center gap-3 py-2">
                            <Avatar className="size-10 shrink-0 rounded-xl">
                              <Avatar.Image
                                alt=""
                                className="object-contain"
                                src={company.logo_url ?? undefined}
                              />
                              <Avatar.Fallback>
                                {company.razon_social.trim().slice(0, 2).toUpperCase()}
                              </Avatar.Fallback>
                            </Avatar>
                            <div className="min-w-0 max-w-xs">
                              <Link
                                className="break-words text-sm font-semibold text-accent"
                                href={"/admin/companies/" + company.id_empresa}
                              >
                                {company.nombre_comercial || company.razon_social}
                              </Link>
                              <p className="mt-1 break-words text-xs text-muted">
                                {company.razon_social}
                              </p>
                            </div>
                          </div>
                        </Table.Cell>
                        <Table.Cell>{company.ruc}</Table.Cell>
                        <Table.Cell>
                          <StatusBadge tone={companyTone(company.estado)}>
                            {companyStatus(company.estado)}
                          </StatusBadge>
                        </Table.Cell>
                        <Table.Cell>
                          <span className="text-sm text-muted">
                            {company.sunat_verificacion?.resultado?.replaceAll("_", " ") ||
                              "Consulta pendiente"}
                          </span>
                        </Table.Cell>
                        <Table.Cell>
                          <Tooltip delay={300}>
                            <Tooltip.Trigger className="flex justify-center">
                              <Link
                                aria-label={`Ver detalle de ${company.nombre_comercial || company.razon_social}`}
                                className="mx-auto flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-accent transition-colors hover:border-accent/30 hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                                href={"/admin/companies/" + company.id_empresa}
                              >
                                <FiEye aria-hidden="true" className="size-4" />
                              </Link>
                            </Tooltip.Trigger>
                            <Tooltip.Content placement="top">
                              <Tooltip.Arrow />
                              Ver detalle
                            </Tooltip.Content>
                          </Tooltip>
                        </Table.Cell>
                      </Table.Row>
                    )}
                  </Table.Body>
                </Table.Content>
              </Table.ScrollContainer>
            </Table>
          ) : (
            <EmptyState
              description="Cambia los filtros o consulta otra página."
              title="Sin empresas para esta vista"
            />
          )}
          <PagePagination last={companies.data.meta.last_page} page={page} onChange={setPage} />
        </div>
      )}
    </section>
  );
}
