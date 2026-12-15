"use client";

import type { FormEvent } from "react";
import type { CatalogItem, CatalogType } from "../schema";

import { useId, useState } from "react";
import Link from "next/link";
import { Button, Chip, Input, Label, TextField, toast, FieldError, Form } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FiArrowRight, FiPlus } from "react-icons/fi";
import {
  EmptyState,
  ErrorState,
  FormNotice,
  InlineNotice,
  LoadingState,
  PageHeader,
  PagePagination,
} from "@agrocloud/ui";

import { catalogInput, catalogLabels } from "../schema";
import { createCatalog, toggleCatalog } from "../api";
import { useAgriculturalSettingsAccess, useMasterCatalog } from "../hooks";

import { CatalogRename } from "./catalog-rename";
import { CatalogSelect } from "./catalog-select";

import { CreationDrawer, DrawerFormActions } from "@/components/creation-drawer";
import { invalidateOperationalQueries } from "@/features/agricultural/shared/invalidation";

const catalogHelp: Record<CatalogType, string> = {
  producto: "Frutas y productos que recibes en tus lotes",
  variedad: "Variedades asociadas a cada producto",
  unidad: "Unidades disponibles para registrar cantidades",
  metodo: "Métodos que utilizarán los procedimientos de muestreo",
  defecto: "Defectos que se registran durante la inspección",
  categoria: "Clasificaciones comerciales para el resultado del lote",
  motivo: "Causas utilizadas para documentar un rechazo",
};

