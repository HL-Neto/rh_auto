import { describe, expect, it } from "vitest";

import { cadastroJaExistente, mensagemDoErroDeCadastro, mensagemDoErroDeLogin, validarCadastro } from "./conta";

const ok = { nome: "Maria Silva", email: "maria@motomar.com.br", telefone: "11999999999", senha: "12345678", confirmacao: "12345678" };

describe("validarCadastro", () => {
  it("recusa nome só com espaços", () => {
    expect(validarCadastro({ ...ok, nome: "   " })).toBe("Informe o seu nome completo.");
  });

  it("recusa e-mail vazio", () => {
    expect(validarCadastro({ ...ok, email: " " })).toBe("Informe o seu e-mail.");
  });

  it("recusa e-mail sem formato", () => {
    expect(validarCadastro({ ...ok, email: "maria@" })).toBe("Informe um e-mail válido.");
    expect(validarCadastro({ ...ok, email: "maria@motomar" })).toBe("Informe um e-mail válido.");
    expect(validarCadastro({ ...ok, email: "maria motomar@x.com" })).toBe("Informe um e-mail válido.");
    expect(validarCadastro({ ...ok, email: " maria@motomar.com.br " })).toBeNull();
    expect(validarCadastro({ ...ok, email: "maria@motomar.com.br" })).toBeNull();
  });

  it("devolve só a primeira mensagem, na ordem", () => {
    expect(validarCadastro({ ...ok, nome: "", email: "x" })).toBe("Informe o seu nome completo.");
    expect(validarCadastro({ ...ok, email: "", telefone: "" })).toBe("Informe o seu e-mail.");
    expect(validarCadastro({ ...ok, email: "maria@", telefone: "" })).toBe("Informe um e-mail válido.");
    expect(validarCadastro({ ...ok, telefone: "", senha: "1", confirmacao: "2" })).toBe("Informe o seu telefone.");
    expect(validarCadastro({ ...ok, senha: "1", confirmacao: "2" })).toBe("A senha precisa ter pelo menos 8 caracteres.");
  });

  it("recusa telefone só com espaço", () => {
    expect(validarCadastro({ ...ok, telefone: " " })).toBe("Informe o seu telefone.");
  });

  it("recusa senha de 7 caracteres", () => {
    expect(validarCadastro({ ...ok, senha: "1234567", confirmacao: "1234567" })).toBe(
      "A senha precisa ter pelo menos 8 caracteres.",
    );
  });

  it("recusa senhas diferentes", () => {
    expect(validarCadastro({ ...ok, confirmacao: "87654321" })).toBe("As senhas não conferem.");
  });

  it("aceita dados válidos", () => {
    expect(validarCadastro(ok)).toBeNull();
  });
});

describe("mensagemDoErroDeCadastro", () => {
  it("traduz os códigos", () => {
    const usado = "Este e-mail já tem cadastro. Entre com a sua senha.";
    expect(mensagemDoErroDeCadastro("user_already_exists", "x")).toBe(usado);
    expect(mensagemDoErroDeCadastro("email_exists", "x")).toBe(usado);
    expect(mensagemDoErroDeCadastro("weak_password", "x")).toBe("A senha precisa ter pelo menos 8 caracteres.");
    expect(mensagemDoErroDeCadastro("over_request_rate_limit", "x")).toBe(
      "Muitas tentativas. Espere alguns minutos e tente de novo.",
    );
    expect(mensagemDoErroDeCadastro("over_email_send_rate_limit", "x")).toBe(
      "Muitas tentativas. Espere alguns minutos e tente de novo.",
    );
  });

  it("usa a mensagem ou a falha geral", () => {
    expect(mensagemDoErroDeCadastro("outro", "Falhou")).toBe("Falhou");
    expect(mensagemDoErroDeCadastro(undefined, "")).toBe("Não foi possível criar a conta. Tente de novo.");
  });
});

describe("cadastroJaExistente", () => {
  it("só é verdadeiro quando o usuário volta sem identidades", () => {
    expect(cadastroJaExistente({ identities: [] })).toBe(true);
    expect(cadastroJaExistente({ identities: [{}] })).toBe(false);
    expect(cadastroJaExistente({})).toBe(false);
    expect(cadastroJaExistente(null)).toBe(false);
  });
});

describe("mensagemDoErroDeLogin", () => {
  it("traduz os códigos", () => {
    expect(mensagemDoErroDeLogin("invalid_credentials", "x")).toBe("E-mail ou senha incorretos.");
    expect(mensagemDoErroDeLogin("user_banned", "x")).toBe("Seu acesso foi bloqueado. Fale com o administrador.");
    expect(mensagemDoErroDeLogin("x", "Outro")).toBe("Outro");
    expect(mensagemDoErroDeLogin(undefined, "")).toBe("Não foi possível entrar. Tente de novo.");
  });
});
