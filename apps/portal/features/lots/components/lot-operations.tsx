"use client";

import type { Lot } from "../schema";

import Link from "next/link";
import { InlineNotice, StatusBadge } from "@agrocloud/ui";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { canManageCompany } from "@/features/company/navigation";
import { ReceptionForm } from "@/features/receptions/components/reception-form";
import { SamplingForm } from "@/features/samplings/components/sampling-form";
import { Traceability } from "@/features/traceability/components/traceability";

export function LotOperations({
  lot,
  stage = "overview",
}: {
  lot: Lot;
  stage?: "overview" | "reception" | "sampling";
}) {
  const { data: actor } = useCurrentUser();
  const reception = lot.recepcion;
  const canReceive =
    lot.estado === "PENDIENTE_RECEPCION" &&
    !reception &&
    actor?.rol?.codigo === "RECEPCION" &&
    canManageCompany(actor, "recepciones.crear");

  return (
    <div className="space-y-5">
      {stage === "reception" ? (
        <section
          className="scroll-mt-24 space-y-3 rounded-card border border-border bg-surface p-5"
          id="lot-reception"
        >
          <h2 className="text-xl font-semibold">
            {reception ? "Recepción confirmada" : "Registrar recepción"}
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Confirma el ingreso físico, el documento de traslado y el peso recibido antes de iniciar
            el muestreo.
          </p>
          {reception ? (
            <dl className="grid gap-3 sm:grid-cols-2">
              {[
                ["Documento", reception.tipo_documento + " · " + reception.documento],
                ["Transportista", reception.transportista],
                ["Placa", reception.placa],
                ["Peso recibido", reception.peso_recibido_kg + " kg"],
                [
                  "Recibido el",
                  new Date(reception.recibido_en).toLocaleString("es-PE", {
                    timeZone: "America/Lima",
                  }),
                ],
                ["Observaciones", reception.observaciones],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="break-words">{value ?? "—"}</dd>
                </div>
              ))}
            </dl>
          ) : canReceive ? (
            <ReceptionForm lot={lot} />
          ) : (
            <InlineNotice
              description={
                lot.estado === "PENDIENTE_RECEPCION"
                  ? "Una cuenta de recepción autorizada debe confirmar el ingreso del lote para continuar."
                  : "El estado actual del lote no permite registrar una recepción."
              }
              status="warning"
              title="Recepción pendiente"
            />
          )}
          {reception && canManageCompany(actor, "muestreos.ver") ? (
            <div className="border-t border-border pt-5">
              <Link
                className="inline-flex min-h-11 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground"
                href={`/lots/${lot.id_lote}/sampling`}
              >
                Consultar muestreo
              </Link>
            </div>
          ) : null}
          {reception && !canManageCompany(actor, "muestreos.ver") ? (
            <p className="border-t border-border pt-4 text-sm leading-6 text-muted">
              Recepción confirmada. El equipo de inspección podrá registrar el muestreo y continuar
              con el lote.
            </p>
          ) : null}
        </section>
      ) : null}
      {stage === "sampling" ? (
        <section
          className="scroll-mt-24 space-y-2 rounded-card border border-border bg-surface p-5"
          id="lot-sampling"
        >
          <h2 className="text-xl font-semibold">
            {lot.muestreos?.length ? "Muestra registrada" : "Registrar muestreo"}
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            {lot.muestreos?.length
              ? "La muestra ya está registrada. Abre su detalle para iniciar o continuar la inspección de los frutos."
              : "Selecciona un procedimiento autorizado y registra una muestra para continuar con la inspección de sus frutos."}
          </p>
          {lot.muestreos?.length ? (
            <ul
              className={
                "grid min-w-0 gap-3 pt-3 " + (lot.muestreos.length > 1 ? "lg:grid-cols-2" : "")
              }
            >
              {lot.muestreos.map(({ id_muestreo, metodo, tamano_muestra, estado }) => (
                <li
                  key={id_muestreo}
                  className="min-w-0 space-y-3 rounded-xl border border-accent/20 bg-accent/5 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-semibold">Muestreo #{id_muestreo}</h3>
                    {estado ? (
                      <StatusBadge tone={estado === "COMPLETADO" ? "success" : "info"}>
                        {estado === "REGISTRADO"
                          ? "Registrado"
                          : estado === "EN_INSPECCION"
                            ? "En inspección"
                            : estado === "COMPLETADO"
                              ? "Completado"
                              : estado.replaceAll("_", " ").toLocaleLowerCase("es")}
                      </StatusBadge>
                    ) : null}
                  </div>
                  <p className="text-sm text-muted">
                    {[
                      metodo,
                      tamano_muestra
                        ? tamano_muestra + (tamano_muestra === 1 ? " fruto" : " frutos")
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {canManageCompany(actor, "muestreos.ver") ? (
                    <Link
                      className="inline-flex min-h-11 max-w-full items-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground"
                      href={"/samplings/" + id_muestreo}
                    >
                      Continuar al muestreo →
                    </Link>
                  ) : (
                    <p className="text-sm text-muted">
                      Tu cuenta no tiene permiso para abrir el detalle del muestreo.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : lot.estado === "RECIBIDO" &&
            reception &&
            actor?.rol?.codigo === "INSPECTOR" &&
            canManageCompany(actor, "muestreos.crear") ? (
            <SamplingForm lotId={lot.id_lote} product={lot.producto} productId={lot.producto_id} />
          ) : (
            <InlineNotice
              description={
                !reception
                  ? "El lote debe contar con una recepción confirmada antes de registrar la muestra."
                  : lot.estado !== "RECIBIDO"
                    ? "El estado actual del lote no permite registrar un muestreo."
                    : "Un inspector con permisos de muestreo debe registrar la muestra de este lote."
              }
              status="warning"
              title={reception ? "Sin muestreos registrados" : "Completa la recepción primero"}
            />
          )}
        </section>
      ) : null}
      {stage === "overview" && canManageCompany(actor, "trazabilidad.ver") ? (
        <Traceability id={lot.id_lote} />
      ) : null}
    </div>
  );
}
