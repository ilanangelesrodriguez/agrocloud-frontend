"use client";

import { Label, ListBox, Select, FieldError } from "@heroui/react";

export function CatalogSelect({
  label,
  name,
  value,
  onChange,
  items,
  optional = false,
  disabled = false,
  emptyLabel = "Todos los productos",
}: {
  label: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  items: { id: string; name: string }[];
  optional?: boolean;
  disabled?: boolean;
  emptyLabel?: string;
}) {
  return (
    <Select
      className="min-w-0 w-full"
      isDisabled={disabled}
      isRequired={!optional}
      name={name}
      placeholder="Selecciona una opción"
      value={value || (optional ? "__all" : null)}
      variant="secondary"
      onChange={(key) => onChange(typeof key === "string" && key !== "__all" ? key : "")}
    >
      <Label>{label}</Label>
      <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
        <Select.Value className="min-w-0 flex-1 truncate text-left" />
        <Select.Indicator className="shrink-0" />
      </Select.Trigger>
      <Select.Popover>
        <ListBox aria-label={label}>
          {optional ? (
            <ListBox.Item id="__all" textValue={emptyLabel}>
              {emptyLabel}
            </ListBox.Item>
          ) : null}
          {Array.from(new Map(items.map((item) => [item.id, item])).values()).map((item) => (
            <ListBox.Item key={item.id} id={item.id} textValue={item.name}>
              {item.name}
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
      <FieldError />
    </Select>
  );
}
