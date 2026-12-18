"use client";

import type { FormEvent } from "react";
import type { z } from "zod";
import type { aiDetection, manualFinding } from "@/features/agricultural/inspection";

import { useEffect, useRef, useState } from "react";
import { FiCheckCircle, FiImage, FiInfo, FiTrash2 } from "react-icons/fi";
import {
  Tabs,
  Button,
  Checkbox,
  Label,
  ListBox,
  Select,
  toast,
  Form,
  FieldError,
} from "@heroui/react";
import {
  EmptyState,
  ErrorState,
  FormNotice,
  LoadingState,
  PagePagination,
  StatusBadge,
} from "@agrocloud/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { evidence, evidenceMaxBytes, evidenceTypes } from "../schema";
import {
  uploadEvidence,
  analyzeEvidence,
  requestAnalysisBatch,
  fetchAnalysisBatch,
  retryAnalysisBatch,
} from "../api";
import { useEvidenceFruits } from "../hooks";
import { detectionColor, detectionName, detectionConfidence } from "../detection-display";

import { EvidenceReview } from "./evidence-review";
import { EvidenceDropZone } from "./evidence-drop-zone";

import { invalidateOperationalQueries } from "@/features/agricultural/shared/invalidation";

export function InspectionEvidence({
  id,
  sampling,
  initialBatchId,
  aiSupported,
  product,
  photos,
  canUpload,
  canAnalyze,
  canReadFruits,
  canReview,
  findings,
}: {
  id: string;
  sampling: number;
  initialBatchId?: string | null;
  aiSupported: boolean;
  product?: string;
  photos: z.infer<typeof evidence>[];
  canUpload: boolean;
  canAnalyze: boolean;
  canReadFruits: boolean;
  canReview: boolean;
  findings: z.infer<typeof manualFinding>[];
}) {
  const cache = useQueryClient();
  const [photoFilter, setPhotoFilter] = useState("all");

  useEffect(() => {
    if (window.location.hash === "#pending") setPhotoFilter("pending");
  }, []);
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);
  const [requestedBatchId, setBatchId] = useState<string | null>(null);
  const batchId = requestedBatchId ?? initialBatchId ?? null;
  const operation = useRef<{ signature: string; key: string } | null>(null);
  const batch = useQuery({
    queryKey: ["agricultural", "analysis-batch", id, batchId],
    enabled: !!batchId,
    queryFn: ({ signal }) => fetchAnalysisBatch(id, batchId!, signal),
    refetchInterval: ({ state }) => (state.data?.status === "PROCESSING" ? 5000 : false),
    retry: false,
  });
  const collective = useMutation({
    mutationFn: async (ids: number[]) => {
      const signature = [...ids].sort((a, b) => a - b).join(",");

      if (operation.current?.signature !== signature)
        operation.current = { signature, key: crypto.randomUUID() };

      return requestAnalysisBatch(id, ids, operation.current.key);
    },
    onSuccess: async (result) => {
      operation.current = null;
      setBatchId(result.batchId);
      cache.setQueryData(["agricultural", "analysis-batch", id, result.batchId], result);
      toast.success("Solicitud registrada. Esperando que el worker procese las fotografías.");
      await invalidateOperationalQueries(cache, { subscription: true });
    },
    retry: false,
  });
  const retryBatch = useMutation({
    mutationFn: () => retryAnalysisBatch(id, batchId!),
    onSuccess: async (result) => {
      cache.setQueryData(["agricultural", "analysis-batch", id, batchId], result);
      await invalidateOperationalQueries(cache, { subscription: true });
    },
    retry: false,
  });
  const analyze = useMutation({
    mutationFn: analyzeEvidence,
    onSuccess: () => {
      toast.success(
        "Solicitud registrada. El resultado estará disponible cuando termine el análisis.",
      );

      return invalidateOperationalQueries(cache, { subscription: true });
    },
    retry: false,
  });

  function pendingDecisions(photo: z.infer<typeof evidence>) {
    return (photo.resultado_ia?.detections ?? []).filter(
      (detection, index) =>
        !(photo.validaciones ?? []).some(
          (validation) =>
            validation.indice_deteccion === index &&
            (!validation.detection_id || validation.detection_id === detection.id),
        ),
    ).length;
  }
  const shownPhotos = photos.filter((photo) =>
    photoFilter === "discarded"
      ? photo.pertinencia === "INVALIDA"
      : photoFilter === "pending"
        ? photo.pertinencia !== "INVALIDA" &&
          (!photo.reviewed_at ||
            photo.pertinencia !== "VALIDA" ||
            ["EN_COLA", "PROCESANDO"].includes(photo.estado_ia ?? "") ||
            pendingDecisions(photo) > 0)
        : true,
  );
  const current =
    shownPhotos.find((photo) => photo.id_evidencia === selectedPhoto) ?? shownPhotos[0];

  const eligible = photos.filter(
    (photo) =>
      photo.pertinencia !== "INVALIDA" &&
      !["EN_COLA", "PROCESANDO", "COMPLETADO"].includes(photo.estado_ia ?? ""),
  );
  const failed = eligible.filter((photo) => photo.estado_ia === "ERROR");
  const completed = photos.filter((photo) => photo.estado_ia === "COMPLETADO").length;
  const active = photos.filter((photo) =>
    ["EN_COLA", "PROCESANDO"].includes(photo.estado_ia ?? ""),
  ).length;
  const relevantPhotos = photos.filter((photo) => photo.pertinencia !== "INVALIDA");
  const savedReviews = relevantPhotos.filter((photo) => Boolean(photo.reviewed_at)).length;

  return (
    <section className="min-w-0 space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Fotografías por fruto</h2>
        <p className="mt-1 text-sm text-muted">
          Asocia cada imagen a su fruto y revisa el estado de su análisis.
        </p>
      </div>
      {!aiSupported ? (
        <div
          className="flex min-w-0 items-start gap-3 rounded-2xl border border-warning/25 bg-warning/5 p-4 sm:p-5"
          role="status"
        >
          <FiInfo aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">
              Revisión manual{product ? ` · ${product}` : ""}
            </h3>
            <p className="mt-1 text-sm leading-6 text-muted">
              No hay un modelo IA compatible habilitado para {product || "el producto de este lote"}
              . Puedes subir fotografías, registrar los hallazgos y guardar una revisión manual
              justificada.
            </p>
            <p className="mt-2 text-xs leading-5 text-muted">
              No es un error de la fotografía. El análisis automático requiere un modelo compatible
              con el producto.
            </p>
          </div>
        </div>
      ) : null}
      <div className="grid min-w-0 items-start gap-5 2xl:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
        <div className="min-w-0 space-y-5 rounded-2xl border border-border bg-surface p-4 shadow-sm shadow-black/5 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold">1. Añadir fotografías</h3>
              <p className="mt-1 text-xs leading-5 text-muted">
                Organiza las imágenes por fruto antes de guardarlas.
              </p>
            </div>
            <span className="rounded-full border border-accent/20 bg-accent/5 px-3 py-1 text-xs font-medium text-accent">
              Evidencias
            </span>
          </div>
          {canUpload && canReadFruits ? (
            <MultipleEvidenceUpload
              key={id}
              analysisPending={collective.isPending}
              canAnalyze={canAnalyze}
              id={id}
              sampling={sampling}
              onAnalyze={(ids) => collective.mutateAsync(ids).then(() => undefined)}
              onUploaded={(photoId) => setSelectedPhoto(photoId)}
            />
          ) : canUpload ? (
            <p>Para seleccionar un fruto necesitas acceso al muestreo.</p>
          ) : (
            <p className="text-sm leading-relaxed text-muted">
              Esta inspección está disponible para consulta. La captura requiere una inspección en
              curso y permisos del inspector asignado.
            </p>
          )}
        </div>
        <div className="min-w-0 space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold">2. Revisar evidencias</h3>
            <span className="text-xs tabular-nums text-muted">
              {photos.length} {photos.length === 1 ? "fotografía" : "fotografías"}
            </span>
          </div>
          <div aria-live="polite" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-default/50 p-3">
                <p className="text-xs text-muted">Fotografías no descartadas</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{relevantPhotos.length}</p>
              </div>
              <div className="rounded-xl bg-accent/5 p-3">
                <p className="text-xs text-muted">Revisiones guardadas</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {savedReviews}{" "}
                  <span className="text-sm font-normal text-muted">/ {relevantPhotos.length}</span>
                </p>
              </div>
            </div>
            {aiSupported ? (
              <p className="text-xs leading-5 text-muted">
                {completed} de {photos.length} fotografías analizadas · {active} pendientes o en
                proceso · {failed.length} fallidas
              </p>
            ) : null}
            {aiSupported && photos.length > 0 ? (
              <progress
                aria-label="Fotografías analizadas"
                className="h-2 w-full accent-accent"
                max={photos.length}
                value={completed}
              />
            ) : null}
            {canAnalyze && eligible.length > 0 ? (
              <Button
                isDisabled={
                  collective.isPending ||
                  analyze.isPending ||
                  retryBatch.isPending ||
                  eligible.length > 100
                }
                onPress={() => collective.mutate(eligible.map((photo) => photo.id_evidencia))}
              >
                Solicitar análisis de {eligible.length} fotografías
              </Button>
            ) : null}
            {canAnalyze && failed.length > 0 ? (
              <Button
                isDisabled={collective.isPending || retryBatch.isPending || failed.length > 100}
                variant="secondary"
                onPress={() => collective.mutate(failed.map((photo) => photo.id_evidencia))}
              >
                Reintentar únicamente {failed.length} fallidas
              </Button>
            ) : null}
            {eligible.length > 100 ? (
              <p>Selecciona hasta 100 fotografías por carga para analizarlas juntas.</p>
            ) : null}
            {batch.data ? (
              <div className="rounded-xl border border-border p-3 text-sm">
                <p>
                  Último conjunto: {batch.data.completed} de {batch.data.total} completadas ·{" "}
                  {batch.data.processing} analizando · {batch.data.pending} esperando ·{" "}
                  {batch.data.failed} fallidas · {batch.data.cancelled} canceladas
                </p>
                {batch.data.stalled ? (
                  <p role="status">
                    El procesamiento lleva más de cinco minutos sin avanzar. Revisa el servicio;
                    puedes cancelar las solicitudes en espera y continuar con revisión manual
                    justificada.
                  </p>
                ) : null}
                {batch.data.items
                  .filter((item) => item.stage === "RETRYING")
                  .map((item) => (
                    <p key={item.evidenceId}>
                      Evidencia #{item.evidenceId}: nuevo intento programado ({item.attempts}/3).{" "}
                      {item.errorCode}
                    </p>
                  ))}
                {canAnalyze && batch.data.failed > 0 ? (
                  <Button
                    isDisabled={retryBatch.isPending || collective.isPending}
                    variant="secondary"
                    onPress={() => retryBatch.mutate()}
                  >
                    Reintentar fallidas de este conjunto
                  </Button>
                ) : null}
              </div>
            ) : null}
            {collective.error || retryBatch.error || batch.error ? (
              <FormNotice
                message={(collective.error ?? retryBatch.error ?? batch.error)?.message}
              />
            ) : null}
          </div>
          <Tabs
            selectedKey={photoFilter}
            variant="secondary"
            onSelectionChange={(key) => setPhotoFilter(String(key))}
          >
            <Tabs.ListContainer className="max-w-full">
              <Tabs.List aria-label="Filtrar evidencias">
                {[
                  ["all", "Todas"],
                  ["pending", "Por revisar"],
                  ["discarded", "Descartadas"],
                ].map(([key, label]) => (
                  <Tabs.Tab key={key} id={key}>
                    {label}
                    <Tabs.Indicator />
                  </Tabs.Tab>
                ))}
              </Tabs.List>
            </Tabs.ListContainer>
          </Tabs>
          <details className="rounded-xl bg-default/40 p-3 text-xs leading-5 text-muted">
            <summary className="cursor-pointer font-medium">¿Qué incluye «Por revisar»?</summary>
            <p className="mt-2">
              «Por revisar» muestra revisiones sin guardar, pertinencia pendiente, análisis en curso
              o detecciones sin decisión. La vigencia final de revisiones guardadas se comprueba en
              Validación.
            </p>
          </details>
          {shownPhotos.length ? (
            <ul className="space-y-2">
              {shownPhotos.map((photo) => (
                <li
                  key={photo.id_evidencia}
                  className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${current?.id_evidencia === photo.id_evidencia ? "border-accent bg-accent/5" : "border-border"}`}
                >
                  <Button
                    aria-pressed={current?.id_evidencia === photo.id_evidencia}
                    type="button"
                    variant="secondary"
                    onPress={() => setSelectedPhoto(photo.id_evidencia)}
                  >
                    Ver evidencia #{photo.id_evidencia}
                  </Button>
                  <span className="text-sm">Fruto #{photo.id_fruto}</span>
                  <StatusBadge
                    tone={
                      photo.estado_ia === "COMPLETADO"
                        ? "success"
                        : ["EN_COLA", "PROCESANDO"].includes(photo.estado_ia ?? "")
                          ? "info"
                          : "neutral"
                    }
                  >
                    {!aiSupported &&
                    !["COMPLETADO", "EN_COLA", "PROCESANDO"].includes(photo.estado_ia ?? "")
                      ? "Revisión manual"
                      : (photo.estado_ia?.replaceAll("_", " ") ?? "Sin análisis")}
                  </StatusBadge>
                  <span className="text-xs text-muted">
                    {photo.pertinencia === "INVALIDA"
                      ? "Descartada · Conservada en historial"
                      : (aiSupported
                          ? pendingDecisions(photo) + " detecciones sin decisión · "
                          : "") +
                        (photo.reviewed_at ? "Revisión guardada" : "Pendiente de revisión")}
                  </span>
                  {photo.error_ia ? (
                    <p className="w-full text-sm" role="status">
                      {photo.error_ia}
                    </p>
                  ) : null}
                  {canAnalyze &&
                  photo.pertinencia !== "INVALIDA" &&
                  !["EN_COLA", "PROCESANDO", "COMPLETADO"].includes(photo.estado_ia ?? "") ? (
                    <Button
                      isDisabled={analyze.isPending || collective.isPending || retryBatch.isPending}
                      type="button"
                      variant="secondary"
                      onPress={() => analyze.mutate(photo.id_evidencia)}
                    >
                      Solicitar análisis IA
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              description={
                photos.length
                  ? "Selecciona Todas para consultar el historial completo de fotografías."
                  : "Las evidencias capturadas aparecerán en esta sección."
              }
              title={
                photos.length ? "No hay evidencias para este filtro" : "Sin evidencias registradas"
              }
            />
          )}
          {analyze.error ? <FormNotice message={analyze.error.message} /> : null}
          {current ? (
            <>
              <EvidencePreview
                key={current.id_evidencia}
                detections={current.resultado_ia?.detections ?? []}
                fruit={current.id_fruto}
                id={current.id_evidencia}
              />
              <EvidenceReview
                key={"review-" + current.id_evidencia}
                canAnalyze={canAnalyze}
                canReview={canReview}
                findings={findings}
                inspectionId={id}
                photo={current}
              />
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}

type PreparedPhoto = {
  key: string;
  file: File;
  fruit: string;
  status: "ready" | "uploading" | "uploaded" | "error";
  evidenceId?: number;
  error?: string;
};

function MultipleEvidenceUpload({
  id,
  sampling,
  canAnalyze,
  analysisPending,
  onAnalyze,
  onUploaded,
}: {
  id: string;
  sampling: number;
  canAnalyze: boolean;
  analysisPending: boolean;
  onAnalyze: (ids: number[]) => Promise<void>;
  onUploaded: (id: number) => void;
}) {
  const cache = useQueryClient();
  const [page, setPage] = useState(1);
  const fruits = useEvidenceFruits(sampling, page, true);
  const [options, setOptions] = useState<{ id: number; numero: number; codigo?: string | null }[]>(
    [],
  );
  const [rows, setRows] = useState<PreparedPhoto[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [defaultFruit, setDefaultFruit] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [suggestByName, setSuggestByName] = useState(false);
  const [automatic, setAutomatic] = useState(true);
  const [error, setError] = useState("");
  const busy = useRef(false);

  useEffect(() => {
    if (fruits.data)
      setOptions((previous) => {
        const merged = new Map(previous.map((item) => [item.id, item]));

        fruits.data.data.forEach((item) => merged.set(item.id, item));

        return [...merged.values()];
      });
  }, [fruits.data]);

  function prepare(files: File[]) {
    if (busy.current || analysisPending) return;
    const known = new Set(
      rows.map((row) => [row.file.name, row.file.size, row.file.lastModified].join(":")),
    );
    let skipped = 0;
    const accepted = files.filter((file) => {
      const signature = [file.name, file.size, file.lastModified].join(":");

      if (
        !evidenceTypes.includes(file.type) ||
        !file.size ||
        file.size > evidenceMaxBytes ||
        known.has(signature)
      ) {
        skipped += 1;

        return false;
      }
      known.add(signature);

      return true;
    });
    const available = Math.max(0, 100 - rows.length);
    const additions = accepted.slice(0, available);

    skipped += accepted.length - additions.length;
    if (!additions.length) {
      setError("No se agregaron fotos: revisa duplicados, formato, tamaño (3 MB) y límite de 100.");

      return;
    }
    setRows((previous) => [
      ...previous,
      ...additions.map((file): PreparedPhoto => {
        const stem = file.name.replace(/\.[^.]+$/, "").toLocaleLowerCase();
        const matched = suggestByName
          ? options.find(
              (item) =>
                item.codigo?.toLocaleLowerCase() === stem ||
                new RegExp("^fruto[_ -]?0*" + item.numero + "(?:[_ -].*)?$").test(stem),
            )
          : undefined;

        return {
          key: crypto.randomUUID(),
          file,
          fruit: String(matched?.id ?? defaultFruit),
          status: "ready",
        };
      }),
    ]);
    setConfirmed(false);
    setError(
      skipped
        ? skipped +
            " archivos omitidos por duplicado, formato, tamaño o límite. Las fotos válidas se agregaron."
        : "",
    );
  }

  const upload = useMutation({
    mutationFn: async () => {
      if (busy.current) return;
      busy.current = true;
      setError("");
      const snapshot = rows.filter((row) => !row.evidenceId);
      const uploaded: number[] = [];
      let cursor = 0;

      try {
        await Promise.all(
          Array.from({ length: Math.min(2, snapshot.length) }, async () => {
            for (;;) {
              const row = snapshot[cursor++];

              if (!row) break;
              setRows((current) =>
                current.map((item) =>
                  item.key === row.key ? { ...item, status: "uploading", error: undefined } : item,
                ),
              );
              try {
                const body = new FormData();

                body.set("id_fruto", row.fruit);
                body.set("foto", row.file);
                const result = await uploadEvidence(id, body);

                uploaded.push(result.data.id_evidencia);
                setSelected((current) => current.filter((key) => key !== row.key));
                onUploaded(result.data.id_evidencia);
                setRows((current) =>
                  current.map((item) =>
                    item.key === row.key
                      ? { ...item, status: "uploaded", evidenceId: result.data.id_evidencia }
                      : item,
                  ),
                );
              } catch (cause) {
                setRows((current) =>
                  current.map((item) =>
                    item.key === row.key
                      ? {
                          ...item,
                          status: "error",
                          error:
                            cause instanceof Error
                              ? cause.message
                              : "No se pudo subir la fotografía.",
                        }
                      : item,
                  ),
                );
              }
            }
          }),
        );
        if (uploaded.length) {
          toast.success(uploaded.length + " fotografías registradas");
          await invalidateOperationalQueries(cache);
          if (canAnalyze && automatic) await onAnalyze(uploaded);
        }
      } finally {
        busy.current = false;
      }
    },
    retry: false,
  });
  const pending = rows.filter((row) => !row.evidenceId);
  const disabled = upload.isPending || analysisPending;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || busy.current || !pending.length) return;
    if (!confirmed || pending.some((row) => !row.fruit)) {
      setError("Asocia cada fotografía y confirma los frutos antes de guardar.");

      return;
    }
    upload.mutate();
  }

  return (
    <Form className="grid gap-4" validationBehavior="native" onSubmit={submit}>
      <div className="min-w-0 space-y-3 rounded-xl border border-border p-4">
        <Select
          isDisabled={disabled}
          placeholder="Selecciona un fruto"
          value={defaultFruit || null}
          variant="secondary"
          onChange={(value) => setDefaultFruit(String(value ?? ""))}
        >
          <Label>Fruto para las nuevas fotografías</Label>
          <Select.Trigger className="h-11 w-full min-w-0">
            <Select.Value className="min-w-0 flex-1 truncate text-left" />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox aria-label="Fruto para la carga">
              {options.map((item) => (
                <ListBox.Item
                  key={item.id}
                  id={String(item.id)}
                  textValue={item.codigo ?? "Fruto " + item.numero}
                >
                  {item.codigo ?? "Fruto " + item.numero}
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
        <p className="text-xs text-muted">
          Las fotos nuevas usarán este fruto. Puedes cambiar cada asociación antes de guardar.
        </p>
        <Checkbox isDisabled={disabled} isSelected={suggestByName} onChange={setSuggestByName}>
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Label>Sugerir por nombre de archivo (código exacto o fruto_001)</Label>
          </Checkbox.Content>
        </Checkbox>
      </div>
      <EvidenceDropZone
        disabled={disabled}
        maxFiles={100}
        selectedCount={rows.length}
        onFiles={prepare}
      />
      {fruits.isPending ? <LoadingState label="Cargando frutos" /> : null}
      {fruits.isError ? (
        <ErrorState
          error={fruits.error}
          retry={() => fruits.refetch()}
          title="No se pudieron cargar los frutos"
        />
      ) : null}
      {fruits.data ? (
        <PagePagination last={fruits.data.meta.last_page} page={page} onChange={setPage} />
      ) : null}
      <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-secondary/50 p-3 text-xs leading-5 text-muted">
        <FiInfo aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
        <p>
          Si activas las sugerencias, se buscan coincidencias entre los frutos cargados.{" "}
          <strong className="text-foreground">Confirma cada fruto</strong> antes de guardar. Puedes
          vincular varias fotografías a un fruto y cargar más desde otras páginas.
        </p>
      </div>
      {rows.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-foreground">
            Fotografías preparadas{" "}
            <span className="font-normal text-muted">({rows.length}/100)</span>
          </p>
          <span className="text-xs tabular-nums text-muted">
            {rows.filter((row) => row.evidenceId).length} guardadas
          </span>
        </div>
      ) : null}
      {rows.length ? (
        <div className="flex flex-wrap gap-2">
          <Button
            isDisabled={disabled || !pending.length}
            type="button"
            variant="secondary"
            onPress={() => setSelected(pending.map((row) => row.key))}
          >
            Seleccionar pendientes
          </Button>
          <Button
            isDisabled={disabled || !selected.length || !defaultFruit}
            type="button"
            variant="secondary"
            onPress={() => {
              setRows((current) =>
                current.map((row) =>
                  selected.includes(row.key) && !row.evidenceId
                    ? { ...row, fruit: defaultFruit }
                    : row,
                ),
              );
              setConfirmed(false);
            }}
          >
            Asignar fruto elegido ({selected.length})
          </Button>
          <Button
            isDisabled={disabled || !selected.length}
            type="button"
            variant="secondary"
            onPress={() => setSelected([])}
          >
            Quitar selección
          </Button>
          <Button
            isDisabled={disabled}
            type="button"
            variant="secondary"
            onPress={() => {
              setRows([]);
              setSelected([]);
              setConfirmed(false);
            }}
          >
            Limpiar lista
          </Button>
        </div>
      ) : null}
      <ul className="max-h-[36rem] min-w-0 space-y-3 overflow-y-auto pr-1">
        {rows.map((row) => (
          <li
            key={row.key}
            className="space-y-3 rounded-2xl border border-border bg-surface p-3 transition-colors duration-200 hover:border-accent/25"
          >
            {!row.evidenceId ? (
              <Checkbox
                isDisabled={disabled}
                isSelected={selected.includes(row.key)}
                onChange={(checked) =>
                  setSelected((current) =>
                    checked ? [...current, row.key] : current.filter((key) => key !== row.key),
                  )
                }
              >
                <Checkbox.Content>
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                  <Label className="break-all">Seleccionar {row.file.name}</Label>
                </Checkbox.Content>
              </Checkbox>
            ) : null}
            <div className="flex min-w-0 items-center gap-3">
              <div className="size-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-secondary">
                <PreparedPreview file={row.file} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground" title={row.file.name}>
                  {row.file.name}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                  <FiImage aria-hidden="true" />
                  {(row.file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
                <p className="mt-1 text-xs text-muted">
                  {row.status === "uploaded"
                    ? "Guardada como evidencia #" + row.evidenceId
                    : row.status === "uploading"
                      ? "Subiendo fotografía…"
                      : row.status === "error"
                        ? row.error
                        : "Lista para asociar"}
                </p>
              </div>
            </div>
            <Select
              isDisabled={disabled || !!row.evidenceId}
              placeholder="Selecciona un fruto"
              value={row.fruit || null}
              variant="secondary"
              onChange={(value) => {
                setConfirmed(false);
                setRows((current) =>
                  current.map((item) =>
                    item.key === row.key ? { ...item, fruit: String(value ?? "") } : item,
                  ),
                );
              }}
            >
              <Label>Fruto asociado a {row.file.name}</Label>
              <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
                <Select.Value className="min-w-0 flex-1 truncate text-left" />
                <Select.Indicator className="shrink-0" />
              </Select.Trigger>
              <Select.Popover>
                <ListBox aria-label="Frutos de la muestra">
                  {options.map((item) => (
                    <ListBox.Item
                      key={item.id}
                      id={String(item.id)}
                      textValue={item.codigo ?? "Fruto " + item.numero}
                    >
                      {item.codigo ?? "Fruto " + item.numero}
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
              <FieldError />
            </Select>
            <div aria-live="polite" className="flex items-center gap-2 text-xs text-muted">
              {row.status === "uploaded" ? (
                <FiCheckCircle aria-hidden="true" className="size-4 text-accent" />
              ) : null}
              <span>
                {row.status === "uploaded"
                  ? "Fotografía registrada correctamente"
                  : row.status === "uploading"
                    ? "Guardando en el sistema…"
                    : row.status === "error"
                      ? "No se pudo guardar; puedes reintentar."
                      : "Pendiente de confirmación"}
              </span>
            </div>
            <Button
              isDisabled={disabled}
              type="button"
              variant="secondary"
              onPress={() => {
                setRows((current) => current.filter((item) => item.key !== row.key));
                setSelected((current) => current.filter((key) => key !== row.key));
                setConfirmed(false);
              }}
            >
              <FiTrash2 aria-hidden="true" className="size-4" />
              {row.evidenceId ? "Quitar de esta lista" : "Quitar fotografía"}
            </Button>
          </li>
        ))}
      </ul>
      {rows.length ? (
        <div aria-live="polite" className="space-y-2 rounded-xl border border-border p-3">
          <p className="text-sm font-medium">
            {Math.round((rows.filter((row) => row.evidenceId).length / rows.length) * 100)}%
            guardado
          </p>
          <progress
            aria-label="Fotografías guardadas"
            className="h-2 w-full accent-accent"
            max={rows.length}
            value={rows.filter((row) => row.evidenceId).length}
          />
          <p className="text-xs text-muted">
            {rows.filter((row) => row.evidenceId).length} guardadas ·{" "}
            {rows.filter((row) => row.status === "uploading").length} subiendo ·{" "}
            {rows.filter((row) => row.status === "ready").length} pendientes ·{" "}
            {rows.filter((row) => row.status === "error").length} fallidas
          </p>
          <p className="text-xs text-muted">
            Al volver a guardar solo se envían las fotos pendientes o fallidas. Limpiar la lista no
            elimina las evidencias registradas.
          </p>
        </div>
      ) : null}
      {pending.length ? (
        <Checkbox isDisabled={disabled} isSelected={confirmed} onChange={setConfirmed}>
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Label>He revisado y confirmo la asociación de cada fotografía con su fruto</Label>
          </Checkbox.Content>
        </Checkbox>
      ) : null}
      {canAnalyze ? (
        <Checkbox isDisabled={disabled} isSelected={automatic} onChange={setAutomatic}>
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Label>Solicitar IA después de subir (consume la cuota de análisis)</Label>
          </Checkbox.Content>
        </Checkbox>
      ) : null}
      <Button
        isDisabled={disabled || !pending.length || !confirmed || pending.some((row) => !row.fruit)}
        type="submit"
        variant="primary"
      >
        {upload.isPending
          ? "Guardando fotografías…"
          : "Guardar " +
            pending.length +
            (canAnalyze && automatic ? " y solicitar análisis" : " fotografías")}
      </Button>
      {error || upload.error ? <FormNotice message={error || upload.error?.message} /> : null}
    </Form>
  );
}

function PreparedPreview({ file }: { file: File }) {
  const [url, setUrl] = useState<string>();

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);

    setUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return url ? (
    <img alt={"Vista previa de " + file.name} className="h-full w-full object-cover" src={url} />
  ) : null;
}

function EvidencePreview({
  id,
  fruit,
  detections,
}: {
  id: number;
  fruit: number;
  detections: z.infer<typeof aiDetection>[];
}) {
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>();
  const [showRegions, setShowRegions] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  if (failed)
    return (
      <ErrorState
        error="La imagen no está disponible o tu sesión no permite consultarla."
        retry={() => {
          setLoading(true);
          setFailed(false);
        }}
        title="No se pudo cargar la fotografía"
      />
    );

  return (
    <figure className="space-y-3">
      {detections.length ? (
        <div className="flex flex-wrap gap-4">
          <Checkbox isSelected={showRegions} onChange={setShowRegions}>
            <Checkbox.Content>
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Label>Mostrar regiones detectadas por IA</Label>
            </Checkbox.Content>
          </Checkbox>
          <Checkbox isDisabled={!showRegions} isSelected={showLabels} onChange={setShowLabels}>
            <Checkbox.Content>
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Label>Mostrar nombre y confianza IA</Label>
            </Checkbox.Content>
          </Checkbox>
        </div>
      ) : null}
      <div className="relative flex min-h-96 items-center justify-center overflow-hidden rounded-xl bg-surface-secondary">
        {loading ? (
          <div className="absolute inset-0">
            <LoadingState
              className="h-full border-0 bg-transparent"
              label="Cargando fotografía"
              variant="spinner"
            />
          </div>
        ) : null}
        {/* La ruta del mismo origen autoriza la imagen con la cookie de sesión. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt={`Evidencia #${id} del fruto ${fruit}`}
          className="max-h-[36rem] w-full object-contain"
          src={`/api/agricultural/evidences/${id}/image`}
          onError={() => {
            setLoading(false);
            setFailed(true);
          }}
          onLoad={(event) => {
            setLoading(false);
            setDimensions({
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            });
          }}
        />
        {showRegions && dimensions && !loading ? (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid meet"
            viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
          >
            {detections.slice(0, 100).map((detection, index) => {
              const color = detectionColor(detection.class_name);
              const font = dimensions.width / 52;
              const padding = font * 0.45;
              const name = detectionName(detection.class_name);
              const shortName = name.length > 40 ? name.slice(0, 39) + "…" : name;
              const title = showLabels ? `${index + 1}. ${shortName}` : String(index + 1);
              const confidence = `Confianza IA: ${detectionConfidence(detection.confidence)}`;
              const labelWidth = Math.min(
                dimensions.width,
                Math.max(title.length, showLabels ? confidence.length : 0) * font * 0.66 +
                  padding * 2,
              );
              const labelHeight = font * (showLabels ? 3 : 1.8);
              const labelX = Math.max(0, Math.min(detection.box.x1, dimensions.width - labelWidth));
              const labelY = Math.max(
                0,
                Math.min(detection.box.y1 - labelHeight, dimensions.height - labelHeight),
              );

              return (
                <g key={detection.id}>
                  <title>{`${index + 1}. ${name}. Confianza IA: ${detectionConfidence(detection.confidence)}`}</title>
                  <rect
                    fill={color}
                    fillOpacity={0.05}
                    height={Math.max(0, detection.box.y2 - detection.box.y1)}
                    stroke={color}
                    strokeWidth={dimensions.width / 300}
                    style={{ filter: "drop-shadow(0 0 1px white)" }}
                    width={Math.max(0, detection.box.x2 - detection.box.x1)}
                    x={detection.box.x1}
                    y={detection.box.y1}
                  />
                  <rect
                    fill={color}
                    height={labelHeight}
                    rx={font * 0.25}
                    width={labelWidth}
                    x={labelX}
                    y={labelY}
                  />
                  <text
                    fill="white"
                    fontFamily="system-ui, sans-serif"
                    fontSize={font}
                    fontWeight="600"
                    x={labelX + padding}
                    y={labelY + font * 1.15}
                  >
                    {title}
                  </text>
                  {showLabels ? (
                    <text
                      fill="white"
                      fontFamily="system-ui, sans-serif"
                      fontSize={font * 0.9}
                      x={labelX + padding}
                      y={labelY + font * 2.35}
                    >
                      {confidence}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
        ) : null}
      </div>
      {showRegions && detections.length ? (
        <ul aria-label="Colores de las clases detectadas" className="flex min-w-0 flex-wrap gap-2">
          {Array.from(new Set(detections.slice(0, 100).map((item) => item.class_name))).map(
            (name) => (
              <li
                key={name}
                className="flex min-w-0 items-center gap-2 rounded-lg border border-border px-2 py-1 text-xs"
              >
                <span
                  aria-hidden="true"
                  className="size-3 shrink-0 rounded-sm"
                  style={{ backgroundColor: detectionColor(name) }}
                />
                <span className="break-words [overflow-wrap:anywhere]">{detectionName(name)}</span>
              </li>
            ),
          )}
        </ul>
      ) : null}
      <figcaption className="text-sm text-muted">
        Evidencia #{id} · Fruto #{fruit}
        {detections.length > 100
          ? " · Se muestran las primeras 100 regiones; todas las detecciones están disponibles en el listado de revisión."
          : detections.length
            ? " · El número identifica la detección en el listado. El color distingue la clase, no su gravedad ni su aprobación. El porcentaje expresa confianza de la IA."
            : ""}
      </figcaption>
    </figure>
  );
}
