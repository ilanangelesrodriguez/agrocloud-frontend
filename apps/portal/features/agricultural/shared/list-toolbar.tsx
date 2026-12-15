"use client";

import { Button, Input, Label, ListBox, Select, TextField, FieldError } from "@heroui/react";

export function ListToolbar({
  search,
  onSearchChange,
  placeholder,
  status,
  onStatusChange,
  statuses = [],
  onRefresh,
  refreshing,
  serverStatus = false,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  placeholder: string;
  status?: string;
  onStatusChange?: (status: string) => void;
  statuses?: { value: string; label: string }[];
  onRefresh: () => void;
  refreshing: boolean;
  serverStatus?: boolean;
}) {
  return (
    <div className="grid min-w-0 gap-4 rounded-card border border-border bg-surface p-4 sm:p-5">
      <TextField
        className="min-w-0 w-full"
        value={search}
        variant="secondary"
        onChange={onSearchChange}
      >
        <Label>Buscar en esta página</Label>
        <Input className="w-full" placeholder={placeholder} variant="secondary" />
        <FieldError />
      </TextField>
      <div className="flex min-w-0 flex-wrap items-end gap-3">
        {onStatusChange ? (
          <Select
            aria-label="Filtrar por estado"
            className="min-w-0 w-full sm:max-w-xs"
            placeholder="Todos los estados"
            value={status || null}
            variant="secondary"
            onChange={(value) => onStatusChange(typeof value === "string" ? value : "")}
          >
            <Label>Estado</Label>
            <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
              <Select.Value className="min-w-0 flex-1 truncate text-left" />
              <Select.Indicator className="shrink-0" />
            </Select.Trigger>
            <Select.Popover>
              <ListBox aria-label="Estados de lotes">
                <ListBox.Item id="all" textValue="Todos los estados">
                  Todos los estados
                </ListBox.Item>
                {statuses.map((option) => (
                  <ListBox.Item key={option.value} id={option.value} textValue={option.label}>
                    {option.label}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
            <FieldError />
          </Select>
        ) : null}
        <Button isDisabled={refreshing} size="sm" variant="secondary" onPress={onRefresh}>
          {refreshing ? "Actualizando…" : "Actualizar"}
        </Button>
        {search || status ? (
          <Button
            size="sm"
            variant="tertiary"
            onPress={() => {
              onSearchChange("");
              onStatusChange?.("");
            }}
          >
            Limpiar filtros
          </Button>
        ) : null}
      </div>
      <p className="border-t border-border pt-3 text-xs leading-5 text-muted">
        {serverStatus
          ? "El estado se aplica a todos los lotes. El texto busca en esta página; usa la paginación para revisar más resultados."
          : "La búsqueda se aplica a esta página. Usa la paginación para consultar otros registros."}
      </p>
    </div>
  );
}
