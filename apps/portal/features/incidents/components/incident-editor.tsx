"use client";
import type { FormEvent } from "react";
import type { z } from "zod";
import type { incidentRecord } from "../schema";

import { useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Autocomplete,
  Button,
  Input,
  Label,
  ListBox,
  SearchField,
  TextArea,
  TextField,
  FieldError,
  Form,
} from "@heroui/react";
import { ErrorState, FormNotice, LoadingState, PagePagination } from "@agrocloud/ui";

import { incidentInput, incidentUpdate, incidentLabels } from "../schema";
import { fetchIncidentHistory, saveIncident } from "../api";
import { useIncidentOptions } from "../hooks";

import { CreationDrawer, DrawerFormActions } from "@/components/creation-drawer";
import { CatalogSelect } from "@/features/company/agricultural/components/catalog-select";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { canManageCompany } from "@/features/company/navigation";
import { fieldErrorsFrom } from "@/lib/form-fields";
export function IncidentEditor({
  incident,
  lotId,
}: {
  incident?: z.infer<typeof incidentRecord>;
  lotId?: number;
}) {
  const { data: actor } = useCurrentUser();
  const cache = useQueryClient();
  const formId = useId();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [responsible, setResponsible] = useState("");
  const [evidence, setEvidence] = useState("");
  const [severity, setSeverity] = useState("MEDIA");
  const [state, setState] = useState("");
  const [historyPage, setHistoryPage] = useState(1);
  const lot = incident?.id_lote ?? lotId ?? 0;
  const supervisor =
    actor?.rol?.codigo === "SUPERVISOR" && canManageCompany(actor, "incidencias.cerrar");
  const states = !incident
    ? []
    : incident.estado === "ABIERTA"
      ? ["EN_ATENCION"]
      : incident.estado === "EN_ATENCION"
        ? ["RESUELTA"]
        : supervisor
          ? incident.estado === "RESUELTA"
            ? ["CERRADA", "EN_ATENCION"]
            : ["ABIERTA"]
          : [];
  const allowed = incident
    ? canManageCompany(actor, "incidencias.ver") &&
      (supervisor || actor?.id_usuario === incident.responsable) &&
      states.length > 0
    : canManageCompany(actor, "incidencias.crear") &&
      ["ADMIN", "RECEPCION", "INSPECTOR", "SUPERVISOR"].includes(actor?.rol?.codigo ?? "");
  const options = useIncidentOptions(lot, !incident, open && allowed);
  const history = useQuery({
    queryKey: ["agricultural", "incident-history", incident?.id, historyPage],
    queryFn: ({ signal }) => fetchIncidentHistory(incident!.id, historyPage, signal),
    enabled: open && Boolean(incident),
    retry: false,
  });
  const save = useMutation({
    mutationFn: (body: object) => saveIncident(lot, body, incident?.id),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["agricultural"] });
      setOpen(false);
    },
    retry: false,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;
    const fields = new FormData(event.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? "").trim();
    const parsed = incident
      ? incidentUpdate.safeParse({
          estado: state,
          accion: text("accion"),
          comprobacion: ["RESUELTA", "CERRADA"].includes(state) ? text("comprobacion") : undefined,
          evidencia: evidence ? Number(evidence) : undefined,
        })
      : incidentInput.safeParse({
          titulo: text("titulo"),
          descripcion: text("descripcion"),
          gravedad: severity,
          responsable: Number(responsible),
        });

    setError(parsed.success ? "" : (parsed.error.issues[0]?.message ?? "Revisa los datos."));
    setFieldErrors(parsed.success ? {} : fieldErrorsFrom(parsed.error.issues));
    if (parsed.success) save.mutate(parsed.data);
  }
  if (!allowed && !incident) return null;

  return (
    <CreationDrawer
      busy={save.isPending}
      description={
        incident
          ? "Revisa el historial y registra las acciones de seguimiento."
          : "Asigna un responsable activo y describe el problema del lote."
      }
      open={open}
      title={incident ? incident.titulo : "Registrar incidencia"}
      trigger={
        <Button
          variant="secondary"
          onPress={() => {
            setState(states[0] ?? "");
            setResponsible("");
            setEvidence("");
            setError("");
            setFieldErrors({});
            setSeverity("MEDIA");
            setHistoryPage(1);
            save.reset();
            setOpen(true);
          }}
        >
          {incident ? "Ver seguimiento" : "Registrar incidencia"}
        </Button>
      }
      onOpenChange={setOpen}
    >
      {incident ? (
        <>
          <p className="mb-4 rounded-xl bg-default/50 p-4 text-sm leading-6 text-muted [overflow-wrap:anywhere]">
            {incident.descripcion} · {incidentLabels[incident.estado]} · Gravedad{" "}
            {incidentLabels[incident.gravedad]?.toLocaleLowerCase("es")}
          </p>
          <h3 className="mb-3 font-semibold">Historial de seguimiento</h3>
          {history.isPending ? (
            <LoadingState label="Cargando historial" />
          ) : history.isError ? (
            <ErrorState error={history.error} retry={() => history.refetch()} />
          ) : (
            <>
              <ol className="mb-4 space-y-3 border-l-2 border-border pl-4">
                {history.data.data.map((item) => {
                  let changes: Record<string, unknown> = {};

                  try {
                    changes =
                      typeof item.cambios === "string" ? JSON.parse(item.cambios) : item.cambios;
                  } catch {
                    /* Un evento histórico puede carecer de detalle válido. */
                  }

                  return (
                    <li key={item.id}>
                      <p className="font-medium">
                        {item.evento === "INCIDENCIA_ABIERTA"
                          ? "Incidencia registrada"
                          : "Seguimiento actualizado"}
                      </p>
                      <time className="text-xs text-muted" dateTime={item.created_at}>
                        {new Date(item.created_at).toLocaleString("es-PE", {
                          timeZone: "America/Lima",
                        })}
                      </time>
                      {["accion", "comprobacion"].map((key) =>
                        typeof changes[key] === "string" ? (
                          <p
                            key={key}
                            className="whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]"
                          >
                            {String(changes[key])}
                          </p>
                        ) : null,
                      )}
                    </li>
                  );
                })}
              </ol>
              <PagePagination
                last={history.data.last_page}
                page={historyPage}
                onChange={setHistoryPage}
              />
            </>
          )}
        </>
      ) : null}
      {allowed ? (
        <Form
          className="mt-5 grid min-w-0 gap-4"
          id={formId}
          validationBehavior="native"
          validationErrors={fieldErrors}
          onSubmit={submit}
        >
          <fieldset
            className="grid min-w-0 gap-4 rounded-2xl border border-border p-4 sm:p-5"
            disabled={save.isPending}
          >
            <legend className="sr-only">
              {incident ? "Registrar seguimiento" : "Datos de la incidencia"}
            </legend>
            {incident ? (
              <>
                {states.length === 1 ? (
                  <div className="rounded-xl bg-accent/5 p-3 text-sm">
                    <p className="text-xs text-muted">Siguiente estado</p>
                    <p className="mt-1 font-medium">{incidentLabels[states[0]]}</p>
                  </div>
                ) : (
                  <CatalogSelect
                    disabled={save.isPending}
                    items={states.map((id) => ({ id, name: incidentLabels[id] }))}
                    label="Siguiente estado"
                    value={state}
                    onChange={setState}
                  />
                )}
                <TextField isRequired isDisabled={save.isPending} name="accion" variant="secondary">
                  <Label>Acción realizada</Label>
                  <TextArea
                    maxLength={3000}
                    placeholder="Describe qué hiciste para atender el problema."
                    variant="secondary"
                  />
                  <FieldError />
                </TextField>
                {["RESUELTA", "CERRADA"].includes(state) ? (
                  <TextField
                    isRequired
                    isDisabled={save.isPending}
                    name="comprobacion"
                    variant="secondary"
                  >
                    <Label>Comprobación del resultado</Label>
                    <TextArea
                      maxLength={1500}
                      placeholder="Explica cómo verificaste que el problema quedó resuelto."
                      variant="secondary"
                    />
                    <FieldError />
                  </TextField>
                ) : null}
                {options.evidences.isError ? (
                  <ErrorState
                    error={options.evidences.error}
                    retry={() => options.evidences.refetch()}
                  />
                ) : (
                  <>
                    <details className="min-w-0 rounded-xl border border-border p-3">
                      <summary className="cursor-pointer text-sm font-medium">
                        Adjuntar evidencia del lote (opcional)
                      </summary>
                      <div className="mt-3">
                        <CatalogSelect
                          optional
                          disabled={save.isPending || options.evidences.isPending}
                          emptyLabel="Sin evidencia adjunta"
                          items={(
                            options.evidences.data?.pages.flatMap((page) => page.data) ?? []
                          ).map((item) => ({
                            id: String(item.id_evidencia),
                            name: `${item.fruto?.codigo ?? "Fruto " + item.fruto?.numero} · Inspección ${item.id_inspeccion} · Fotografía ${item.id_evidencia}`,
                          }))}
                          label="Evidencia del lote"
                          value={evidence}
                          onChange={setEvidence}
                        />
                      </div>
                    </details>
                    {options.evidences.hasNextPage ? (
                      <Button
                        isPending={options.evidences.isFetchingNextPage}
                        type="button"
                        onPress={() => void options.evidences.fetchNextPage()}
                      >
                        Cargar más fotografías
                      </Button>
                    ) : null}
                  </>
                )}
              </>
            ) : (
              <>
                <TextField isRequired isDisabled={save.isPending} name="titulo" variant="secondary">
                  <Label>Título</Label>
                  <Input
                    maxLength={150}
                    placeholder="Ej. Envases dañados durante la recepción"
                    variant="secondary"
                  />
                  <FieldError />
                </TextField>
                <TextField
                  isRequired
                  isDisabled={save.isPending}
                  name="descripcion"
                  variant="secondary"
                >
                  <Label>Descripción</Label>
                  <TextArea
                    maxLength={3000}
                    placeholder="Describe qué ocurrió, dónde lo observaste y cómo afecta al lote."
                    variant="secondary"
                  />
                  <FieldError />
                </TextField>
                <CatalogSelect
                  disabled={save.isPending}
                  items={["BAJA", "MEDIA", "ALTA", "CRITICA"].map((id) => ({
                    id,
                    name: incidentLabels[id],
                  }))}
                  label="Gravedad"
                  value={severity}
                  onChange={setSeverity}
                />
                <p className="text-xs leading-5 text-muted">
                  Las incidencias altas o críticas pendientes de cierre pueden bloquear la
                  continuidad del lote. Selecciona la gravedad según el impacto real.
                </p>
                {options.users.isPending ? (
                  <LoadingState label="Cargando responsables" />
                ) : options.users.isError ? (
                  <ErrorState error={options.users.error} retry={() => options.users.refetch()} />
                ) : (
                  <>
                    <Autocomplete
                      isRequired
                      className="min-w-0 w-full"
                      isDisabled={save.isPending}
                      value={responsible || null}
                      onChange={(key) => setResponsible(typeof key === "string" ? key : "")}
                    >
                      <Label>Responsable</Label>
                      <Autocomplete.Trigger className="h-11 min-w-0 w-full">
                        <Autocomplete.Value className="min-w-0 flex-1 truncate text-left" />
                        <Autocomplete.Indicator className="shrink-0" />
                      </Autocomplete.Trigger>
                      <Autocomplete.Popover>
                        <Autocomplete.Filter>
                          <SearchField aria-label="Buscar responsable" variant="secondary">
                            <SearchField.Group>
                              <SearchField.SearchIcon />
                              <SearchField.Input placeholder="Buscar por nombre" />
                            </SearchField.Group>
                          </SearchField>
                          <ListBox aria-label="Responsables activos">
                            {(options.users.data?.pages.flatMap((page) => page.data) ?? []).map(
                              (user) => (
                                <ListBox.Item
                                  key={user.id}
                                  id={String(user.id)}
                                  textValue={user.name}
                                >
                                  {user.name}
                                </ListBox.Item>
                              ),
                            )}
                          </ListBox>
                        </Autocomplete.Filter>
                      </Autocomplete.Popover>
                    </Autocomplete>
                    {options.users.hasNextPage ? (
                      <Button
                        isPending={options.users.isFetchingNextPage}
                        type="button"
                        onPress={() => void options.users.fetchNextPage()}
                      >
                        Cargar más responsables
                      </Button>
                    ) : null}
                  </>
                )}
              </>
            )}
          </fieldset>
          {error || save.isError ? <FormNotice message={error || save.error?.message} /> : null}
          <DrawerFormActions>
            <Button form={formId} isPending={save.isPending} type="submit">
              {incident ? "Guardar seguimiento" : "Registrar incidencia"}
            </Button>
          </DrawerFormActions>
        </Form>
      ) : null}
    </CreationDrawer>
  );
}
