"use client";

import Link from "next/link";
import { Typography } from "@heroui/react";
import { FiArrowUpRight } from "react-icons/fi";

import { useOnboardingAvailability } from "@/components/marketing/onboarding-availability";
import { Reveal } from "@/components/marketing/reveal";
import { MarketingBackdrop } from "@/components/marketing/marketing/marketing-backdrop";

type Props = { title?: string; text?: string; button?: string };

export function CallToAction({
  title = "Organiza la calidad de tu operación agrícola",
  text = "Cuéntanos sobre tu empresa y cómo deseas utilizar AgroCloud. Revisaremos tu solicitud de acceso.",
  button = "Solicitar acceso empresarial",
}: Props) {
  const onboardingAvailable = useOnboardingAvailability();

  return (
    <section className="site-container py-14 sm:py-20">
      <Reveal
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#104C37] to-[#0F523C] px-5 py-8 text-white shadow-lg shadow-brand-700/15 sm:rounded-[2rem] sm:px-10 sm:py-14 lg:px-12"
        viewport
      >
        <MarketingBackdrop />
        <div className="relative flex flex-col items-start justify-between gap-7 xl:flex-row xl:items-center">
          <div className="min-w-0 max-w-2xl">
            <Typography.Paragraph
              className="font-bold uppercase tracking-[0.2em] text-[#A5E9BE]"
              size="xs"
            >
              Comienza con AgroCloud
            </Typography.Paragraph>
            <Typography.Heading className="mt-4 text-3xl text-white sm:text-4xl" level={2}>
              {title}
            </Typography.Heading>
            <Typography.Paragraph className="mt-4 leading-7 text-white/80">
              {text}
            </Typography.Paragraph>
            {!onboardingAvailable ? (
              <Typography.Paragraph className="mt-3 text-sm leading-6 text-white/80">
                La recepción de solicitudes está temporalmente deshabilitada. Puedes consultar las
                modalidades de acceso mientras tanto.
              </Typography.Paragraph>
            ) : null}
          </div>
          <Link
            className="site-button w-full bg-white text-[#104C37] shadow-lg shadow-black/10 hover:bg-[#E7F9EB] sm:w-auto xl:shrink-0"
            href={onboardingAvailable ? "/solicitar-acceso" : "/planes"}
          >
            {onboardingAvailable ? button : "Explorar planes"}
            <FiArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
