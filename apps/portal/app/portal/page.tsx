import { redirect } from "next/navigation";

export default function Page() {
  // Conserva los enlaces antiguos sin montar otra pantalla de validación.
  redirect("/login");
}
