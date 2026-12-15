"use client";

import type { UserPolicy } from "../policy";

import { useState } from "react";
import { Button } from "@heroui/react";
import { FiEdit3, FiLock } from "react-icons/fi";
import { LoadingState, ErrorState, InlineNotice } from "@agrocloud/ui";

import { useUserDetail } from "../hooks";

import { userStatus } from "./user-status";
import { SharedUserForm } from "./user-form";
import { UserInvitation } from "./user-invitation";

export function SharedUserDetails({ id, policy }: { id: string; policy: UserPolicy }) {
  const { scope } = policy;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const user = useUserDetail(scope, policy.canRead, id);

  if (!policy.canRead) {
    return (
      <InlineNotice
        description="No tienes permiso para consultar usuarios."
        status="warning"
        title="Acceso restringido"
      />
    );
  }
  const record = user.data?.data;

  return (
    <section className="space-y-4">
      {user.isPending ? (
        <LoadingState label="Cargando usuario" />
      ) : user.isError ? (
        <ErrorState
          error={user.error}
          retry={() => {
            void user.refetch();
          }}
        />
      ) : record ? (
        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <div className="flex flex-wrap items-start gap-4 border-b border-border bg-accent/5 p-5 sm:p-6">
            <span
              aria-hidden="true"
              className="grid size-12 shrink-0 place-items-center rounded-2xl border border-accent/15 bg-surface text-lg font-semibold text-accent"
            >
              {record.nombre.charAt(0)}
              {record.apellido?.charAt(0)}
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="break-words text-xl font-semibold tracking-tight">
                {record.nombre} {record.apellido}
              </h2>
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${record.pending_activation ? "bg-amber-500" : record.estado ? "bg-accent" : "bg-muted"}`}
                />
                {userStatus(record)}
              </span>
            </div>
            {!editing && policy.canEdit && record.rol?.codigo !== "SUPERADMIN" ? (
              <Button isDisabled={saving} variant="secondary" onPress={() => setEditing(true)}>
                <FiEdit3 aria-hidden="true" />
                Editar
              </Button>
            ) : null}
          </div>
          <div className="space-y-5 p-5 sm:p-6">
            {record.pending_activation && policy.canEdit && record.rol?.codigo !== "SUPERADMIN" ? (
              <UserInvitation
                disabled={saving || editing}
                policy={policy}
                user={record}
                onBusyChange={setSaving}
              />
            ) : null}
            <p className="flex items-start gap-2 text-sm leading-6 text-muted" role="status">
              {editing ? (
                <FiEdit3 aria-hidden="true" className="mt-1 shrink-0" />
              ) : (
                <FiLock aria-hidden="true" className="mt-1 shrink-0" />
              )}
              {editing
                ? "Modo edición. Guarda los cambios o cancela para conservar los datos actuales."
                : policy.canEdit && record.rol?.codigo !== "SUPERADMIN"
                  ? "Modo consulta. Selecciona Editar para modificar la información y los permisos."
                  : "Modo consulta. La información de este usuario no se puede editar."}
            </p>
            <SharedUserForm
              key={JSON.stringify([
                id,
                editing,
                record.rol?.id_rol,
                record.estado,
                record.pending_activation,
                record.nombre,
                record.apellido,
                record.telefono,
                record.cargo,
              ])}
              policy={policy}
              readOnly={!editing || !policy.canEdit || record.rol?.codigo === "SUPERADMIN"}
              user={record}
              onBusyChange={setSaving}
              onCancel={() => setEditing(false)}
              onSaved={() => setEditing(false)}
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}
