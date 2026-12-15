"use client";
import { useState } from "react";
import { ErrorState, InlineNotice, LoadingState } from "@agrocloud/ui";
import { Input, Label, TextField, FieldError } from "@heroui/react";

import { useAi, useDebouncedModel } from "../hooks";
import {
  technicalOverview,
  technicalDaily,
  technicalErrors,
  technicalClasses,
  aiReady,
} from "../schema";

import { AiBars, AiMetrics, displayClass } from "./ai-shared";

import { CatalogSelect } from "@/features/company/agricultural/components/catalog-select";
export function MonitoringPanel() {
  const [days, setDays] = useState("30");
  const [model, setModel] = useState("");
  const selectedModel = useDebouncedModel(model);
  const filters = { days: Number(days), model_id: selectedModel || undefined };
  const overview = useAi("stats/overview", technicalOverview, filters, true);
  const daily = useAi("stats/daily", technicalDaily, filters, true);
  const errors = useAi("stats/errors", technicalErrors, filters, true);
  const classes = useAi("stats/classes", technicalClasses, filters, true);
  const ready = useAi("ready", aiReady, {}, true);
  const statistics = [overview, daily, errors, classes];
  const unavailable = statistics.every((query) => query.isError && !query.data);
  const retryAll = () =>
    Promise.all([...statistics.map((query) => query.refetch()), ready.refetch()]);

  return (
    <section className="space-y-5">
      <div className="grid gap-3 rounded-card border border-border bg-surface p-5 sm:grid-cols-2">
        <CatalogSelect
          items={[7, 30, 90, 365].map((day) => ({ id: String(day), name: `${day} días` }))}
          label="Periodo"
          value={days}
          onChange={setDays}
        />
        <TextField value={model} variant="secondary" onChange={setModel}>
          <Label>Modelo (opcional)</Label>
          <Input
            maxLength={200}
            placeholder="Identificador exacto del modelo"
            variant="secondary"
          />
          <FieldError />
        </TextField>
      </div>
      <p className="text-sm text-muted">
        Ámbito global del servicio. Latencias de ejecuciones completadas; actualización cada 30
        segundos mientras la vista está activa.
      </p>
      {unavailable ? (
        <ErrorState
          error={overview.error}
          retry={retryAll}
          size="compact"
          title="No se pudo consultar el monitoreo de IA"
        />
      ) : (
        <>
          {overview.isPending ? (
            <LoadingState label="Cargando métricas globales" />
          ) : overview.isError ? (
            <ErrorState
              error={overview.error}
              retry={() => overview.refetch()}
              size="compact"
              title="No se pudo cargar el resumen"
            />
          ) : (
            <AiMetrics
              items={[
                { label: "Inferencias", value: overview.data.total },
                { label: "Completadas", value: overview.data.completed },
                { label: "En procesamiento", value: overview.data.processing },
                { label: "Fallidas", value: overview.data.failed },
                {
                  label: "Tasa de éxito",
                  value:
                    overview.data.success_rate_percent == null
                      ? "Sin datos"
                      : overview.data.success_rate_percent + "%",
                },
                {
                  label: "Latencia media",
                  value:
                    overview.data.mean_total_ms == null
                      ? "Sin datos"
                      : overview.data.mean_total_ms + " ms",
                },
                {
                  label: "Latencia p50",
                  value:
                    overview.data.p50_total_ms == null
                      ? "Sin datos"
                      : overview.data.p50_total_ms + " ms",
                },
                {
                  label: "Latencia p95",
                  value:
                    overview.data.p95_total_ms == null
                      ? "Sin datos"
                      : overview.data.p95_total_ms + " ms",
                },
              ]}
            />
          )}
          {ready.isError ? (
            <InlineNotice
              description="El servicio no informó disponibilidad. No se ejecutó una inferencia contra el proveedor para comprobarla."
              status="warning"
              title="Disponibilidad no confirmada"
            />
          ) : ready.data ? (
            <InlineNotice
              description="Esta comprobación no confirma disponibilidad real de Roboflow ni ejecuta una inferencia."
              status={ready.data.ready ? "success" : "warning"}
              title={
                ready.data.ready
                  ? "Configuración y base de datos disponibles"
                  : "Servicio no preparado"
              }
            />
          ) : null}
          <div className="grid gap-4 lg:grid-cols-2">
            {daily.isError ? (
              <ErrorState
                error={daily.error}
                retry={() => daily.refetch()}
                size="compact"
                title="No se pudo cargar la actividad diaria"
              />
            ) : daily.data ? (
              <AiBars
                rows={daily.data.items.map((item) => ({
                  label: item.day,
                  value: item.completed + item.failed + item.processing,
                }))}
                title="Actividad diaria (UTC)"
              />
            ) : null}
            {errors.isError ? (
              <ErrorState
                error={errors.error}
                retry={() => errors.refetch()}
                size="compact"
                title="No se pudieron cargar los errores registrados"
              />
            ) : errors.data ? (
              <AiBars
                rows={errors.data.errors.map((item) => ({
                  label: item.error_type ?? "Sin clasificación",
                  value: item.count,
                }))}
                title="Errores registrados"
              />
            ) : null}
            {classes.isError ? (
              <ErrorState
                error={classes.error}
                retry={() => classes.refetch()}
                size="compact"
                title="No se pudieron cargar las predicciones por clase"
              />
            ) : classes.data ? (
              <AiBars
                rows={classes.data.classes.map((item) => ({
                  label: displayClass(item.class_name),
                  value: item.count,
                }))}
                title="Predicciones por clase (no precisión científica)"
              />
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}
