"use client";

import Link from "next/link";
import { FiArrowUpRight, FiShield } from "react-icons/fi";
import { SiteBrand } from "@/components/marketing/site-brand";
import { useOnboardingAvailability } from "@/components/marketing/onboarding-availability";
import { portalEntryUrl } from "@/config/marketing/site";
import styles from "./home.module.css";

export function HomeFooter() {
  const onboardingAvailable = useOnboardingAvailability();

  return (
    <footer className={styles.homeFooter}>
      <div className={`site-container ${styles.footerGrid}`}>
        <div className="space-y-4">
          <SiteBrand />
          <p className="max-w-xs text-sm leading-7 text-muted">
            Cada lote tiene una historia. Conecta su origen, sus evidencias y cada decisión de
            calidad.
          </p>
          <span className="inline-flex items-center gap-2 text-xs font-medium text-accent">
            <FiShield aria-hidden="true" className="size-4" />
            La decisión final es humana.
          </span>
        </div>
        {[
          {
            title: "La plataforma",
            links: [
              { href: "/funcionalidades", label: "Funcionalidades" },
              { href: "/como-funciona", label: "Cómo funciona" },
              { href: "/planes", label: "Planes y acceso" },
              { href: "/nosotros", label: "Nosotros" },
            ],
          },
          {
            title: "Conversemos",
            links: [
              { href: "/contacto", label: "Contacto" },
              {
                href: onboardingAvailable ? "/solicitar-acceso" : "/planes",
                label: onboardingAvailable ? "Solicitar acceso" : "Explorar planes",
              },
              ...(portalEntryUrl ? [{ href: portalEntryUrl, label: "Ir al portal" }] : []),
            ],
          },
        ].map(({ title, links }) => (
          <div key={title}>
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
              {title}
            </h2>
            <nav aria-label={title} className="flex flex-col items-start gap-1">
              {links.map(({ href, label }) => (
                <Link key={label} href={href} className={styles.footerLink}>
                  {label}
                  <FiArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
                </Link>
              ))}
            </nav>
          </div>
        ))}
      </div>
      <div className={`site-container ${styles.footerBottom}`}>
        <p>© {new Date().getFullYear()} AgroCloud AI. Todos los derechos reservados.</p>
        <nav aria-label="Información legal" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link className="hover:text-accent focus-visible:underline" href="/privacidad">
            Privacidad
          </Link>
          <Link className="hover:text-accent focus-visible:underline" href="/terminos">
            Términos del servicio
          </Link>
        </nav>
      </div>
    </footer>
  );
}
