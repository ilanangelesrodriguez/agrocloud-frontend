"use client";

import type { FormEvent } from "react";
import type { Procedure, CatalogItem } from "../schema";

import { useId, useState } from "react";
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
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ErrorState, FormNotice, InlineNotice, LoadingState } from "@agrocloud/ui";

import { createProcedure } from "../api";
import { useMasterCatalog } from "../hooks";
import { procedureInput } from "../schema";
import { versionLabel } from "../procedure-display";

import { CatalogSelect } from "./catalog-select";

import { fieldErrorsFrom } from "@/lib/form-fields";
import { DrawerFormActions } from "@/components/creation-drawer";
import { invalidateOperationalQueries } from "@/features/agricultural/shared/invalidation";

function findMaster(items: CatalogItem[] | undefined, key: string) {
  const matches = key.startsWith("legacy:")
    ? (items ?? []).filter((item) => item.nombre === key.slice(7))
    : (items ?? []).filter((item) => String(item.id) === key);

  return matches.length === 1 ? matches[0] : undefined;
}

export function ProcedureForm({
  source,
  onSaved,
  onBusyChange,
}: {
  source?: Procedure;
  onSaved: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const cache = useQueryClient();
  const formId = useId();
  const products = useMasterCatalog("producto", true);
  const methods = useMasterCatalog("metodo", true);
  const [product, setProduct] = useState(
    source?.producto_id
      ? String(source.producto_id)
      : source?.producto
        ? "legacy:" + source.producto
        : "",
  );
  const [method, setMethod] = useState(
    source?.metodo_id ? String(source.metodo_id) : source?.metodo ? "legacy:" + source.metodo : "",
  );
  const [population, setPopulation] = useState(source?.requiere_poblacion ?? false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [maximum, setMaximum] = useState(String(source?.max_frutos ?? ""));
  const [recommendedSize, setRecommendedSize] = useState(String(source?.tamano_recomendado ?? ""));
  const create = useMutation({
    mutationFn: createProcedure,
    retry: false,
    onMutate: () => onBusyChange(true),
    onSettled: () => onBusyChange(false),
    onSuccess: async () => {
      await invalidateOperationalQueries(cache);
      toast.success(source ? "Nueva versión registrada" : "Procedimiento registrado");
      onSaved();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (create.isPending) return;
    const fields = new FormData(event.currentTarget);
    const recommended = String(fields.get("tamano_recomendado") ?? "").trim();
    const parsed = procedureInput.safeParse({
      nombre: String(fields.get("nombre") ?? "").trim(),
      version: String(fields.get("version") ?? "")
        .trim()
        .replace(/^(?:v\s*)+(?=\d)/i, ""),
      metodo_id: findMaster(methods.data?.data, method)?.id,
      producto_id: findMaster(products.data?.data, product)?.id ?? null,
      metodo: findMaster(methods.data?.data, method)?.nombre ?? "",
      producto: findMaster(products.data?.data, product)?.nombre ?? null,
      criterio_muestra: fields.get("criterio_muestra"),
      seleccion_frutos: fields.get("seleccion_frutos"),
      max_frutos: Number(fields.get("max_frutos")),
      tamano_recomendado: recommended ? Number(recommended) : null,
      requiere_poblacion: population,
    });

    if (
      source &&
      parsed.success &&
      parsed.data.nombre.toLocaleLowerCase("es") === source.nombre.trim().toLocaleLowerCase("es") &&
      versionLabel(parsed.data.version) === versionLabel(source.version)
    ) {
      setError("Usa una versión diferente a la del procedimiento original.");

      return;
    }
    setError(parsed.success ? "" : (parsed.error.issues[0]?.message ?? "Revisa los datos."));
    setFieldErrors(parsed.success ? {} : fieldErrorsFrom(parsed.error.issues));
    if (parsed.success) create.mutate(parsed.data);
  }
  if (products.isPending || methods.isPending)
    return <LoadingState label="Cargando productos y métodos" />;
  const failed = products.error ?? methods.error;

  if (failed)
    return (
      <ErrorState
        error={failed}
        retry={() => void Promise.all([products.refetch(), methods.refetch()])}
      />
    );
  const methodItems = (methods.data?.data ?? []).filter((item) => item.habilitado !== false);
  const productItems = (products.data?.data ?? []).filter((item) => item.habilitado !== false);

  return (
    <Form
      className="grid min-w-0 gap-5"
      id={formId}
      validationBehavior="native"
      validationErrors={fieldErrors}
      onSubmit={submit}
    >
      {source ? (
        <InlineNotice
          description="Se creará un procedimiento independiente y activo. La versión anterior conservará su estado hasta que la desactives."
          status="accent"
          title={"Basado en " + source.nombre + " · " + versionLabel(source.version)}
        />
      ) : null}
      {!methodItems.length ? (
        <InlineNotice
          description="Registra un método en Maestros antes de crear un procedimiento."
          status="warning"
          title="Faltan métodos de muestreo"
        />
      ) : null}
      <fieldset className="grid min-w-0 gap-5" disabled={create.isPending}>
        <section className="grid min-w-0 gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">1. Identificación y alcance</h2>
          <TextField
            isRequired
            defaultValue={source?.nombre ?? ""}
            name="nombre"
            variant="secondary"
          >
            <Label>Nombre del procedimiento</Label>
            <Input
              maxLength={150}
              placeholder="Ej. Muestreo de palta para recepción"
              variant="secondary"
            />
            <FieldError />
          </TextField>
          <TextField
            isRequired
            defaultValue={source ? "" : "1.0"}
            name="version"
            variant="secondary"
          >
            <Label>Versión</Label>
            <Input
              maxLength={30}
              placeholder={source ? "Ej. 2.0" : "Ej. 1.0"}
              variant="secondary"
            />
            <FieldError />
          </TextField>
          <p className="-mt-3 text-xs text-muted">
            Usa una versión como 1.0 o 2.1. El prefijo v se añade al mostrarla.
          </p>
          <CatalogSelect
            optional
            disabled={create.isPending}
            items={productItems.map((item) => ({
              id: String(item.id),
              name: item.nombre,
            }))}
            label="Producto"
            value={String(findMaster(productItems, product)?.id ?? "")}
            onChange={setProduct}
          />
          <CatalogSelect
            disabled={create.isPending}
            items={methodItems.map((item) => ({
              id: String(item.id),
              name: item.nombre,
            }))}
            label="Método de muestreo"
            value={String(findMaster(methodItems, method)?.id ?? "")}
            onChange={setMethod}
          />
          {source &&
          (!findMaster(methodItems, method) || (product && !findMaster(productItems, product))) ? (
            <InlineNotice
              description="Selecciona un producto y un método que sigan habilitados para tu empresa."
              status="warning"
              title="Revisa los maestros de la versión anterior"
            />
          ) : null}
          <p className="text-xs leading-5 text-muted">
            Sin producto específico, el procedimiento podrá utilizarse con cualquier producto. El
            método define cómo se realizará el muestreo.
          </p>
        </section>
        <section className="grid min-w-0 gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">2. Instrucciones para el inspector</h2>
          <TextField
            isRequired
            defaultValue={source?.criterio_muestra ?? ""}
            name="criterio_muestra"
            variant="secondary"
          >
            <Label>Criterio de muestra</Label>
            <TextArea
              maxLength={1500}
              minLength={10}
              placeholder="Ej. Distribuir la muestra entre distintos puntos del lote e indicar el criterio de representatividad."
              rows={4}
              variant="secondary"
            />
            <FieldError />
          </TextField>
          <TextField
            isRequired
            defaultValue={source?.seleccion_frutos ?? ""}
            name="seleccion_frutos"
            variant="secondary"
          >
            <Label>Instrucciones de selección de frutos</Label>
            <TextArea
              maxLength={1500}
              minLength={10}
              placeholder="Ej. Seleccionar frutos de diferentes cajas y posiciones sin elegir únicamente los visibles."
              rows={4}
              variant="secondary"
            />
            <FieldError />
          </TextField>
        </section>
        <section className="grid min-w-0 gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">3. Cantidad de frutos</h2>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <TextField
              name="tamano_recomendado"
              type="number"
              value={recommendedSize}
              variant="secondary"
              onChange={setRecommendedSize}
            >
              <Label>Frutos recomendados (opcional)</Label>
              <Input max={100000} min={1} placeholder="Ej. 30" step={1} variant="secondary" />
              <FieldError />
            </TextField>
            <TextField
              isRequired
              name="max_frutos"
              type="number"
              value={maximum}
              variant="secondary"
              onChange={setMaximum}
            >
              <Label>Máximo de frutos</Label>
              <Input max={100000} min={1} placeholder="Ej. 60" step={1} variant="secondary" />
              <FieldError />
            </TextField>
          </div>
          <p className="text-xs leading-relaxed text-muted">
            Define las cantidades según el protocolo autorizado. El tamaño recomendado no debe
            superar el máximo de frutos.
          </p>
          {Number(maximum) === 1 || (recommendedSize !== "" && Number(recommendedSize) === 1) ? (
            <InlineNotice
              description="Se ha indicado un solo fruto. Confirma que esta cantidad corresponde al protocolo; AgroCloud no determina su representatividad."
              status="warning"
              title="Revisa el tamaño de muestra"
            />
          ) : null}
          <Checkbox isDisabled={create.isPending} isSelected={population} onChange={setPopulation}>
            <Checkbox.Content>
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Label>Requiere documentar la población estimada</Label>
            </Checkbox.Content>
          </Checkbox>
          <p className="text-xs leading-5 text-muted">
            Al activar esta opción, el inspector deberá indicar cuántos frutos estima que contiene
            el lote.
          </p>
        </section>
      </fieldset>
      {error || create.error ? <FormNotice message={error || create.error?.message} /> : null}
      <DrawerFormActions>
        <Button
          form={formId}
          isDisabled={
            create.isPending ||
            !findMaster(methodItems, method) ||
            Boolean(product && !findMaster(productItems, product))
          }
          type="submit"
          variant="primary"
        >
          {create.isPending ? "Guardando…" : source ? "Crear nueva versión" : "Crear procedimiento"}
        </Button>
      </DrawerFormActions>
    </Form>
  );
}
