"use client";

import { FiEdit3, FiBriefcase, FiMapPin, FiShield } from "react-icons/fi";
import Link from "next/link";
import { LoadingState, ErrorState } from "@agrocloud/ui";

import { useProducerDetails } from "../hooks";

import { ProducerForm } from "./producer-form";

export function ProducerDetails({
  id,
  edit,
  canEdit,
}: {
  id: string;
  edit: boolean;
  canEdit: boolean;
}) {
  const query = useProducerDetails(id);

  if (query.isPending) return <LoadingState label="Cargando registro" />;
  if (query.isError) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  const producer = query.data.producer;

  if (edit) return <ProducerForm key={id} canRead producer={producer} />;

  const sections = [
    {
      title: "Identificación",
      icon: FiBriefcase,
      fields: [
        ["Razón social", producer.nombre_razon_social],
        ["RUC", producer.ruc],
      ],
    },
    {
      title: "Fundo y ubicación",
      icon: FiMapPin,
      fields: [
        ["Fundo", producer.fundo],
        ["Dirección o referencia", producer.ubicacion],
        ["Departamento", producer.departamento],
        ["Provincia", producer.provincia],
        ["Distrito", producer.distrito],
        ["Código UBIGEO", producer.ubigeo],
      ],
    },
    {
      title: "Consulta tributaria",
      icon: FiShield,
      fields: [
        [
          "Resultado de verificación",
          producer.sunat_verificacion?.resultado?.replaceAll("_", " ") ?? "Sin consulta registrada",
        ],
        ["Estado en SUNAT", producer.sunat_verificacion?.estado],
        ["Condición del domicilio", producer.sunat_verificacion?.condicion],
      ],
    },
  ];

  return (
    <div className="min-w-0 space-y-5">
      <div className="rounded-2xl border border-accent/15 bg-accent/5 p-5">
        <p className="text-xs font-medium text-accent">PRODUCTOR</p>
        <h2 className="mt-2 break-words text-xl font-semibold">{producer.nombre_razon_social}</h2>
        <p className="mt-2 text-sm text-muted">RUC {producer.ruc}</p>
      </div>
      {canEdit ? (
        <Link
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-accent hover:bg-default"
          href={"/producers/" + id + "/edit"}
        >
          <FiEdit3 aria-hidden="true" /> Editar productor
        </Link>
      ) : null}
      {sections.map(({ title, icon: Icon, fields }) => (
        <section
          key={title}
          className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5"
        >
          <h3 className="mb-4 flex items-center gap-2 font-semibold">
            <Icon aria-hidden="true" className="shrink-0 text-accent" />
            {title}
          </h3>
          <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
            {fields.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-1 break-words rounded-xl bg-default/50 px-3 py-2 text-sm [overflow-wrap:anywhere]">
                  {value || "No registrado"}
                </dd>
              </div>
            ))}
          </dl>
          {title === "Consulta tributaria" ? (
            <p className="mt-4 text-xs leading-5 text-muted">
              El resultado de verificación se muestra por separado del estado y la condición del
              contribuyente en SUNAT.
            </p>
          ) : null}
        </section>
      ))}
    </div>
  );
}
