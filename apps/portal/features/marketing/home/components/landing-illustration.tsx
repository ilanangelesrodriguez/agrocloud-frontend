"use client";

import { useRef } from "react";
import Image from "next/image";
import { useInView, useReducedMotion } from "motion/react";
import styles from "./home.module.css";
import { TraceabilityIllustration } from "./traceability-illustration";

type Illustration = "traceability-flow" | "fruit-scan";

const dimensions: Record<Illustration, [number, number]> = {
  "traceability-flow": [640, 360],
  "fruit-scan": [640, 360],
};

/** Las ilustraciones complementan el texto; no representan pantallas reales del portal. */
export function LandingIllustration({
  name,
  className = "",
  priority = false,
}: {
  name: Illustration;
  className?: string;
  priority?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.1 });
  const reduceMotion = useReducedMotion();
  const animate = inView && reduceMotion === false;
  const [width, height] = dimensions[name];
  const animatedSrc = `/agrocloud/landing/${name}.gif`;

  return (
    <div ref={ref} aria-hidden="true" className={`${styles.illustration} ${className}`}>
      {name === "traceability-flow" ? (
        <TraceabilityIllustration animate={animate} />
      ) : (
        <Image
          alt=""
          className="h-full w-full object-contain"
          decoding="async"
          height={height}
          loading={priority ? "eager" : "lazy"}
          src={animate ? animatedSrc : `/agrocloud/landing/${name}.png`}
          unoptimized
          width={width}
        />
      )}
    </div>
  );
}
