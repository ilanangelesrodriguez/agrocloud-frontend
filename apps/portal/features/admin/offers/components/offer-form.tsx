"use client";

import type { FormEvent, ReactNode } from "react";
import type { Offer } from "../schema";

import { useId, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Checkbox,
  Label,
  ListBox,
  Select,
  Form,
  FieldError,
  TextField,
  TextArea,
  Switch,
  toast,
} from "@heroui/react";
import { FiSave } from "react-icons/fi";
import { FormNotice, InlineNotice } from "@agrocloud/ui";

import { saveOffer } from "../api";
import { useOffers } from "../hooks";
import { kinds, offerInput, createOfferInput, money } from "../schema";
import { kindLabels, linkClass, listKey } from "../labels";

import { OfferField } from "./offer-field";

import { fieldErrorsFrom } from "@/lib/form-fields";
import { usePanelBusy } from "@/components/route-drawer";
import { useDrawerFooterTarget } from "@/components/creation-drawer";

const durations = [7, 15, 30, 90, 180, 365];

function Group({
  title,
  children,
  description,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div>
        <h3 className="font-semibold">{title}</h3>
        {description ? <p className="mt-1 text-xs leading-5 text-muted">{description}</p> : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function OfferForm({
  offer,
  initialOffer,
  onSaved,
  onBusyChange,
}: {
  offer?: Offer;
  initialOffer?: Offer;
  onSaved?: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const router = useRouter();
  const cache = useQueryClient();
  const panelBusy = usePanelBusy();
  const footer = useDrawerFooterTarget();
  const formId = useId();
  const catalog = useOffers();
  const terms = (offer ?? initialOffer)?.terms;
  const [kind, setKind] = useState<(typeof kinds)[number]>(terms?.kind ?? "PLAN");
  const [name, setName] = useState(terms ? terms.name + (initialOffer ? " (copia)" : "") : "");
  const [price, setPrice] = useState(terms ? String(terms.amount_cents / 100) : "");
  const [duration, setDuration] = useState(String(terms?.duration_days ?? 30));
  const [durationChoice, setDurationChoice] = useState(
    durations.includes(Number(duration)) ? duration : "custom",
  );
  const [plan, setPlan] = useState(
    offer ? (terms?.plan ?? "") : initialOffer?.terms.kind === "RENEWAL" ? (terms?.plan ?? "") : "",
  );
  const [capacity, setCapacity] = useState({
    usuarios: terms?.limits ? String(terms.limits.usuarios) : "",
    lotes: terms?.limits ? String(terms.limits.lotes) : "",
    analisis_ia: terms?.limits ? String(terms.limits.analisis_ia) : "",
  });
  const [publicOffer, setPublic] = useState(offer ? (terms?.public ?? false) : false);
  const [scheduled, setScheduled] = useState(Boolean(terms?.valid_from || terms?.valid_until));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const isPlan = kind === "PLAN" || kind === "RENEWAL";
  const plans = catalog.data?.plans ?? [];
  const save = useMutation({
    mutationFn: (input: object) => saveOffer(input, offer?.key),
    onMutate: () => {
      onBusyChange?.(true);
      if (panelBusy !== onBusyChange) panelBusy?.(true);
    },
    onSettled: () => {
      onBusyChange?.(false);
      if (panelBusy !== onBusyChange) panelBusy?.(false);
    },
    onSuccess: (result) => {
      toast.success("Borrador guardado");
      cache.setQueryData([...listKey, result.data.key], result);
      void cache.invalidateQueries({ queryKey: listKey });
      if (onSaved) onSaved();
      else router.push("/admin/plans/" + result.data.key);
    },
    retry: false,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;
    const fields = new FormData(event.currentTarget);
    const text = (key: string) => String(fields.get(key) ?? "").trim();
    const number = (value: string) => (value.trim() === "" ? undefined : Number(value));
    const input = (offer ? offerInput : createOfferInput).safeParse({
      status: "DRAFT",
      kind,
      name,
      description: text("description") || undefined,
      amount_cents: number(price) === undefined ? undefined : Math.round(Number(price) * 100),
      public: kind === "PLAN" && publicOffer,
      valid_from: scheduled ? text("valid_from") || undefined : undefined,
      valid_until: scheduled ? text("valid_until") || undefined : undefined,
      availability_timezone: terms?.availability_timezone ?? (offer ? "UTC" : "America/Lima"),
      ...(isPlan
        ? {
            plan: plan || undefined,
            duration_days: number(duration),
            limits: Object.fromEntries(
              Object.entries(capacity).map(([key, value]) => [key, number(value)]),
            ),
          }
        : { quantity: number(text("quantity")) }),
    });

    if (!input.success) {
      setErrors(fieldErrorsFrom(input.error.issues));
      setError("Revisa los campos indicados antes de guardar.");

      return;
    }
    setError("");
    setErrors({});
    save.mutate({ ...input.data, ...(offer ? { version: offer.version } : {}) });
  }

  const saveButton = (
    <Button form={formId} isDisabled={save.isPending} type="submit" variant="primary">
      <FiSave aria-hidden="true" />
      {save.isPending ? "Guardando…" : "Guardar borrador"}
    </Button>
  );

  return (
    <section className="min-w-0 space-y-4">
      {!footer && !onSaved ? (
        <Link className={linkClass} href={offer ? "/admin/plans/" + offer.key : "/admin/plans"}>
          Cancelar y volver
        </Link>
      ) : null}
      {offer?.status === "PUBLISHED" ? (
        <InlineNotice
          description="Guardar prepara un borrador independiente. Revisa y publica la nueva versión para sustituirla."
          status="accent"
          title="La versión publicada conserva sus condiciones"
        />
      ) : null}
      <Form
        className="space-y-5"
        id={formId}
        validationBehavior="native"
        validationErrors={errors}
        onSubmit={submit}
      >
        <fieldset className="min-w-0 space-y-5" disabled={save.isPending}>
          <Group title="Información general">
            {offer ? (
              <p className="text-sm text-muted sm:col-span-2">
                {kindLabels[kind]} · Versión {offer.version}
              </p>
            ) : (
              <Select
                isDisabled={save.isPending}
                value={kind}
                variant="secondary"
                onChange={(value) => {
                  const next = kinds.find((item) => item === value);

                  if (next) {
                    setKind(next);
                    setPlan("");
                    setPublic(false);
                  }
                }}
              >
                <Label>Tipo de oferta</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox aria-label="Tipos de oferta">
                    {kinds.map((value) => (
                      <ListBox.Item key={value} id={value} textValue={kindLabels[value]}>
                        {kindLabels[value]}
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
            )}
            <OfferField
              required
              disabled={save.isPending}
              error={errors.name}
              label="Nombre comercial"
              maxLength={100}
              name="name"
              placeholder="Ej. Plan Profesional"
              value={name}
              onChange={setName}
            />
            <TextField
              className="sm:col-span-2"
              defaultValue={terms?.description ?? ""}
              isDisabled={save.isPending}
              isInvalid={Boolean(errors.description)}
              name="description"
              variant="secondary"
            >
              <Label>Descripción (opcional)</Label>
              <TextArea
                className="min-h-24 w-full"
                maxLength={500}
                placeholder="Describe los beneficios de esta oferta"
              />
              <FieldError>{errors.description}</FieldError>
            </TextField>
          </Group>
          <Group
            description="La duración indica cuánto tiempo recibe la empresa al activar o renovar el acceso."
            title="Condiciones comerciales"
          >
            <OfferField
              required
              disabled={save.isPending}
              error={errors.amount_cents}
              label="Precio en soles"
              max={9999}
              min={1}
              name="price"
              placeholder="Ej. 99.00"
              step="0.01"
              type="number"
              value={price}
              onChange={setPrice}
            />
            {isPlan ? (
              <>
                <Select
                  isDisabled={save.isPending}
                  value={durationChoice}
                  variant="secondary"
                  onChange={(value) => {
                    setDurationChoice(String(value));
                    if (value !== "custom") setDuration(String(value));
                  }}
                >
                  <Label>Duración del acceso</Label>
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox aria-label="Duración del acceso">
                      {durations.map((days) => (
                        <ListBox.Item key={days} id={String(days)} textValue={`${days} días`}>
                          {days} días
                        </ListBox.Item>
                      ))}
                      <ListBox.Item id="custom" textValue="Personalizada">
                        Personalizada
                      </ListBox.Item>
                    </ListBox>
                  </Select.Popover>
                </Select>
                {durationChoice === "custom" ? (
                  <OfferField
                    required
                    error={errors.duration_days}
                    label="Días de acceso"
                    max={366}
                    min={1}
                    name="duration_days"
                    type="number"
                    value={duration}
                    onChange={setDuration}
                  />
                ) : null}
              </>
            ) : (
              <OfferField
                required
                error={errors.quantity}
                initial={terms?.quantity}
                label="Cantidad adicional"
                max={1000000}
                min={1}
                name="quantity"
                placeholder="Ej. 50"
                type="number"
              />
            )}
          </Group>
          {isPlan ? (
            <Group
              description="Los cupos son decisiones comerciales. Puedes tomar un plan publicado como base y ajustar sus condiciones."
              title="Capacidad del plan"
            >
              {!offer ? (
                <div className="sm:col-span-2">
                  <Select
                    isDisabled={save.isPending || catalog.isPending}
                    isInvalid={Boolean(errors.plan)}
                    value={plan || "new"}
                    variant="secondary"
                    onChange={(value) => {
                      const selected = plans.find((item) => item.plan === value);

                      setPlan(selected?.plan ?? "");
                      if (selected) {
                        setCapacity({
                          usuarios: String(selected.limits.usuarios),
                          lotes: String(selected.limits.lotes),
                          analisis_ia: String(selected.limits.analisis_ia),
                        });
                        setDuration(String(selected.duration_days));
                        setDurationChoice(
                          durations.includes(selected.duration_days)
                            ? String(selected.duration_days)
                            : "custom",
                        );
                      }
                    }}
                  >
                    <Label>
                      {kind === "RENEWAL" ? "Plan que se renovará" : "Identidad del plan"}
                    </Label>
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
                    <Select.Popover>
                      <ListBox aria-label="Planes publicados">
                        <ListBox.Item
                          id="new"
                          textValue={
                            kind === "RENEWAL" ? "Selecciona un plan" : "Crear un nuevo plan"
                          }
                        >
                          {kind === "RENEWAL" ? "Selecciona un plan" : "Crear un nuevo plan"}
                        </ListBox.Item>
                        {plans.map((item) => (
                          <ListBox.Item key={item.plan} id={item.plan} textValue={item.name}>
                            {item.name}
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                    <FieldError>{errors.plan}</FieldError>
                  </Select>
                  {catalog.isError ? (
                    <p className="mt-2 text-sm text-danger">
                      No se pudieron cargar los planes.{" "}
                      <button
                        className="underline"
                        type="button"
                        onClick={() => void catalog.refetch()}
                      >
                        Reintentar
                      </button>
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-xs text-muted sm:col-span-2">
                  Plan asociado: {terms?.plan}. La identidad se conserva al editar.
                </p>
              )}
              {(
                [
                  ["usuarios", "Usuarios", 1],
                  ["lotes", "Lotes", 0],
                  ["analisis_ia", "Análisis IA", 0],
                ] as const
              ).map(([key, label, min]) => (
                <OfferField
                  key={key}
                  required
                  error={errors[`limits.${key}`]}
                  label={label}
                  max={1e9}
                  min={min}
                  name={key}
                  placeholder={min ? "Mínimo 1" : "0 o más"}
                  type="number"
                  value={capacity[key]}
                  onChange={(value) => setCapacity((current) => ({ ...current, [key]: value }))}
                />
              ))}
            </Group>
          ) : null}
          <Group
            description="Estas fechas limitan cuándo se puede adquirir la oferta; no cambian los días de acceso contratados."
            title="Disponibilidad comercial"
          >
            <Checkbox
              className="sm:col-span-2"
              isDisabled={save.isPending}
              isSelected={scheduled}
              onChange={setScheduled}
            >
              <Checkbox.Content>
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Label>Programar disponibilidad</Label>
              </Checkbox.Content>
            </Checkbox>
            {!scheduled ? (
              <p className="text-sm text-muted sm:col-span-2">
                Desde su publicación, sin fecha de fin.
              </p>
            ) : (
              <>
                <OfferField
                  error={errors.valid_from}
                  initial={terms?.valid_from}
                  label="Disponible desde"
                  name="valid_from"
                  type="date"
                />
                <OfferField
                  error={errors.valid_until}
                  initial={terms?.valid_until}
                  label="Disponible hasta (sin incluir este día)"
                  name="valid_until"
                  type="date"
                />
                <p className="text-xs text-muted sm:col-span-2">
                  Fechas en{" "}
                  {(offer && !terms?.availability_timezone) ||
                  terms?.availability_timezone === "UTC"
                    ? "UTC (configuración original)"
                    : "hora de Perú (America/Lima)"}
                  . Deja un extremo vacío si no tiene restricción.
                </p>
              </>
            )}
            {kind === "PLAN" ? (
              <div className="space-y-2 sm:col-span-2">
                <Switch isDisabled={save.isPending} isSelected={publicOffer} onChange={setPublic}>
                  <Switch.Content>
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <Label>Visible en la página de planes</Label>
                  </Switch.Content>
                </Switch>
                <p className="text-xs text-muted">
                  Se mostrará cuando esté publicada y disponible para contratar.
                </p>
              </div>
            ) : null}
          </Group>
        </fieldset>
        <aside
          aria-label="Vista previa de la oferta"
          className="space-y-3 rounded-2xl border border-accent/20 bg-accent/5 p-5"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Resumen · Borrador
          </p>
          <h3 className="text-xl font-semibold">{name || "Nombre de la oferta"}</h3>
          <p className="text-3xl font-semibold">
            {price ? money.format(Number(price)) : "Precio por definir"}
          </p>
          <p className="text-sm text-muted">
            {isPlan
              ? `${duration || "—"} días de acceso · ${capacity.usuarios || "—"} usuarios · ${capacity.lotes || "—"} lotes · ${capacity.analisis_ia || "—"} análisis IA`
              : "Complemento de capacidad"}
          </p>
          <p className="text-xs text-muted">
            Guardar no publica ni cambia las condiciones de órdenes existentes.
          </p>
        </aside>
        <details className="rounded-xl border border-border p-4 text-xs text-muted">
          <summary className="cursor-pointer font-medium">Información técnica</summary>
          <p className="mt-3">
            {offer
              ? `Clave: ${offer.key} · Plan: ${terms?.plan ?? "No aplica"} · Versión: ${offer.version}`
              : "La clave y el código de los nuevos planes se generan automáticamente al guardar y permanecen estables. Moneda: PEN."}
          </p>
        </details>
        {error || save.error ? <FormNotice message={error || save.error?.message} /> : null}
        {footer ? (
          createPortal(saveButton, footer)
        ) : (
          <div className="sticky bottom-0 z-10 border-t border-border bg-surface py-4">
            {saveButton}
          </div>
        )}
      </Form>
    </section>
  );
}
