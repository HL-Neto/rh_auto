"use client";

import { createClient, isAuthRetryableFetchError } from "@supabase/supabase-js";
import Link from "next/link";
import { useState } from "react";

import { cadastroJaExistente, mensagemDoErroDeCadastro, validarCadastro } from "@/lib/acesso/conta";
import "../login/login.css";

const AVISO = "Depois do cadastro, o administrador precisa liberar o seu acesso. Até lá você não consegue entrar.";
const SUCESSO =
  "Cadastro recebido. Seu acesso ainda não foi liberado. Quando o administrador liberar, entre com seu e-mail e senha.";

export default function FormularioCriarConta() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [feito, setFeito] = useState(false);

  async function criar(evento) {
    evento.preventDefault();
    setErro("");

    const invalido = validarCadastro({ nome, email, telefone, senha, confirmacao });
    if (invalido) {
      setErro(invalido);
      return;
    }

    setCarregando(true);
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!url || !chave) throw new Error("sem variáveis");

      const supabase = createClient(url, chave, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: senha,
        options: { data: { nome: nome.trim(), telefone: telefone.trim(), origem: "rh" } },
      });

      if (error) {
        setErro(
          isAuthRetryableFetchError(error)
            ? mensagemDoErroDeCadastro(undefined, "")
            : mensagemDoErroDeCadastro(error.code, error.message),
        );
        setCarregando(false);
        return;
      }
      if (cadastroJaExistente(data?.user)) {
        setErro(mensagemDoErroDeCadastro("user_already_exists", ""));
        setCarregando(false);
        return;
      }
      setFeito(true);
    } catch {
      setErro(mensagemDoErroDeCadastro(undefined, ""));
    }
    setCarregando(false);
  }

  return (
    <div className="login-pagina">
      <div className="login-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="login-logo" src="/static/motomar_rh.svg" alt="Motomar · Recursos Humanos" />
        <h1>Criar conta · RH Motomar</h1>

        {feito ? (
          <p className="login-sucesso" role="status">
            {SUCESSO}
          </p>
        ) : (
          <form onSubmit={criar} className="login-form" noValidate>
            <label htmlFor="nome">Nome completo</label>
            <input id="nome" type="text" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} required />

            <label htmlFor="email">E-mail</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

            <label htmlFor="telefone">Telefone</label>
            <input id="telefone" type="tel" autoComplete="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} required />

            <label htmlFor="senha">Senha</label>
            <input id="senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />

            <label htmlFor="confirmacao">Confirmar senha</label>
            <input
              id="confirmacao"
              type="password"
              autoComplete="new-password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              required
            />

            {erro && (
              <p className="login-erro" role="alert">
                {erro}
              </p>
            )}

            <p className="login-aviso">{AVISO}</p>

            <button type="submit" disabled={carregando}>
              {carregando ? "Criando…" : "Criar conta"}
            </button>
          </form>
        )}

        <p className="login-cadastro">
          <Link href="/login">Já tem conta? Entrar</Link>
        </p>
      </div>
    </div>
  );
}
