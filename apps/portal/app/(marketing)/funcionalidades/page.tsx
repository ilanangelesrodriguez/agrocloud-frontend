import type { Metadata } from "next";
import Link from "next/link";

import {
  FiArchive,
  FiCamera,
  FiCheckCircle,
  FiClipboard,
  FiLayers,
  FiShield,
  FiTruck,
  FiUsers,
  FiFileText,
  FiArrowRight,
  FiArrowUpRight,
} from "react-icons/fi";

import { Reveal } from "@/components/marketing/reveal";

import { MarketingBackdrop } from "@/components/marketing/marketing/marketing-backdrop";
import { AccessCta } from "./access-cta";
import styles from "./functionalities.module.css";

export const metadata: Metadata = {
  title: "Funcionalidades",
  description:
    "Conoce los módulos de AgroCloud para gestión de lotes, inspección y calidad agrícola.",
  alternates: { canonical: "/funcionalidades" },
};
const featureIcons = [
  FiUsers,
  FiArchive,
  FiTruck,
  FiLayers,
  FiClipboard,
  FiCamera,
  FiFileText,
  FiCheckCircle,
  FiShield,
];

const items = [
  [
    "01",
    "Productores",
    "Consulta y organiza los datos de los productores vinculados a la operación agrícola.",
    "Origen",
  ],
  [
    "02",
    "Lotes",
    "Registra y realiza seguimiento a cada lote, su identificación y su relación con el productor.",
    "Operaciones",
  ],
  [
    "03",
    "Recepciones",
    "Documenta el ingreso del lote y los datos asociados al proceso de recepción.",
    "Operaciones",
  ],
  [
    "04",
    "Muestreos",
    "Organiza los procedimientos de muestreo y las muestras identificadas por lote.",
    "Control",
  ],
  [
    "05",
    "Inspecciones",
    "Registra la evaluación y sus evidencias para el seguimiento del inspector.",
    "Calidad",
  ],
  [
    "06",
    "IA y validación",
    "Revisa detecciones como apoyo técnico, validando o descartando los hallazgos.",
    "Asistido",
  ],
  [
    "07",
    "Dictámenes",
    "Conserva la decisión de calidad y el contexto registrado por el equipo responsable.",
    "Calidad",
  ],
  [
    "08",
    "Trazabilidad",
    "Consulta el recorrido y los eventos del lote a lo largo de la operación.",
    "Seguimiento",
  ],
  [
    "09",
    "Usuarios y permisos",
    "Organiza responsabilidades mediante funciones y permisos asignados por empresa.",
    "Administración",
  ],
];

export default function FunctionalitiesPage() {
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <MarketingBackdrop />
        <div className={`site-container ${styles.heroLayout}`}>
          <div className="min-w-0 space-y-5">
            <p className={styles.eyebrow}>Funcionalidades de AgroCloud</p>
            <h1>
              Toda tu operación agrícola.
              <br />
              <span className="text-accent">Conectada, de origen a decisión.</span>
            </h1>
            <p className={styles.description}>
              Reúne los registros de cada lote, vincula sus evidencias y conserva las decisiones de
              calidad en un mismo flujo.
            </p>
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
              <Link className="site-button site-button-primary" href="#modulos">
                Explorar módulos
                <FiArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <Link className="site-button site-button-outline" href="/como-funciona">
                Conocer el proceso
                <FiArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
          <div className={styles.summary}>
            <p className={styles.eyebrow}>Un mismo expediente</p>
            <h2>Cada registro conserva su contexto.</h2>
            <ol className="mt-5 space-y-4">
              {[
                {
                  Icon: FiArchive,
                  title: "Origen y operación",
                  text: "Productores, lotes y recepciones.",
                },
                {
                  Icon: FiCamera,
                  title: "Evidencia y revisión",
                  text: "Muestras, inspecciones y hallazgos.",
                },
                {
                  Icon: FiCheckCircle,
                  title: "Decisión y seguimiento",
                  text: "Dictámenes e historial del lote.",
                },
              ].map(({ Icon, title, text }) => (
                <li key={title} className="flex items-start gap-3">
                  <span className={styles.icon}>
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h3>{title}</h3>
                    <p className="mt-1 text-xs leading-6 text-muted">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
      <section className={styles.content}>
        <div className="site-container space-y-9">
          <Reveal viewport>
            <div className={styles.benefits}>
              {[
                {
                  title: "Información conectada",
                  text: "Cada registro conserva su relación con el lote.",
                  Icon: FiLayers,
                },
                {
                  title: "Evidencia revisable",
                  text: "Fotografías y hallazgos al alcance del inspector.",
                  Icon: FiCamera,
                },
                {
                  title: "Control por permisos",
                  text: "Acceso delimitado según responsabilidades.",
                  Icon: FiShield,
                },
              ].map(({ title, text, Icon }) => (
                <div key={title} className="flex items-start gap-3">
                  <span className={styles.icon}>
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
          <div id="modulos" className={styles.sectionHeading}>
            <div className="space-y-3">
              <p className={styles.eyebrow}>Qué puedes gestionar</p>
              <h2>Las herramientas que acompañan cada etapa.</h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-muted">
              Nueve módulos conectados. Las funciones disponibles dependen del perfil y los permisos
              de cada usuario.
            </p>
          </div>
          <div className={styles.modules}>
            {items.map(([number, title, description, tag], index) => {
              const Icon = featureIcons[index] ?? FiLayers;
              return (
                <Reveal
                  key={number}
                  className="h-full"
                  delay={Math.min(index % 3, 2) * 0.06}
                  viewport
                >
                  <article className={styles.module}>
                    <div className="flex items-center justify-between gap-3">
                      <span className={styles.icon}>
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <span className={styles.tag}>{tag}</span>
                    </div>
                    <h3 className="mt-5">{title}</h3>
                    <p className="mt-3 flex-1 text-sm leading-7 text-muted">{description}</p>
                    <div className={styles.moduleFooter}>
                      <span className="text-xs text-muted">Módulo {number}</span>
                      <span className="flex items-center gap-1.5 text-xs text-accent">
                        <FiLayers aria-hidden="true" className="size-3.5" />
                        Información vinculada
                      </span>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
      <AccessCta />
    </div>
  );
}
