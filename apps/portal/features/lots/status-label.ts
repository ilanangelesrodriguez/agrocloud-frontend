const labels: Record<string, string> = {
  PENDIENTE_RECEPCION: "Por recibir",
  RECIBIDO: "Recibido",
  EN_MUESTREO: "En muestreo",
  EN_INSPECCION: "En inspección",
  CLASIFICADO: "Clasificado",
  RECHAZADO: "Rechazado",
  RETENIDO: "Retenido",
  ANULADO: "Anulado",
};

export function lotStatusLabel(status: string) {
  return labels[status] ?? status.replaceAll("_", " ").toLocaleLowerCase("es");
}
