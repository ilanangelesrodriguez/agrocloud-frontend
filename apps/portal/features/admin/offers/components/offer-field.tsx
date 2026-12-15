"use client";

import { Input, Label, TextField, FieldError } from "@heroui/react";

import { DateInput } from "@/components/date-input";

export function OfferField({
  label,
  name,
  initial,
  type = "text",
  required,
  step,
  placeholder,
  min,
  max,
  maxLength,
  value,
  onChange,
  disabled,
  error,
}: {
  label: string;
  name: string;
  initial?: string | number;
  type?: "text" | "number" | "date";
  required?: boolean;
  step?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  maxLength?: number;
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  if (type === "date") {
    return (
      <DateInput
        disabled={disabled}
        error={error}
        initial={initial == null ? undefined : String(initial)}
        label={label}
        name={name}
        required={required}
      />
    );
  }

  return (
    <TextField
      variant="secondary"
      {...(value !== undefined ? { value, onChange } : { defaultValue: String(initial ?? "") })}
      isDisabled={disabled}
      isInvalid={Boolean(error)}
      isRequired={required}
      name={name}
      type={type}
    >
      <Label>{label}</Label>
      <Input
        className="w-full"
        max={max}
        maxLength={maxLength}
        min={min}
        placeholder={placeholder}
        step={step}
        variant="secondary"
      />
      <FieldError>{error}</FieldError>
    </TextField>
  );
}
