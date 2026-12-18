"use client";

import Link from "next/link";
import { useActionState } from "react";

import { entrar } from "./actions";
import "./login.css";

export default function FormularioLogin({ destino }) {
  const [estado, acao, carregando] = useActionState(entrar, { erro: null, email: "" });

  return (
    <div className="login-pagina">
      <div className="login-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="login-logo" src="/static/motomar_rh.svg" alt="Motomar · Recursos Humanos" />
        <h1>Entrar no RH Motomar</h1>

        <form action={acao} className="login-form">
          <input type="hidden" name="destino" value={destino} />

          <label htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" autoComplete="email" defaultValue={estado.email} required />

          <label htmlFor="senha">Senha</label>
          <input id="senha" name="senha" type="password" autoComplete="current-password" required />

          {estado.erro && (
            <p className="login-erro" role="alert">
              {estado.erro}
            </p>
          )}

          <button type="submit" disabled={carregando}>
            {carregando ? "Entrando…" : "Entrar"}
          </button>
        </form>

        <p className="login-cadastro">
          <Link href="/criar-conta">Ainda não tem conta? Cadastre-se</Link>
        </p>
      </div>
    </div>
  );
}
