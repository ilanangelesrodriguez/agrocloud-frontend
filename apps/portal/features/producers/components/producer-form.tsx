"use client";
import type { FormEvent } from "react";
import type { Producer } from "../schema";

import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiBriefcase, FiMapPin, FiSearch, FiSave } from "react-icons/fi";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Input, Label, TextField, toast, FieldError, Form } from "@heroui/react";
import { FormNotice } from "@agrocloud/ui";

import { producerInput } from "../schema";
import { saveProducer, lookupProducerRuc } from "../api";

import { RecordField } from "@/features/agricultural/shared/record-field";
import { LocationFields } from "@/features/geo/location-fields";
import { usePanelBusy } from "@/components/route-drawer";
import { useDrawerFooterTarget } from "@/components/creation-drawer";
import { invalidateOperationalQueries } from "@/features/agricultural/shared/invalidation";

const fields = [
  "ruc",
  "nombre_razon_social",
  "fundo",
  "ubicacion",
  "departamento",
  "provincia",
  "distrito",
  "ubigeo",
] as const;

export function ProducerForm({
  producer,
  canRead,
  onSaved,
  onBusyChange,
}: {
  producer?: Producer;
  canRead: boolean;
  onSaved?: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const router = useRouter();
  const formId = useId();
  const footer = useDrawerFooterTarget();
  const panelBusy = usePanelBusy();
  const reportBusy = (busy: boolean) => {
    onBusyChange?.(busy);
    if (panelBusy !== onBusyChange) panelBusy?.(busy);
  };
  const cache = useQueryClient();
  const [ruc, setRuc] = useState(producer?.ruc ?? "");
  const [businessName, setBusinessName] = useState(producer?.nombre_razon_social ?? "");
  const rucRef = useRef(ruc);
  const nameRef = useRef(businessName);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [lookupFeedback, setLookupFeedback] = useState("");
  const lookup = useMutation({ mutationFn: lookupProducerRuc, retry: false });
  const save = useMutation({
    mutationFn: (input: object) => saveProducer(producer?.id_productor, input),
    onMutate: () => reportBusy(true),
    onSettled: () => reportBusy(false),
    onSuccess: ({ data }) => {
      toast.success("Productor guardado");
      void invalidateOperationalQueries(cache);
      if (onSaved) onSaved();
      else router.push(canRead ? "/producers/" + data.id_productor : "/dashboard");
    },
    retry: false,
  });

  async function consultRuc() {
    if (!/^\d{11}$/.test(ruc) || lookup.isPending) {
      setLookupFeedback("Ingresa un RUC de 11 dígitos.");

      return;
    }
    const requested = ruc;
    const previous = businessName;

    setLookupFeedback("");
    try {
      const result = await lookup.mutateAsync(requested);

      // Never overwrite a user correction made while the request was processing.
      if (requested !== rucRef.current) return;
      if (result.resultado === "verificado" && result.razon_social) {
        if (nameRef.current === previous) {
          nameRef.current = result.razon_social;
          setBusinessName(result.razon_social);
        }
        setLookupFeedback("RUC verificado. Revisa la razón social antes de guardar.");
      } else
        setLookupFeedback(
          "RUC no encontrado o consulta no disponible. Puedes completar la razón social manualmente.",
        );
    } catch (e) {
      if (requested !== rucRef.current) return;
      setLookupFeedback(e instanceof Error ? e.message : "No se pudo verificar el RUC.");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending || lookup.isPending) return;
    const values = new FormData(event.currentTarget);
    const input = producerInput.safeParse(
      Object.fromEntries(fields.map((key) => [key, String(values.get(key) ?? "").trim() || null])),
    );

    setError(input.success ? "" : (input.error.issues[0]?.message ?? "Revisa los datos."));
    setFieldErrors(
      input.success
        ? {}
        : Object.fromEntries(
            input.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
          ),
    );
    if (input.success) save.mutate(input.data);
  }

  const saveButton = (
    <Button
      form={formId}
      isDisabled={save.isPending || lookup.isPending}
      type="submit"
      variant="primary"
    >
      <FiSave aria-hidden="true" />
      {save.isPending ? "Guardando…" : producer ? "Guardar cambios" : "Guardar productor"}
    </Button>
  );

  return (
    <Form
      className="min-w-0 space-y-5"
      id={formId}
      validationBehavior="native"
      validationErrors={fieldErrors}
      onSubmit={submit}
    >
      <fieldset className="min-w-0 space-y-5" disabled={save.isPending}>
        <legend className="sr-only">
          {onSaved ? "Datos del productor" : producer ? "Editar productor" : "Registrar productor"}
        </legend>
        <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/5 text-accent">
              <FiBriefcase aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="font-semibold">Identificación del productor</h2>
              <p className="mt-1 text-xs leading-5 text-muted">
                Consulta el RUC para completar la razón social o ingrésala manualmente.
              </p>
            </div>
          </div>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="min-w-0 flex-1">
                  <TextField
                    isRequired
                    isDisabled={save.isPending}
                    isInvalid={Boolean(fieldErrors.ruc)}
                    name="ruc"
                    value={ruc}
                    variant="secondary"
                    onChange={(value) => {
                      const next = value.replace(/\D/g, "").slice(0, 11);

                      rucRef.current = next;
                      setRuc(next);
                      setLookupFeedback("");
                      setFieldErrors((current) => ({ ...current, ruc: "" }));
                    }}
                  >
                    <Label>RUC</Label>
                    <Input
                      inputMode="numeric"
                      maxLength={11}
                      placeholder="Ej. 20123456789"
                      variant="secondary"
                    />
                    <FieldError />
                  </TextField>
                </div>
                <Button
                  className="min-h-11 shrink-0"
                  isDisabled={save.isPending || lookup.isPending || !/^\d{11}$/.test(ruc)}
                  type="button"
                  variant="secondary"
                  onPress={() => void consultRuc()}
                >
                  <FiSearch aria-hidden="true" />
                  {lookup.isPending ? "Consultando…" : "Consultar"}
                </Button>
              </div>
              <p className="text-xs leading-5 text-muted">
                {ruc.length === 11
                  ? "RUC completo. Puedes consultar los datos registrados."
                  : "Ingresa los 11 dígitos del RUC para consultar."}
              </p>
            </div>
            <TextField
              isRequired
              isDisabled={save.isPending}
              isInvalid={Boolean(fieldErrors.nombre_razon_social)}
              name="nombre_razon_social"
              value={businessName}
              variant="secondary"
              onChange={(value) => {
                nameRef.current = value;
                setBusinessName(value);
                setFieldErrors((current) => ({ ...current, nombre_razon_social: "" }));
              }}
            >
              <Label>Razón social</Label>
              <Input
                maxLength={200}
                placeholder="Ej. Productor del Valle S.A.C."
                variant="secondary"
              />
              <FieldError />
            </TextField>
            {lookupFeedback ? (
              <p
                className="rounded-xl border border-accent/15 bg-accent/5 p-3 text-sm leading-6 text-muted sm:col-span-2"
                role="status"
              >
                {lookupFeedback}
              </p>
            ) : null}
          </div>
        </section>
        <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/5 text-accent">
              <FiMapPin aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="font-semibold">Fundo y ubicación</h2>
              <p className="mt-1 text-xs leading-5 text-muted">
                Registra dónde opera el productor. Selecciona departamento, provincia y distrito en
                ese orden.
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <RecordField
              error={fieldErrors.fundo}
              initial={producer?.fundo}
              label="Fundo"
              maxLength={200}
              name="fundo"
            />
            <RecordField
              error={fieldErrors.ubicacion}
              initial={producer?.ubicacion}
              label="Dirección o referencia del fundo"
              maxLength={250}
              name="ubicacion"
            />
            <LocationFields
              disabled={save.isPending}
              errors={fieldErrors}
              initial={producer}
              onChange={() => setFieldErrors({})}
            />
          </div>
        </section>
      </fieldset>
      {error || save.error ? <FormNotice message={error || save.error?.message} /> : null}
      {footer ? createPortal(saveButton, footer) : saveButton}
    </Form>
  );
}
