import type { z } from "zod";
import type { editCompanySchema } from "@/features/company/profile/schema";

import { companyPageSchema, companyResponseSchema } from "./schema";

import { bffRequest } from "@/lib/api/bff-client";

export function listCompanies(page: number, signal?: AbortSignal) {
  return bffRequest("companies?page=" + page, companyPageSchema, { signal });
}

export function updateCompany(id: string, input: z.infer<typeof editCompanySchema>) {
  return bffRequest("companies/" + encodeURIComponent(id), companyResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}
export function getCompany(id: string, signal?: AbortSignal) {
  return bffRequest("companies/" + encodeURIComponent(id), companyResponseSchema, { signal });
}
