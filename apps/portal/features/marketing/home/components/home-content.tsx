"use client";

import Link from "next/link";
import Image from "next/image";
import { Card, Tabs, Typography } from "@heroui/react";
import { AnimatePresence, motion } from "motion/react";
import {
  FiArrowRight,
  FiArrowUpRight,
  FiCamera,
  FiCheck,
  FiClipboard,
  FiFileText,
  FiInfo,
  FiPackage,
  FiSearch,
  FiShield,
} from "react-icons/fi";

import { LandingIllustration } from "./landing-illustration";
import styles from "./home.module.css";

import { Faq } from "@/components/marketing/faq";
import { SectionIntro } from "@/components/marketing/marketing";
import { Reveal } from "@/components/marketing/reveal";
import { MarketingBackdrop } from "@/components/marketing/marketing/marketing-backdrop";
import { useMarketingAutoStep } from "@/components/marketing/use-marketing-auto-step";
import { useOnboardingAvailability } from "@/components/marketing/onboarding-availability";

const stages = [
  {
    n: "01",
    title: "Recepción",
    text: "Registra el ingreso del lote y su origen.",
    detail: "Productor, fecha, peso y procedencia quedan asociados al lote desde el primer minuto.",
    icon: FiPackage,
  },
  {
    n: "02",
    title: "Muestreo",
    text: "Documenta la selección y las muestras.",
    detail: "Cada muestra se vincula al lote para saber qué se revisó y bajo qué criterio.",
    icon: FiClipboard,
  },
  {
    n: "03",
    title: "Inspección",
    text: "Vincula fotografías, hallazgos y revisión.",
    detail: "Las fotos y hallazgos se guardan junto al fruto inspeccionado, listos para revisión.",
    icon: FiCamera,
  },
  {
    n: "04",
    title: "Dictamen",
    text: "Conserva decisiones y trazabilidad.",
    detail: "La decisión final queda registrada con su historial completo y su responsable.",
    icon: FiFileText,
  },
];

const benefits = ["Trazabilidad por lote", "Evidencia vinculada", "Acceso por funciones"];

const highlights = [
  { icon: FiPackage, label: "Lotes", text: "con origen identificado" },
  { icon: FiCamera, label: "Evidencias", text: "ligadas a cada fruto" },
  { icon: FiShield, label: "Roles", text: "con acceso controlado" },
];

