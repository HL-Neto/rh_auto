import { redirect } from "next/navigation";

import CurriculoApp from "./CurriculoApp";
import "./curriculo.css";

import { obterSessao, usuarioDaSessao } from "@/lib/google/sessao";

export const metadata = { title: "Motomar · Triagem de Currículos" };

export default async function Page() {
  const usuario = usuarioDaSessao(await obterSessao());

  if (!usuario) {
    redirect("/login-google?next=/curriculo");
  }

  return <CurriculoApp usuario={usuario} />;
}
