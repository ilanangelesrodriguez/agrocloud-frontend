"use client";
import type { z } from "zod";
import type { qualityDecision } from "@/features/agricultural/inspection";

import { useState } from "react";
import {
  Button,
  Checkbox,
  Input,
  Label,
  TextArea,
  TextField,
  toast,
  FieldError,
  Form,
} from "@heroui/react";
import { useMutation } from "@tanstack/react-query";
import { ErrorState, FormNotice, InlineNotice, LoadingState } from "@agrocloud/ui";

import { issueDecision } from "../review-api";
import { decisionInput } from "../review-schema";

import { useMasterCatalog } from "@/features/company/agricultural/hooks";
import { CatalogSelect } from "@/features/company/agricultural/components/catalog-select";
import { fieldErrorsFrom } from "@/lib/form-fields";

export function QualityDecisionForm({
  inspectionId,
  previous,
  onSaved,
}: {
  inspectionId: string;
  previous?: z.infer<typeof qualityDecision>;
  onSaved: () => Promise<unknown>;
}) {
  const [decision, setDecision] = useState("APROBADO");
  const [type, setType] = useState("REINSPECCION");
  const [category, setCategory] = useState("");
  const [reason, setReason] = useState("");
  const [protocol, setProtocol] = useState("");
  const [observations, setObservations] = useState("");
  const [observationResponse, setObservationResponse] = useState("");
  const [independent, setIndependent] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const categories = useMasterCatalog("categoria", true);
  const reasons = useMasterCatalog("motivo", true);
  const clearValidationErrors = () => {
    setError("");
    setFieldErrors({});
  };
  const save = useMutation({
    mutationFn: (input: z.infer<typeof decisionInput>) => issueDecision(inspectionId, input),
    retry: false,
    onSuccess: async () => {
      await onSaved();
      toast.success("Dictamen de calidad registrado");
    },
  });

  if (categories.isPending || reasons.isPending)
    return <LoadingState label="Cargando categorías y motivos" />;
  const failed = categories.error ?? reasons.error;

  if (failed)
    return (
      <ErrorState
        error={failed}
        retry={() => Promise.all([categories.refetch(), reasons.refetch()])}
      />
    );

  return (
    <Form
      className="space-y-5 border-t border-border pt-5"
      validationBehavior="native"
      validationErrors={fieldErrors}
      onSubmit={(event) => {
        event.preventDefault();
        if (save.isPending) return;
        const fields = new FormData(event.currentTarget);
        const parsed = decisionInput.safeParse({
          decision,
          tipo_observacion: decision === "OBSERVADO" ? type : null,
          categoria: category || null,
          motivo: decision === "APROBADO" ? null : reason || null,
          dictamen_anterior: previous?.id_dictamen,
          respuesta_observacion: String(fields.get("respuesta_observacion") ?? "").trim() || null,
          protocolo_calidad: fields.get("protocolo_calidad"),
          observaciones: fields.get("observaciones"),
          revision_independiente: independent,
        });

        setError(parsed.success ? "" : (parsed.error.issues[0]?.message ?? "Revisa el dictamen."));
        setFieldErrors(parsed.success ? {} : fieldErrorsFrom(parsed.error.issues));
        if (parsed.success) save.mutate(parsed.data);
      }}
    >
      <InlineNotice
        description="La aprobación libera el lote como clasificado. Una observación puede requerir corrección documental o una nueva inspección. El servicio verificará las revisiones e incidencias que puedan impedir la liberación."
        status="accent"
        title={previous ? "Respuesta a una observación" : "Revisión independiente de calidad"}
      />
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <CatalogSelect
          disabled={save.isPending}
          items={[
            { id: "APROBADO", name: "Aprobado" },
            { id: "OBSERVADO", name: "Observado" },
            { id: "RECHAZADO", name: "Rechazado" },
          ]}
          label="Decisión"
          name="decision"
          value={decision}
          onChange={(value) => {
            setFieldErrors({});
            setDecision(value);
          }}
        />
        <CatalogSelect
          optional
          disabled={save.isPending}
          emptyLabel="Sin categoría"
          items={(categories.data?.data ?? []).map((item) => ({
            id: item.nombre,
            name: item.nombre,
          }))}
          label="Categoría comercial (opcional)"
          name="categoria"
          value={category}
          onChange={(value) => {
            setFieldErrors({});
            setCategory(value);
          }}
        />
        {decision === "OBSERVADO" ? (
          <CatalogSelect
            disabled={save.isPending}
            items={[
              { id: "REINSPECCION", name: "Reinspección" },
              { id: "DOCUMENTACION", name: "Documentación" },
              { id: "CORRECCION_ADMINISTRATIVA", name: "Corrección administrativa" },
            ]}
            label="Tipo de observación"
            name="tipo_observacion"
            value={type}
            onChange={(value) => {
              setFieldErrors({});
              setType(value);
            }}
          />
        ) : null}
        {decision !== "APROBADO" ? (
          <CatalogSelect
            optional
            disabled={save.isPending}
            emptyLabel="Sin motivo de catálogo"
            items={(reasons.data?.data ?? []).map((item) => ({
              id: item.nombre,
              name: item.nombre,
            }))}
            label="Motivo (opcional)"
            name="motivo"
            value={reason}
            onChange={(value) => {
              setFieldErrors({});
              setReason(value);
            }}
          />
        ) : null}
        <TextField
          isRequired
          className="sm:col-span-2"
          isDisabled={save.isPending}
          name="protocolo_calidad"
          variant="secondary"
        >
          <Label>Protocolo de calidad aplicado</Label>
          <Input
            maxLength={200}
            placeholder="Ingresa protocolo de calidad aplicado"
            value={protocol}
            variant="secondary"
            onChange={(event) => {
              setProtocol(event.target.value);
              clearValidationErrors();
            }}
          />
          <FieldError>{fieldErrors.protocolo_calidad ?? "Completa este campo."}</FieldError>
        </TextField>
        <TextField
          isRequired
          className="sm:col-span-2"
          isDisabled={save.isPending}
          name="observaciones"
          variant="secondary"
        >
          <Label>Fundamento del dictamen</Label>
          <TextArea
            maxLength={3000}
            placeholder="Añade los detalles relevantes"
            rows={4}
            value={observations}
            variant="secondary"
            onChange={(event) => {
              setObservations(event.target.value);
              clearValidationErrors();
            }}
          />
          <FieldError>{fieldErrors.observaciones ?? "Completa este campo."}</FieldError>
        </TextField>
        {previous ? (
          <TextField
            isRequired
            className="sm:col-span-2"
            isDisabled={save.isPending}
            name="respuesta_observacion"
            variant="secondary"
          >
            <Label>Respuesta a la observación anterior</Label>
            <TextArea
              maxLength={3000}
              placeholder="Ingresa respuesta a la observación anterior"
              rows={3}
              value={observationResponse}
              variant="secondary"
              onChange={(event) => {
                setObservationResponse(event.target.value);
                clearValidationErrors();
              }}
            />
            <FieldError>{fieldErrors.respuesta_observacion ?? "Completa este campo."}</FieldError>
          </TextField>
        ) : null}
        <Checkbox
          className="sm:col-span-2"
          isDisabled={save.isPending}
          isSelected={independent}
          onChange={setIndependent}
        >
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Label>Confirmo mi revisión independiente de la inspección y sus evidencias.</Label>
          </Checkbox.Content>
        </Checkbox>
      </fieldset>
      {error || save.error ? <FormNotice message={error || save.error?.message} /> : null}
      <Button
        isDisabled={!independent || save.isPending}
        type="submit"
        variant={decision === "RECHAZADO" ? "danger" : "primary"}
      >
        {save.isPending ? "Emitiendo…" : "Emitir dictamen"}
      </Button>
    </Form>
  );
}