export function CatalogOverview() {
  return (
    <section className="min-w-0 space-y-6">
      <PageHeader
        description="Organiza los valores que utiliza tu empresa en lotes, muestreos e inspecciones."
        title="Maestros agrícolas"
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Object.entries(catalogLabels).map(([type, label]) => (
          <Link
            key={type}
            className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-accent"
            href={"/settings/catalogs/" + type}
          >
            <div className="min-w-0">
              <h2 className="font-semibold">{label}</h2>
              <p className="mt-1 text-sm text-muted">{catalogHelp[type as CatalogType]}</p>
            </div>
            <FiArrowRight aria-hidden="true" className="size-5 shrink-0 text-accent" />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function CatalogManager({ type }: { type: CatalogType }) {
  const formId = useId();
  const { canRead, canWrite } = useAgriculturalSettingsAccess();
  const query = useMasterCatalog(type, canRead, true);
  const products = useMasterCatalog("producto", canRead && type === "variedad", true);
  const cache = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [parent, setParent] = useState("");
  const [error, setError] = useState("");

  const [confirm, setConfirm] = useState<CatalogItem | null>(null);
  const refresh = () => invalidateOperationalQueries(cache);
  const create = useMutation({
    mutationFn: createCatalog,
    retry: false,
    onSuccess: async () => {
      await refresh();
      setOpen(false);
      toast.success("Valor maestro registrado");
    },
  });
  const toggle = useMutation({
    mutationFn: ({ item, active }: { item: CatalogItem; active: boolean }) =>
      toggleCatalog(item.id, active),
    retry: false,
    onSuccess: async (_, { active }) => {
      await refresh();
      setConfirm(null);
      toast.success(active ? "Valor habilitado" : "Valor deshabilitado para tu empresa");
    },
  });
  const rows = (query.data?.data ?? []).filter((item) =>
    item.nombre.toLocaleLowerCase("es").includes(search.trim().toLocaleLowerCase("es")),
  );
  const last = Math.max(1, Math.ceil(rows.length / 12));
  const current = Math.min(page, last);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (create.isPending || type === "unidad") return;
    const fields = new FormData(event.currentTarget);
    const parsed = catalogInput.safeParse({
      tipo: type,
      nombre: fields.get("nombre"),
      parent_id: type === "variedad" ? Number(parent) : null,
    });

    setError(parsed.success ? "" : (parsed.error.issues[0]?.message ?? "Revisa los datos."));
    if (parsed.success) create.mutate(parsed.data);
  }

  return (
    <section className="space-y-6">
      <PageHeader
        actions={
          canWrite && type !== "unidad" ? (
            <CreationDrawer
              busy={create.isPending}
              description={catalogLabels[type]}
              open={open}
              title="Nuevo valor maestro"
              trigger={
                <Button
                  variant="primary"
                  onPress={() => {
                    setParent("");
                    setError("");
                    create.reset();
                    setOpen(true);
                  }}
                >
                  <FiPlus aria-hidden="true" /> Nuevo valor
                </Button>
              }
              onOpenChange={setOpen}
            >
              <Form
                className="grid min-w-0 gap-5 rounded-2xl border border-border p-5"
                id={formId}
                validationBehavior="native"
                onSubmit={submit}
              >
                <p className="text-sm leading-6 text-muted">
                  {catalogHelp[type]}. Este valor se creará para tu empresa.
                </p>
                <TextField
                  isRequired
                  isDisabled={create.isPending}
                  name="nombre"
                  variant="secondary"
                >
                  <Label>Nombre</Label>
                  <Input
                    maxLength={150}
                    placeholder={
                      type === "producto"
                        ? "Ej. Mandarina"
                        : type === "variedad"
                          ? "Ej. Hass"
                          : "Escribe un nombre descriptivo"
                    }
                    variant="secondary"
                  />
                  <FieldError />
                </TextField>
                {type === "variedad" ? (
                  products.isPending ? (
                    <LoadingState label="Cargando productos" />
                  ) : products.isError ? (
                    <ErrorState error={products.error} retry={() => void products.refetch()} />
                  ) : (
                    <>
                      <CatalogSelect
                        disabled={create.isPending}
                        items={(products.data?.data ?? [])
                          .filter((item) => item.habilitado !== false)
                          .map((item) => ({
                            id: String(item.id),
                            name: item.nombre,
                          }))}
                        label="Producto"
                        value={parent}
                        onChange={setParent}
                      />
                      {!products.data?.data.length ? (
                        <InlineNotice
                          description="Las variedades deben pertenecer a un producto habilitado."
                          status="warning"
                          title="Registra un producto primero"
                        />
                      ) : null}
                    </>
                  )
                ) : null}
                {error || create.error ? (
                  <FormNotice message={error || create.error?.message} />
                ) : null}
                <DrawerFormActions>
                  <Button
                    form={formId}
                    isDisabled={create.isPending || (type === "variedad" && !parent)}
                    type="submit"
                    variant="primary"
                  >
                    {create.isPending ? "Guardando…" : "Guardar valor"}
                  </Button>
                </DrawerFormActions>
              </Form>
            </CreationDrawer>
          ) : undefined
        }
        description="Catálogo disponible para tu empresa. Los valores globales se comparten; su disponibilidad se configura por empresa."
        title={catalogLabels[type]}
      />
      <InlineNotice
        description={
          type === "unidad"
            ? "Las unidades están predefinidas. Puedes configurar su disponibilidad, pero no crear nuevas unidades. Los valores deshabilitados solo permanecen visibles mientras mantengas abierta esta vista."
            : "Aquí se muestran los valores habilitados. Puedes recuperar los que deshabilites mientras mantengas abierta esta vista; al salir, ya no aparecerán en el listado."
        }
        status="accent"
        title={type === "unidad" ? "Unidades de consulta" : "Disponibilidad del catálogo"}
      />
      <TextField
        value={search}
        variant="secondary"
        onChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
      >
        <Label>Buscar valor</Label>
        <Input placeholder="Buscar por nombre" variant="secondary" />
        <FieldError />
      </TextField>
      {toggle.error && !confirm ? <FormNotice message={toggle.error.message} /> : null}
      {query.isPending ? (
        <LoadingState label="Cargando catálogo" />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : !rows.length ? (
        <EmptyState
          description="Prueba otra búsqueda o registra un valor para tu empresa."
          title="No hay valores disponibles"
        />
      ) : (
        <div className="paginated-content">
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {rows.slice((current - 1) * 12, current * 12).map((item) => {
              const enabled = item.habilitado !== false;
              const product = products.data?.data.find((entry) => entry.id === item.parent_id);

              return (
                <div
                  key={item.id}
                  className="grid min-w-0 gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center"
                >
                  <div className="min-w-0">
                    <h2 className="break-words font-semibold">{item.nombre}</h2>
                    <p className="mt-1 text-sm text-muted">
                      {item.id_empresa ? "Personalizado por tu empresa" : "Catálogo global"}
                      {product ? " · " + product.nombre : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {canWrite && item.id_empresa && type !== "unidad" ? (
                      <CatalogRename id={item.id} name={item.nombre} />
                    ) : null}
                    <Chip color={enabled ? "success" : "default"} size="sm" variant="soft">
                      {enabled ? "Habilitado" : "Deshabilitado"}
                    </Chip>
                    {canWrite ? (
                      <Button
                        isDisabled={toggle.isPending}
                        size="sm"
                        variant="secondary"
                        onPress={() => {
                          toggle.reset();
                          if (enabled) setConfirm(item);
                          else toggle.mutate({ item, active: true });
                        }}
                      >
                        {enabled ? "Deshabilitar" : "Habilitar"}
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
          <PagePagination last={last} page={current} onChange={setPage} />
        </div>
      )}
      <CreationDrawer
        busy={toggle.isPending}
        description="Este cambio afecta únicamente a tu empresa."
        open={Boolean(confirm)}
        title="Deshabilitar valor"
        trigger={null}
        onOpenChange={(next) => {
          if (!next) setConfirm(null);
        }}
      >
        <p className="mb-5 text-sm">
          ¿Deshabilitar «{confirm?.nombre}»? Dejará de estar disponible en los formularios. Los
          registros existentes conservarán su valor.
        </p>
        {toggle.error ? <FormNotice message={toggle.error.message} /> : null}
        <Button
          isDisabled={toggle.isPending}
          variant="danger"
          onPress={() => {
            if (confirm) toggle.mutate({ item: confirm, active: false });
          }}
        >
          {toggle.isPending ? "Guardando…" : "Deshabilitar"}
        </Button>
      </CreationDrawer>
    </section>
  );
}
