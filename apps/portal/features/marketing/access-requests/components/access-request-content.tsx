"use client";

import Link from "next/link";
import { Alert, Card, Typography } from "@heroui/react";
import { FiArrowLeft, FiShield } from "react-icons/fi";

import { MarketingBackdrop } from "@/components/marketing/marketing/marketing-backdrop";
import styles from "./access-request.module.css";
import { AccessRequestForm } from "@/features/marketing/access-requests/access-request-form";

const steps = [
  { title: "Envía la solicitud", shortTitle: "Solicitud", text: "Datos de tu empresa" },
  { title: "Espera la revisión", shortTitle: "Revisión", text: "El equipo evalúa el registro" },
  {
    title: "Activa y comienza",
    shortTitle: "Activación",
    text: "Empieza con Gratis o confirma tu plan",
  },
];

type Props = { privacyVersion?: string; selectedOfferKey?: string };

export function AccessRequestContent({ privacyVersion, selectedOfferKey }: Props) {
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <MarketingBackdrop />
        <div className={`site-container ${styles.heroContent}`}>
          <p className={styles.eyebrow}>Acceso empresarial</p>
          <h1>Comencemos con tu empresa.</h1>
          <p className="max-w-2xl text-base leading-7 text-muted">
            Completa la información de tu organización y de la persona de contacto. Revisaremos la
            solicitud antes de activar el acceso.
          </p>
          <span className="inline-flex items-center gap-2 text-xs leading-6 text-accent">
            <FiShield aria-hidden="true" className="size-4 shrink-0" />
            Enviar la solicitud no genera cobros ni requiere una contraseña.
          </span>
        </div>
      </section>
      <section className={styles.section}>
        <div className={`site-container ${styles.formContainer}`}>
          <Card className={styles.processStrip}>
            <Card.Content className={styles.processContent}>
              {/* Resumen del proceso; no representa el avance dentro del formulario. */}
              <ol aria-label="Proceso de solicitud" className={styles.processSteps}>
                {steps.map((step, index) => {
                  const isFirst = index === 0;

                  return (
                    <li key={step.title} className="flex min-w-0 items-start gap-3">
                      <span
                        aria-hidden="true"
                        className={`${styles.processNumber} grid shrink-0 place-items-center rounded-full text-sm font-semibold ${
                          isFirst
                            ? "bg-brand-700 text-white shadow-md shadow-brand-700/25"
                            : "bg-brand-600/10 text-brand-700 dark:bg-brand-700/25 dark:text-brand-400"
                        }`}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <Typography.Paragraph
                          className={`${styles.processFullTitle} text-sm font-semibold leading-snug text-foreground`}
                        >
                          {step.title}
                        </Typography.Paragraph>
                        <span className={styles.processShortTitle}>{step.shortTitle}</span>
                        <Typography.Paragraph
                          className={`${styles.processDescription} text-xs leading-snug text-muted`}
                        >
                          {step.text}
                        </Typography.Paragraph>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Card.Content>
          </Card>

          {privacyVersion ? (
            <AccessRequestForm privacyVersion={privacyVersion} initialOfferKey={selectedOfferKey} />
          ) : (
            <Alert status="warning">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>Solicitudes temporalmente deshabilitadas</Alert.Title>
                <Alert.Description>
                  La recepción de nuevas solicitudes no está disponible por el momento. Puedes
                  consultar las modalidades de acceso en la página de planes.
                </Alert.Description>
              </Alert.Content>
            </Alert>
          )}

          <div className="mt-8 border-t border-border pt-6">
            <Link className="site-text-link" href="/">
              <FiArrowLeft aria-hidden="true" className="size-4" />
              Volver al inicio
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
