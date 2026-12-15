"use client";
import { useState } from "react";
import { Button, Input, Label, TextField, FieldError, Table, Tooltip } from "@heroui/react";
import { FiClock, FiSearch, FiEye } from "react-icons/fi";
import { ErrorState, LoadingState, AgroPagination, StatusBadge } from "@agrocloud/ui";

import { useAi, useDebouncedModel } from "../hooks";
import { inferencePage, inferenceResult } from "../schema";

import styles from "./ai-dashboard.module.css";

import { CatalogSelect } from "@/features/company/agricultural/components/catalog-select";
export function InferenceHistory() {
  const [offset, setOffset] = useState(0);
  const [status, setStatus] = useState("");
  const [model, setModel] = useState("");
  const selectedModel = useDebouncedModel(model);
  const [selected, setSelected] = useState("");
  const page = useAi("inferences", inferencePage, {
    offset,
    limit: 30,
    days: 30,
    status: status || undefined,
    model_id: selectedModel || undefined,
  });

  return (
    <section className="min-w-0 space-y-4">
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
            <FiClock aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-semibold">Historial de inferencias</h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              Actividad global de los últimos 30 días. Filtra por estado o identificador de modelo.
            </p>
          </div>
        </div>
        <div className="grid items-end gap-3 sm:grid-cols-2">
          <CatalogSelect
            optional
            emptyLabel="Todos los estados"
            items={[
              { id: "completed", name: "Completadas" },
              { id: "failed", name: "Fallidas" },
              { id: "processing", name: "En procesamiento" },
            ]}
            label="Estado"
            value={status}
            onChange={(value) => {
              setStatus(value);
              setOffset(0);
            }}
          />
          <TextField
            value={model}
            variant="secondary"
            onChange={(value) => {
              setModel(value);
              setOffset(0);
            }}
          >
            <Label>Modelo exacto (opcional)</Label>
            <Input maxLength={200} placeholder="Identificador del modelo" variant="secondary" />
            <FieldError />
          </TextField>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-xs leading-5 text-muted">
            No incluye imágenes ni datos de empresas, lotes o inspecciones.
          </p>
          <Button
            size="sm"
            variant="secondary"
            onPress={() => {
              setModel("");
              setStatus("");
              setOffset(0);
              setSelected("");
            }}
          >
            Limpiar filtros
          </Button>
        </div>
      </div>
      {page.isPending ? (
        <LoadingState label="Cargando historial de inferencias" />
      ) : page.isError ? (
        <ErrorState
          error={page.error}
          retry={() => page.refetch()}
          size="compact"
          title="No se pudo cargar el historial de inferencias"
        />
      ) : (
        <div className="paginated-content">
          <Table className={styles.dataTable}>
            <Table.ScrollContainer>
              <Table.Content
                aria-label="Historial técnico de inferencias"
                className="w-full min-w-[800px] table-fixed text-sm"
              >
                <Table.Header>
                  {[
                    "Fecha",
                    "Modelo",
                    "Estado",
                    "Umbral",
                    "Detecciones",
                    "Duración",
                    "Detalle",
                  ].map((title, index) => (
                    <Table.Column
                      key={title}
                      isRowHeader={title === "Fecha"}
                      style={{ width: `${[18, 20, 18, 12, 11, 11, 10][index]}%` }}
                    >
                      {title}
                    </Table.Column>
                  ))}
                </Table.Header>
                <Table.Body
                  renderEmptyState={() => (
                    <div className="flex min-h-48 flex-col items-center justify-center gap-3 bg-surface p-6 text-center">
                      <span className="grid size-12 place-items-center rounded-2xl bg-accent/5 text-accent">
                        <FiSearch aria-hidden="true" className="size-5" />
                      </span>
                      <p className="font-semibold text-foreground">
                        No hay inferencias para estos filtros
                      </p>
                      <p className="max-w-sm text-sm text-muted">
                        Prueba con otro estado o elimina el modelo para consultar toda la actividad.
                      </p>
                    </div>
                  )}
                >
                  {page.data.items.map((run) => (
                    <Table.Row key={run.request_id} className="h-24" id={run.request_id}>
                      <Table.Cell>{new Date(run.created_at).toLocaleString("es-PE")}</Table.Cell>
                      <Table.Cell className="max-w-60 break-all">{run.model_id}</Table.Cell>
                      <Table.Cell>
                        <StatusBadge
                          className="whitespace-nowrap"
                          tone={
                            run.status === "completed"
                              ? "success"
                              : run.status === "failed"
                                ? "danger"
                                : "info"
                          }
                        >
                          {
                            {
                              completed: "Completada",
                              failed: "Fallida",
                              processing: "En procesamiento",
                            }[run.status]
                          }
                        </StatusBadge>
                        {run.error_type ? (
                          <p className="mt-1 break-words text-xs text-muted">{run.error_type}</p>
                        ) : null}
                      </Table.Cell>
                      <Table.Cell>
                        {run.threshold == null
                          ? "Sin registro histórico"
                          : `${run.threshold * 100}%`}
                      </Table.Cell>
                      <Table.Cell>{run.detection_count}</Table.Cell>
                      <Table.Cell>{run.total_ms == null ? "—" : run.total_ms + " ms"}</Table.Cell>
                      <Table.Cell>
                        {run.status === "completed" ? (
                          <Tooltip delay={300}>
                            <Tooltip.Trigger>
                              <Button
                                isIconOnly
                                aria-label="Consultar inferencia"
                                size="sm"
                                variant="tertiary"
                                onPress={() => setSelected(run.request_id)}
                              >
                                <FiEye aria-hidden="true" />
                              </Button>
                            </Tooltip.Trigger>
                            <Tooltip.Content>
                              <Tooltip.Arrow />
                              Consultar inferencia
                            </Tooltip.Content>
                          </Tooltip>
                        ) : (
                          "—"
                        )}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Content>
            </Table.ScrollContainer>
          </Table>
          <AgroPagination
            page={Math.floor(offset / 30) + 1}
            pageSize={30}
            total={page.data.total}
            onPageChange={(next) => setOffset((next - 1) * 30)}
          />
        </div>
      )}
      {selected ? <InferenceDetail key={selected} requestId={selected} /> : null}
    </section>
  );
}
function InferenceDetail({ requestId }: { requestId: string }) {
  const query = useAi(`inferences/${requestId}`, inferenceResult);

  if (query.isPending) return <LoadingState label="Cargando resultado" />;
  if (query.isError)
    return (
      <ErrorState
        error={query.error}
        retry={() => query.refetch()}
        size="compact"
        title="No se pudo consultar la inferencia"
      />
    );

  return (
    <section className="space-y-2 rounded-card border border-border bg-surface p-5">
      <h2 className="font-semibold">Resultado técnico seleccionado</h2>
      <p className="break-all text-xs text-muted">{query.data.request_id}</p>
      <p>{query.data.summary.conclusion}</p>
      {query.data.detections.map((item) => (
        <p key={item.id}>
          {item.class_name.replaceAll("_", " ")} · {(item.confidence * 100).toFixed(1)}% de
          confianza
        </p>
      ))}
      <p className="text-sm text-muted">
        La confianza no equivale a una probabilidad calibrada de infestación.
      </p>
    </section>
  );
}
