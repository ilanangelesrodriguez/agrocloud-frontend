"use client";
import type { FormEvent } from "react";
import type { Lot } from "@/features/lots/schema";

import { useState } from "react";
import {
  Button,
  Input,
  Label,
  ListBox,
  Select,
  TextArea,
  TextField,
  FieldError,
  Form,
} from "@heroui/react";
import { FiCheck, FiClock, FiTruck } from "react-icons/fi";
import { FormNotice } from "@agrocloud/ui";

import { receptionDocuments, receptionInput } from "../schema";
import { useReceptionMutation } from "../hooks";

import { DateInput } from "@/components/date-input";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { fieldErrorsFrom } from "@/lib/form-fields";

const documentLabels: Record<string, [string, string]> = {
  "Guía de remisión": ["Número de guía de remisión", "Ej. T001-00001234"],
  "Comprobante interno": ["Número de comprobante", "Ej. REC-000123"],
  Factura: ["Número de factura", "Ej. F001-00001234"],
  Otro: ["Número de referencia", "Referencia del documento recibido"],
};
const kg = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function ReceptionForm({ lot }: { lot: Lot }) {
  const { data: actor } = useCurrentUser();
  const [documentType, setDocumentType] = useState<string>(receptionDocuments[0]);
  const [weight, setWeight] = useState("");
  const [manualDate, setManualDate] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const save = useReceptionMutation(lot);
  const expected = Number(lot.peso_kg);
  const received = Number(weight);
  const hasWeight = weight.trim() !== "" && Number.isFinite(received) && received > 0;
  const difference = hasWeight
    ? (Math.round(received * 100) - Math.round(expected * 100)) / 100
    : 0;
  const differs = hasWeight && difference !== 0;
  const [documentLabel, documentExample] = documentLabels[documentType];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;
    const fields = new FormData(event.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? "").trim();
    const date = manualDate ? new Date(`${text("recibido_en")}-05:00`) : null;

    if (date && (!Number.isFinite(date.getTime()) || date.getTime() > Date.now())) {
      setFieldErrors({ recibido_en: "Selecciona una fecha válida que no sea futura." });
      setError("Revisa la fecha y hora de recepción.");

      return;
    }
    if (differs && !text("observaciones")) {
      setFieldErrors({ observaciones: "Explica la diferencia con el peso declarado." });
      setError("Añade el motivo de la diferencia de peso.");

      return;
    }
    const result = receptionInput.safeParse({
      tipo_documento: documentType,
      documento: text("documento"),
      transportista: text("transportista") || null,
      placa: text("placa").toUpperCase() || null,
      peso_recibido_kg: received,
      ...(date ? { recibido_en: date.toISOString() } : {}),
      observaciones: text("observaciones") || null,
    });

    setError(
      result.success ? "" : (result.error.issues[0]?.message ?? "Revisa los datos de recepción."),
    );
    setFieldErrors(result.success ? {} : fieldErrorsFrom(result.error.issues));
    if (result.success) save.mutate(result.data);
  }

  return (
    <Form
      className="grid min-w-0 gap-5"
      validationBehavior="native"
      validationErrors={fieldErrors}
      onSubmit={submit}
    >
      <fieldset className="grid min-w-0 gap-5" disabled={save.isPending}>
        <legend className="sr-only">Confirmar recepción del lote</legend>
        <section className="grid min-w-0 gap-4 rounded-2xl border border-border p-4 sm:p-5">
          <h3 className="font-semibold">Documento de traslado</h3>
          <div className="grid min-w-0 items-start gap-4 md:grid-cols-2">
            <Select
              className="min-w-0"
              isDisabled={save.isPending}
              value={documentType}
              variant="secondary"
              onChange={(value) => {
                if (typeof value === "string") setDocumentType(value);
              }}
            >
              <Label>Tipo de documento</Label>
              <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
                <Select.Value className="min-w-0 flex-1 truncate text-left" />
                <Select.Indicator className="shrink-0" />
              </Select.Trigger>
              <Select.Popover>
                <ListBox aria-label="Tipos de documento">
                  {receptionDocuments.map((value) => (
                    <ListBox.Item key={value} id={value} textValue={value}>
                      {value}
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
            <TextField isRequired name="documento" variant="secondary">
              <Label>{documentLabel}</Label>
              <Input maxLength={100} placeholder={documentExample} />
              <FieldError />
            </TextField>
          </div>
        </section>
        <section className="grid min-w-0 gap-4 rounded-2xl border border-border p-4 sm:p-5">
          <h3 className="font-semibold">Control de peso</h3>
          <div className="grid min-w-0 gap-4 md:grid-cols-2">
            <div className="min-w-0 rounded-xl bg-default/50 p-4">
              <p className="text-xs text-muted">Peso declarado en el lote</p>
              <p className="mt-2 break-words text-2xl font-semibold tabular-nums">
                {kg.format(expected)} <span className="text-sm font-normal">kg</span>
              </p>
              <p className="mt-2 text-xs text-muted">
                Referencia para comparar con el pesaje real.
              </p>
            </div>
            <div className="grid min-w-0 content-start gap-3">
              <TextField
                isRequired
                name="peso_recibido_kg"
                type="number"
                value={weight}
                variant="secondary"
                onChange={setWeight}
              >
                <Label>Peso recibido (kg)</Label>
                <Input max={99999999.99} min={0.01} placeholder="Ej. 980.00" step="0.01" />
                <FieldError />
              </TextField>
              <Button
                className="w-full whitespace-normal sm:w-fit"
                isDisabled={save.isPending}
                size="sm"
                type="button"
                variant="secondary"
                onPress={() => setWeight(expected.toFixed(2))}
              >
                <FiCheck aria-hidden="true" />
                Confirmar mismo peso
              </Button>
            </div>
          </div>
          {hasWeight ? (
            <div
              aria-live="polite"
              className={"rounded-xl p-3 text-sm " + (differs ? "bg-warning/10" : "bg-accent/5")}
            >
              <p className="font-medium">
                {differs
                  ? `Diferencia: ${difference > 0 ? "+" : ""}${kg.format(difference)} kg${expected > 0 ? ` (${((difference / expected) * 100).toFixed(2)} %)` : ""}`
                  : "El peso recibido coincide con el declarado."}
              </p>
              {differs ? (
                <p className="mt-1 text-xs leading-5 text-muted">
                  Explica el motivo antes de confirmar la recepción.
                </p>
              ) : null}
            </div>
          ) : null}
          {!differs ? (
            <Button
              className="w-fit"
              size="sm"
              type="button"
              variant="tertiary"
              onPress={() => setNotesOpen(!notesOpen)}
            >
              {notesOpen ? "Ocultar observaciones" : "Añadir observaciones"}
            </Button>
          ) : null}
          <div hidden={!differs && !notesOpen}>
            <TextField
              isInvalid={Boolean(fieldErrors.observaciones)}
              isRequired={differs}
              name="observaciones"
              variant="secondary"
            >
              <Label>
                {differs ? "Motivo de la diferencia de peso" : "Observaciones (opcional)"}
              </Label>
              <TextArea
                maxLength={3000}
                placeholder={
                  differs
                    ? "Describe por qué el peso recibido es diferente."
                    : "Detalles relevantes sobre el ingreso del lote."
                }
                rows={3}
              />
              <FieldError>{fieldErrors.observaciones}</FieldError>
            </TextField>
          </div>
        </section>
        <section className="grid min-w-0 gap-3 rounded-2xl border border-border p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-semibold">
              <FiClock aria-hidden="true" className="text-accent" />
              Fecha y hora de recepción
            </h3>
            <Button
              size="sm"
              type="button"
              variant="secondary"
              onPress={() => setManualDate(!manualDate)}
            >
              {manualDate ? "Usar hora automática" : "Registrar una recepción anterior"}
            </Button>
          </div>
          {manualDate ? (
            <DateInput
              required
              withTime
              disabled={save.isPending}
              error={fieldErrors.recibido_en}
              label="Momento real de recepción (hora de Perú, UTC-5)"
              name="recibido_en"
            />
          ) : (
            <p className="text-sm leading-6 text-muted">
              Se registrará la hora del servidor al confirmar. No es la fecha de llegada prevista
              del lote.
            </p>
          )}
        </section>
        <details className="min-w-0 rounded-2xl border border-border p-4 sm:p-5">
          <summary className="cursor-pointer text-sm font-semibold">
            <FiTruck aria-hidden="true" className="mr-2 inline text-accent" />
            Información de transporte <span className="font-normal text-muted">· Opcional</span>
          </summary>
          <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
            <TextField name="transportista" variant="secondary">
              <Label>Transportista</Label>
              <Input maxLength={150} placeholder="Nombre de la empresa o conductor" />
              <FieldError />
            </TextField>
            <TextField name="placa" variant="secondary">
              <Label>Placa del vehículo</Label>
              <Input maxLength={20} placeholder="Ej. ABC-123" />
              <FieldError />
            </TextField>
          </div>
        </details>
      </fieldset>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
        <div className="min-w-0 text-xs leading-5 text-muted">
          <p>
            Responsable:{" "}
            <span className="font-medium text-foreground">
              {[actor?.nombre, actor?.apellido].filter(Boolean).join(" ") || "Usuario autenticado"}
            </span>
          </p>
          <p>Al confirmar, el lote pasará a Recibido y quedará disponible para muestreo.</p>
        </div>
        <Button isDisabled={save.isPending} type="submit" variant="primary">
          <FiCheck aria-hidden="true" />
          {save.isPending ? "Confirmando…" : "Confirmar recepción"}
        </Button>
      </div>
      {error || save.error ? <FormNotice message={error || save.error?.message} /> : null}
    </Form>
  );
}
