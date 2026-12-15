"use client";
import type { ReactNode } from "react";

import { Button, Input, Label, TextField, Tabs } from "@heroui/react";

import { CatalogSelect } from "@/features/company/agricultural/components/catalog-select";
export function matchesSearch(values: (string | number | null | undefined)[], search: string) {
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("es");

  return normalize(values.filter((value) => value != null).join(" ")).includes(
    normalize(search.trim()),
  );
}
export function AdminFilterBar({
  search,
  onSearch,
  status,
  onStatus,
  states,
  placeholder = "Buscar registros",
  children,
  scope = "page",
  onClear,
  mobileStatusSelect = false,
  scopeNote,
}: {
  search: string;
  onSearch: (value: string) => void;
  status: string;
  onStatus: (value: string) => void;
  states: { id: string; label: string }[];
  placeholder?: string;
  children?: ReactNode;
  scope?: "page" | "all";
  onClear?: () => void;
  mobileStatusSelect?: boolean;
  scopeNote?: string;
}) {
  return (
    <section
      aria-label="Filtros del listado"
      className="min-w-0 space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-col items-end gap-3 sm:flex-row">
        <TextField className="w-full" value={search} variant="secondary" onChange={onSearch}>
          <Label>Buscar{scope === "page" ? " en esta página" : ""}</Label>
          <Input placeholder={placeholder} variant="secondary" />
        </TextField>
        <Button
          variant="secondary"
          onPress={() => {
            onSearch("");
            onStatus("all");
            onClear?.();
          }}
        >
          Limpiar filtros
        </Button>
      </div>
      {children}
      {mobileStatusSelect ? (
        <div className="sm:hidden">
          <CatalogSelect
            items={states.map((item) => ({ id: item.id, name: item.label }))}
            label="Estado de la solicitud"
            value={status}
            onChange={onStatus}
          />
        </div>
      ) : null}
      <Tabs
        className={`min-w-0 max-w-full ${mobileStatusSelect ? "hidden sm:block" : ""}`}
        selectedKey={status}
        variant="secondary"
        onSelectionChange={(key) => onStatus(String(key))}
      >
        <Tabs.ListContainer className="min-w-0 max-w-full overflow-x-auto">
          <Tabs.List aria-label="Filtrar por estado" className="w-max min-w-full">
            {states.map((state) => (
              <Tabs.Tab
                key={state.id}
                className="w-auto flex-none whitespace-nowrap px-6"
                id={state.id}
              >
                {state.label}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
      <p className="text-xs text-muted">
        {scopeNote ??
          (scope === "page"
            ? "La búsqueda, los indicadores y los filtros corresponden a la página cargada. Consulta las demás páginas para revisar otros registros."
            : "Los filtros se aplican a todas las ofertas recibidas del servicio.")}
      </p>
    </section>
  );
}
