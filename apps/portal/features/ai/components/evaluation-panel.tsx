"use client";
import { useState } from "react";
import { Table } from "@heroui/react";
import { ErrorState, InlineNotice, LoadingState } from "@agrocloud/ui";

import { useAi } from "../hooks";
import { aiEvaluation, confusionMatrix } from "../schema";

import styles from "./ai-dashboard.module.css";
import { AiBars, AiMetrics, displayClass, percent } from "./ai-shared";
export function EvaluationPanel() {
  const evaluation = useAi("model/evaluation", aiEvaluation, { version: 2 });
  const matrix = useAi("model/confusion-matrix", confusionMatrix, { version: 2 });
  const [selected, setSelected] = useState("");
  const retry = () => Promise.all([evaluation.refetch(), matrix.refetch()]);

  if (evaluation.isPending || matrix.isPending)
    return <LoadingState label="Cargando evaluación científica V2" />;
  if (evaluation.isError)
    return <ErrorState error={evaluation.error} retry={retry} size="compact" />;
  if (matrix.isError) return <ErrorState error={matrix.error} retry={retry} size="compact" />;
  const data = evaluation.data;
  const metric = data.test_metrics;

  return (
    <section className="min-w-0 space-y-5">
      <InlineNotice
        description={`Snapshot del ${new Date(data.metadata.evaluation_created_at).toLocaleDateString("es-PE")}. Conjunto Test: ${data.dataset.splits.test} imágenes. Estas métricas no son estadísticas de producción.`}
        status="accent"
        title={`Evaluación histórica · Dataset V${data.metadata.dataset_version}`}
      />
      <AiMetrics
        items={[
          { label: "mAP@50", value: percent(metric.map50) },
          { label: "mAP@50–95", value: percent(metric.map50_95) },
          { label: "Precisión", value: percent(metric.precision) },
          { label: "Recall", value: percent(metric.recall) },
          { label: "F1 reportado por Roboflow", value: percent(metric.f1_reported) },
          {
            label: "Latencia mediana en evaluación",
            value: metric.median_latency_ms == null ? "Sin dato" : `${metric.median_latency_ms} ms`,
          },
          { label: "Imágenes", value: data.dataset.images },
          { label: "Anotaciones", value: data.dataset.annotations },
        ]}
      />
      <p className="text-sm text-muted">
        El mAP no equivale a exactitud. El F1 reportado conserva el método de agregación de la
        evaluación original.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        <AiBars
          rows={Object.entries(data.dataset.splits).map(([key, value]) => ({
            label:
              (
                { train: "Entrenamiento", valid: "Validación", test: "Prueba" } as Record<
                  string,
                  string
                >
              )[key] ?? key,
            value,
          }))}
          title="Distribución del dataset"
        />
        <AiBars
          rows={Object.entries(data.dataset.annotations_by_class).map(([key, value]) => ({
            label: displayClass(key),
            value,
          }))}
          title="Anotaciones por clase"
        />
      </div>
      <section className="min-w-0 rounded-card border border-border bg-surface p-5">
        <h2 className="mb-3 font-semibold">Rendimiento por clase en Test</h2>
        <Table className={styles.dataTable}>
          <Table.ScrollContainer>
            <Table.Content
              aria-label="Rendimiento por clase en Test"
              className="min-w-[650px] text-sm"
            >
              <Table.Header>
                {["Clase", "Instancias", "mAP@50", "Precisión", "Recall", "F1"].map((label) => (
                  <Table.Column key={label} isRowHeader={label === "Clase"}>
                    {label}
                  </Table.Column>
                ))}
              </Table.Header>
              <Table.Body>
                {data.per_class_test.map((row) => (
                  <Table.Row key={row.class_name} id={row.class_name}>
                    <Table.Cell className="font-medium">{displayClass(row.class_name)}</Table.Cell>
                    <Table.Cell>{row.ground_truth_instances ?? "—"}</Table.Cell>
                    {[row.map50, row.precision, row.recall, row.f1].map((value, index) => (
                      <Table.Cell key={index}>{percent(value)}</Table.Cell>
                    ))}
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </section>
      <section className="min-w-0 space-y-3 rounded-card border border-border bg-surface p-5">
        <h2 className="font-semibold">Matriz de confusión · Test</h2>
        <p className="text-sm text-muted">
          Filas: clase real. Columnas: predicción. Umbral histórico:{" "}
          {(matrix.data.confidence_threshold * 100).toFixed(0)}%. Background representa omisiones o
          falsos positivos.
        </p>
        <Table className={styles.dataTable}>
          <Table.ScrollContainer>
            <Table.Content
              aria-label="Matriz de confusión de la evaluación V2. Filas: clase real. Columnas: predicción."
              className="text-xs"
            >
              <Table.Header>
                <Table.Column isRowHeader>Real / Predicción</Table.Column>
                {matrix.data.classes.map((name) => (
                  <Table.Column key={name}>{displayClass(name)}</Table.Column>
                ))}
              </Table.Header>
              <Table.Body>
                {matrix.data.matrix.map((row, i) => (
                  <Table.Row key={matrix.data.classes[i]} id={matrix.data.classes[i]}>
                    <Table.Cell className="font-medium">
                      {displayClass(matrix.data.classes[i])}
                    </Table.Cell>
                    {row.map((value, j) => (
                      <Table.Cell key={j} className="p-1">
                        <button
                          aria-label={`${matrix.data.classes[i]}, predicción ${matrix.data.classes[j]}, ${value}`}
                          className={`min-h-10 min-w-12 rounded-lg p-2 ${value ? "bg-accent/15 font-semibold" : "bg-default text-muted"}`}
                          type="button"
                          onClick={() =>
                            setSelected(
                              `${displayClass(matrix.data.classes[i])} → ${displayClass(matrix.data.classes[j])}: ${value}`,
                            )
                          }
                        >
                          {value}
                        </button>
                      </Table.Cell>
                    ))}
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
        <p aria-live="polite" className="text-sm">
          {selected || "Selecciona una celda para consultar su valor."}
        </p>
      </section>
      <ul className="space-y-2 text-sm text-muted">
        {data.warnings.map((warning) => (
          <li key={warning}>{warning}</li>
        ))}
      </ul>
    </section>
  );
}
