const colors = ["#1d4ed8", "#c2410c", "#7e22ce", "#be123c", "#0e7490", "#854d0e"] as const;

export function detectionColor(name: string) {
  const normalized = name.trim().toLocaleLowerCase("es");
  let hash = 0;

  for (const character of normalized) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;

  return colors[hash % colors.length];
}

export function detectionName(name: string) {
  return name.replaceAll("_", " ").trim() || "Detección sin nombre";
}

export function detectionConfidence(confidence: number) {
  return new Intl.NumberFormat("es-PE", { style: "percent", maximumFractionDigits: 1 }).format(
    confidence,
  );
}
