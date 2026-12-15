"use client";
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, TextField, Label, Input, FieldError, Form } from "@heroui/react";
import { FormNotice } from "@agrocloud/ui";

import { catalogUpdated } from "../schema";

import { bffRequest } from "@/lib/api/bff-client";
import { invalidateOperationalQueries } from "@/features/agricultural/shared/invalidation";
export function CatalogRename({ id, name }: { id: number; name: string }) {
  const [open, setOpen] = useState(false);
  const cache = useQueryClient();
  const save = useMutation({
    mutationFn: (nombre: string) =>
      bffRequest(
        `catalogs/${id}`,
        catalogUpdated,
        {
          method: "PUT",
          body: JSON.stringify({ nombre }),
          headers: { "Content-Type": "application/json" },
        },
        "agricultural",
      ),
    onSuccess: async () => {
      await invalidateOperationalQueries(cache);
      setOpen(false);
    },
    retry: false,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;
    const nombre = String(new FormData(event.currentTarget).get("nombre") ?? "").trim();

    if (nombre) save.mutate(nombre);
  }

  return open ? (
    <Form
      className="flex flex-wrap items-center gap-2"
      validationBehavior="native"
      onSubmit={submit}
    >
      <TextField
        isRequired
        className="min-w-0"
        defaultValue={name}
        isDisabled={save.isPending}
        name="nombre"
        variant="secondary"
      >
        <Label>Nombre</Label>
        <Input maxLength={150} placeholder="Nombre del valor" variant="secondary" />
        <FieldError />
      </TextField>
      <Button isPending={save.isPending} type="submit">
        Guardar
      </Button>
      <Button isDisabled={save.isPending} type="button" onPress={() => setOpen(false)}>
        Cancelar
      </Button>
      {save.isError ? <FormNotice message={save.error.message} /> : null}
    </Form>
  ) : (
    <Button
      size="sm"
      onPress={() => {
        save.reset();
        setOpen(true);
      }}
    >
      Editar
    </Button>
  );
}
