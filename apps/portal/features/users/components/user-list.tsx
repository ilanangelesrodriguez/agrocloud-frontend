"use client";

import type { UserPolicy } from "../policy";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar, Button, Table, Dropdown, Label, Tooltip } from "@heroui/react";
import { FiPlus, FiMoreHorizontal } from "react-icons/fi";
import { useQueries } from "@tanstack/react-query";
import {
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
  ErrorState,
  PagePagination,
  InlineNotice,
} from "@agrocloud/ui";

import { useUsersPage, useUserRoleOptions } from "../hooks";

import { SharedUserForm } from "./user-form";
import { userStatus, userTone } from "./user-status";

import { getCompany } from "@/features/admin/companies/api";
import { AdminFilterBar, matchesSearch } from "@/features/admin/components/admin-filter-bar";
import { CatalogSelect } from "@/features/company/agricultural/components/catalog-select";
import { CreationDrawer } from "@/components/creation-drawer";

export function SharedUsersList({
  policy,
  initialCreate = false,
}: {
  policy: UserPolicy;
  initialCreate?: boolean;
}) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [inviting, setInviting] = useState(initialCreate);
  const [saving, setSaving] = useState(false);
  const { scope, base } = policy;
  const users = useUsersPage(scope, policy.canRead, page);
  const roles = useUserRoleOptions(scope, policy.canRead);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [role, setRole] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const companyIds =
    policy.showCompanyLink && policy.canRead
      ? Array.from(
          new Set(
            (users.data?.data ?? [])
              .map((user) => user.id_empresa)
              .filter((id): id is number => !!id),
          ),
        )
      : [];
  const companyQueries = useQueries({
    queries: companyIds.map((id) => ({
      queryKey: ["admin", "companies", "name", id],
      queryFn: ({ signal }: { signal: AbortSignal }) => getCompany(String(id), signal),
      staleTime: 300000,
      retry: false,
    })),
  });
  const companyNames = new Map(
    companyIds.map((id, index) => [
      id,
      companyQueries[index]?.data?.data.nombre_comercial ||
        companyQueries[index]?.data?.data.razon_social ||
        "Empresa #" + id,
    ]),
  );
  const rows = (users.data?.data ?? []).filter(
    (user) =>
      matchesSearch([user.nombre, user.apellido, user.correo], search) &&
      (status === "all" || userStatus(user) === status) &&
      (!role || user.rol?.codigo === role) &&
      (!companyFilter || String(user.id_empresa) === companyFilter),
  );
  const roleOptions = Array.from(
    new Map([
      ...(roles.data?.data ?? []).map(
        (item) => [item.codigo, { id: item.codigo, name: item.nombre }] as const,
      ),
      ...(users.data?.data ?? []).flatMap((user) =>
        user.rol
          ? [[user.rol.codigo, { id: user.rol.codigo, name: user.rol.nombre }] as const]
          : [],
      ),
    ]).values(),
  );

  function setOpen(open: boolean) {
    setInviting(open);
    if (!open && initialCreate) router.replace(base);
  }

  if (!policy.canRead) {
    return (
      <InlineNotice
        description="No tienes permiso para consultar usuarios."
        status="warning"
        title="Acceso restringido"
      />
    );
  }

  return (
    <section className="min-w-0 space-y-4">
      <PageHeader
        actions={
          policy.canInvite ? (
            <CreationDrawer
              busy={saving}
              description="Enviaremos un enlace para que active su cuenta y defina su contraseña."
              open={inviting}
              title="Invitar usuario"
              trigger={
                <Button variant="primary" onPress={() => setInviting(true)}>
                  <FiPlus aria-hidden="true" /> Invitar usuario
                </Button>
              }
              onOpenChange={setOpen}
            >
              <SharedUserForm
                policy={policy}
                onBusyChange={setSaving}
                onSaved={() => {
                  setPage(1);
                  setOpen(false);
                }}
              />
            </CreationDrawer>
          ) : undefined
        }
        description="Gestiona los accesos, las invitaciones y los roles de tu equipo."
        title={policy.title}
      />
      <AdminFilterBar
        placeholder="Nombre, apellido o correo"
        search={search}
        states={[
          { id: "all", label: "Todos" },
          { id: "Activo", label: "Activos" },
          { id: "Invitación pendiente", label: "Invitaciones pendientes" },
          { id: "Inactivo", label: "Inactivos" },
        ]}
        status={status}
        onClear={() => {
          setRole("");
          setCompanyFilter("");
        }}
        onSearch={setSearch}
        onStatus={setStatus}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <CatalogSelect
            optional
            disabled={roles.isPending}
            emptyLabel="Todos los roles"
            items={roleOptions}
            label="Rol"
            value={role}
            onChange={setRole}
          />
          {policy.showCompanyLink ? (
            <CatalogSelect
              optional
              emptyLabel="Todas las empresas"
              items={companyIds.map((id) => ({ id: String(id), name: companyNames.get(id)! }))}
              label="Empresa"
              value={companyFilter}
              onChange={setCompanyFilter}
            />
          ) : null}
        </div>
        {roles.isError ? (
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <p>No se pudo cargar el catálogo completo de roles.</p>
            <Button size="sm" variant="secondary" onPress={() => void roles.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : null}
      </AdminFilterBar>
      {users.isPending ? (
        <LoadingState label="Cargando usuarios" />
      ) : users.isError ? (
        <ErrorState
          error={users.error}
          retry={() => {
            void users.refetch();
          }}
        />
      ) : (
        <div className="paginated-content">
          {rows.length ? (
            <Table className="min-w-0 overflow-hidden shadow-sm">
              <Table.ScrollContainer>
                <Table.Content
                  aria-label="Usuarios registrados"
                  className="w-full min-w-[800px] table-fixed"
                >
                  <Table.Header>
                    <Table.Column isRowHeader className="w-[44%]">
                      Usuario
                    </Table.Column>
                    <Table.Column className="w-[25%]">Rol</Table.Column>
                    <Table.Column className="w-[21%]">Estado</Table.Column>
                    <Table.Column className="w-[10%] text-center">Acciones</Table.Column>
                  </Table.Header>
                  <Table.Body items={rows}>
                    {(user) => (
                      <Table.Row className="h-24" id={user.id_usuario}>
                        <Table.Cell>
                          <div className="flex items-center gap-3">
                            <Avatar className="size-10 shrink-0">
                              <Avatar.Image alt="" src={user.foto_perfil_url ?? undefined} />
                              <Avatar.Fallback>
                                {[user.nombre, user.apellido]
                                  .filter(Boolean)
                                  .map((value) => value!.trim()[0])
                                  .join("")
                                  .toUpperCase()
                                  .slice(0, 2)}
                              </Avatar.Fallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                              <Link
                                className="line-clamp-2 break-words font-semibold text-foreground hover:text-accent"
                                href={base + "/" + user.id_usuario}
                              >
                                {user.nombre} {user.apellido}
                              </Link>
                              <Tooltip delay={300}>
                                <Tooltip.Trigger
                                  className="mt-1 block min-w-0 rounded text-sm text-muted focus-visible:outline-2 focus-visible:outline-accent"
                                  tabIndex={0}
                                >
                                  <span className="block truncate">{user.correo}</span>
                                </Tooltip.Trigger>
                                <Tooltip.Content placement="top">
                                  <Tooltip.Arrow />
                                  {user.correo}
                                </Tooltip.Content>
                              </Tooltip>
                              {policy.showCompanyLink && user.id_empresa ? (
                                <p className="mt-1 line-clamp-2 break-words text-xs text-muted">
                                  {companyNames.get(user.id_empresa) ??
                                    "Empresa #" + user.id_empresa}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </Table.Cell>
                        <Table.Cell className="break-words text-sm">
                          {user.rol?.nombre ?? "Sin rol"}
                        </Table.Cell>
                        <Table.Cell>
                          <StatusBadge className="whitespace-nowrap" tone={userTone(user)}>
                            {userStatus(user)}
                          </StatusBadge>
                        </Table.Cell>
                        <Table.Cell>
                          <div className="flex justify-center">
                            <Dropdown>
                              <Button
                                isIconOnly
                                aria-label={"Acciones de " + user.nombre}
                                variant="tertiary"
                              >
                                <FiMoreHorizontal aria-hidden="true" />
                              </Button>
                              <Dropdown.Popover>
                                <Dropdown.Menu
                                  aria-label="Acciones del usuario"
                                  onAction={(key) =>
                                    router.push(
                                      key === "company"
                                        ? "/admin/companies/" + user.id_empresa
                                        : base + "/" + user.id_usuario,
                                    )
                                  }
                                >
                                  <Dropdown.Item id="detail" textValue="Ver usuario">
                                    <Label>Ver usuario</Label>
                                  </Dropdown.Item>
                                  {user.pending_activation &&
                                  policy.canEdit &&
                                  user.rol?.codigo !== "SUPERADMIN" ? (
                                    <Dropdown.Item id="invitation" textValue="Gestionar invitación">
                                      <Label>Gestionar invitación</Label>
                                    </Dropdown.Item>
                                  ) : null}
                                  {policy.showCompanyLink && user.id_empresa ? (
                                    <Dropdown.Item
                                      id="company"
                                      textValue={companyNames.get(user.id_empresa) ?? "Ver empresa"}
                                    >
                                      <Label>
                                        {companyNames.get(user.id_empresa) ?? "Ver empresa"}
                                      </Label>
                                    </Dropdown.Item>
                                  ) : null}
                                </Dropdown.Menu>
                              </Dropdown.Popover>
                            </Dropdown>
                          </div>
                        </Table.Cell>
                      </Table.Row>
                    )}
                  </Table.Body>
                </Table.Content>
              </Table.ScrollContainer>
            </Table>
          ) : (
            <EmptyState
              description="Cambia los filtros o consulta otra página para revisar otros usuarios."
              title="Sin usuarios para esta vista"
            />
          )}
          <PagePagination last={users.data.meta.last_page} page={page} onChange={setPage} />
        </div>
      )}
    </section>
  );
}
