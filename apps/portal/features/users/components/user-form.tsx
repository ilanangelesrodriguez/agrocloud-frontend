"use client";

import type { FormEvent } from "react";
import type { CompanyUser } from "@/features/company/users/schema";
import type { UserPolicy } from "../policy";

import { EmptyState, FormNotice, InlineNotice, PagePagination } from "@agrocloud/ui";
import { Button, Checkbox, Label, ListBox, Select, toast, Form, FieldError } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { FiSave, FiMail } from "react-icons/fi";

import { useAdminCompanyOptions, useUserRoleOptions } from "../hooks";
import { saveUserOperation } from "../api";

import { UserField } from "./user-field";

import { DrawerFormActions } from "@/components/creation-drawer";
import { editUserSchema, inviteUserSchema } from "@/features/company/users/schema";
import { usePanelBusy } from "@/components/route-drawer";
import { fieldErrorsFrom } from "@/lib/form-fields";

export function SharedUserForm({
  user,
  policy,
  onSaved,
  onBusyChange,
  readOnly = false,
  onCancel,
}: {
  user?: CompanyUser;
  policy: UserPolicy;
  onSaved?: () => void;
  onBusyChange?: (busy: boolean) => void;
  readOnly?: boolean;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const formId = useId();
  const panelBusy = usePanelBusy();
  const reportBusy = (busy: boolean) => {
    onBusyChange?.(busy);
    if (panelBusy !== onBusyChange) panelBusy?.(busy);
  };
  const cache = useQueryClient();
  const { scope, base } = policy;
  const [role, setRole] = useState(user?.rol?.id_rol ?? null);
  const [active, setActive] = useState(user?.estado ?? false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const canEditStatus = Boolean(
    user &&
    policy.actorId !== user.id_usuario &&
    !user.pending_activation &&
    policy.canChangeStatus,
  );
  const canSubmit = user ? policy.canEdit : policy.canInvite;
  const [companyPage, setCompanyPage] = useState(1);
  const [companyId, setCompanyId] = useState<number | null>(null);
  const companies = useAdminCompanyOptions(
    policy.requireCompanyForInvitation && !user,
    companyPage,
  );
  const roles = useUserRoleOptions(scope, canSubmit && !readOnly);
  const mutation = useMutation({
    mutationFn: (operation: { kind: "save" | "resend"; body: object }) =>
      saveUserOperation(scope, user?.id_usuario, operation),
    onMutate: () => reportBusy?.(true),
    onSettled: () => reportBusy?.(false),
    onSuccess: () => {
      toast.success(
        user ? "Usuario actualizado" : "Invitación registrada",
        !user
          ? {
              description:
                "El correo quedó en cola para su procesamiento; todavía no confirma su entrega.",
            }
          : undefined,
      );
      void cache.invalidateQueries({ queryKey: [scope] });
      if (onSaved) onSaved();
      else if (!user) router.push(base);
    },
    retry: false,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly || !canSubmit || mutation.isPending) return;
    if (policy.requireCompanyForInvitation && !user && !companyId) {
      setError("Selecciona una empresa.");

      return;
    }
    const data = new FormData(event.currentTarget);
    const optional = (field: string) => String(data.get(field) ?? "").trim() || null;
    const profile = {
      nombre: String(data.get("nombre") ?? "").trim(),
      apellido: optional("apellido"),
      telefono: optional("telefono"),
      cargo: optional("cargo"),
    };
    const changedProfile = user
      ? Object.fromEntries(
          Object.entries(profile).filter(
            ([key, value]) => value !== (user[key as keyof typeof profile] ?? null),
          ),
        )
      : profile;
    const parsed = user
      ? editUserSchema.safeParse({
          ...changedProfile,
          id_rol: role !== null && role !== user.rol?.id_rol ? role : undefined,
          estado: canEditStatus && active !== user.estado ? active : undefined,
        })
      : inviteUserSchema.safeParse({
          ...profile,
          correo: String(data.get("correo") ?? "").trim(),
          id_rol: role,
        });

    if (!parsed.success) {
      setFieldErrors(fieldErrorsFrom(parsed.error.issues));
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos.");

      return;
    }
    if (
      user?.estado &&
      "estado" in parsed.data &&
      parsed.data.estado === false &&
      !window.confirm(
        "¿Desactivar esta cuenta? Se cerrarán sus sesiones y no podrá iniciar sesión hasta reactivarla.",
      )
    )
      return;
    setError("");
    setFieldErrors({});
    mutation.mutate({
      kind: "save",
      body:
        policy.requireCompanyForInvitation && !user
          ? { ...parsed.data, id_empresa: companyId }
          : parsed.data,
    });
  }

  if (!canSubmit && !readOnly) {
    return (
      <InlineNotice
        description="No tienes permiso para gestionar este usuario."
        status="warning"
        title="Acceso restringido"
      />
    );
  }

  return (
    <Form
      className="grid min-w-0 gap-5"
      id={formId}
      validationBehavior="native"
      validationErrors={fieldErrors}
      onSubmit={submit}
    >
      <fieldset
        className="grid min-w-0 gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
        disabled={readOnly || mutation.isPending}
      >
        <legend className="mb-2 font-semibold">
          {user ? "Información personal" : "Datos de la invitación"}
        </legend>
        {!user ? (
          <p className="text-xs leading-5 text-muted">
            Completa los datos y asigna un rol. La persona recibirá un enlace para crear su
            contraseña y activar el acceso.
          </p>
        ) : null}
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <UserField
            required
            disabled={readOnly || mutation.isPending}
            initial={user?.nombre}
            label="Nombre"
            maxLength={150}
            name="nombre"
          />
          <UserField
            disabled={readOnly || mutation.isPending}
            initial={user?.apellido}
            label="Apellido"
            maxLength={150}
            name="apellido"
          />
          {user ? null : (
            <UserField required label="Correo" maxLength={255} name="correo" type="email" />
          )}
          <UserField
            disabled={readOnly || mutation.isPending}
            initial={user?.telefono}
            label="Teléfono"
            maxLength={30}
            name="telefono"
            type="tel"
          />
          <UserField
            disabled={readOnly || mutation.isPending}
            initial={user?.cargo}
            label="Cargo"
            maxLength={120}
            name="cargo"
          />
          {user ? (
            <div className="sm:col-span-2">
              <UserField
                disabled
                initial={user.correo}
                label="Correo electrónico"
                maxLength={255}
                name="correo"
                type="email"
              />
            </div>
          ) : null}
        </div>
        {policy.requireCompanyForInvitation && !user ? (
          <div className="space-y-2">
            <Select
              isRequired
              isDisabled={mutation.isPending || companies.isPending}
              name="id_empresa"
              placeholder="Selecciona una empresa"
              value={companyId === null ? null : String(companyId)}
              variant="secondary"
              onChange={(value) => {
                setFieldErrors({});
                setCompanyId(value ? Number(value) : null);
              }}
            >
              <Label>Empresa</Label>
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox aria-label="Empresas">
                  {(companies.data?.data ?? [])
                    .filter((item) => item.estado === true)
                    .map((item) => (
                      <ListBox.Item
                        key={item.id_empresa}
                        id={String(item.id_empresa)}
                        textValue={item.razon_social}
                      >
                        {item.razon_social} · {item.ruc}
                      </ListBox.Item>
                    ))}
                </ListBox>
              </Select.Popover>
              <FieldError />
            </Select>
            {companies.isError ? (
              <div className="space-y-2">
                <FormNotice message={companies.error.message} />
                <Button
                  type="button"
                  variant="secondary"
                  onPress={() => {
                    void companies.refetch();
                  }}
                >
                  Reintentar cargar empresas
                </Button>
              </div>
            ) : null}
            {companies.data ? (
              <PagePagination
                last={companies.data.meta.last_page}
                page={companyPage}
                onChange={(page) => {
                  setCompanyId(null);
                  setCompanyPage(page);
                }}
              />
            ) : null}
            {companies.data && !companies.data.data.some((item) => item.estado === true) ? (
              <EmptyState
                description="Comprueba los permisos y el estado de las empresas disponibles."
                title="No hay empresas activas"
              />
            ) : null}
          </div>
        ) : null}
        {readOnly ? (
          <UserField
            disabled
            initial={user?.rol?.nombre ?? "Sin rol"}
            label="Rol y permisos"
            maxLength={150}
            name="rol"
          />
        ) : roles.isError ? (
          <div className="space-y-2">
            <FormNotice message={roles.error.message} />
            <Button
              type="button"
              variant="secondary"
              onPress={() => {
                void roles.refetch();
              }}
            >
              Reintentar cargar roles
            </Button>
          </div>
        ) : (
          <Select
            isRequired
            className="min-w-0 w-full"
            isDisabled={roles.isPending || mutation.isPending}
            name="id_rol"
            placeholder="Selecciona un rol"
            value={role === null ? null : String(role)}
            variant="secondary"
            onChange={(value) => {
              setFieldErrors({});
              setRole(value ? Number(value) : null);
            }}
          >
            <Label>Rol</Label>
            <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
              <Select.Value className="min-w-0 flex-1 truncate text-left" />
              <Select.Indicator className="shrink-0" />
            </Select.Trigger>
            <Select.Popover>
              <ListBox aria-label="Roles disponibles">
                {(roles.data?.data ?? [])
                  .filter((option) => option.codigo !== "SUPERADMIN")
                  .map((option) => (
                    <ListBox.Item
                      key={option.id_rol}
                      id={String(option.id_rol)}
                      textValue={option.nombre}
                    >
                      {option.nombre}
                    </ListBox.Item>
                  ))}
              </ListBox>
            </Select.Popover>
            <FieldError />
          </Select>
        )}
        {!readOnly ? (
          <p className="text-xs leading-5 text-muted">
            El rol determina las acciones disponibles. Consulta el detalle de cada perfil en Roles y
            permisos.
          </p>
        ) : null}
        {canEditStatus ? (
          <Checkbox
            isDisabled={readOnly || mutation.isPending}
            isSelected={active}
            onChange={setActive}
          >
            <Checkbox.Content>
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Label>Cuenta activa</Label>
            </Checkbox.Content>
          </Checkbox>
        ) : null}
      </fieldset>
      {error || mutation.error ? <FormNotice message={error || mutation.error?.message} /> : null}
      {!readOnly ? (
        <DrawerFormActions>
          <Button
            form={formId}
            isDisabled={
              mutation.isPending ||
              (!user && (!role || (policy.requireCompanyForInvitation && !companyId)))
            }
            type="submit"
            variant="primary"
          >
            {user ? <FiSave aria-hidden="true" /> : <FiMail aria-hidden="true" />}
            {mutation.isPending ? "Guardando…" : user ? "Guardar cambios" : "Enviar invitación"}
          </Button>
          {onCancel ? (
            <Button
              isDisabled={mutation.isPending}
              type="button"
              variant="secondary"
              onPress={onCancel}
            >
              Cancelar
            </Button>
          ) : null}
        </DrawerFormActions>
      ) : null}
    </Form>
  );
}
