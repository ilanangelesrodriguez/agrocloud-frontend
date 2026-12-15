"use client";

import Link from "next/link";
import { Accordion } from "@heroui/react/accordion";
import { FiArrowUpRight } from "react-icons/fi";
import styles from "./faq.module.css";

import { useOnboardingAvailability } from "@/components/marketing/onboarding-availability";

const faqs = [
  {
    title: "¿La IA emite el dictamen de calidad?",
    body: "No. El análisis de imágenes es una ayuda para la revisión. Los hallazgos requieren validación del inspector y el dictamen corresponde al personal autorizado.",
  },
  {
    title: "¿Qué sucede después de solicitar acceso?",
    body: "La solicitud se registra para revisión. Si se aprueba, el representante recibe una invitación para activar la cuenta de su empresa.",
  },
  {
    title: "¿Cómo se relacionan los lotes y las evidencias?",
    body: "AgroCloud relaciona productores, lotes, recepciones, muestras, inspecciones y evidencias para facilitar su consulta y trazabilidad.",
  },
  {
    title: "¿Tengo que pagar al elegir un plan?",
    body: "No. Primero se registra y revisa la empresa. Los precios y condiciones vigentes se confirman al decidir contratar desde el portal.",
  },
  {
    title: "¿Qué cambia entre los planes?",
    body: "No. El acceso gratuito y los planes publicados tienen cupos y vigencias distintos. La página de planes consulta las condiciones disponibles.",
  },
];

export function Faq() {
  const onboardingAvailable = useOnboardingAvailability();

  return (
    <div className={styles.faq}>
      <Accordion className={styles.list} variant="default">
        {faqs.map((item, i) => (
          <Accordion.Item key={item.title} className={styles.item} id={`faq-${i}`}>
            <Accordion.Heading>
              <Accordion.Trigger className={styles.trigger}>
                <span className={styles.question}>{item.title}</span>
                <Accordion.Indicator className={styles.indicator} />
              </Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Panel>
              <Accordion.Body className={styles.answer}>{item.body}</Accordion.Body>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>

      <div className={styles.help}>
        <p>¿Tienes otra consulta?</p>
        <Link
          className={styles.helpLink}
          href={onboardingAvailable ? "/solicitar-acceso" : "/planes"}
        >
          {onboardingAvailable ? "Solicitar acceso empresarial" : "Consultar planes de acceso"}
          <FiArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>
    </div>
  );
}
