import FormularioLogin from "./FormularioLogin";
import { destinoDepoisDoLogin } from "@/lib/acesso/porteiro";

export const metadata = { title: "Entrar · Motomar RH" };

export default async function PaginaLogin({ searchParams }) {
  const { de } = await searchParams;
  return <FormularioLogin destino={destinoDepoisDoLogin(Array.isArray(de) ? de[0] : de)} />;
}
