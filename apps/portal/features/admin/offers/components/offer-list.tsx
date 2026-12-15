"use client";

import type { Offer } from "../schema";

import { FiPackage, FiPlus, FiCopy, FiArrowUpRight } from "react-icons/fi";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Tooltip } from "@heroui/react";
import { EmptyState, LoadingState, PageHeader, StatusBadge, ErrorState } from "@agrocloud/ui";

import { useOffers } from "../hooks";
import { stateLabels, kindLabels, linkClass, offerTone } from "../labels";
import { money } from "../schema";

import { OfferForm } from "./offer-form";

import { CreationDrawer } from "@/components/creation-drawer";
import { CatalogSelect } from "@/features/company/agricultural/components/catalog-select";
import { AdminFilterBar, matchesSearch } from "@/features/admin/components/admin-filter-bar";

export function OfferList({ initialCreate = false }: { initialCreate?: boolean }) {
  const router = useRouter();
  const [creating, setCreating] = useState(initialCreate);
  const [saving, setSaving] = useState(false);
  const [source, setSource] = useState<Offer>();

  function setOpen(open: boolean) {
    setCreating(open);
    if (!open && initialCreate) router.replace("/admin/plans");
  }
  const query = useOffers();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [kind, setKind] = useState("");
  const rows = (query.data?.data ?? []).filter(
    (offer) =>
      matchesSearch([offer.terms.name, offer.key], search) &&
      (status === "all" || offer.status === status) &&
      (!kind || offer.terms.kind === kind),
  );

  return (
    <section className="space-y-4">
      <PageHeader
        actions={
          <CreationDrawer
            busy={saving}
            description="Define el precio, las condiciones y la vigencia. La oferta se guardará como borrador."
            open={creating}
            title="Crear oferta"
            trigger={
              <Button
                variant="primary"
                onPress={() => {
                  setSource(undefined);
                  setOpen(true);
                }}
              >
                <FiPlus aria-hidden="true" /> Nueva oferta
              </Button>
            }
            onOpenChange={setOpen}
          >
            <OfferForm
              key={source?.key ?? "new"}
              initialOffer={source}
              onBusyChange={setSaving}
              onSaved={() => setOpen(false)}
            />
          </CreationDrawer>
        }
        description="Administra planes, vigencias y complementos disponibles."
        title="Ofertas comerciales"
      />
      <AdminFilterBar
        placeholder="Nombre o código de oferta"
        scope="all"
        search={search}
        states={[
          { id: "all", label: "Todas" },
          { id: "DRAFT", label: "Borradores" },
          { id: "PUBLISHED", label: "Publicadas" },
          { id: "ARCHIVED", label: "Archivadas" },
        ]}
        status={status}
        onClear={() => setKind("")}
        onSearch={setSearch}
        onStatus={setStatus}
      >
        <CatalogSelect
          optional
          emptyLabel="Todos los tipos"
          items={Object.entries(kindLabels).map(([id, name]) => ({ id, name }))}
          label="Tipo de oferta"
          value={kind}
          onChange={setKind}
        />
      </AdminFilterBar>
      <p className="text-xs text-muted">
        El acceso gratuito se configura en el servicio de identidad; sus cupos y duración no se
        administran como una oferta comercial.
      </p>
      {query.isPending ? (
        <LoadingState label="Cargando ofertas" />
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          retry={() => {
            void query.refetch();
          }}
        />
      ) : rows.length ? (
        <ul className="grid items-stretch gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {rows.map((offer) => (
            <li
              key={offer.key}
              className="group flex min-w-0 flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="grid size-11 place-items-center rounded-xl border border-accent/10 bg-accent/5 text-accent">
                  <FiPackage aria-hidden="true" className="size-5" />
                </span>
                <StatusBadge className="whitespace-nowrap" tone={offerTone(offer.status)}>
                  {stateLabels[offer.status]}
                </StatusBadge>
              </div>
              <Link
                className={`${linkClass} break-words text-xl font-semibold tracking-tight`}
                href={"/admin/plans/" + offer.key}
              >
                <span className="block min-w-0 break-words">{offer.terms.name}</span>
              </Link>
              <p className="-mt-2 text-xs text-muted">
                {kindLabels[offer.terms.kind]} · Versión {offer.version}
              </p>
              <p className="flex flex-wrap items-baseline gap-2 text-3xl font-semibold tracking-tight tabular-nums">
                {money.format(offer.terms.amount_cents / 100)}
                {offer.terms.duration_days ? (
                  <span className="text-xs font-normal tracking-normal text-muted">
                    por {offer.terms.duration_days} días
                  </span>
                ) : null}
              </p>
              {offer.terms.description ? (
                <p className="line-clamp-2 break-words text-sm leading-6 text-muted">
                  {offer.terms.description}
                </p>
              ) : null}
              <p className="rounded-xl bg-accent/5 px-3 py-2 text-xs leading-5 text-muted">
                {offer.status === "PUBLISHED"
                  ? offer.terms.public
                    ? "Visible en la web cuando esté vigente"
                    : "Disponible solo en el portal cuando sea aplicable"
                  : offer.status === "DRAFT" && offer.published_version
                    ? "Borrador de trabajo · Versión publicada vigente: " + offer.published_version
                    : offer.status === "DRAFT"
                      ? "Borrador sin publicar"
                      : "Retirada de nuevas compras"}
              </p>
              {offer.terms.limits ? (
                <dl className="grid grid-cols-3 gap-2 border-t border-border pt-4 text-sm">
                  {Object.entries(offer.terms.limits).map(([key, value]) => (
                    <div
                      key={key}
                      className="min-w-0 space-y-1 rounded-lg bg-background p-2 text-center"
                    >
                      <dt className="text-[11px] text-muted">
                        {
                          { usuarios: "Usuarios", lotes: "Lotes", analisis_ia: "Análisis IA" }[
                            key as "usuarios" | "lotes" | "analisis_ia"
                          ]
                        }
                      </dt>
                      <dd className="break-words text-xl font-semibold tabular-nums">
                        {value.toLocaleString("es-PE")}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : offer.terms.quantity ? (
                <p className="text-sm text-muted">
                  Cantidad del complemento: {offer.terms.quantity}
                </p>
              ) : null}
              <div className="mt-auto flex items-center gap-2 border-t border-border pt-4">
                <Link
                  className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-accent/10 px-3 text-sm font-semibold text-accent transition-colors hover:bg-accent/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  href={"/admin/plans/" + offer.key}
                >
                  {offer.status === "ARCHIVED" ? "Consultar oferta archivada" : "Ver oferta"}
                  <FiArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                </Link>
                <Tooltip delay={300}>
                  <Tooltip.Trigger>
                    <Button
                      isIconOnly
                      aria-label={`Duplicar ${offer.terms.name}`}
                      className="size-11 shrink-0 rounded-xl"
                      variant="secondary"
                      onPress={() => {
                        setSource(offer);
                        setOpen(true);
                      }}
                    >
                      <FiCopy aria-hidden="true" />
                    </Button>
                  </Tooltip.Trigger>
                  <Tooltip.Content>
                    <Tooltip.Arrow />
                    Duplicar oferta
                  </Tooltip.Content>
                </Tooltip>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          description="Cambia los filtros o crea un borrador si todavía no hay ofertas."
          title="Sin ofertas para esta vista"
        />
      )}
    </section>
  );
}
