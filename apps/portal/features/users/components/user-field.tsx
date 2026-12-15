"use client";
import { TextField, Label, Input, FieldError } from "@heroui/react";

import { fieldPlaceholder } from "@/lib/form-fields";

export function UserField({
  name,
  label,
  maxLength,
  required = false,
  type = "text",
  initial,
  disabled = false,
}: {
  name: string;
  label: string;
  maxLength: number;
  required?: boolean;
  type?: "text" | "email" | "tel";
  initial?: string | null;
  disabled?: boolean;
}) {
  return (
    <TextField
      defaultValue={initial ?? ""}
      isDisabled={disabled}
      isRequired={required}
      name={name}
      type={type}
      variant="secondary"
    >
      <Label>{label}</Label>
      <Input
        className="w-full"
        maxLength={maxLength}
        placeholder={disabled ? "Sin registrar" : fieldPlaceholder(name, label)}
        variant="secondary"
      />
      <FieldError />
    </TextField>
  );
}
