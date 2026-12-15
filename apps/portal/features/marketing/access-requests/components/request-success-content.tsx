"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { RequestSelection } from "../api";
import { Button, toast } from "@heroui/react";
import {
  FiCheckCircle,
  FiCopy,
  FiCheck,
  FiArrowLeft,
  FiArrowUpRight,
  FiShield,
  FiInfo,
} from "react-icons/fi";
import styles from "./request-success.module.css";

type Props = { reference?: string };

export function RequestSuccessContent({ reference }: Props) {
  const [selection, setSelection] = useState<RequestSelection | null>(null);
  const [copied, setCopied] = useState(false);
  const [copying, setCopying] = useState(false);

  useEffect(() => {
    setSelection(null);
    setCopied(false);
    if (!reference) return;
    try {
      const raw = sessionStorage.getItem(`agrocloud:solicitud:${reference}`);
      if (!raw) return;
      const value: unknown = JSON.parse(raw);
      if (value && typeof value === "object" && "type" in value && "name" in value) {
        const data = value as { type: unknown; name: unknown };
        if ((data.type === "FREE" || data.type === "PAID") && typeof data.name === "string") {
          setSelection({ type: data.type, name: data.name });
        }
      }
    } catch {
      // La información opcional del plan puede no estar disponible en otro dispositivo.
    }
  }, [reference]);

  async function copyReference() {
    if (!reference || copying) return;

    try {
      setCopying(true);
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      toast.success("Referencia copiada");
    } catch {
      setCopied(false);
      toast.danger("No fue posible copiar", {
        description: "Puedes seleccionar la referencia y copiarla manualmente.",
      });
    } finally {
      setCopying(false);
    }
  }

  return (
    <section className={`site-container ${styles.page}`}>
      <article className={styles.card}>
        <header className={styles.header}>
          <span className={styles.statusIcon}>
            {reference ? (
              <FiCheckCircle aria-hidden="true" className="size-7" />
            ) : (
              <FiInfo aria-hidden="true" className="size-7" />
            )}
          </span>
          <div className="min-w-0">
            <p className={styles.eyebrow}>Acceso empresarial</p>
            <h1>{reference ? "Solicitud enviada para revisión" : "Recepción de solicitudes"}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
              Si recibiste una confirmación tras completar el formulario, tu solicitud fue
              registrada y está pendiente de revisión. No es necesario enviarla repetidamente.
            </p>
          </div>
        </header>
        {reference ? (
          <div className={styles.layout}>
            <section className="min-w-0">
              <h2>¿Qué sucede ahora?</h2>
              <ol className={styles.steps}>
                {[
                  {
                    title: "Revisamos tu empresa",
                    text: "El equipo evaluará los datos que enviaste.",
                  },
                  {
                    title: "Recibes una invitación",
                    text: "Si se aprueba la solicitud, recibirás una invitación para activar tu cuenta.",
                  },
                  {
                    title: "Activas y comienzas",
                    text: "Podrás usar el acceso gratuito o confirmar las condiciones del plan elegido.",
                  },
                ].map(({ title, text }, index) => (
                  <li key={title}>
                    <span className={styles.stepNumber}>{index + 1}</span>
                    <div>
                      <h3>{title}</h3>
                      <p className="mt-1 text-sm leading-6 text-muted">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
            <aside className={styles.receipt} aria-label="Comprobante de recepción">
              <h2>Referencia de recepción</h2>
              <p className="mt-2 text-xs leading-6 text-muted">
                Guárdala para identificar tu solicitud.
              </p>
              <code className={styles.reference}>{reference}</code>
              <Button
                className="mt-3 min-h-11 w-full rounded-xl text-sm"
                size="sm"
                variant="secondary"
                isDisabled={copying}
                isPending={copying}
                onPress={() => void copyReference()}
              >
                {copied ? (
                  <FiCheck aria-hidden="true" className="size-4" />
                ) : (
                  <FiCopy aria-hidden="true" className="size-4" />
                )}
                {copied ? "Referencia copiada" : "Copiar referencia"}
              </Button>
              {selection ? (
                <div className="mt-4 border-t border-border pt-4">
                  <p className="text-xs text-muted">Modalidad solicitada</p>
                  <p className="mt-1 break-words text-sm font-medium text-foreground">
                    {selection.name}
                  </p>
                </div>
              ) : null}
              <p className="mt-4 text-xs leading-6 text-muted">
                La referencia identifica la recepción; no permite consultar información privada ni
                confirma la aprobación.
              </p>
            </aside>
          </div>
        ) : null}
        <div className={styles.note}>
          <FiShield aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
          <p className="text-xs leading-6 text-muted">
            Enviar la solicitud no genera cobros. Las ofertas de pago se confirman al contratar,
            según su precio y condiciones vigentes.
          </p>
        </div>
        <nav className={styles.actions} aria-label="Continuar explorando">
          <Link className="site-button site-button-primary" href="/">
            <FiArrowLeft aria-hidden="true" className="size-4" />
            Volver al inicio
          </Link>
          <Link className="site-button site-button-outline" href="/como-funciona">
            Conocer el proceso
            <FiArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </nav>
      </article>
    </section>
  );
}
