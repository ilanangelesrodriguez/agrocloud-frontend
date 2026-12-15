"use client";

import type { CompanyUser } from "@/features/company/users/schema";
import type { UserPolicy } from "../policy";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, toast } from "@heroui/react";
import { FiMail } from "react-icons/fi";
import { FormNotice } from "@agrocloud/ui";

import { saveUserOperation } from "../api";

import { usePanelBusy } from "@/components/route-drawer";

export function UserInvitation({
  user,
  policy,
  disabled,
  onBusyChange,
}: {
  user: CompanyUser;
  policy: UserPolicy;
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const cache = useQueryClient();
  const panelBusy = usePanelBusy();
  const resend = useMutation({
    mutationFn: () =>
      saveUserOperation(policy.scope, user.id_usuario, { kind: "resend", body: {} }),
    onMutate: () => {
      onBusyChange(true);
      panelBusy?.(true);
    },
    onSettled: () => {
      onBusyChange(false);
      panelBusy?.(false);
    },
    onSuccess: () => {
      toast.success("Reenvío solicitado", {
        description:
          "El correo quedó en cola para su procesamiento; todavía no confirma su entrega.",
      });
      void cache.invalidateQueries({ queryKey: [policy.scope] });
    },
    retry: false,
  });

  return (
    <section className="space-y-3 rounded-2xl border border-accent/20 bg-accent/5 p-4">
      <div className="flex items-start gap-3">
        <FiMail aria-hidden="true" className="mt-1 size-5 shrink-0 text-accent" />
        <div className="min-w-0">
          <h3 className="font-semibold">Invitación y activación</h3>
          <p className="mt-1 break-words text-sm leading-6 text-muted">
            La cuenta está pendiente de activación. La invitación está dirigida a{" "}
            <span className="font-medium text-foreground">{user.correo}</span>.
          </p>
        </div>
      </div>
      <p className="text-xs leading-5 text-muted">
        Reenviar genera un enlace nuevo, válido por 72 horas, y reemplaza al anterior. El envío se
        procesa en segundo plano.
      </p>
      {disabled && !resend.isPending ? (
        <p className="text-xs leading-5 text-muted">
          Guarda o cancela la edición antes de solicitar un nuevo enlace.
        </p>
      ) : null}
      <Button
        isDisabled={disabled || resend.isPending || resend.isSuccess}
        type="button"
        variant="secondary"
        onPress={() => resend.mutate()}
      >
        <FiMail aria-hidden="true" />
        {resend.isPending
          ? "Solicitando reenvío…"
          : resend.isSuccess
            ? "Reenvío solicitado"
            : "Reenviar invitación"}
      </Button>
      {resend.isSuccess ? (
        <p className="text-xs leading-5 text-accent" role="status">
          Reenvío registrado. El servicio procesará el correo en segundo plano. Revisa también la
          carpeta de spam del destinatario.
        </p>
      ) : null}
      {resend.error ? <FormNotice message={resend.error.message} /> : null}
    </section>
  );
}
