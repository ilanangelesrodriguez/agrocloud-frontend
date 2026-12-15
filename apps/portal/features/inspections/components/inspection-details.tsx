"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Chip, Tabs } from "@heroui/react";
import { motion, useReducedMotion } from "motion/react";
import { InlineNotice, LoadingState, PageHeader, ErrorState } from "@agrocloud/ui";

import { useInspectionDetails } from "../hooks";
import { inspectionReviewStats } from "../review-progress";

import { InspectionClosure } from "./inspection-closure";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { canManageCompany } from "@/features/company/navigation";
import { InspectionEvidence } from "@/features/evidences/components/inspection-evidence";
import { useLotDetails } from "@/features/lots/hooks";
import { OperationNavigation } from "@/features/agricultural/shared/operation-navigation";

export function InspectionDetails({
  id,
  view = "overview",
}: {
  id: string;
  view?: "overview" | "evidences";
}) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [tab, setTab] = useState("overview");
  const session = useCurrentUser();
  const actor = session.data;
  const inspection = useInspectionDetails(id, canManageCompany(actor, "inspecciones.ver"));
  const value = inspection.data?.data;
  const lotId = value?.muestreo?.id_lote;
  const lotProgress = useLotDetails(
    String(lotId ?? ""),
    !!lotId && canManageCompany(actor, "lotes.ver"),
  );
  const flow = lotProgress.data?.lot.workflow;
  const progress =
    !lotProgress.isFetching && !lotProgress.isError && flow?.inspectionId === value?.id_inspeccion
      ? (flow?.evidenceProgress ?? undefined)
      : undefined;
  const stats = value ? inspectionReviewStats(value, progress) : undefined;
  const canRefreshLot = Boolean(lotId && canManageCompany(actor, "lotes.ver"));

  useEffect(() => {
    if (value?.estado !== "EN_CAPTURA") return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void inspection.refetch();
      if (canRefreshLot) void lotProgress.refetch();
    }, 30000);

    return () => window.clearInterval(timer);
  }, [value?.estado, inspection.refetch, lotProgress.refetch, canRefreshLot]);
  useEffect(() => {
    function restore() {
      setTab(
        window.location.hash === "#validation"
          ? "validation"
          : window.location.hash === "#decision"
            ? "decision"
            : "overview",
      );
    }
    restore();
    window.addEventListener("hashchange", restore);
    window.addEventListener("popstate", restore);

    return () => {
      window.removeEventListener("hashchange", restore);
      window.removeEventListener("popstate", restore);
    };
  }, [id, view]);
  function select(key: string) {
    if (key === "evidences") {
      router.push("/inspections/" + id + "/evidences");

      return;
    }
    if (view === "evidences") {
      router.push("/inspections/" + id + (key === "overview" ? "" : "#" + key));

      return;
    }
    setTab(key);
    window.history.replaceState(
      window.history.state,
      "",
      "/inspections/" + id + (key === "overview" ? "" : "#" + key),
    );
  }
  if (session.isPending) return <LoadingState label="Verificando acceso a la inspección" />;
  if (session.isError) return <ErrorState error={session.error} retry={() => session.refetch()} />;
  if (actor && !canManageCompany(actor, "inspecciones.ver"))
    return (
      <InlineNotice
        description="No tienes permiso para consultar inspecciones."
        status="warning"
        title="Acceso restringido"
      />
    );

  return (
    <motion.section
      animate={{ opacity: 1, y: 0 }}
      className="min-w-0 space-y-5"
      initial={reducedMotion ? false : { opacity: 0, y: 4 }}
      transition={{ duration: reducedMotion ? 0 : 0.15 }}
    >
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {value ? (
              <Chip
                color={value.estado === "VALIDADA" ? "success" : "accent"}
                size="sm"
                variant="soft"
              >
                {value.estado.replaceAll("_", " ").toLocaleLowerCase("es")}
              </Chip>
            ) : null}
            <Link
              className="inline-flex min-h-10 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium"
              href={
                value && canManageCompany(actor, "muestreos.ver")
                  ? "/samplings/" + value.id_muestreo
                  : "/inspections"
              }
            >
              {value && canManageCompany(actor, "muestreos.ver")
                ? "Volver al muestreo"
                : "Volver a inspecciones"}
            </Link>
          </div>
        }
        description={
          value
            ? [
                value.muestreo?.lote?.codigo_lote ??
                  (lotId ? "Lote #" + lotId : "Lote no disponible"),
                "Muestreo #" + value.id_muestreo,
              ].join(" · ")
            : "Revisión de evidencias y preparación para dictamen."
        }
        title={"Inspección #" + id}
      />
      {inspection.isPending ? (
        <LoadingState label="Cargando inspección" />
      ) : inspection.isError ? (
        <ErrorState error={inspection.error} retry={() => inspection.refetch()} />
      ) : value && stats ? (
        <>
          <OperationNavigation
            canReadInspection={canManageCompany(actor, "inspecciones.ver")}
            canReadLot={canManageCompany(actor, "lotes.ver")}
            canReadSampling={canManageCompany(actor, "muestreos.ver")}
            current={view === "evidences" ? "evidence" : "inspection"}
            inspectionId={id}
            lotId={lotId}
            samplingId={value.id_muestreo}
          />
          <Tabs
            selectedKey={view === "evidences" ? "evidences" : tab}
            variant="secondary"
            onSelectionChange={(key) => select(String(key))}
          >
            <Tabs.ListContainer className="max-w-full">
              <Tabs.List aria-label="Vistas de la inspección">
                {[
                  ["overview", "Resumen"],
                  ["evidences", "Evidencias"],
                  ["validation", "Validación"],
                  ["decision", "Dictamen"],
                ].map(([key, label]) => (
                  <Tabs.Tab key={key} id={key}>
                    {label}
                    <Tabs.Indicator />
                  </Tabs.Tab>
                ))}
              </Tabs.List>
            </Tabs.ListContainer>
          </Tabs>
          {view === "overview" && tab === "overview" ? (
            <>
              <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">Revisión de evidencias</h2>
                  <span className="text-xs text-muted">
                    {value.id_inspector
                      ? "Inspector #" + value.id_inspector
                      : "Sin inspector asignado"}
                  </span>
                </div>
                <p className="text-2xl font-semibold tabular-nums">
                  {stats.relevant === 0
                    ? "Sin evidencias aún"
                    : stats.reviewed === undefined
                      ? "Vigencia sin verificar"
                      : stats.reviewed + " de " + stats.relevant}
                  <span className="ml-2 text-sm font-normal text-muted">
                    {stats.reviewed === undefined || stats.relevant === 0
                      ? ""
                      : "evidencias con revisión vigente"}
                  </span>
                </p>
                {stats.reviewed !== undefined && stats.relevant > 0 ? (
                  <progress
                    aria-label="Evidencias con revisión humana vigente"
                    className="h-2 w-full accent-accent"
                    max={stats.relevant}
                    value={stats.reviewed}
                  />
                ) : null}
                <p className="text-sm text-muted">
                  {value.estado === "VALIDADA"
                    ? "La inspección fue validada. Consulta el dictamen de calidad."
                    : stats.ready
                      ? "El servicio confirma la revisión completa. Puedes continuar a validación si tienes autorización."
                      : stats.relevant === 0
                        ? "Comienza registrando fotografías de los frutos de la muestra. Después revisa los hallazgos antes de validar."
                        : "Completa la cobertura de los frutos y la revisión humana vigente antes de validar."}
                </p>
                <dl className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ["Evidencias registradas", stats.registered],
                    ["No descartadas", stats.relevant],
                    ["Descartadas (historial)", stats.discarded],
                    ["Frutos cubiertos", stats.covered + " de " + (stats.total ?? "—")],
                  ].map(([label, count]) => (
                    <div key={label}>
                      <dt className="text-xs text-muted">{label}</dt>
                      <dd className="mt-1 text-lg font-semibold tabular-nums">{count}</dd>
                    </div>
                  ))}
                </dl>
                {!stats.verified && value.estado === "EN_CAPTURA" ? (
                  <p className="text-xs text-muted">
                    {lotProgress.isFetching
                      ? "Consultando la vigencia de las revisiones…"
                      : "La vigencia no está disponible para esta inspección mediante el flujo del lote. Las revisiones guardadas no equivalen a revisiones vigentes."}
                  </p>
                ) : null}
              </section>
              <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent/25 bg-accent/5 p-5">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Siguiente actividad
                  </h2>
                  <p className="mt-2 font-medium">
                    {value.estado === "VALIDADA"
                      ? "Consultar o emitir el dictamen según tus permisos."
                      : stats.ready
                        ? "Confirmar la revisión y validar la inspección."
                        : stats.relevant === 0
                          ? "Registrar las primeras evidencias de los frutos."
                          : "Revisar las evidencias pendientes de la inspección."}
                  </p>
                </div>
                {value.estado === "VALIDADA" || stats.ready ? (
                  <Button
                    variant="primary"
                    onPress={() => select(value.estado === "VALIDADA" ? "decision" : "validation")}
                  >
                    {value.estado === "VALIDADA" ? "Ver dictamen" : "Ir a validación"}
                  </Button>
                ) : (
                  <Link
                    className="inline-flex min-h-11 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground"
                    href={"/inspections/" + id + "/evidences#pending"}
                  >
                    {stats.relevant === 0 ? "Registrar evidencias →" : "Gestionar evidencias →"}
                  </Link>
                )}
              </section>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ["Hallazgos registrados", value.hallazgos?.length ?? 0],
                  ["Dictámenes registrados", value.dictamenes?.length ?? 0],
                ].map(([label, count]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface p-4"
                  >
                    <h2 className="text-sm text-muted">{label}</h2>
                    <strong className="text-xl tabular-nums">{count}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : null}
          {view === "evidences" ? (
            <InspectionEvidence
              key={id}
              aiSupported={value.ai_supported ?? false}
              canAnalyze={
                value.ai_supported === true &&
                value.estado === "EN_CAPTURA" &&
                (value.id_inspector == null || value.id_inspector === actor?.id_usuario) &&
                actor?.rol?.codigo === "INSPECTOR" &&
                canManageCompany(actor, "inspecciones.analizar")
              }
              canReadFruits={canManageCompany(actor, "muestreos.ver")}
              canReview={
                value.estado === "EN_CAPTURA" &&
                (value.id_inspector == null || value.id_inspector === actor?.id_usuario) &&
                actor?.rol?.codigo === "INSPECTOR" &&
                canManageCompany(actor, "inspecciones.validar")
              }
              canUpload={
                value.estado === "EN_CAPTURA" &&
                (value.id_inspector == null || value.id_inspector === actor?.id_usuario) &&
                actor?.rol?.codigo === "INSPECTOR" &&
                canManageCompany(actor, "inspecciones.capturar")
              }
              findings={value.hallazgos ?? []}
              id={id}
              initialBatchId={value.analysis_batch_id}
              photos={value.evidencias ?? []}
              product={lotProgress.data?.lot.producto}
              sampling={value.id_muestreo}
            />
          ) : null}
          {view === "overview" && (tab === "validation" || tab === "decision") ? (
            <InspectionClosure
              key={id + tab}
              actor={actor}
              inspection={value}
              progress={progress}
              refreshing={inspection.isFetching || lotProgress.isFetching}
              view={tab === "validation" ? "validation" : "decision"}
              onRefresh={() => {
                void inspection.refetch();
                if (lotId && canManageCompany(actor, "lotes.ver")) void lotProgress.refetch();
              }}
            />
          ) : null}
        </>
      ) : null}
    </motion.section>
  );
}
