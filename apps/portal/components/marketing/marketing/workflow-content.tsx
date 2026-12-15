"use client";

import Link from "next/link";
import { useState } from "react";
import { Typography } from "@heroui/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  FiArrowRight,
  FiArrowUpRight,
  FiUsers,
  FiPackage,
  FiTruck,
  FiLayers,
  FiCamera,
  FiSearch,
  FiFileText,
  FiShield,
} from "react-icons/fi";

import { MarketingBackdrop } from "./marketing-backdrop";
import { useOnboardingAvailability } from "@/components/marketing/onboarding-availability";
import styles from "./workflow.module.css";

type Step = { n: string; t: string; d: string; tag?: string };

const steps: Step[] = [
  {
    n: "01",
    t: "Identifica el origen",
    d: "Registra los datos del productor y crea el lote asociado.",
  },
  {
    n: "02",
    t: "Confirma la recepción",
    d: "Documenta el ingreso de la carga y el inicio de su recorrido operativo.",
  },
  {
    n: "03",
    t: "Organiza el muestreo",
    d: "Selecciona el procedimiento y registra las muestras que corresponden al lote.",
  },
  {
    n: "04",
    t: "Inspecciona y captura evidencias",
    d: "Relaciona observaciones, fotografías e incidencias con el expediente.",
  },
  {
    n: "05",
    t: "Revisa los resultados asistidos",
    d: "Cuando está disponible, la IA aporta detecciones que el inspector valida o descarta.",
    tag: "Asistido por IA",
  },
  {
    n: "06",
    t: "Emite el dictamen",
    d: "El personal autorizado revisa el expediente y documenta la decisión de calidad.",
    tag: "Validación humana",
  },
  {
    n: "07",
    t: "Consulta la trazabilidad",
    d: "Accede al historial y los registros vinculados a cada etapa.",
  },
];

const roles = [
  { name: "Recepción", text: "Ingreso y registro de los lotes.", icon: FiTruck },
  { name: "Inspección", text: "Evaluación y captura de evidencias.", icon: FiCamera },
  { name: "Supervisión", text: "Seguimiento del proceso de calidad.", icon: FiSearch },
  { name: "Producción", text: "Consulta del avance operativo.", icon: FiPackage },
  { name: "Administración", text: "Usuarios y permisos de la empresa.", icon: FiShield },
];
const stepIcons = [FiPackage, FiTruck, FiLayers, FiCamera, FiSearch, FiFileText, FiLayers];
const shortTitles = [
  "Origen",
  "Recepción",
  "Muestreo",
  "Inspección",
  "IA asistida",
  "Dictamen",
  "Trazabilidad",
];
const linkedRecords = [
  ["Productor", "Identificación del lote"],
  ["Ingreso de carga", "Recepción del lote"],
  ["Procedimiento", "Muestras del lote"],
  ["Fotografías", "Observaciones", "Incidencias"],
  ["Detecciones", "Validación del inspector"],
  ["Decisión de calidad", "Personal autorizado"],
  ["Historial", "Registros por etapa"],
];

