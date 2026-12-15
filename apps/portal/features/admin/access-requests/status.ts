export function requestTone(status: string): "success" | "danger" | "info" | "warning" {
  if (status === "APROBADA") return "success";
  if (status === "RECHAZADA") return "danger";
  if (status === "EN_REVISION") return "info";

  return "warning";
}

export function requestLabel(status: string): string {
  return (
    (
      {
        PENDIENTE: "Pendiente",
        EN_REVISION: "En revisión",
        APROBADA: "Aprobada",
        RECHAZADA: "Rechazada",
      } as Record<string, string>
    )[status] ?? status.replaceAll("_", " ")
  );
}
