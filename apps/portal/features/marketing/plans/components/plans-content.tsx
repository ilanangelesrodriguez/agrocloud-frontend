"use client";

import Link from "next/link";
import {
  FiArrowRight,
  FiArrowUpRight,
  FiCheckCircle,
  FiInfo,
  FiShield,
  FiGift,
} from "react-icons/fi";

import { useOnboardingAvailability } from "@/components/marketing/onboarding-availability";
import { MarketingBackdrop } from "@/components/marketing/marketing/marketing-backdrop";
import { Reveal } from "@/components/marketing/reveal";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { canManageCompany } from "@/features/company/navigation";

import { usePublicOffers } from "../hooks/use-public-offers";

import { PlanCard } from "./plan-card";
import { PlansCarousel } from "./plans-carousel";
import { PlansState } from "./plans-state";
import styles from "./plans.module.css";

const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

function planRequestUrl(offerKey: string) {
  return "/solicitar-acceso?" + new URLSearchParams({ offer: offerKey });
}

export function PlansContent() {
  const offers = usePublicOffers();
  const onboardingAvailable = useOnboardingAvailability();
  const { data: actor } = useCurrentUser();
  const publishedOffers = offers.data?.data.filter((offer) => offer.available) ?? [];
  const free = offers.data?.free;

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <MarketingBackdrop />
        <div className={`site-container ${styles.heroLayout}`}>
          <div className="relative min-w-0 space-y-5">
            <p className={styles.eyebrow}>Planes y acceso</p>
            <h1>
              El acceso que necesita tu empresa.
              <br />
              <span className="text-accent">Con las condiciones claras.</span>
            </h1>
            <p className="max-w-xl text-base leading-7 text-muted">
              Compara el acceso gratuito y las ofertas publicadas. Revisa sus cupos y vigencia antes
              de elegir.
            </p>
            <Link className="site-button site-button-primary w-full sm:w-auto" href="#modalidades">
              Ver modalidades
              <FiArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <div className={styles.heroNote}>
            <span className={styles.icon}>
              <FiShield aria-hidden="true" className="size-5" />
            </span>
            <h2>Elegir un plan no genera cobros.</h2>
            <p className="text-sm leading-7 text-muted">
              Primero solicitas acceso. Revisamos la empresa y, si se aprueba, activas tu cuenta.
              Una oferta de pago se contrata al confirmar sus condiciones vigentes.
            </p>
          </div>
        </div>
      </section>
      <section id="modalidades" className={styles.section}>
        <div className="site-container">
          {!onboardingAvailable && !actor ? (
            <div
              className="mb-7 flex items-start gap-3 rounded-2xl border border-brand-600/20 bg-brand-50/50 p-4 text-sm dark:bg-brand-700/10"
              role="status"
            >
              <FiInfo aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent" />
              <div className="space-y-1">
                <p className="font-semibold text-foreground">
                  El registro empresarial aún no está habilitado
                </p>
                <p className="leading-6 text-muted">
                  Puedes comparar precios y cuotas. Por ahora, la recepción de nuevas solicitudes
                  está temporalmente deshabilitada.
                </p>
              </div>
            </div>
          ) : null}

          <Reveal viewport>
            <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                  Modalidades disponibles
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Compara lo que incluye cada opción
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                  Consulta el precio, la vigencia y los cupos de cada modalidad disponible.
                </p>
              </div>
              <Link
                className="site-text-link shrink-0 self-start sm:self-auto"
                href="/como-funciona"
              >
                Conoce el proceso
                <FiArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </Reveal>

          <Reveal viewport>
            <div className={publishedOffers.length === 0 ? styles.singleLayout : undefined}>
              <PlansCarousel
                items={[
                  <PlanCard
                    key="free"
                    highlighted
                    actionLabel={actor ? "Continuar en el portal" : "Comenzar gratis"}
                    description="Una forma de conocer AgroCloud y empezar a gestionar la calidad agrícola sin realizar un pago."
                    disabledAction={!actor && !onboardingAvailable}
                    durationDays={free?.duration_days}
                    href={
                      actor
                        ? actor.rol?.codigo === "SUPERADMIN"
                          ? "/admin"
                          : "/dashboard"
                        : "/solicitar-acceso"
                    }
                    kind="free"
                    limits={free?.limits}
                    price={currency.format(0)}
                    tag="Acceso gratuito"
                    title="Comienza sin costo"
                  />,
                  ...publishedOffers.map((offer) => {
                    const purchaseUrl = !actor
                      ? planRequestUrl(offer.key)
                      : actor.rol?.codigo === "SUPERADMIN"
                        ? "/admin/plans"
                        : canManageCompany(actor, "suscripciones.ver")
                          ? "/settings/subscription?" + new URLSearchParams({ offer: offer.key })
                          : "/dashboard";

                    return (
                      <PlanCard
                        key={offer.key}
                        actionLabel={actor ? "Consultar en el portal" : "Elegir este plan"}
                        description={
                          offer.description || "Oferta empresarial con vigencia y cuotas definidas."
                        }
                        disabledAction={!actor && !onboardingAvailable}
                        durationDays={offer.duration_days}
                        href={purchaseUrl}
                        kind="paid"
                        limits={offer.limits}
                        price={currency.format(offer.amount_cents / 100)}
                        tag="Oferta publicada"
                        title={offer.name}
                      />
                    );
                  }),
                ]}
              />
              {publishedOffers.length === 0 ? (
                <aside className="min-w-0 space-y-4" aria-label="Disponibilidad de ofertas">
                  {offers.isPending ? (
                    <PlansState state="loading" />
                  ) : offers.isError && !offers.data ? (
                    <PlansState
                      error={offers.error.message}
                      isFetching={offers.isFetching}
                      state="error"
                      onRetry={() => void offers.refetch()}
                    />
                  ) : (
                    <PlansState state="empty" />
                  )}
                  <div className={styles.helpCard}>
                    <span className={styles.icon}>
                      <FiGift aria-hidden="true" className="size-5" />
                    </span>
                    <h3 className="mt-4">¿Estás conociendo AgroCloud?</h3>
                    <p className="mt-2 text-sm leading-7 text-muted">
                      Explora los módulos y el recorrido del lote para entender cómo puede encajar
                      la plataforma en tu operación.
                    </p>
                    <Link className="site-text-link mt-4 text-sm" href="/funcionalidades">
                      Conocer las funcionalidades
                      <FiArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </div>
                </aside>
              ) : null}
            </div>
          </Reveal>

          <Reveal viewport>
            <div className={styles.onboarding}>
              <div className="grid size-10 place-items-center rounded-xl bg-brand-600/10 text-accent">
                <FiShield aria-hidden="true" className="size-5" />
              </div>
              <div className="space-y-3">
                <h2 className={styles.smallHeading}>Una incorporación, sin cargos inesperados</h2>
                <div className="grid gap-4 text-sm leading-6 text-muted lg:grid-cols-3">
                  <p className="flex items-start gap-2">
                    <FiCheckCircle
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 text-accent"
                    />
                    Envías una solicitud empresarial.
                  </p>
                  <p className="flex items-start gap-2">
                    <FiCheckCircle
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 text-accent"
                    />
                    Se revisa y, si es aprobada, activas tu acceso.
                  </p>
                  <p className="flex items-start gap-2">
                    <FiCheckCircle
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 text-accent"
                    />
                    Contratas una oferta solo cuando confirmas sus condiciones vigentes.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
      <section className={`site-container ${styles.closing}`}>
        <div className={styles.cta}>
          <div>
            <p className={styles.eyebrow}>Avanza con AgroCloud</p>
            <h2 className="mt-3">
              Elige cómo empezar.
              <br />
              Nosotros revisamos tu solicitud.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/80">
              Conoce las condiciones de acceso y continúa con la incorporación de tu empresa.
            </p>
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <Link
              className="site-button w-full bg-white text-[#104C37] hover:bg-[#E7F9EB]"
              href={
                actor
                  ? actor.rol?.codigo === "SUPERADMIN"
                    ? "/admin"
                    : "/dashboard"
                  : onboardingAvailable
                    ? "/solicitar-acceso"
                    : "/contacto"
              }
            >
              {actor
                ? "Continuar en el portal"
                : onboardingAvailable
                  ? "Enviar solicitud"
                  : "Consultar disponibilidad"}
              <FiArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
            <p className="text-center text-xs leading-6 text-white/70">
              La activación está sujeta a aprobación empresarial.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
