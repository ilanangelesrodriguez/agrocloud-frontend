"use client";

import Link from "next/link";
import { Card } from "@heroui/react";
import {
  FiArrowRight,
  FiBriefcase,
  FiClipboard,
  FiCreditCard,
  FiPlus,
  FiUsers,
} from "react-icons/fi";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  MetricCard,
  PageHeader,
  StatusBadge,
} from "@agrocloud/ui";

import { dashboardLinkClass } from "@/features/dashboard/components/dashboard-link";
import { useAccessRequests } from "@/features/admin/access-requests/hooks";
import { RequestDetails } from "@/features/admin/access-requests/components/request-details";
import { useCompaniesPage } from "@/features/admin/companies/hooks";
import { companyStatus, companyTone } from "@/features/admin/companies/status";
import { useOffers } from "@/features/admin/offers/hooks";
import { stateLabels, offerTone } from "@/features/admin/offers/labels";
import { money } from "@/features/admin/offers/schema";

const modules = [
  {
    href: "/admin/access-requests",
    title: "Solicitudes",
    description: "Revisa empresas interesadas y gestiona su incorporación.",
    icon: FiClipboard,
  },
  {
    href: "/admin/companies",
    title: "Empresas",
    description: "Consulta las organizaciones registradas y sus datos.",
    icon: FiBriefcase,
  },
  {
    href: "/admin/users",
    title: "Usuarios",
    description: "Invita usuarios y administra sus accesos a la plataforma.",
    icon: FiUsers,
  },
  {
    href: "/admin/plans",
    title: "Planes y ofertas",
    description: "Gestiona precios, condiciones y publicación del catálogo.",
    icon: FiCreditCard,
  },
];

