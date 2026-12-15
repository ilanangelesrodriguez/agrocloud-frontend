"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Label, ListBox, Select, FieldError, TextField, Input, Description } from "@heroui/react";
import { z } from "zod";

import { bffRequest } from "@/lib/api/bff-client";

const optionsSchema = z.object({ data: z.array(z.object({ code: z.string(), name: z.string() })) });

type Location = {
  departamento?: string | null;
  provincia?: string | null;
  distrito?: string | null;
  ubigeo?: string | null;
};

function usePlaces(level: "departamento" | "provincia" | "distrito", parent: string) {
  return useQuery({
    queryKey: ["geo", level, parent],
    queryFn: ({ signal }) =>
      bffRequest(
        `geo?level=${level}${parent ? "&parent=" + parent : ""}`,
        optionsSchema,
        { signal },
        "agricultural",
      ),
    enabled: level === "departamento" || Boolean(parent),
    staleTime: 24 * 60 * 60 * 1000,
    retry: false,
  });
}

/** Three controlled HeroUI selects; backend revalidates and normalizes all fields. */
export function LocationFields({
  initial,
  disabled,
  errors,
  onChange,
}: {
  initial?: Location;
  disabled?: boolean;
  errors?: Record<string, string>;
  onChange?: () => void;
}) {
  const initialCode = /^\d{6}$/.test(initial?.ubigeo ?? "") ? initial!.ubigeo! : "";
  const [departmentCode, setDepartmentCode] = useState(initialCode.slice(0, 2));
  const [provinceCode, setProvinceCode] = useState(initialCode.slice(0, 4));
  const [districtCode, setDistrictCode] = useState(initialCode);
  const departments = usePlaces("departamento", "");
  const provinces = usePlaces("provincia", departmentCode);
  const districts = usePlaces("distrito", provinceCode);
  const department = departments.data?.data.find((x) => x.code === departmentCode);
  const province = provinces.data?.data.find((x) => x.code === provinceCode);
  const district = districts.data?.data.find((x) => x.code === districtCode);
  const originalSelection =
    departmentCode === initialCode.slice(0, 2) &&
    provinceCode === initialCode.slice(0, 4) &&
    districtCode === initialCode;
  const incomplete = Boolean(
    initialCode && originalSelection && (!department || !province || !district),
  );
  const disabledByLoad = departments.isPending || departments.isError;

  return (
    <section aria-label="Ubicación geográfica" className="min-w-0 space-y-3 sm:col-span-2">
      <p className="text-sm font-semibold">Ubicación geográfica</p>
      <div className="grid min-w-0 items-start gap-4 sm:grid-cols-2">
        <Select
          className="min-w-0"
          isDisabled={disabled || disabledByLoad}
          isInvalid={errors?.departamento ? true : undefined}
          placeholder="Selecciona"
          value={departmentCode || null}
          variant="secondary"
          onChange={(value) => {
            onChange?.();
            setDepartmentCode(String(value ?? ""));
            setProvinceCode("");
            setDistrictCode("");
          }}
        >
          <Label>Departamento</Label>
          <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
            <Select.Value className="min-w-0 flex-1 truncate text-left" />
            <Select.Indicator className="shrink-0" />
          </Select.Trigger>
          <Select.Popover className="max-w-[calc(100vw-2rem)]">
            <ListBox aria-label="Departamentos del Perú">
              {(departments.data?.data ?? []).map((item) => (
                <ListBox.Item key={item.code} id={item.code} textValue={item.name}>
                  {item.name}
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
          <FieldError>{errors?.departamento}</FieldError>
        </Select>
        <Select
          className="min-w-0"
          isDisabled={disabled || !departmentCode || provinces.isPending || provinces.isError}
          isInvalid={errors?.provincia ? true : undefined}
          placeholder="Selecciona"
          value={provinceCode || null}
          variant="secondary"
          onChange={(value) => {
            onChange?.();
            setProvinceCode(String(value ?? ""));
            setDistrictCode("");
          }}
        >
          <Label>Provincia</Label>
          <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
            <Select.Value className="min-w-0 flex-1 truncate text-left" />
            <Select.Indicator className="shrink-0" />
          </Select.Trigger>
          <Select.Popover className="max-w-[calc(100vw-2rem)]">
            <ListBox aria-label="Provincias del departamento">
              {(provinces.data?.data ?? []).map((item) => (
                <ListBox.Item key={item.code} id={item.code} textValue={item.name}>
                  {item.name}
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
          <FieldError>{errors?.provincia}</FieldError>
        </Select>
        <Select
          className="min-w-0"
          isDisabled={disabled || !provinceCode || districts.isPending || districts.isError}
          isInvalid={(errors?.distrito ?? errors?.ubigeo) ? true : undefined}
          placeholder="Selecciona"
          value={districtCode || null}
          variant="secondary"
          onChange={(value) => {
            onChange?.();
            setDistrictCode(String(value ?? ""));
          }}
        >
          <Label>Distrito</Label>
          <Select.Trigger className="h-11 min-h-11 w-full min-w-0">
            <Select.Value className="min-w-0 flex-1 truncate text-left" />
            <Select.Indicator className="shrink-0" />
          </Select.Trigger>
          <Select.Popover className="max-w-[calc(100vw-2rem)]">
            <ListBox aria-label="Distritos de la provincia">
              {(districts.data?.data ?? []).map((item) => (
                <ListBox.Item key={item.code} id={item.code} textValue={item.name}>
                  {item.name}
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
          <FieldError>{errors?.distrito ?? errors?.ubigeo}</FieldError>
        </Select>
        <TextField
          isReadOnly
          className="min-w-0"
          name="ubigeo"
          value={district?.code ?? (incomplete ? initialCode : "")}
          variant="secondary"
        >
          <Label>Código UBIGEO</Label>
          <Input className="h-11 min-h-11 w-full font-mono tabular-nums" placeholder="Automático" />
          <Description>Se completa al seleccionar el distrito.</Description>
        </TextField>
      </div>
      <input
        name="departamento"
        type="hidden"
        value={department?.name ?? (incomplete ? (initial?.departamento ?? "") : "")}
      />
      <input
        name="provincia"
        type="hidden"
        value={province?.name ?? (incomplete ? (initial?.provincia ?? "") : "")}
      />
      <input
        name="distrito"
        type="hidden"
        value={district?.name ?? (incomplete ? (initial?.distrito ?? "") : "")}
      />
      <p className="text-xs text-muted" role="status">
        {departments.isError || provinces.isError || districts.isError
          ? "No se pudo consultar el catálogo UBIGEO. Reintenta antes de guardar."
          : district
            ? "Ubicación seleccionada. El código se asignó automáticamente."
            : "Selecciona primero el departamento, luego la provincia y el distrito."}
      </p>
      {incomplete && !departments.isPending && !provinces.isPending && !districts.isPending ? (
        <p className="text-xs text-warning">
          Revisa la ubicación previamente registrada antes de guardar.
        </p>
      ) : null}
    </section>
  );
}
