"use client";

import type { FormEvent } from "react";

import { useId, useState } from "react";
import { createPortal } from "react-dom";
import { FiSave } from "react-icons/fi";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { FormNotice } from "@agrocloud/ui";

import { decisionSchema, requestPageSchema } from "../schema";
import { submitAccessRequestDecision } from "../api";

import { fieldErrorsFrom } from "@/lib/form-fields";
import { useDrawerFooterTarget } from "@/components/creation-drawer";

export function DecisionForm({
  id,
  onBusyChange,
}: {
  id: number;
  onBusyChange?: (busy: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const formId = useId();
  const footer = useDrawerFooterTarget();
  const [decision, setDecision] = useState("EN_REVISION");
  const [manual, setManual] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const mutation = useMutation({
    mutationFn: (body: object) => submitAccessRequestDecision(id, body),
    onMutate: () => onBusyChange?.(true),
    onSettled: () => onBusyChange?.(false),
    onSuccess: async ({ data }) => {
      toast.success("Decisión registrada");
      queryClient.setQueriesData<ReturnType<typeof requestPageSchema.parse>>(
        { queryKey: ["admin", "access-requests"] },
        (page) => page && { ...page, data: page.data.map((row) => (row.id === id ? data : row)) },
      );
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    retry: false,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending) return;
    const fields = new FormData(event.currentTarget);
    const parsed = decisionSchema.safeParse({
      decision,
      motivo: fields.get("motivo"),
      revision_manual: decision === "APROBADA" && manual,
      referencia_verificacion: fields.get("referencia") || undefined,
    });

    setError(
      parsed.success ? "" : (parsed.error.issues[0]?.message ?? "Revisa los datos ingresados."),
    );
    setFieldErrors(parsed.success ? {} : fieldErrorsFrom(parsed.error.issues));
    if (parsed.success) mutation.mutate(parsed.data);
  }

  const saveButton = (
    <Button form={formId} isDisabled={mutation.isPending} type="submit" variant="primary">
      <FiSave aria-hidden="true" />
      {mutation.isPending ? "Guardando…" : "Guardar decisión"}
    </Button>
  );

  return (
    <Form
      className="mt-5 space-y-4 rounded-2xl border border-accent/20 bg-accent/5 p-5"
      id={formId}
      validationBehavior="native"
      validationErrors={fieldErrors}
      onSubmit={submit}
    >
      <fieldset className="grid gap-3" disabled={mutation.isPending}>
        <legend className="mb-2 font-semibold">Registrar decisión</legend>
        <p className="text-xs leading-5 text-muted">
          Selecciona el resultado de la revisión y deja constancia del motivo.
        </p>
        <Select
          isDisabled={mutation.isPending}
          value={decision}
          variant="secondary"
          onChange={(value) => {
            if (typeof value === "string") setDecision(value);
          }}
        >
          <Label>Decisión</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox aria-label="Decisiones">
              <ListBox.Item id="EN_REVISION" textValue="En revisión">
                En revisión
              </ListBox.Item>
              <ListBox.Item id="APROBADA" textValue="Aprobar">
                Aprobar
              </ListBox.Item>
              <ListBox.Item id="RECHAZADA" textValue="Rechazar">
                Rechazar
              </ListBox.Item>
            </ListBox>
          </Select.Popover>
          <FieldError />
        </Select>
        {decision === "APROBADA" ? (
          <>
            <p className="text-sm text-muted">
              Al aprobar se verifica el RUC. Si no se confirma que esté activo y habido, debes
              justificar la revisión manual.
            </p>
            <Checkbox isDisabled={mutation.isPending} isSelected={manual} onChange={setManual}>
              <Checkbox.Content>
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Label>Confirmo que realicé una revisión manual</Label>
              </Checkbox.Content>
            </Checkbox>
            {manual ? (
              <TextField
                isDisabled={mutation.isPending}
                isInvalid={Boolean(fieldErrors.referencia_verificacion)}
                name="referencia"
                variant="secondary"
              >
                <Label>Referencia de verificación (opcional)</Label>
                <Input
                  maxLength={255}
                  placeholder="Ej. Consulta SUNAT o documento revisado"
                  variant="secondary"
                />
                <FieldError />
              </TextField>
            ) : null}
          </>
        ) : null}
        <TextField
          isRequired
          isDisabled={mutation.isPending}
          isInvalid={Boolean(fieldErrors.motivo)}
          name="motivo"
          variant="secondary"
        >
          <Label>Motivo</Label>
          <TextArea
            className="min-h-28 w-full"
            maxLength={2000}
            minLength={decision === "APROBADA" && manual ? 20 : 1}
            placeholder="Explica los criterios y las verificaciones que sustentan esta decisión"
            rows={4}
            variant="secondary"
          />
          <FieldError />
        </TextField>
      </fieldset>
      {error || mutation.error ? <FormNotice message={error || mutation.error?.message} /> : null}
      {footer ? createPortal(saveButton, footer) : saveButton}
    </Form>
  );
}
