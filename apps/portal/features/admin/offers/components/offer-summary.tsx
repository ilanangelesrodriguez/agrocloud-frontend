"use client";

import type { Offer } from "../schema";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  FiArchive,
  FiEdit3,
  FiUpload,
  FiPackage,
  FiUsers,
  FiLayers,
  FiCpu,
  FiCalendar,
  FiGlobe,
  FiClock,
} from "react-icons/fi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertDialog, Button, toast } from "@heroui/react";
import { StatusBadge, ErrorState, FormNotice } from "@agrocloud/ui";

import { getOfferHistory, saveOffer } from "../api";
import { stateLabels, kindLabels, listKey, offerTone } from "../labels";
import { money } from "../schema";

import { useDrawerFooterTarget } from "@/components/creation-drawer";
import { usePanelBusy } from "@/components/route-drawer";

function OfferActions({ children }: { children: ReactNode }) {
  const footer = useDrawerFooterTarget();
  const actions = <div className="flex flex-wrap items-center gap-2">{children}</div>;

  return footer ? createPortal(actions, footer) : actions;
}

export function OfferSummary({
  offer,
  published,
  reload,
}: {
  offer: Offer;
  published?: Offer | null;
  reload: () => void;
}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const history = useQuery({
    queryKey: [...listKey, offer.key, "versions"],
    queryFn: ({ signal }) => getOfferHistory(offer.key, signal),
    enabled: historyOpen,
    retry: false,
  });
  const cache = useQueryClient();
  const [publishing, setPublishing] = useState(false);
  const reportBusy = usePanelBusy();
  const { terms } = offer;
  const update = useMutation({
    mutationFn: (status: "PUBLISHED" | "ARCHIVED") =>
      saveOffer({ ...terms, status, version: offer.version }, offer.key),
    onMutate: () => reportBusy?.(true),
    onSettled: () => reportBusy?.(false),
    onSuccess: (result) => {
      setPublishing(false);
      cache.setQueryData([...listKey, offer.key], result);
      void cache.invalidateQueries({ queryKey: listKey });
      toast.success("Nueva versión registrada");
    },
    retry: false,
  });

  return (
    <section className="min-w-0 space-y-5">
      <div className="overflow-hidden rounded-2xl border border-accent/20 bg-surface">
        <div className="space-y-4 bg-accent/5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-accent/15 bg-surface text-accent">
              <FiPackage aria-hidden="true" className="size-5" />
            </span>
            <StatusBadge className="whitespace-nowrap" tone={offerTone(offer.status)}>
              {stateLabels[offer.status]}
            </StatusBadge>
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-muted">
              {kindLabels[terms.kind]} · Versión {offer.version}
            </p>
            <h2 className="break-words text-2xl font-semibold tracking-tight">{terms.name}</h2>
          </div>
          {terms.description ? (
            <p className="break-words text-sm leading-6 text-muted">{terms.description}</p>
          ) : null}
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-4xl font-semibold tracking-tight tabular-nums">
            {money.format(terms.amount_cents / 100)}
            {terms.duration_days ? (
              <span className="text-sm font-normal tracking-normal text-muted">
                / {terms.duration_days} días de acceso
              </span>
            ) : null}
          </p>
        </div>
        <p className="border-t border-accent/10 px-5 py-4 text-xs leading-5 text-muted sm:px-6">
          {offer.status === "DRAFT"
            ? published
              ? "Versión de trabajo. La versión publicada " +
                published.version +
                " conserva su precio de " +
                money.format(published.terms.amount_cents / 100) +
                " hasta confirmar la sustitución."
              : "Versión de trabajo pendiente de publicación."
            : offer.status === "PUBLISHED"
              ? terms.public
                ? "Oferta publicada · Visible en la web cuando esté vigente"
                : "Oferta publicada · Solo portal privado"
              : "Oferta archivada · Retirada de nuevas compras"}
        </p>
      </div>
      {terms.limits ? (
        <section aria-label="Capacidad incluida" className="grid grid-cols-3 gap-2 sm:gap-3">
          {(
            [
              { key: "usuarios", label: "Usuarios", icon: FiUsers },
              { key: "lotes", label: "Lotes", icon: FiLayers },
              { key: "analisis_ia", label: "Análisis IA", icon: FiCpu },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <div
              key={key}
              className="min-w-0 rounded-2xl border border-border bg-surface p-3 sm:p-4"
            >
              <Icon aria-hidden="true" className="mb-3 size-4 text-accent" />
              <p className="break-words text-2xl font-semibold tabular-nums">
                {terms.limits![key].toLocaleString("es-PE")}
              </p>
              <p className="mt-1 text-xs text-muted">{label}</p>
            </div>
          ))}
        </section>
      ) : terms.quantity ? (
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-accent/5 p-5">
          <FiLayers aria-hidden="true" className="size-5 text-accent" />
          <div>
            <p className="text-2xl font-semibold">{terms.quantity.toLocaleString("es-PE")}</p>
            <p className="text-xs text-muted">Unidades adicionales incluidas</p>
          </div>
        </div>
      ) : null}
      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <h3 className="flex items-center gap-2 font-semibold">
          <FiCalendar aria-hidden="true" className="text-accent" />
          Disponibilidad comercial
        </h3>
        <dl className="grid gap-4 sm:grid-cols-2">
          {[
            ["Disponible desde", terms.valid_from ?? "Desde la publicación"],
            ["Disponible hasta (sin incluir este día)", terms.valid_until ?? "Sin fecha de fin"],
            [
              "Zona horaria de disponibilidad",
              terms.availability_timezone === "America/Lima"
                ? "Perú (America/Lima)"
                : "UTC (configuración original)",
            ],
          ]
            .filter(([, value]) => value != null)
            .map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
              </div>
            ))}
        </dl>
        <div className="flex items-start gap-2 border-t border-border pt-4 text-xs leading-5 text-muted">
          <FiGlobe aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
          <p>
            {terms.public
              ? "Visible en la página de planes al estar publicada y vigente."
              : "Esta oferta no se muestra en la página pública de planes."}
          </p>
        </div>
      </section>
      <details className="rounded-2xl border border-border bg-surface p-5 text-sm">
        <summary className="cursor-pointer font-semibold">Información técnica</summary>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            ["Clave de oferta", offer.key],
            ["Código de plan", terms.plan ?? "No aplica"],
            ["Versión", offer.version],
            ["Último registro", displayOfferDate(offer.created_at)],
            ["Responsable", offer.actor_id ?? "Sin dato"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="mt-1 break-words font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </details>
      {offer.status !== "ARCHIVED" ? (
        <OfferActions>
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-accent hover:bg-default"
            href={"/admin/plans/" + offer.key + "/edit"}
          >
            <FiEdit3 aria-hidden="true" />{" "}
            {offer.status === "PUBLISHED" ? "Preparar nueva versión" : "Editar borrador"}
          </Link>
          {offer.status === "DRAFT" ? (
            <AlertDialog
              isOpen={publishing}
              onOpenChange={(open) => {
                if (!update.isPending) setPublishing(open);
              }}
            >
              <Button
                isDisabled={update.isPending}
                variant="primary"
                onPress={() => setPublishing(true)}
              >
                <FiUpload aria-hidden="true" /> Publicar oferta
              </Button>
              <AlertDialog.Backdrop
                isDismissable={!update.isPending}
                isKeyboardDismissDisabled={update.isPending}
              >
                <AlertDialog.Container placement="center" size="sm">
                  <AlertDialog.Dialog>
                    <AlertDialog.Header>
                      <AlertDialog.Icon status="accent" />
                      <AlertDialog.Heading>¿Publicar esta oferta?</AlertDialog.Heading>
                    </AlertDialog.Header>
                    <AlertDialog.Body>
                      <p className="font-semibold">
                        {terms.name} · {money.format(terms.amount_cents / 100)}
                      </p>
                      <p className="mt-3 text-sm text-muted">
                        Se registrará una nueva versión publicada con estas condiciones. Su
                        disponibilidad para compra respetará la visibilidad, la vigencia y las
                        reglas de Billing.
                      </p>
                      {update.error ? <FormNotice message={update.error.message} /> : null}
                    </AlertDialog.Body>
                    <AlertDialog.Footer>
                      <Button isDisabled={update.isPending} slot="close" variant="secondary">
                        Cancelar
                      </Button>
                      <Button
                        isPending={update.isPending}
                        variant="primary"
                        onPress={() => {
                          if (!update.isPending) update.mutate("PUBLISHED");
                        }}
                      >
                        Confirmar publicación
                      </Button>
                    </AlertDialog.Footer>
                  </AlertDialog.Dialog>
                </AlertDialog.Container>
              </AlertDialog.Backdrop>
            </AlertDialog>
          ) : null}
          <AlertDialog>
            <Button isDisabled={update.isPending} variant="danger-soft">
              <FiArchive aria-hidden="true" /> Archivar
            </Button>
            <AlertDialog.Backdrop>
              <AlertDialog.Container placement="center" size="sm">
                <AlertDialog.Dialog>
                  {({ close }) => (
                    <>
                      <AlertDialog.Header>
                        <AlertDialog.Icon status="warning" />
                        <AlertDialog.Heading>¿Archivar esta oferta?</AlertDialog.Heading>
                      </AlertDialog.Header>
                      <AlertDialog.Body>
                        Las órdenes existentes conservarán sus condiciones. La oferta dejará de
                        estar disponible para nuevas compras.
                      </AlertDialog.Body>
                      <AlertDialog.Footer>
                        <Button slot="close" variant="secondary">
                          Cancelar
                        </Button>
                        <Button
                          variant="danger"
                          onPress={() => {
                            close();
                            update.mutate("ARCHIVED");
                          }}
                        >
                          <FiArchive aria-hidden="true" /> Archivar oferta
                        </Button>
                      </AlertDialog.Footer>
                    </>
                  )}
                </AlertDialog.Dialog>
              </AlertDialog.Container>
            </AlertDialog.Backdrop>
          </AlertDialog>
        </OfferActions>
      ) : null}
      <details
        className="rounded-2xl border border-border bg-surface p-5"
        onToggle={(event) => setHistoryOpen(event.currentTarget.open)}
      >
        <summary className="cursor-pointer font-semibold">Historial de versiones</summary>
        <div className="mt-4">
          {history.isPending ? (
            <p className="text-sm text-muted">Cargando versiones…</p>
          ) : history.isError ? (
            <ErrorState error={history.error} retry={() => history.refetch()} />
          ) : history.data ? (
            <>
              <p className="mb-3 text-xs text-muted">
                {history.data.published
                  ? "Versión comercial vigente: " + history.data.published.version
                  : "Sin versión publicada vigente."}{" "}
                Las órdenes existentes mantienen las condiciones con las que se crearon.
              </p>
              <ol aria-label="Historial de versiones de la oferta" className="space-y-3">
                {history.data.data.map((record) => (
                  <li
                    key={record.version}
                    className="flex items-start gap-3 rounded-xl border border-border bg-background p-4"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
                      <FiClock aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold">
                          Versión {record.version}
                          {history.data.published?.version === record.version ? " · Vigente" : ""}
                        </p>
                        <StatusBadge tone={offerTone(record.status)}>
                          {stateLabels[record.status]}
                        </StatusBadge>
                      </div>
                      <p className="text-lg font-semibold tabular-nums">
                        {money.format(record.terms.amount_cents / 100)}
                      </p>
                      <p className="text-xs leading-5 text-muted">
                        {displayOfferDate(record.created_at)} ·{" "}
                        {record.actor_id
                          ? "Usuario #" + record.actor_id
                          : "Responsable sin registrar"}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          ) : null}
        </div>
      </details>
      {update.error ? (
        <ErrorState
          error={update.error}
          retry={() => {
            update.reset();
            reload();
          }}
        />
      ) : null}
    </section>
  );
}

function displayOfferDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("es-PE", { timeZone: "America/Lima" });
}
