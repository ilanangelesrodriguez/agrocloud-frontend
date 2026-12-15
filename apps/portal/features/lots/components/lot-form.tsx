"use client";

import type { FormEvent } from "react";

import { FiSave, FiPackage, FiTruck, FiClock } from "react-icons/fi";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  toast,
  Button,
  Input,
  Label,
  ListBox,
  Select,
  TextField,
  FieldError,
  Form,
  Description,
} from "@heroui/react";
import { FormNotice, LoadingState, ErrorState, PagePagination } from "@agrocloud/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { lotInput } from "../schema";
import { createLot } from "../api";
import { useLotCatalogs, useLotProducers } from "../hooks";

import { RecordField } from "@/features/agricultural/shared/record-field";
import { usePanelBusy } from "@/components/route-drawer";
import { DateInput } from "@/components/date-input";
import { useDrawerFooterTarget } from "@/components/creation-drawer";
import { invalidateOperationalQueries } from "@/features/agricultural/shared/invalidation";
import { fieldErrorsFrom } from "@/lib/form-fields";

export function LotForm({
  canRead,
  canReadProducers,
  onSaved,
  onBusyChange,
}: {
  canRead: boolean;
  canReadProducers: boolean;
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
  const [product, setProduct] = useState("");
  const [variety, setVariety] = useState("");
  const [unit, setUnit] = useState("");
  const [lotCode, setLotCode] = useState("");
  const [arrival, setArrival] = useState("");

  useEffect(() => {
    const date = new Date();
    const day = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Lima",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .format(date)
      .replaceAll("-", "");

    setLotCode(`LOT-${day}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);
  }, []);
  const [producerPage, setProducerPage] = useState(1);
  const [producerId, setProducerId] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const attempts = useRef(new Map<string, string>());
  const [products, varieties, units] = useLotCatalogs();
  const producers = useLotProducers(canReadProducers, producerPage);
  const selectedProducer = producers.data?.data.find(
    (item) => String(item.id_productor) === producerId,
  );
  const effectiveUnit =
    unit ||
    units.data?.data.find((item) =>
      ["kilogramo", "kilogramos", "kg"].includes(item.nombre.toLocaleLowerCase("es").trim()),
    )?.nombre ||
    "";
  const selectedProduct = products.data?.data.find((item) => String(item.id) === product);
  const productId = selectedProduct?.id;
  const validVarieties = (varieties.data?.data ?? []).filter(
    (item) => item.parent_id === productId,
  );

  const save = useMutation({
    mutationFn: createLot,
    onMutate: () => reportBusy(true),
    onSettled: () => reportBusy(false),
    onSuccess: ({ data }) => {
      toast.success("Lote registrado");
      void invalidateOperationalQueries(cache, { notifications: true, subscription: true });
      if (onSaved) onSaved();
      else router.push(canRead ? "/lots/" + data.id_lote : "/dashboard");
    },
    retry: false,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;
    const fields = new FormData(event.currentTarget);
    const date = new Date(String(fields.get("fecha_llegada_prevista") ?? ""));
    const parsed = lotInput.safeParse({
      id_productor: Number(producerId),
      codigo_lote: String(fields.get("codigo_lote") ?? "").trim(),
      producto_id: productId,
      variedad_id: variety ? Number(variety) : null,
      producto: selectedProduct?.nombre ?? "",
      variedad: validVarieties.find((item) => String(item.id) === variety)?.nombre ?? null,
      peso_kg: Number(fields.get("peso_kg")),
      unidad_medida: effectiveUnit,
      fecha_llegada_prevista: Number.isFinite(date.getTime()) ? date.toISOString() : "",
    });

    if (!parsed.success) {
      setFieldErrors(fieldErrorsFrom(parsed.error.issues));
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos del lote.");

      return;
    }
    setError("");
    setFieldErrors({});
    const body = JSON.stringify(parsed.data);
    const key = attempts.current.get(body) ?? crypto.randomUUID();

    attempts.current.set(body, key);
    save.mutate({ body, key });
  }

  const catalogs = [products, varieties, units];
  const failure = catalogs.find((query) => query.isError);

  if (failure?.error) {
    return (
      <ErrorState
        error={failure.error}
        retry={() => void Promise.all(catalogs.map((query) => query.refetch()))}
      />
    );
  }
  if (catalogs.some((query) => query.isPending)) {
    return <LoadingState label="Cargando catálogos" />;
  }

  return (
    <Form
      className="grid w-full min-w-0 gap-5"
      id={formId}
      validationBehavior="native"
      validationErrors={fieldErrors}
      onSubmit={submit}
    >
      <fieldset className="grid w-full min-w-0 gap-5" disabled={save.isPending}>
        <legend className="sr-only">Datos del lote</legend>
        <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/5 text-accent">
              <FiPackage aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="font-semibold">1. Origen e identificación</h2>
              <p className="mt-1 text-xs leading-5 text-muted">
                Asocia el lote a su productor. El código se sugiere automáticamente y puedes
                cambiarlo.
              </p>
            </div>
          </div>
          <div className="grid min-w-0 items-start gap-4 sm:grid-cols-2">
            {canReadProducers ? (
              <div className="min-w-0 space-y-2">
                <Select
                  isRequired
                  className="min-w-0"
                  isDisabled={producers.isPending || save.isPending}
                  name="id_productor"
                  placeholder="Selecciona un productor"
                  value={producerId || null}
                  variant="secondary"
                  onChange={(value) => {
                    setFieldErrors({});
                    setProducerId(typeof value === "string" ? value : "");
                  }}
                >
                  <Label>Productor</Label>
                  <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
                    <Select.Value className="min-w-0 flex-1 truncate text-left" />
                    <Select.Indicator className="shrink-0" />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox aria-label="Productores disponibles">
                      {(producers.data?.data ?? []).map((producer) => (
                        <ListBox.Item
                          key={producer.id_productor}
                          id={String(producer.id_productor)}
                          textValue={producer.nombre_razon_social}
                        >
                          {producer.nombre_razon_social}
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                  <FieldError />
                </Select>
                {selectedProducer ? (
                  <p className="text-xs text-muted">RUC {selectedProducer.ruc}</p>
                ) : null}
                {producers.data && producers.data.data.length === 0 ? (
                  <p className="text-sm leading-6 text-muted">
                    No hay productores en esta página. Registra un productor antes de crear el lote.
                  </p>
                ) : null}
                {producers.isPending ? <LoadingState label="Cargando productores" /> : null}
                {producers.isError ? (
                  <div className="grid gap-2">
                    <FormNotice message={producers.error.message} />
                    <Button size="sm" variant="secondary" onPress={() => void producers.refetch()}>
                      Reintentar cargar productores
                    </Button>
                  </div>
                ) : null}
                {producers.data && producers.data.meta.last_page > 1 ? (
                  <PagePagination
                    last={producers.data.meta.last_page}
                    page={producerPage}
                    onChange={(next) => {
                      setProducerId("");
                      setProducerPage(next);
                    }}
                  />
                ) : null}
              </div>
            ) : (
              <TextField
                isRequired
                name="id_productor"
                type="number"
                value={producerId}
                variant="secondary"
                onChange={setProducerId}
              >
                <Label>ID del productor</Label>
                <Input className="w-full" min={1} placeholder="Ej. 24" variant="secondary" />
                <p className="text-xs text-muted">
                  Para ver el catálogo de productores necesitas el permiso de consulta.
                </p>
                <FieldError />
              </TextField>
            )}

            <TextField
              isRequired
              isDisabled={save.isPending}
              isInvalid={Boolean(fieldErrors.codigo_lote)}
              name="codigo_lote"
              value={lotCode}
              variant="secondary"
              onChange={setLotCode}
            >
              <Label>Código del lote</Label>
              <Input
                className="w-full"
                maxLength={50}
                placeholder="Código de referencia del lote"
              />
              <Description>
                Identificador único. Conserva el sugerido o usa tu código interno.
              </Description>
              <FieldError>{fieldErrors.codigo_lote}</FieldError>
            </TextField>
          </div>
        </section>
        <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <div>
            <h2 className="font-semibold">2. Producto y cantidad</h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              La variedad depende del producto. El peso se registra en la unidad que selecciones.
            </p>
          </div>
          <div className="grid min-w-0 items-start gap-4 sm:grid-cols-2">
            <Select
              isRequired
              className="min-w-0"
              isDisabled={save.isPending}
              name="producto_id"
              placeholder="Selecciona un producto"
              value={product || null}
              variant="secondary"
              onChange={(value) => {
                setFieldErrors({});
                setProduct(typeof value === "string" ? value : "");
                setVariety("");
              }}
            >
              <Label>Producto</Label>
              <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
                <Select.Value className="min-w-0 flex-1 truncate text-left" />
                <Select.Indicator className="shrink-0" />
              </Select.Trigger>
              <Select.Popover>
                <ListBox aria-label="Productos disponibles">
                  {(products.data?.data ?? []).map((item) => (
                    <ListBox.Item key={item.id} id={String(item.id)} textValue={item.nombre}>
                      {item.nombre}
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
              <FieldError />
            </Select>
            <Select
              className="min-w-0"
              isDisabled={!productId || validVarieties.length === 0 || save.isPending}
              name="variedad_id"
              placeholder="Sin variedad"
              value={variety || null}
              variant="secondary"
              onChange={(value) =>
                setVariety(typeof value === "string" && value !== "none" ? value : "")
              }
            >
              <Label>Variedad (opcional)</Label>
              <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
                <Select.Value className="min-w-0 flex-1 truncate text-left" />
                <Select.Indicator className="shrink-0" />
              </Select.Trigger>
              <Select.Popover>
                <ListBox aria-label="Variedades disponibles">
                  <ListBox.Item id="none" textValue="Sin variedad">
                    Sin variedad
                  </ListBox.Item>
                  {validVarieties.map((item) => (
                    <ListBox.Item key={item.id} id={String(item.id)} textValue={item.nombre}>
                      {item.nombre}
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
              <FieldError />
            </Select>
            <RecordField
              required
              error={fieldErrors.peso_kg}
              label={effectiveUnit ? `Peso (${effectiveUnit})` : "Peso del lote"}
              name="peso_kg"
              step="any"
              type="number"
            />
            <Select
              isRequired
              className="min-w-0"
              isDisabled={save.isPending}
              name="unidad_medida"
              placeholder="Selecciona una unidad"
              value={effectiveUnit || null}
              variant="secondary"
              onChange={(value) => {
                setFieldErrors({});
                setUnit(typeof value === "string" ? value : "");
              }}
            >
              <Label>Unidad de medida</Label>
              <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
                <Select.Value className="min-w-0 flex-1 truncate text-left" />
                <Select.Indicator className="shrink-0" />
              </Select.Trigger>
              <Select.Popover>
                <ListBox aria-label="Unidades de medida disponibles">
                  {(units.data?.data ?? []).map((item) => (
                    <ListBox.Item key={item.id} id={item.nombre} textValue={item.nombre}>
                      {item.nombre}
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
              <FieldError />
            </Select>
          </div>
          <p className="text-xs leading-5 text-muted">
            Ingresa el peso en la unidad seleccionada. Se guardará convertido a kilogramos.
          </p>
        </section>
        <section className="grid min-w-0 gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <FiTruck aria-hidden="true" className="text-accent" />
            <h2 className="font-semibold">3. Llegada del lote</h2>
          </div>
          <p className="text-xs leading-5 text-muted">
            Indica cuándo esperas recibirlo. La fecha se interpreta en la zona horaria de tu
            dispositivo.
          </p>
          <div className="grid min-w-0 gap-3">
            <DateInput
              key={arrival}
              required
              withTime
              disabled={save.isPending}
              error={fieldErrors.fecha_llegada_prevista}
              initial={arrival || undefined}
              label="Llegada prevista (hora local)"
              name="fecha_llegada_prevista"
            />
            <Button
              className="w-full whitespace-normal sm:w-fit"
              isDisabled={save.isPending}
              size="sm"
              type="button"
              variant="secondary"
              onPress={() => {
                const now = new Date();

                setArrival(
                  new Date(now.getTime() - now.getTimezoneOffset() * 60000)
                    .toISOString()
                    .slice(0, 16),
                );
              }}
            >
              <FiClock aria-hidden="true" />
              El lote llega ahora
            </Button>
          </div>
          <p className="border-t border-border pt-3 text-xs leading-5 text-muted">
            Al guardar, el lote quedará por recibir. Después, el personal autorizado confirmará su
            ingreso para continuar con el muestreo.
          </p>
        </section>
      </fieldset>
      {error || save.error ? <FormNotice message={error || save.error?.message} /> : null}
      {(() => {
        const button = (
          <Button
            form={formId}
            isDisabled={save.isPending || !producerId || !product || !effectiveUnit}
            type="submit"
            variant="primary"
          >
            <FiSave aria-hidden="true" />
            {save.isPending ? "Guardando…" : "Guardar lote"}
          </Button>
        );

        return footer ? createPortal(button, footer) : button;
      })()}
    </Form>
  );
}