export function WorkflowContent() {
  const [active, selectStep] = useState(0);
  const reduceMotion = useReducedMotion();
  const current = steps[active];
  const CurrentIcon = stepIcons[active];
  const onboardingAvailable = useOnboardingAvailability();

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <MarketingBackdrop />
        <div className={`site-container ${styles.heroLayout}`}>
          <div className="relative min-w-0 space-y-5">
            <p className={styles.eyebrow}>El proceso AgroCloud</p>
            <h1>
              Del origen al dictamen.
              <br />
              <span className="text-accent">Cada etapa, conectada.</span>
            </h1>
            <p className="max-w-xl text-base leading-7 text-muted">
              Sigue el recorrido de un lote sin perder el contexto entre registros, evidencias y
              decisiones de calidad.
            </p>
            <Link className="site-button site-button-primary w-full sm:w-auto" href="#recorrido">
              Explorar el recorrido
              <FiArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <div className={styles.heroSummary}>
            <p className={styles.eyebrow}>Un flujo de trabajo conectado</p>
            <div>
              <h2>
                Siete etapas.
                <br />
                Un mismo historial.
              </h2>
              <p className="mt-3 text-sm leading-7 text-muted">
                Desde el registro del productor hasta la consulta de trazabilidad.
              </p>
            </div>
            <div className={styles.summaryFlow}>
              {[
                { icon: FiPackage, label: "Registra" },
                { icon: FiCamera, label: "Revisa" },
                { icon: FiShield, label: "Decide" },
              ].map(({ icon: Icon, label }) => (
                <span key={label}>
                  <Icon aria-hidden="true" className="size-5" />
                  {label}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2 border-t border-border pt-4 text-xs text-accent">
              <FiShield aria-hidden="true" className="size-4 shrink-0" />
              El dictamen siempre requiere criterio humano.
            </div>
          </div>
        </div>
      </section>
      <section id="recorrido" className={styles.section}>
        <div className="site-container space-y-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
                Recorrido del expediente
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Siete etapas, un mismo historial
              </h2>
              <p className="mt-2 text-sm leading-7 text-muted">
                Selecciona una etapa para conocer qué se registra y cómo se relaciona con el lote.
              </p>
            </div>
          </div>

          <div className={styles.explorer}>
            <nav aria-label="Etapas del proceso" className="min-w-0">
              <ol className={styles.stepList}>
                {steps.map((step, index) => {
                  const selected = active === index;
                  return (
                    <li key={step.n}>
                      <button
                        aria-current={selected ? "step" : undefined}
                        aria-controls="workflow-detail"
                        id={`workflow-step-${step.n}`}
                        className={styles.stepButton}
                        type="button"
                        onClick={() => selectStep(index)}
                      >
                        <span
                          className={`grid size-9 shrink-0 place-items-center rounded-xl text-sm font-bold tabular-nums transition-colors ${
                            selected ? "bg-brand-700 text-white" : "bg-surface-secondary text-muted"
                          }`}
                        >
                          {step.n}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={styles.mobileStepTitle}>{shortTitles[index]}</span>
                          <span className={styles.fullStepTitle}>{step.t}</span>
                        </span>
                        {selected ? (
                          <FiArrowRight
                            aria-hidden="true"
                            className="size-4 shrink-0 text-accent"
                          />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <div
              className={styles.detail}
              id="workflow-detail"
              role="region"
              aria-labelledby={`workflow-step-${current.n}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium tracking-wide text-[#C5E8D8]">
                  ETAPA {current.n} DE 07
                </span>
                <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] leading-5 text-white/85">
                  {current.tag ?? "Proceso conectado"}
                </span>
              </div>
              <div className={styles.detailBody}>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={current.n}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
                    initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
                    transition={{ duration: reduceMotion ? 0 : 0.28 }}
                  >
                    <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-white/10 text-[#B7F5A2]">
                      <CurrentIcon aria-hidden="true" className="size-6" />
                    </span>
                    <Typography.Heading
                      className="text-2xl font-semibold text-white sm:text-3xl"
                      level={3}
                    >
                      {current.t}
                    </Typography.Heading>
                    <Typography.Paragraph className="mt-4 max-w-lg text-sm leading-7 text-[#D4EDE2] sm:text-base">
                      {current.d}
                    </Typography.Paragraph>
                    <div className={styles.linkedRecords}>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-white/65">
                        Información vinculada
                      </p>
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {linkedRecords[active].map((record) => (
                          <li
                            key={record}
                            className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs leading-5 text-white/90"
                          >
                            {record}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="space-y-4">
                <div aria-hidden="true" className="flex gap-1.5">
                  {steps.map((step, index) => (
                    <span
                      key={step.n}
                      className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"
                    >
                      <motion.span
                        animate={{ scaleX: index <= active ? 1 : 0 }}
                        className="block h-full origin-left rounded-full bg-[#B7F5A2]"
                        initial={false}
                        transition={{ duration: reduceMotion ? 0 : 0.3 }}
                      />
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] leading-5 text-white/65">
                  <span>
                    Etapa {active + 1} de {steps.length}
                  </span>
                  <span>Explora cada etapa a tu ritmo.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.rolesSection}>
        <div className="site-container">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-600/10 text-brand-700 dark:bg-brand-700/25 dark:text-brand-400"
            >
              <FiUsers className="size-5" />
            </span>
            <Typography.Heading className="text-xl font-semibold" level={2}>
              Roles y responsabilidades
            </Typography.Heading>
          </div>
          <Typography.Paragraph className="mt-4 max-w-3xl text-sm leading-7 text-muted">
            Recepción, inspección, supervisión, producción y administración participan en diferentes
            etapas. La plataforma determina las operaciones disponibles según los permisos del
            usuario y su empresa.
          </Typography.Paragraph>
          <ul className={styles.rolesGrid}>
            {roles.map(({ name, text, icon: Icon }) => (
              <li key={name} className={styles.roleCard}>
                <Icon aria-hidden="true" className="size-5 text-accent" />
                <h3 className="mt-3">{name}</h3>
                <p className="mt-2 text-xs leading-6 text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className={`site-container ${styles.closing}`}>
        <div className={styles.cta}>
          <div>
            <p className={styles.eyebrow}>De la información a la acción</p>
            <h2 className="mt-3">Conecta este recorrido con tu operación.</h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/80">
              Compara las modalidades de acceso y solicita la incorporación de tu empresa. Cada
              cuenta requiere revisión antes de su activación.
            </p>
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <Link
              className="site-button w-full bg-white text-[#104C37] hover:bg-[#E7F9EB]"
              href={onboardingAvailable ? "/solicitar-acceso" : "/planes"}
            >
              {onboardingAvailable ? "Solicitar acceso" : "Explorar planes"}
              <FiArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
            {onboardingAvailable ? (
              <Link
                className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium text-white hover:underline"
                href="/planes"
              >
                Comparar planes
                <FiArrowRight aria-hidden="true" className="size-4" />
              </Link>
            ) : (
              <p className="text-xs leading-6 text-white/80">
                Las solicitudes están temporalmente deshabilitadas.
              </p>
            )}
            <p className="text-center text-xs leading-6 text-white/70">
              Elegir un plan no genera cobros.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
