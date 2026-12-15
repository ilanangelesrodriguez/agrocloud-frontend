"use client";
import { Tabs } from "@heroui/react";
import { usePathname } from "next/navigation";
import { useIsFetching } from "@tanstack/react-query";
import { ErrorState, InlineNotice, LoadingState, PageHeader } from "@agrocloud/ui";

import { canReadModel, canMonitorAi, canReadAiHistory } from "../policy";

import styles from "./ai-dashboard.module.css";
import { ModelPanel } from "./model-panel";
import { EvaluationPanel } from "./evaluation-panel";
import { MonitoringPanel } from "./monitoring-panel";
import { InferenceHistory } from "./inference-history";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
export type AiView = "summary" | "model" | "evaluation" | "monitoring" | "inferences";
const viewsByPath: Record<string, AiView> = {
  "/admin/ai": "summary",
  "/admin/ai/model": "model",
  "/admin/ai/evaluation": "evaluation",
  "/admin/ai/monitoring": "monitoring",
  "/admin/ai/inferences": "inferences",
};

export function AiDashboard({ view = "summary" }: { view?: AiView }) {
  const pathname = usePathname();
  const activeView = viewsByPath[pathname] ?? view;
  const session = useCurrentUser();
  const refreshing = useIsFetching({ queryKey: ["ai"] }) > 0;
  const user = session.data;

  if (session.isPending) return <LoadingState label="Verificando acceso de IA" />;
  if (session.isError) return <ErrorState error={session.error} retry={() => session.refetch()} />;
  const allowed =
    user?.rol?.codigo === "SUPERADMIN" &&
    (activeView === "model" || activeView === "evaluation"
      ? canReadModel(user)
      : activeView === "inferences"
        ? canReadAiHistory(user)
        : canMonitorAi(user));

  if (!allowed)
    return (
      <InlineNotice
        description="Esta consulta requiere autorización de plataforma para su ámbito de datos."
        status="warning"
        title="Acceso restringido"
      />
    );
  const links = [
    { href: "/admin/ai", label: "Resumen", allowed: canMonitorAi(user) },
    { href: "/admin/ai/model", label: "Modelo y versiones", allowed: canReadModel(user) },
    { href: "/admin/ai/evaluation", label: "Evaluación científica", allowed: canReadModel(user) },
    { href: "/admin/ai/monitoring", label: "Monitoreo global", allowed: canMonitorAi(user) },
    {
      href: "/admin/ai/inferences",
      label: "Historial restringido",
      allowed: canReadAiHistory(user),
    },
  ];

  return (
    <section className={`${styles.dashboard} space-y-5`}>
      <PageHeader
        description="Supervisa el modelo, consulta su evaluación y revisa la actividad del servicio de IA."
        title="Inteligencia artificial"
      />
      <Tabs
        className="min-w-0 max-w-full"
        selectedKey={activeView === "summary" ? "/admin/ai" : "/admin/ai/" + activeView}
        variant="secondary"
        onSelectionChange={(key) => {
          const href = String(key);

          if (href !== pathname && links.some((item) => item.href === href && item.allowed)) {
            window.history.pushState(null, "", href);
          }
        }}
      >
        <Tabs.ListContainer className="min-w-0 max-w-full overflow-x-auto">
          <Tabs.List aria-label="Consultas de inteligencia artificial" className="w-max min-w-full">
            {links
              .filter((item) => item.allowed)
              .map((item) => (
                <Tabs.Tab
                  key={item.href}
                  className="w-auto flex-none whitespace-nowrap px-5"
                  id={item.href}
                >
                  {item.label}
                  <Tabs.Indicator />
                </Tabs.Tab>
              ))}
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
      {refreshing ? (
        <p className="text-xs text-muted" role="status">
          Actualizando los datos de esta vista…
        </p>
      ) : null}
      {activeView === "model" ? (
        <ModelPanel key={activeView} />
      ) : activeView === "evaluation" ? (
        <EvaluationPanel key={activeView} />
      ) : activeView === "inferences" ? (
        <InferenceHistory key={activeView} />
      ) : (
        <MonitoringPanel key={activeView} />
      )}
    </section>
  );
}