export function HomeContent() {
  const {
    ref: autoStepRef,
    active,
    selectStep,
    reduceMotion,
  } = useMarketingAutoStep(stages.length);
  const onboardingAvailable = useOnboardingAvailability();

  return (
    <div className={styles.landing}>
      <section
        className={`${styles.heroSection} site-hero-grid relative overflow-hidden border-b border-border`}
      >
        <MarketingBackdrop />
        <div className={`site-container ${styles.heroGrid}`}>
          <Reveal className={`relative z-10 min-w-0 ${styles.heroCopy}`}>
            <p className={styles.heroEyebrow}>
              <span aria-hidden="true" />
              El campo evoluciona. Tu gestión también.
            </p>
            <Typography.Heading className={styles.heroTitle} level={1}>
              Cada cosecha tiene una historia.{" "}
              <span className={styles.titleAccent}>Ten el control de cada etapa.</span>
            </Typography.Heading>
            <Typography.Paragraph className={styles.heroDescription}>
              Del campo al dictamen de calidad, conecta lotes, inspecciones y evidencias en un solo
              lugar. Menos información dispersa. Más claridad para tu equipo.
            </Typography.Paragraph>

            <div className={styles.heroActions}>
              <Link className="site-button site-button-primary" href="/planes">
                Explorar planes
                <FiArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
              <Link className="site-button site-button-outline" href="/como-funciona">
                Cómo funciona
                <FiArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
            <p className="max-w-xl text-xs leading-[1.7] text-muted">
              Elegir un plan no genera cobros. El registro empresarial requiere revisión y
              aprobación antes de activar una cuenta.
              {!onboardingAvailable
                ? " Las nuevas solicitudes están temporalmente deshabilitadas; puedes explorar las modalidades."
                : ""}
            </p>

            <div className={styles.heroBenefits}>
              {benefits.map((benefit) => (
                <span
                  key={benefit}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-muted"
                >
                  <FiCheck aria-hidden="true" className="size-3.5 shrink-0 text-accent" />
                  {benefit}
                </span>
              ))}
            </div>
          </Reveal>

          <Reveal
            className="relative z-10 min-w-0 w-full max-w-2xl justify-self-center lg:max-w-none"
            delay={0.12}
          >
            <div ref={autoStepRef} className="min-w-0">
              <Card className={styles.heroCard}>
                <div className={styles.orchardVisual}>
                  <Image
                    fill
                    priority
                    alt="Cultivo de palta, origen de una operación agrícola trazable"
                    className={styles.orchardImage}
                    sizes="(min-width: 1024px) 560px, (min-width: 640px) 640px, 100vw"
                    src="/agrocloud/avocado-orchard.png"
                  />
                  <div className={styles.imageShade} />
                  <span className={styles.imageKicker}>DEL CAMPO A LOS DATOS</span>
                  <div aria-hidden="true" className={styles.scanFrame}>
                    <span className={styles.scanLine} />
                    <FiPackage />
                  </div>
                  <div className={styles.fieldCaption}>
                    <span className={styles.fieldIcon}>
                      <FiCheck aria-hidden="true" />
                    </span>
                    <div>
                      <strong>El origen es solo el comienzo.</strong>
                      <span>Conecta lo que ocurre después.</span>
                    </div>
                    <FiArrowUpRight aria-hidden="true" />
                  </div>
                  <span className={styles.visualLabel}>Ilustración del proceso</span>
                </div>
                <Card.Content className="min-w-0 p-4 sm:p-6">
                  <div className="space-y-2 pb-1">
                    <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                      Un lote. Todo su historial.
                    </h2>
                    <p className="text-sm leading-6 text-muted">
                      Explora las cuatro etapas de una operación conectada.
                    </p>
                  </div>
                  <Tabs
                    className="mt-4 min-w-0 w-full space-y-4"
                    selectedKey={stages[active].n}
                    variant="secondary"
                    onSelectionChange={(key) => {
                      const index = stages.findIndex((stage) => stage.n === String(key));

                      if (index !== -1) selectStep(index);
                    }}
                  >
                    <Tabs.ListContainer className="min-w-0 w-full max-w-full">
                      <Tabs.List
                        aria-label="Explorar etapas del proceso agrícola"
                        className={styles.heroTabs}
                      >
                        {stages.map((stage) => (
                          <Tabs.Tab key={stage.n} className={styles.heroTab} id={stage.n}>
                            {stage.title}
                            <Tabs.Indicator className="hidden" />
                          </Tabs.Tab>
                        ))}
                      </Tabs.List>
                    </Tabs.ListContainer>
                    {stages.map((stage) => {
                      const StageIcon = stage.icon;

                      return (
                        <Tabs.Panel key={stage.n} id={stage.n}>
                          <div className={styles.heroStage}>
                            <AnimatePresence initial={false} mode="wait">
                              {active === stages.indexOf(stage) ? (
                                <motion.div
                                  key={stage.n}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
                                  initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
                                  transition={{ duration: reduceMotion ? 0 : 0.25 }}
                                >
                                  <div className="flex items-start justify-between">
                                    <span className="text-xs font-medium text-white/70">
                                      Etapa {stage.n} de 04
                                    </span>
                                    <span className="grid size-10 place-items-center rounded-xl bg-white/10">
                                      <StageIcon
                                        aria-hidden="true"
                                        className="size-5 text-[#B7F5A2]"
                                      />
                                    </span>
                                  </div>
                                  <Typography.Paragraph className={styles.heroStageTitle}>
                                    {stage.title}
                                  </Typography.Paragraph>
                                  <Typography.Paragraph className="mt-3 max-w-md text-sm leading-[1.75] text-white/85">
                                    {stage.detail}
                                  </Typography.Paragraph>
                                </motion.div>
                              ) : null}
                            </AnimatePresence>
                          </div>
                        </Tabs.Panel>
                      );
                    })}
                  </Tabs>
                  <div aria-hidden="true" className="mt-4 flex gap-1.5">
                    {stages.map((stage, index) => (
                      <span
                        key={stage.n}
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-600/10"
                      >
                        <motion.span
                          animate={{ scaleX: index <= active ? 1 : 0 }}
                          className="block h-full origin-left rounded-full bg-brand-700"
                          initial={false}
                          transition={{ duration: reduceMotion ? 0 : 0.3 }}
                        />
                      </span>
                    ))}
                  </div>
                </Card.Content>
              </Card>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Franja de valor rápido */}
      <section className="border-b border-border bg-brand-50/60 dark:bg-brand-700/10">
        <div className="site-container grid gap-4 py-6 sm:grid-cols-3">
          {highlights.map(({ icon: Icon, label, text }) => (
            <div key={label} className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-700 text-white">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <p className="text-sm text-muted">
                <span className="font-semibold text-foreground">{label}</span> {text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section border-b border-border bg-surface">
        <div className="site-container space-y-6 sm:space-y-8">
          <div className={styles.intro}>
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
                Empieza con AgroCloud
              </p>
              <h2 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
                De visitante a empresa activa en tres pasos
              </h2>
            </div>
            <div className="space-y-4">
              <p className="max-w-lg text-base leading-7 text-muted">
                Un único proceso de incorporación, tanto para comenzar gratis como para elegir una
                oferta de pago.
              </p>
              {!onboardingAvailable ? (
                <p className="text-sm leading-6 text-muted" role="status">
                  La recepción de solicitudes todavía no está habilitada. Puedes consultar los
                  planes y conocer el proceso mientras tanto.
                </p>
              ) : null}
              <Link className="site-button site-button-outline w-full sm:w-auto" href="/planes">
                Comparar planes de acceso
                <FiArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
          <ol className="grid gap-5 lg:grid-cols-3">
            {[
              {
                n: "01",
                icon: FiClipboard,
                tag: "Sin pago inicial",
                title: "Elige y solicita",
                description: "Compara planes y envía los datos de tu empresa, sin pagar.",
              },
              {
                n: "02",
                icon: FiShield,
                tag: "Acceso revisado",
                title: "Revisión y activación",
                description: "Revisamos tu solicitud y, si se aprueba, activas tu cuenta.",
              },
              {
                n: "03",
                icon: FiPackage,
                tag: "Operación conectada",
                title: "Empieza a trabajar",
                description: "Usa Gratis o confirma una oferta vigente cuando decidas contratar.",
              },
            ].map((step, index) => {
              const Icon = step.icon;

              return (
                <motion.li
                  key={step.n}
                  className={styles.onboardingCard}
                  initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.45,
                    delay: reduceMotion ? 0 : index * 0.08,
                  }}
                  viewport={{ once: true, amount: 0.15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className={styles.stepIcon}>
                      <Icon aria-hidden="true" className="size-6" />
                    </span>
                    <span aria-hidden="true" className={styles.onboardingNumber}>
                      {step.n}
                    </span>
                  </div>
                  <div className="mt-5 flex-1">
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                      Paso {step.n} de 03
                    </p>
                    <Typography.Heading
                      className="text-xl font-semibold tracking-tight text-foreground"
                      level={3}
                    >
                      {step.title}
                    </Typography.Heading>
                    <Typography.Paragraph className="mt-2 text-sm leading-6 text-muted">
                      {step.description}
                    </Typography.Paragraph>
                  </div>
                  <div className="mt-6 space-y-4">
                    <span className={styles.onboardingTag}>
                      <FiCheck aria-hidden="true" className="size-3.5 shrink-0" />
                      {step.tag}
                    </span>
                    <div aria-hidden="true" className="flex gap-1.5">
                      {[0, 1, 2].map((segment) => (
                        <span
                          key={segment}
                          className={`h-1 flex-1 rounded-full ${segment <= index ? "bg-accent" : "bg-accent/10"}`}
                        />
                      ))}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="site-section landing-section">
        <div className="site-container space-y-8">
          <div className={styles.featureIntro}>
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
                Una plataforma, más claridad
              </p>
              <h2 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
                El contexto correcto para cada decisión
              </h2>
            </div>
            <p className="max-w-lg text-base leading-7 text-muted">
              Conecta la información de tu operación: conoce el origen, consulta la evidencia y
              conserva cada decisión.
            </p>
          </div>
          <div className={styles.featureGrid}>
            {[
              {
                icon: FiPackage,
                category: "Operación",
                title: "Lotes con origen identificado",
                description:
                  "Relaciona productores, lotes y recepciones para consultar la procedencia y el avance operativo.",
                records: ["Productor", "Lote", "Recepción"],
              },
              {
                icon: FiCamera,
                category: "Inspección",
                title: "Evidencias vinculadas",
                description:
                  "Mantén fotografías e incidencias relacionadas con la inspección, el fruto y su expediente.",
                records: ["Fotografía", "Fruto", "Expediente"],
              },
              {
                icon: FiShield,
                category: "Control de calidad",
                title: "Decisiones documentadas",
                description:
                  "Apoya la revisión humana y conserva el historial necesario para evaluar la calidad del lote.",
                records: ["Revisión", "Dictamen", "Historial"],
              },
            ].map(({ icon: Icon, category, title, description, records }) => (
              <article key={title} className={styles.featureCard}>
                <div className="flex items-center gap-3">
                  <span className={styles.featureIcon}>
                    <Icon aria-hidden="true" className="size-6" />
                  </span>
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-accent">
                    {category}
                  </p>
                </div>
                <h3 className="mt-6 text-xl font-semibold leading-snug tracking-tight text-foreground">
                  {title}
                </h3>
                <p className="mt-3 flex-1 text-sm leading-7 text-muted">{description}</p>
                <ul
                  aria-label={`Registros relacionados: ${category}`}
                  className={styles.featureRecords}
                >
                  {records.map((record, index) => (
                    <li key={record} className="inline-flex min-w-0 items-center gap-2">
                      {index > 0 ? (
                        <FiArrowRight aria-hidden="true" className="size-3 shrink-0 text-accent" />
                      ) : null}
                      <span>{record}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section landing-section border-y border-border bg-surface">
        <div className="site-container space-y-8">
          <div className={styles.processLayout}>
            <div className="space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                Proceso agrícola
              </p>
              <h2 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
                Un mismo expediente.
                <br />
                <span className="text-accent">De origen a decisión.</span>
              </h2>
              <p className="max-w-lg text-base leading-7 text-muted">
                Recepción, muestreo, inspección y dictamen: cada etapa conserva el origen del lote y
                la evidencia que respalda la siguiente decisión.
              </p>
              <Link
                className="site-button site-button-outline w-full self-start sm:w-auto lg:shrink-0"
                href="/como-funciona"
              >
                Conocer el proceso completo
                <FiArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
            <figure className={`${styles.artwork} ${styles.processVisual}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-accent">
                  <FiPackage aria-hidden="true" className="size-4" />
                  Trazabilidad por lote
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted">
                  4 etapas · 1 expediente
                </span>
              </div>
              <LandingIllustration
                className="mx-auto aspect-[8/3] w-full py-3"
                name="traceability-flow"
              />
              <figcaption className="flex items-center justify-center gap-2 border-t border-border pt-4 text-center text-xs leading-5 text-muted">
                <FiShield aria-hidden="true" className="size-4 shrink-0 text-accent" />
                Cada registro conserva su contexto.
              </figcaption>
            </figure>
          </div>
          <ol
            aria-label="Etapas conectadas del expediente agrícola"
            className={styles.processSteps}
          >
            {stages.map((stage) => {
              const Icon = stage.icon;

              return (
                <li key={stage.n} className={styles.processStep}>
                  <span className={styles.processMarker}>
                    <Icon aria-hidden="true" className="size-6" />
                    <span className={styles.processNumber}>{stage.n}</span>
                  </span>
                  <div className={styles.processCopy}>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                      {stage.n === "04" ? "Decisión y trazabilidad" : `Etapa ${stage.n}`}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold tracking-tight text-foreground">
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-muted">{stage.text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="site-section landing-section">
        <div className="site-container">
          <div className={styles.aiPanel}>
            <div className={styles.aiLayout}>
              <div className="min-w-0 space-y-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                  Inteligencia artificial responsable
                </p>
                <h2 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
                  La IA acompaña.
                  <br />
                  <span className="text-accent">Tu equipo decide.</span>
                </h2>
                <p className="max-w-xl text-sm leading-7 text-muted sm:text-base">
                  Analiza fotografías como apoyo a la inspección. El personal autorizado revisa los
                  hallazgos antes de incorporarlos a una decisión de calidad.
                </p>
                <ol aria-label="Proceso de revisión asistida" className={styles.aiReview}>
                  {[
                    {
                      icon: FiCamera,
                      title: "Captura",
                      text: "Fotografías vinculadas a la inspección.",
                    },
                    {
                      icon: FiSearch,
                      title: "Análisis asistido",
                      text: "Indicios que orientan la revisión.",
                    },
                    {
                      icon: FiShield,
                      title: "Validación humana",
                      text: "El criterio final permanece en tu equipo.",
                    },
                  ].map(({ icon: Icon, title, text }) => (
                    <li key={title} className="flex items-start gap-3">
                      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent">
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
                        <p className="mt-0.5 text-xs leading-5 text-muted">{text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <figure className={styles.aiVisual}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-accent">
                    <FiSearch aria-hidden="true" className="size-4" />
                    Análisis de imágenes
                  </span>
                  <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-medium text-accent">
                    Ejemplo ilustrativo
                  </span>
                </div>
                <LandingIllustration
                  className="mx-auto aspect-[16/9] w-full max-w-lg p-2 sm:p-4"
                  name="fruit-scan"
                />
                <figcaption className="flex items-start gap-3 border-t border-border px-5 py-4">
                  <FiShield aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
                  <p className="text-xs leading-6 text-muted">
                    La detección aporta indicios. El dictamen lo emite el personal autorizado.
                  </p>
                </figcaption>
              </figure>
            </div>
            <aside aria-label="Alcance del modelo" className={styles.aiScope}>
              <FiInfo aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
              <p>
                <span className="font-semibold text-foreground">Alcance del modelo. </span>
                La disponibilidad y las categorías detectables dependen de la versión y
                configuración del servicio. No se garantiza un diagnóstico completo ni precisión
                comercial sin evaluación.
              </p>
            </aside>
          </div>
        </div>
      </section>

      <section className="site-section landing-section border-t border-border bg-surface">
        <div className="site-container grid gap-10 lg:grid-cols-[minmax(0,.75fr)_minmax(0,1.25fr)]">
          <SectionIntro
            eyebrow="Preguntas frecuentes"
            text="Conoce el alcance de la plataforma y cómo solicitar acceso empresarial."
            title="Respuestas antes de comenzar"
          />
          <Reveal viewport>
            <Faq />
          </Reveal>
        </div>
      </section>

      <section className="site-container py-10 sm:py-14">
        <div className={styles.closingPanel}>
          <div className="relative min-w-0 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B7E6CF]">
              El siguiente paso es tuyo
            </p>
            <h2 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
              Dale orden a cada lote.
              <br />
              Empieza con AgroCloud.
            </h2>
            <p className="max-w-lg text-sm leading-7 text-white/75">
              Conecta a tu equipo, organiza las evidencias y conserva el historial de tu operación
              agrícola.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-[#B7E6CF]">
              <span>Elige un plan</span>
              <FiArrowRight aria-hidden="true" className="size-3" />
              <span>Envía tu solicitud</span>
              <FiArrowRight aria-hidden="true" className="size-3" />
              <span>Activa tras aprobación</span>
            </div>
          </div>
          <div className={styles.closingAction}>
            <span className="grid size-10 place-items-center rounded-xl bg-white/10 text-[#B7E6CF]">
              <FiShield aria-hidden="true" className="size-5" />
            </span>
            <h3 className="mt-4 text-lg font-semibold text-white">Acceso empresarial</h3>
            <p className="mt-2 text-sm leading-6 text-white/75">
              {onboardingAvailable
                ? "Cuéntanos sobre tu empresa. Revisaremos tu solicitud antes de activar la cuenta."
                : "Las solicitudes están temporalmente deshabilitadas. Conoce las modalidades de acceso disponibles."}
            </p>
            <Link
              className="site-button mt-5 w-full bg-white text-[#104C37] hover:bg-[#E7F9EB]"
              href={onboardingAvailable ? "/solicitar-acceso" : "/planes"}
            >
              {onboardingAvailable ? "Solicitar acceso" : "Explorar planes"}
              <FiArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
            <p className="mt-3 text-center text-[10px] leading-5 text-white/65">
              Elegir un plan no genera cobros.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
