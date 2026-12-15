"use client";

import type { FormEvent } from "react";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Checkbox,
  Input,
  Label,
  ListBox,
  Select,
  TextArea,
  TextField,
  toast,
  FieldError,
  Form,
} from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EmptyState, ErrorState, FormNotice, LoadingState } from "@agrocloud/ui";

import { samplingInput } from "../schema";
import { registerSampling } from "../api";
import { useAllSamplingProcedures } from "../hooks";

import { canManageCompany } from "@/features/company/navigation";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { invalidateOperationalQueries } from "@/features/agricultural/shared/invalidation";
import { fieldErrorsFrom } from "@/lib/form-fields";

export function SamplingForm({
  lotId,
  product,
  productId,
}: {
  lotId: number;
  product: string;
  productId?: number | null;
}) {
  const cache = useQueryClient();
  const router = useRouter();
  const { data: actor } = useCurrentUser();
  const [selected, setSelected] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [workload, setWorkload] = useState(false);
  const [needsWorkload, setNeedsWorkload] = useState(false);
  const [size, setSize] = useState<string | null>(null);
  const [populationValue, setPopulationValue] = useState("");
  const [populationOpen, setPopulationOpen] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const query = useAllSamplingProcedures(canManageCompany(actor, "muestreos.crear"), {
    producto: product,
    producto_id: productId ?? undefined,
    activo: true,
  });
  const procedures = query.data?.data ?? [];
  const effectiveSelection = selected || (procedures.length === 1 ? String(procedures[0].id) : "");
  const procedure = procedures.find((item) => String(item.id) === effectiveSelection);
  const sampleSize = size ?? String(procedure?.tamano_recomendado ?? "");
  const deviates = Boolean(
    procedure?.tamano_recomendado &&
    sampleSize !== "" &&
    Number(sampleSize) !== procedure.tamano_recomendado,
  );
  const includePopulation = Boolean(procedure?.requiere_poblacion || populationOpen);
  const save = useMutation({
    mutationFn: (input: object) => registerSampling(lotId, input),
    onSuccess: async ({ data }) => {
      toast.success("Muestreo registrado");
      await invalidateOperationalQueries(cache, { notifications: true });
      if (canManageCompany(actor, "muestreos.ver")) {
        router.push("/samplings/" + data.id_muestreo);
      }
    },
    retry: false,
    onError: (failure) => {
      if (/high workload|carga.*trabajo/i.test(failure.message)) {
        setNeedsWorkload(true);
        setError(
          "El servicio requiere confirmar la carga de trabajo de esta muestra. Revisa la confirmación indicada antes de volver a enviar.",
        );
      }
    },
  });

  function choose(value: string) {
    setFieldErrors({});
    setSelected(value);
    setConfirmed(false);
    setWorkload(false);
    setNeedsWorkload(false);
    setSize(null);
    setPopulationValue("");
    setPopulationOpen(false);
    setError("");
    save.reset();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!procedure || !confirmed || save.isPending) return;
    const fields = new FormData(event.currentTarget);
    const text = (field: string) => String(fields.get(field) ?? "").trim() || undefined;
    const count = Number(text("tamano_muestra"));
    const population = includePopulation ? text("poblacion_estimada") : undefined;
    const source = population ? text("fuente_poblacion") : undefined;
    const reason = deviates ? text("motivo_desviacion") : undefined;

    if (
      count > procedure.max_frutos ||
      (procedure.tamano_recomendado && count !== procedure.tamano_recomendado && !reason)
    ) {
      setFieldErrors(
        count > procedure.max_frutos
          ? { tamano_muestra: "Supera el máximo autorizado." }
          : { motivo_desviacion: "Justifica la diferencia con el tamaño recomendado." },
      );
      setError(
        "Respeta el máximo del procedimiento y justifica cualquier diferencia con el tamaño recomendado.",
      );

      return;
    }
    if (
      (procedure.requiere_poblacion && !population) ||
      (population && (!source || count > Number(population)))
    ) {
      setFieldErrors(
        !population || count > Number(population)
          ? { poblacion_estimada: "La población debe cubrir el tamaño de muestra." }
          : { fuente_poblacion: "Documenta la fuente de la población." },
      );
      setError("Documenta una población que cubra el tamaño de la muestra.");

      return;
    }
    const result = samplingInput.safeParse({
      procedure_id: procedure.id,
      tamano_muestra: count,
      confirmar_instrucciones: confirmed,
      confirmar_carga: workload || undefined,
      poblacion_estimada: population ? Number(population) : undefined,
      fuente_poblacion: source,
      motivo_desviacion: reason,
      observaciones: text("observaciones"),
    });

    setError(result.success ? "" : (result.error.issues[0]?.message ?? "Revisa los datos."));
    setFieldErrors(result.success ? {} : fieldErrorsFrom(result.error.issues));
    if (result.success) save.mutate(result.data);
  }

  if (query.isPending) return <LoadingState label="Cargando procedimientos" />;
  if (query.isError)
    return (
      <ErrorState
        error={query.error}
        retry={() => {
          void query.refetch();
        }}
      />
    );

  return (
    <div className="min-w-0 space-y-5 pt-3">
      <Select
        className="min-w-0"
        isDisabled={save.isPending || !procedures.length}
        placeholder="Selecciona un procedimiento"
        value={effectiveSelection || null}
        variant="secondary"
        onChange={(value) => choose(typeof value === "string" ? value : "")}
      >
        <Label>Procedimiento autorizado</Label>
        <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
          <Select.Value className="min-w-0 flex-1 truncate text-left" />
          <Select.Indicator className="shrink-0" />
        </Select.Trigger>
        <Select.Popover>
          <ListBox aria-label="Procedimientos">
            {procedures.map((item) => (
              <ListBox.Item key={item.id} id={String(item.id)} textValue={item.nombre}>
                {item.nombre} · v{item.version}
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
        <FieldError />
      </Select>
      {procedures.length === 1 ? (
        <p className="text-xs text-muted">
          Se seleccionó el único procedimiento activo para este producto. Revisa sus instrucciones
          antes de confirmar.
        </p>
      ) : null}
      {procedures.length ? null : (
        <EmptyState
          description="No hay un procedimiento activo para este producto. Solicita al administrador de tu empresa que lo registre en Configuración / Procedimientos."
          title="No hay procedimientos activos"
        />
      )}
      {procedure ? (
        <Form
          key={procedure.id}
          className="grid min-w-0 gap-5"
          validationBehavior="native"
          validationErrors={fieldErrors}
          onSubmit={submit}
        >
          <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2" disabled={save.isPending}>
            <div className="space-y-4 rounded-2xl border border-accent/20 bg-accent/5 p-5 sm:col-span-2">
              <div>
                <h3 className="font-semibold">Instrucciones del procedimiento</h3>
                <p className="mt-1 text-sm text-muted">
                  {procedure.nombre} · v{procedure.version} · {procedure.metodo}
                </p>
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <h4 className="text-sm font-semibold">Criterio de muestra</h4>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed [overflow-wrap:anywhere]">
                    {procedure.criterio_muestra}
                  </p>
                </div>
                <div>
                  <h4 className="text-sm font-semibold">Selección de frutos</h4>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed [overflow-wrap:anywhere]">
                    {procedure.seleccion_frutos}
                  </p>
                </div>
              </div>
              {procedure.tamano_recomendado ? (
                <p className="text-sm text-muted">
                  Tamaño recomendado: {procedure.tamano_recomendado} frutos. Justifica cualquier
                  diferencia antes de registrar la muestra.
                </p>
              ) : null}
            </div>
            <TextField
              isRequired
              name="tamano_muestra"
              type="number"
              value={sampleSize}
              variant="secondary"
              onChange={(value) => {
                setSize(value);
                setWorkload(false);
                setNeedsWorkload(false);
              }}
            >
              <Label>Frutos a muestrear</Label>
              <Input
                max={procedure.max_frutos}
                min={1}
                placeholder="Ej. 30 frutos"
                step={1}
                variant="secondary"
              />
              <p className="text-xs leading-5 text-muted">
                Máximo autorizado: {procedure.max_frutos} frutos.{" "}
                {procedure.tamano_recomendado
                  ? `Recomendado: ${procedure.tamano_recomendado}.`
                  : "Indica la cantidad según las instrucciones."}
              </p>
              <FieldError />
            </TextField>
            {!procedure.requiere_poblacion ? (
              <div className="flex items-end">
                <Button
                  size="sm"
                  type="button"
                  variant="secondary"
                  onPress={() => setPopulationOpen(!populationOpen)}
                >
                  {populationOpen
                    ? "Omitir población opcional"
                    : "Añadir población estimada (opcional)"}
                </Button>
              </div>
            ) : null}
            {includePopulation ? (
              <>
                <TextField
                  isRequired={procedure.requiere_poblacion}
                  name="poblacion_estimada"
                  type="number"
                  value={populationValue}
                  variant="secondary"
                  onChange={setPopulationValue}
                >
                  <Label>Frutos estimados en el lote</Label>
                  <Input
                    max={100000000}
                    min={1}
                    placeholder="Ej. 10000"
                    step={1}
                    variant="secondary"
                  />
                  <p className="text-xs leading-5 text-muted">
                    Cantidad total de frutos del lote, no su peso. Debe ser igual o mayor que la
                    muestra.{" "}
                    {procedure.requiere_poblacion
                      ? "Este procedimiento exige documentarla."
                      : "Dato opcional."}
                  </p>
                  <FieldError />
                </TextField>
                <TextField
                  isRequired={procedure.requiere_poblacion || populationValue !== ""}
                  name="fuente_poblacion"
                  variant="secondary"
                >
                  <Label>Fuente de la estimación</Label>
                  <Input
                    maxLength={500}
                    placeholder="Ej. 200 cajas × 50 frutos por caja, según conteo de recepción"
                    variant="secondary"
                  />
                  <FieldError />
                </TextField>
              </>
            ) : null}
            {deviates ? (
              <TextField
                isRequired
                className="sm:col-span-2"
                name="motivo_desviacion"
                variant="secondary"
              >
                <Label>Justificación de la cantidad de frutos</Label>
                <TextArea
                  maxLength={1500}
                  placeholder="Explica por qué la cantidad difiere de la recomendada por el procedimiento."
                  rows={2}
                  variant="secondary"
                />
                <FieldError />
              </TextField>
            ) : null}
            <details className="min-w-0 rounded-xl border border-border p-4 sm:col-span-2">
              <summary className="cursor-pointer text-sm font-medium">
                Añadir observaciones (opcional)
              </summary>
              <div className="mt-3">
                <TextField className="sm:col-span-2" name="observaciones" variant="secondary">
                  <Label>Observaciones</Label>
                  <TextArea
                    maxLength={3000}
                    placeholder="Añade los detalles relevantes"
                    rows={3}
                    variant="secondary"
                  />
                  <FieldError />
                </TextField>
              </div>
            </details>
            <Checkbox
              className="sm:col-span-2"
              isDisabled={save.isPending}
              isSelected={confirmed}
              onChange={setConfirmed}
            >
              <Checkbox.Content>
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Label>Confirmo las instrucciones del procedimiento</Label>
              </Checkbox.Content>
            </Checkbox>
            {needsWorkload ? (
              <Checkbox
                className="sm:col-span-2"
                isDisabled={save.isPending}
                isSelected={workload}
                onChange={setWorkload}
              >
                <Checkbox.Content>
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                  <Label>Confirmo la carga de trabajo para registrar {sampleSize} frutos</Label>
                </Checkbox.Content>
              </Checkbox>
            ) : null}
          </fieldset>
          {error || save.error ? <FormNotice message={error || save.error?.message} /> : null}
          <p className="text-xs leading-5 text-muted">
            Al guardar, se registrarán los frutos de la muestra y podrás continuar con su
            inspección.
          </p>
          <Button
            className="w-full sm:w-fit"
            isDisabled={!confirmed || save.isPending || (needsWorkload && !workload)}
            type="submit"
            variant="primary"
          >
            {save.isPending ? "Registrando…" : "Registrar muestreo"}
          </Button>
        </Form>
      ) : null}
    </div>
  );
}
