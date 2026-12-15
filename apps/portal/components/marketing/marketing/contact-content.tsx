"use client";

import Link from "next/link";
import { Card, Typography } from "@heroui/react";
import { FiArrowUpRight, FiLogIn, FiBriefcase, FiShield, FiCheckCircle } from "react-icons/fi";
import { Reveal } from "@/components/marketing/reveal";

import { MarketingBackdrop } from "./marketing-backdrop";
import styles from "./contact.module.css";
import { useOnboardingAvailability } from "@/components/marketing/onboarding-availability";
import { portalLoginUrl } from "@/config/marketing/site";

export function ContactContent() {
  const onboardingAvailable = useOnboardingAvailability();

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <MarketingBackdrop />
        <div className={`site-container ${styles.heroContent}`}>
          <p className={styles.eyebrow}>Contacto y acceso</p>
          <h1>
            Encuentra el siguiente paso
            <br />
            <span className="text-accent">para tu empresa.</span>
          </h1>
          <p className="max-w-xl text-base leading-7 text-muted">
            {onboardingAvailable
              ? "¿Quieres comenzar con AgroCloud o ya tienes una cuenta? Elige la opción que corresponde a tu organización."
              : "Consulta las modalidades disponibles o ingresa al portal de tu organización. Las nuevas solicitudes están temporalmente deshabilitadas."}
          </p>
        </div>
      </section>

      <section className={styles.section}>
        <div className={`site-container ${styles.cards}`}>
          <Reveal viewport className="h-full">
            <Card className={styles.card}>
              <Card.Content className="flex h-full flex-col p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <span className={styles.eyebrow}>Nuevas empresas</span>
                  <span className="grid size-11 place-items-center rounded-xl bg-brand-600/10 text-accent">
                    <FiBriefcase aria-hidden="true" className="size-5" />
                  </span>
                </div>
                <Typography.Heading className="mt-4 text-2xl font-semibold" level={2}>
                  {onboardingAvailable ? "Solicitar acceso" : "Explorar planes"}
                </Typography.Heading>
                <Typography.Paragraph className="mt-3 flex-1 text-sm leading-7 text-muted">
                  {onboardingAvailable
                    ? "Envía los datos de tu organización y describe su operación. La solicitud se registrará para revisión."
                    : "Consulta los planes y sus condiciones mientras se habilita la recepción de nuevas solicitudes."}
                </Typography.Paragraph>
                <Link
                  className="site-button site-button-primary mt-6"
                  href={onboardingAvailable ? "/solicitar-acceso" : "/planes"}
                >
                  {onboardingAvailable ? "Completar solicitud" : "Ver planes"}
                  <FiArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              </Card.Content>
            </Card>
          </Reveal>

          <Reveal viewport className="h-full" delay={0.09}>
            <Card className={styles.card}>
              <Card.Content className="flex h-full flex-col p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <span className={styles.eyebrow}>Cuentas existentes</span>
                  <span className="grid size-11 place-items-center rounded-xl bg-brand-600/10 text-accent">
                    <FiShield aria-hidden="true" className="size-5" />
                  </span>
                </div>
                <Typography.Heading className="mt-4 text-2xl font-semibold" level={2}>
                  Acceder al portal
                </Typography.Heading>
                <Typography.Paragraph className="mt-3 flex-1 text-sm leading-7 text-muted">
                  Si ya tienes un usuario activo, utiliza el portal empresarial. Las consultas sobre
                  cuentas se gestionan por los canales de tu organización.
                </Typography.Paragraph>
                {portalLoginUrl ? (
                  <Link className="site-button site-button-outline mt-6" href={portalLoginUrl}>
                    Ir al portal
                    <FiLogIn aria-hidden="true" className="size-4" />
                  </Link>
                ) : (
                  <Typography.Paragraph className="mt-6 text-xs leading-6 text-muted">
                    El acceso al portal no está disponible por el momento. Consulta con el
                    administrador de tu organización.
                  </Typography.Paragraph>
                )}
              </Card.Content>
            </Card>
          </Reveal>
        </div>

        <div className="site-container">
          <div className={styles.supportNote}>
            <FiCheckCircle aria-hidden="true" className="mt-1.5 size-4 shrink-0 text-accent" />
            <div>
              <h2>¿Necesitas ayuda con una cuenta existente?</h2>
              <p className="mt-2 text-sm leading-7 text-muted">
                {onboardingAvailable
                  ? "Para incorporaciones nuevas, utiliza el formulario empresarial."
                  : "La recepción de solicitudes empresariales todavía no está habilitada."}{" "}
                Si tu organización ya tiene una cuenta, solicita asistencia a su administrador. Los
                canales oficiales de soporte se comunicarán cuando estén disponibles.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