export function AdminDashboard() {
  const requests = useAccessRequests(1);
  const companies = useCompaniesPage(1);
  const offers = useOffers();
  const review = (requests.data?.data ?? []).filter(
    (request) => !["APROBADA", "RECHAZADA"].includes(request.estado),
  );
  const published = (offers.data?.data ?? []).filter((offer) => offer.status === "PUBLISHED");

  return (
    <section className="min-w-0 space-y-6">
      <PageHeader
        description="Gestiona la incorporación de empresas, los accesos y las ofertas de AgroCloud."
        title="Resumen de plataforma"
      />
      <Card className="rounded-2xl border border-accent/15 bg-accent/5 shadow-none">
        <Card.Content className="grid min-w-0 gap-5 p-5 sm:p-6 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Administración global
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
              Todo listo para gestionar tu plataforma.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Prioriza las solicitudes de acceso y mantén al día los equipos y el catálogo
              comercial.
            </p>
          </div>
          <div className="grid gap-2 sm:flex sm:flex-wrap">
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              href="/admin/access-requests"
            >
              <FiClipboard aria-hidden="true" /> Revisar solicitudes
            </Link>
            <Link className={dashboardLinkClass} href="/admin/users/new">
              <FiPlus aria-hidden="true" /> Invitar usuario
            </Link>
          </div>
        </Card.Content>
      </Card>
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          description={
            requests.isError ? "Consulta no disponible" : "En la primera página de solicitudes"
          }
          icon={<FiClipboard className="size-5" />}
          title="Solicitudes por revisar"
          value={requests.isPending ? "…" : requests.isError ? "—" : review.length}
        />
        <MetricCard
          description={
            companies.isError ? "Consulta no disponible" : "En la primera página de empresas"
          }
          icon={<FiBriefcase className="size-5" />}
          title="Empresas consultadas"
          value={
            companies.isPending ? "…" : companies.isError ? "—" : (companies.data?.data.length ?? 0)
          }
        />
        <MetricCard
          description={offers.isError ? "Consulta no disponible" : "En el catálogo consultado"}
          icon={<FiCreditCard className="size-5" />}
          title="Ofertas publicadas"
          value={offers.isPending ? "…" : offers.isError ? "—" : published.length}
        />
      </div>
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Accesos rápidos</h2>
          <span className="text-xs text-muted">Administración de plataforma</span>
        </div>
        <nav
          aria-label="Módulos de administración"
          className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4"
        >
          {modules.map(({ href, title, description, icon: Icon }) => (
            <Link
              key={href}
              className="group flex min-w-0 items-start gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-accent/30 hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              href={href}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/5 text-accent">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
              </div>
              <FiArrowRight
                aria-hidden="true"
                className="mt-1 size-4 shrink-0 text-muted group-hover:text-accent"
              />
            </Link>
          ))}
        </nav>
      </section>
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Revisión de solicitudes</h2>
              <p className="mt-1 text-sm text-muted">
                Solicitudes abiertas de la primera página consultada.
              </p>
            </div>
            <Link className={dashboardLinkClass} href="/admin/access-requests">
              Ver solicitudes <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
          {requests.isPending ? (
            <LoadingState label="Cargando solicitudes" lines={3} />
          ) : requests.isError ? (
            <ErrorState error={requests.error} retry={() => void requests.refetch()} />
          ) : review.length ? (
            <div className="space-y-3">
              {review.slice(0, 3).map((request) => (
                <RequestDetails key={request.id} request={request} />
              ))}
            </div>
          ) : (
            <EmptyState
              action={
                <Link className={dashboardLinkClass} href="/admin/access-requests">
                  <FiClipboard aria-hidden="true" /> Abrir solicitudes
                </Link>
              }
              description={
                requests.data.last_page > 1
                  ? "Consulta las siguientes páginas en el módulo de solicitudes."
                  : "Las nuevas solicitudes empresariales aparecerán aquí."
              }
              title="Sin solicitudes por revisar en esta vista"
            />
          )}
        </section>
        <div className="min-w-0 space-y-6">
          <Card className="rounded-2xl border border-border bg-surface shadow-sm">
            <Card.Content className="p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Empresas</h2>
                <Link
                  className="inline-flex items-center gap-1 text-sm font-medium text-accent"
                  href="/admin/companies"
                >
                  Ver todas <FiArrowRight aria-hidden="true" />
                </Link>
              </div>
              {companies.isPending ? (
                <LoadingState label="Cargando empresas" lines={2} />
              ) : companies.isError ? (
                <ErrorState error={companies.error} retry={() => void companies.refetch()} />
              ) : companies.data.data.length ? (
                <ul className="divide-y divide-border">
                  {companies.data.data.slice(0, 4).map((company) => (
                    <li key={company.id_empresa} className="py-4 first:pt-0 last:pb-0">
                      <Link
                        className="block break-words text-sm font-semibold text-foreground hover:text-accent [overflow-wrap:anywhere]"
                        href={"/admin/companies/" + company.id_empresa}
                      >
                        {company.razon_social}
                      </Link>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-muted">RUC {company.ruc}</span>
                        <StatusBadge tone={companyTone(company.estado)}>
                          {companyStatus(company.estado)}
                        </StatusBadge>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Todavía no hay empresas registradas.</p>
              )}
            </Card.Content>
          </Card>
          <Card className="rounded-2xl border border-border bg-surface shadow-sm">
            <Card.Content className="p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Catálogo comercial</h2>
                <Link
                  className="inline-flex items-center gap-1 text-sm font-medium text-accent"
                  href="/admin/plans"
                >
                  Gestionar <FiArrowRight aria-hidden="true" />
                </Link>
              </div>
              {offers.isPending ? (
                <LoadingState label="Cargando catálogo" lines={2} />
              ) : offers.isError ? (
                <ErrorState error={offers.error} retry={() => void offers.refetch()} />
              ) : offers.data.data.length ? (
                <ul className="divide-y divide-border">
                  {offers.data.data.slice(0, 3).map((offer) => (
                    <li key={offer.key} className="py-4 first:pt-0 last:pb-0">
                      <Link
                        className="block break-words text-sm font-semibold hover:text-accent"
                        href={"/admin/plans/" + offer.key}
                      >
                        {offer.terms.name}
                      </Link>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium tabular-nums">
                          {money.format(offer.terms.amount_cents / 100)}
                        </span>
                        <StatusBadge tone={offerTone(offer.status)}>
                          {stateLabels[offer.status]}
                        </StatusBadge>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">
                  Crea tu primera oferta para preparar el catálogo.
                </p>
              )}
            </Card.Content>
          </Card>
        </div>
      </div>
    </section>
  );
}
