import type { NextRequest } from "next/server";

import { companyResponseSchema } from "@/features/admin/schema";
import { adminIdentity, positiveInteger } from "@/lib/auth/admin-route";
import { reply } from "@/lib/auth/route-utils";
import { parseJson } from "@/lib/auth/route-utils";
import { editCompanySchema } from "@/features/company/profile/schema";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!positiveInteger(id)) return reply({ message: "Empresa inválida." }, 400);

  return adminIdentity(request, "/companies/" + id, companyResponseSchema);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!positiveInteger(id)) return reply({ message: "Empresa inválida." }, 400);
  const json = await parseJson(request);

  if (!json.ok) return json.response;
  const input = editCompanySchema.safeParse(json.body);

  if (!input.success)
    return reply(
      { message: input.error.issues[0]?.message ?? "Revisa los datos de la empresa." },
      422,
    );

  return adminIdentity(request, "/companies/" + id, companyResponseSchema, {
    method: "PATCH",
    body: input.data,
  });
}
