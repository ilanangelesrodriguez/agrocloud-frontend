"use client";

import Link from "next/link";
import { FiArrowUpRight, FiShield } from "react-icons/fi";
import { useOnboardingAvailability } from "@/components/marketing/onboarding-availability";
import styles from "./functionalities.module.css";

export function AccessCta() {
  const available = useOnboardingAvailability();

  return (
    <section className="site-container">
      <div className={styles.cta}>
        <div>
          <p className={styles.eyebrow}>Da el siguiente paso</p>
          <h2>Tu operación, con toda la información en su lugar.</h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-white/80">
            Conoce las modalidades de acceso y elige cómo comenzar con AgroCloud. La activación de
            tu empresa está sujeta a revisión.
          </p>
        </div>
        <div className={styles.ctaActions}>
          <Link
            className="site-button w-full bg-white text-[#104C37] hover:bg-[#E7F9EB]"
            href={available ? "/solicitar-acceso" : "/planes"}
          >
            {available ? "Solicitar acceso empresarial" : "Explorar planes"}
            <FiArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
          {available ? (
            <Link
              href="/planes"
              className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium text-white underline-offset-4 hover:underline"
            >
              Comparar planes
              <FiArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          ) : (
            <p className="text-xs leading-6 text-white/80">
              Las solicitudes están temporalmente deshabilitadas.
            </p>
          )}
          <p className="flex items-center justify-center gap-2 text-xs leading-5 text-white/70">
            <FiShield aria-hidden="true" className="size-3.5 shrink-0" />
            Elegir un plan no genera cobros.
          </p>
        </div>
      </div>
    </section>
  );
}
