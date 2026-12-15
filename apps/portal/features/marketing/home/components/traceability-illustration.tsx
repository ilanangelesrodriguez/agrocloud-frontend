import { FiPackage, FiClipboard, FiCamera, FiFileText } from "react-icons/fi";
import styles from "./home.module.css";

const stages = [
  { label: "Recepción", icon: FiPackage },
  { label: "Muestreo", icon: FiClipboard },
  { label: "Inspección", icon: FiCamera },
  { label: "Dictamen", icon: FiFileText },
];

/** Gráfico vectorial: conserva la nitidez y utiliza los colores del tema activo. */
export function TraceabilityIllustration({ animate }: { animate: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 640 240"
      className={styles.traceabilityDiagram}
      data-animate={animate ? "true" : "false"}
      focusable="false"
    >
      {stages.slice(0, -1).map((stage, index) => (
        <g key={stage.label}>
          <path d={`M${116 + index * 160} 92H${204 + index * 160}`} className={styles.flowTrack} />
          <path
            d={`M${116 + index * 160} 92H${204 + index * 160}`}
            className={styles.flowConnector}
          />
        </g>
      ))}
      {stages.map(({ label, icon: Icon }, index) => {
        const x = 80 + index * 160;
        return (
          <g key={label} className={styles.flowNode} data-final={index === 3 ? "true" : undefined}>
            <circle cx={x} cy="92" r="43" className={styles.flowHalo} />
            <circle cx={x} cy="92" r="34" className={styles.flowCircle} />
            <g transform={`translate(${x - 14} 78)`}>
              <Icon size={28} className={styles.flowIcon} />
            </g>
            <text x={x} y="158" textAnchor="middle" className={styles.flowLabel}>
              {label}
            </text>
            <text x={x} y="180" textAnchor="middle" className={styles.flowStep}>
              ETAPA 0{index + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
