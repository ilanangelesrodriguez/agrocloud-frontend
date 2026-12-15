"use client";

import type { AccessRequest } from "../schema";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@heroui/react";
import {
  FiBriefcase,
  FiEye,
  FiExternalLink,
  FiUser,
  FiShield,
  FiPackage,
  FiMail,
} from "react-icons/fi";
import { StatusBadge } from "@agrocloud/ui";

import { requestTone, requestLabel } from "../status";

import { DecisionForm } from "./decision-form";

import { CreationDrawer } from "@/components/creation-drawer";

export function RequestDetails({ request }: { request: AccessRequest }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const verification = request.sunat_verificacion;
  const fields = [
    [
      "Plan de interés",
      request.selected_offer_snapshot?.name || request.selected_offer_key || "Acceso gratuito",
    ],
    [
      "Condiciones de la selección",
      request.selected_offer_key
        ? "Preferencia informativa. El precio y la disponibilidad se confirman al contratar después de la activación."
        : "La vigencia gratuita empieza al activar al administrador.",
    ],
    ["Nombre comercial", request.nombre_comercial],
    ["Tipo de empresa", request.tipo_empresa],
    ["Representante", [request.nombre, request.apellido].filter(Boolean).join(" ")],
    ["Correo", request.correo],
    ["Teléfono", request.telefono],
    ["Uso previsto", request.uso],
    [
      "Verificación tributaria",
      verification
        ? [verification.resultado, verification.estado, verification.condicion]
            .filter(Boolean)
            .join(" · ")
        : "Sin resultado registrado",
    ],
    ["Motivo de la última decisión", request.motivo],
  ];

  return (
    <article
      className={`grid min-w-0 gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm transition-shadow hover:shadow-md sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5 ${request.estado === "PENDIENTE" || request.estado === "EN_REVISION" ? "border-l-[3px] border-l-accent/60" : ""}`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="shrink-0 rounded-xl border border-accent/10 bg-accent/5 p-2.5 text-accent sm:p-3">
          <FiBriefcase aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-sm font-semibold leading-6 sm:text-base">
            {request.razon_social}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-xs tabular-nums text-muted sm:text-sm">RUC {request.ruc}</span>
            <StatusBadge className="whitespace-nowrap" tone={requestTone(request.estado)}>
              {requestLabel(request.estado)}
            </StatusBadge>
          </div>
          <div className="mt-3 grid gap-2 text-xs text-muted lg:flex lg:flex-wrap lg:gap-x-5">
            {request.correo ? (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <FiMail aria-hidden="true" className="shrink-0" />
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                  {request.correo}
                </span>
              </span>
            ) : null}
            <span className="inline-flex min-w-0 items-start gap-1.5">
              <FiPackage aria-hidden="true" className="shrink-0" />
              {request.selected_offer_snapshot?.name ||
                request.selected_offer_key ||
                "Acceso gratuito"}
            </span>
          </div>
        </div>
      </div>
      <CreationDrawer
        busy={busy}
        closeLabel="Cerrar"
        description={request.razon_social}
        open={open}
        title="Solicitud empresarial"
        trigger={
          <Button
            className="min-h-11 w-full shrink-0 rounded-xl sm:w-auto sm:rounded-full"
            variant={
              request.estado === "PENDIENTE" || request.estado === "EN_REVISION"
                ? "primary"
                : "secondary"
            }
            onPress={() => setOpen(true)}
          >
            <FiEye aria-hidden="true" />{" "}
            {request.estado === "PENDIENTE" || request.estado === "EN_REVISION"
              ? "Revisar solicitud"
              : "Ver solicitud"}
          </Button>
        }
        onOpenChange={setOpen}
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/15 bg-accent/5 p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-accent">
              <FiBriefcase aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="text-xs text-muted">Registro empresarial</p>
              <p className="mt-1 text-base font-semibold tabular-nums">RUC {request.ruc}</p>
            </div>
          </div>
          <StatusBadge tone={requestTone(request.estado)}>
            {requestLabel(request.estado)}
          </StatusBadge>
        </div>
        <div className="space-y-5">
          {[
            {
              title: "Empresa y solicitud",
              icon: FiBriefcase,
              labels: ["Nombre comercial", "Tipo de empresa", "Uso previsto"],
            },
            {
              title: "Representante y contacto",
              icon: FiUser,
              labels: ["Representante", "Correo", "Teléfono"],
            },
            {
              title: "Plan de interés",
              icon: FiPackage,
              labels: ["Plan de interés", "Condiciones de la selección"],
            },
            {
              title: "Verificación y revisión",
              icon: FiShield,
              labels: ["Verificación tributaria", "Motivo de la última decisión"],
            },
          ].map(({ title, icon: Icon, labels }) => (
            <section key={title} className="rounded-2xl border border-border bg-surface p-5">
              <h3 className="mb-4 flex items-center gap-2 font-semibold">
                <Icon aria-hidden="true" className="size-4 text-accent" />
                {title}
              </h3>
              <dl className="grid gap-4 sm:grid-cols-2">
                {fields
                  .filter(([label]) => labels.includes(label!))
                  .map(([label, value]) =>
                    value ? (
                      <div
                        key={label}
                        className={`min-w-0 ${label === "Uso previsto" || label === "Motivo de la última decisión" || label === "Verificación tributaria" || label === "Condiciones de la selección" ? "sm:col-span-2" : ""}`}
                      >
                        <dt className="text-xs font-medium text-muted">{label}</dt>
                        <dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 [overflow-wrap:anywhere]">
                          {value}
                        </dd>
                      </div>
                    ) : null,
                  )}
              </dl>
            </section>
          ))}
        </div>
        {request.id_empresa ? (
          <Link
            className="mt-6 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-accent hover:bg-default"
            href={"/admin/companies/" + request.id_empresa}
          >
            <FiExternalLink aria-hidden="true" /> Ver empresa
          </Link>
        ) : null}
        {request.estado === "APROBADA" || request.estado === "RECHAZADA" ? null : (
          <DecisionForm id={request.id} onBusyChange={setBusy} />
        )}
      </CreationDrawer>
    </article>
  );
}
