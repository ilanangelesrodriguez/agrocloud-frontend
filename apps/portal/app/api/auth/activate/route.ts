import type { NextRequest } from "next/server";

import { identityRequest } from "@/lib/auth/gateway";
import { activationSchema, onboardingSchema } from "@/lib/auth/schemas";
import { parseJson, remoteError, reply } from "@/lib/auth/route-utils";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await parseJson(request);

  if (!body.ok) return body.response;
  const parsed = activationSchema.safeParse(body.body);

  if (!parsed.success)
    return reply({ message: "Revisa la contraseña y el enlace de invitación." }, 422);
  try {
    const upstream = await identityRequest("/auth/activate", {
      method: "POST",
      body: parsed.data,
    });

    if (!upstream.ok) {
      if (upstream.status === 503) {
        const failure: unknown = await upstream.json().catch(() => null);
        const message =
          failure && typeof failure === "object" && "message" in failure
            ? failure.message
            : undefined;

        if (
          message === "Configure the free plan duration." ||
          message === "Configure all free plan quotas."
        ) {
          return reply(
            {
              message:
                "La administración aún debe configurar el acceso gratuito para activar esta cuenta. Contacta al administrador; tu invitación no se ha utilizado.",
            },
            503,
          );
        }
      }

      return remoteError(upstream.status);
    }

    const json: unknown = await upstream.json().catch(() => null);
    const onboarding = onboardingSchema.safeParse(
      json && typeof json === "object" && "onboarding" in json ? json.onboarding : undefined,
    );

    return reply({
      message: "Cuenta activada. Ya puedes iniciar sesión.",
      ...(onboarding.success ? { onboarding: onboarding.data } : {}),
    });
  } catch {
    return reply({ message: "No se pudo contactar con el servicio." }, 503);
  }
}
