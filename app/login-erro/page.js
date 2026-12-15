import "./login-erro.css";

import { baseUrl } from "@/lib/google/oauth";

export const metadata = { title: "Motomar · Login" };

function mensagem(motivo, de) {
  if (motivo === "cancelado") return "O login com o Google foi cancelado ou negado.";
  if (motivo === "permissao") {
    return "O Google não liberou a leitura dos seus e-mails. Ao entrar de novo, marque na tela do Google a caixa que permite ver as mensagens do Gmail.";
  }
  if (motivo === "endereco") {
    return `O login com o Google não funciona pelo endereço ${de || "atual"}. Acesse o sistema por ${baseUrl()}.`;
  }
  return "Não foi possível concluir o login com o Google.";
}

export default async function Page({ searchParams }) {
  const { motivo, de } = await searchParams;

  return (
    <main className="card">
      <h1>Login necessário</h1>
      <p>
        {mensagem(motivo, de)} A triagem de currículos usa a sua conta do Google para ler os e-mails.
      </p>
      <div className="actions">
        <a className="primary" href="/login-google?next=/curriculo">
          Entrar com Google
        </a>
        <a className="secondary" href="/">
          Voltar ao início
        </a>
      </div>
    </main>
  );
}
