"use client";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Avatar, Button, Input, Label, Tabs, TextField } from "@heroui/react";
import { FiEdit3, FiLock } from "react-icons/fi";
import { ErrorState, LoadingState, StatusBadge } from "@agrocloud/ui";

import { updateCompany } from "../api";
import { useCompanyDetails } from "../hooks";
import { companyStatus, companyTone } from "../status";

import { usePanelBusy } from "@/components/route-drawer";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { CompanyEditor } from "@/features/company/profile/components/company-editor";
function DataFields({ fields }: { fields: (string | null | undefined)[][] }) {
  return (
    <div className="grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2 sm:p-6">
      {fields.map(([label, value]) => (
        <TextField
          key={label}
          isDisabled
          className={`min-w-0 ${label === "Razón social" || label === "Dirección" ? "sm:col-span-2" : ""}`}
          value={value || ""}
          variant="secondary"
        >
          <Label>{label}</Label>
          <Input
            className="w-full"
            placeholder="Sin información registrada"
            title={value || undefined}
          />
        </TextField>
      ))}
    </div>
  );
}
export function CompanyDetails({ id }: { id: string }) {
  const company = useCompanyDetails(id);
  const cache = useQueryClient();
  const { data: actor } = useCurrentUser();
  const [editing, setEditing] = useState(false);
  const panelBusy = usePanelBusy();
  const canEdit = actor?.rol?.codigo == "SUPERADMIN";
  const data = company.data?.data;

  return (
    <section className="min-w-0 space-y-5">
      {company.isPending ? (
        <LoadingState label="Cargando empresa" />
      ) : company.isError ? (
        <ErrorState error={company.error} retry={() => company.refetch()} />
      ) : data ? (
        <>
          <header className="flex flex-wrap items-start gap-4 rounded-2xl border border-border bg-accent/5 p-5 sm:p-6">
            <Avatar className="size-16 shrink-0 rounded-2xl">
              <Avatar.Image
                alt="Logo empresarial"
                className="object-contain"
                src={data.logo_url ?? undefined}
              />
              <Avatar.Fallback>{data.razon_social.slice(0, 2).toUpperCase()}</Avatar.Fallback>
            </Avatar>
            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="break-words text-xl font-semibold">
                {data.nombre_comercial || data.razon_social}
              </h2>
              <p className="text-sm text-muted">RUC {data.ruc}</p>
              <StatusBadge tone={companyTone(data.estado)}>
                {companyStatus(data.estado)}
              </StatusBadge>
            </div>
            {canEdit && !editing ? (
              <Button variant="secondary" onPress={() => setEditing(true)}>
                <FiEdit3 aria-hidden="true" />
                Editar
              </Button>
            ) : null}
          </header>
          <p className="flex items-start gap-2 text-sm leading-6 text-muted" role="status">
            {editing ? (
              <FiEdit3 aria-hidden="true" className="mt-1 shrink-0" />
            ) : (
              <FiLock aria-hidden="true" className="mt-1 shrink-0" />
            )}
            {editing
              ? "Modo edición. Actualiza la información y guarda los cambios o cancela para descartarlos. El RUC, el estado de cuenta y la verificación tributaria permanecen bloqueados."
              : canEdit
                ? "Modo consulta. Selecciona Editar para actualizar los datos de la empresa."
                : "Modo consulta. Los datos de la empresa están protegidos."}
          </p>
          {editing && canEdit ? (
            <CompanyEditor
              key={id}
              showCancel
              close={() => setEditing(false)}
              profile={data}
              saveProfile={(input) => updateCompany(id, input)}
              onBusyChange={panelBusy}
              onUpdated={(result) => {
                cache.setQueryData(["admin", "company", id], result);
                void cache.invalidateQueries({ queryKey: ["admin", "companies"] });
              }}
            />
          ) : (
            <Tabs className="min-w-0 space-y-4" variant="secondary">
              <Tabs.ListContainer>
                <Tabs.List aria-label="Datos de la empresa">
                  {[
                    ["information", "Información general"],
                    ["contact", "Contacto y ubicación"],
                    ["verification", "Verificación tributaria"],
                  ].map(([key, label]) => (
                    <Tabs.Tab key={key} id={key}>
                      {label}
                      <Tabs.Indicator />
                    </Tabs.Tab>
                  ))}
                </Tabs.List>
              </Tabs.ListContainer>
              <Tabs.Panel id="information">
                <DataFields
                  fields={[
                    ["Razón social", data.razon_social],
                    ["Nombre comercial", data.nombre_comercial],
                    ["RUC", data.ruc],
                    ["Tipo de empresa", data.tipo_empresa],
                    ["Estado de cuenta", companyStatus(data.estado)],
                  ]}
                />
              </Tabs.Panel>
              <Tabs.Panel id="contact">
                <DataFields
                  fields={[
                    ["Correo", data.correo],
                    ["Teléfono", data.telefono],
                    ["Dirección", data.direccion],
                    ["Departamento", data.departamento],
                    ["Provincia", data.provincia],
                    ["Distrito", data.distrito],
                    ["UBIGEO", data.ubigeo],
                  ]}
                />
              </Tabs.Panel>
              <Tabs.Panel id="verification">
                <div className="space-y-4">
                  <p className="text-sm text-muted">
                    El resultado tributario es independiente del estado de cuenta en AgroCloud. «No
                    encontrado» no significa que la empresa esté inactiva.
                  </p>
                  <DataFields
                    fields={[
                      [
                        "Resultado",
                        data.sunat_verificacion?.resultado?.replaceAll("_", " ") ??
                          "Consulta pendiente",
                      ],
                      ["Estado SUNAT", data.sunat_verificacion?.estado],
                      ["Condición SUNAT", data.sunat_verificacion?.condicion],
                      ["Fecha de consulta", "No disponible en el registro actual"],
                    ]}
                  />
                </div>
              </Tabs.Panel>
            </Tabs>
          )}
        </>
      ) : null}
    </section>
  );
}
