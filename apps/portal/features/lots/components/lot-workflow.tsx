"use client";
import type { Lot } from "../schema";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { FiCheck, FiChevronDown } from "react-icons/fi";
import { InlineNotice, StatusBadge } from "@agrocloud/ui";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { canManageCompany } from "@/features/company/navigation";
const phases = [
  { name: "Ingreso", keys: ["reception"] },
  { name: "Inspección", keys: ["sampling", "inspection", "evidence"] },
  { name: "Análisis y revisión", keys: ["analysis", "review"] },
  { name: "Resultado", keys: ["validation", "decision"] },
];

export function LotWorkflow({
  lot,
  onOpenIncidents,
}: {
  lot: Lot;
  active?: string;
  onOpenIncidents?: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const { data: actor } = useCurrentUser();
  const flow = lot.workflow;

  if (!flow)
    return (
      <InlineNotice
        description="Actualiza el expediente cuando el servicio agrícola esté disponible."
        status="warning"
        title="Resumen operativo no disponible"
      />
    );
  const action = flow.nextAction;
  const required = flow.stages.filter((stage) => stage.key !== "analysis");
  const done = required.filter((stage) => stage.done).length;
  const current = flow.stages.find((stage) => stage.key === flow.currentStage);
  const canContinue =
    !!action && action.canExecute !== false && canManageCompany(actor, action.permission);

  return (
    <motion.section
      animate={{ opacity: 1 }}
      aria-label="Continuidad operativa del lote"
      className="min-w-0 space-y-4"
      initial={reducedMotion ? false : { opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.15 }}
    >
      {action ? (
        <div className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-accent/25 bg-accent/5 p-5 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Siguiente actividad
            </h2>
            <p className="mt-2 break-words text-lg font-semibold">{action.label}</p>
            {!canContinue ? (
              <p className="mt-2 text-sm text-muted">
                {flow.currentStage === "reception"
                  ? "El lote está registrado, pero aún no se ha confirmado su ingreso físico. Una cuenta de recepción autorizada debe completar esta actividad."
                  : flow.blockingReasons.length
                    ? "Revisa los requisitos indicados antes de continuar."
                    : "Esta actividad corresponde al equipo autorizado para realizarla."}
              </p>
            ) : null}
          </div>
          {canContinue ? (
            <Link
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground"
              href={
                flow.currentStage === "blocked" && action.permission === "incidencias.ver"
                  ? `/lots/${lot.id_lote}#incidents`
                  : action.href
              }
              onClick={(event) => {
                if (
                  flow.currentStage === "blocked" &&
                  action.permission === "incidencias.ver" &&
                  onOpenIncidents &&
                  !event.ctrlKey &&
                  !event.metaKey &&
                  !event.shiftKey &&
                  !event.altKey
                ) {
                  event.preventDefault();
                  onOpenIncidents();
                }
              }}
            >
              {action.label} →
            </Link>
          ) : null}
        </div>
      ) : (
        <InlineNotice
          description="Consulta el dictamen y la trazabilidad para revisar el resultado."
          status={flow.currentStage === "completed" ? "success" : "warning"}
          title={
            flow.currentStage === "completed"
              ? "Flujo completado"
              : flow.currentStage === "rejected"
                ? "Lote rechazado"
                : flow.currentStage === "cancelled"
                  ? "Lote anulado"
                  : "Sin siguiente actividad disponible"
          }
        />
      )}
      {flow.blockingReasons.length ? (
        <div className="rounded-xl border border-warning/30 bg-warning/5 p-4">
          <h3 className="text-sm font-semibold">Atención requerida</h3>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted">
            {flow.blockingReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Progreso del lote</h2>
          <p className="text-xs text-muted">
            {done} de {required.length} etapas obligatorias completadas
          </p>
        </div>
        {current ? <p className="text-sm text-muted">Etapa actual: {current.label}</p> : null}
        <progress
          aria-label="Etapas obligatorias completadas"
          className="h-2 w-full accent-accent"
          max={required.length || 1}
          value={done}
        />
        <p className="text-xs text-muted">
          Abre una fase para consultar sus actividades y su estado.
        </p>
        <ol className="grid min-w-0 items-start gap-3 sm:grid-cols-2">
          {phases.map((phase, index) => {
            const stages = flow.stages.filter((stage) => phase.keys.includes(stage.key));
            const mandatory = stages.filter((stage) => stage.key !== "analysis");
            const complete = mandatory.length > 0 && mandatory.every((stage) => stage.done);
            const active = phase.keys.includes(flow.currentStage);

            return (
              <li key={phase.name} className="min-w-0">
                <details
                  className={
                    "min-w-0 rounded-xl border p-3 " +
                    (active ? "border-accent bg-accent/5" : "border-border")
                  }
                >
                  <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-accent">
                    <span
                      aria-hidden="true"
                      className={
                        "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold " +
                        (complete
                          ? "bg-success/15 text-success"
                          : active
                            ? "bg-accent text-accent-foreground"
                            : "bg-default text-muted")
                      }
                    >
                      {complete ? <FiCheck /> : index + 1}
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-medium">
                      {phase.name}
                      {active ? (
                        <span className="block text-xs text-accent">En curso</span>
                      ) : complete ? (
                        <span className="block text-xs text-muted">Completada</span>
                      ) : (
                        <span className="block text-xs text-muted">Por completar</span>
                      )}
                    </span>
                    <FiChevronDown aria-hidden="true" className="shrink-0 text-muted" />
                  </summary>
                  <ul className="mt-4 space-y-3 border-t border-border pt-3">
                    {stages.map((stage) => (
                      <li key={stage.key} className="space-y-1">
                        <p className="text-xs font-medium">{stage.label}</p>
                        <StatusBadge tone={stage.done ? "success" : "neutral"}>
                          {stage.status === "manual"
                            ? "Vía manual"
                            : stage.done
                              ? "Completada"
                              : stage.status === "in_progress"
                                ? "En proceso"
                                : stage.key === "analysis"
                                  ? "Opcional"
                                  : "Pendiente"}
                        </StatusBadge>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ol>
        <p className="text-xs leading-relaxed text-muted">
          El recorrido se organiza en 4 fases. El contador indica las actividades obligatorias
          completadas dentro de ellas. El análisis con IA es opcional.
        </p>
        {flow.evidenceProgress ? (
          <p className="border-t border-border pt-3 text-xs text-muted">
            Frutos fotografiados: {flow.evidenceProgress.captured_fruits} de{" "}
            {flow.evidenceProgress.sampled_fruits} · Revisados:{" "}
            {flow.evidenceProgress.reviewed_fruits} de {flow.evidenceProgress.sampled_fruits}
          </p>
        ) : null}
      </div>
    </motion.section>
  );
}
