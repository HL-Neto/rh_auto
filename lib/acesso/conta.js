// Regras puras de cadastro e de mensagens de erro (sem rede, sem Supabase).

const MSG = {
  nome: "Informe o seu nome completo.",
  email: "Informe o seu e-mail.",
  emailInvalido: "Informe um e-mail válido.",
  telefone: "Informe o seu telefone.",
  senhaCurta: "A senha precisa ter pelo menos 8 caracteres.",
  senhasDiferentes: "As senhas não conferem.",
  emailUsado: "Este e-mail já tem cadastro. Entre com a sua senha.",
  limite: "Muitas tentativas. Espere alguns minutos e tente de novo.",
  falhaCadastro: "Não foi possível criar a conta. Tente de novo.",
  credenciais: "E-mail ou senha incorretos.",
  banida: "Seu acesso foi bloqueado. Fale com o administrador.",
  falhaLogin: "Não foi possível entrar. Tente de novo.",
};

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarCadastro(d) {
  if (!d.nome.trim()) return MSG.nome;
  if (!d.email.trim()) return MSG.email;
  if (!FORMATO_EMAIL.test(d.email.trim())) return MSG.emailInvalido;
  if (!d.telefone.trim()) return MSG.telefone;
  if (d.senha.length < 8) return MSG.senhaCurta;
  if (d.senha !== d.confirmacao) return MSG.senhasDiferentes;
  return null;
}

export function mensagemDoErroDeCadastro(codigo, mensagem) {
  if (codigo === "user_already_exists" || codigo === "email_exists") return MSG.emailUsado;
  if (codigo === "weak_password") return MSG.senhaCurta;
  if (codigo === "over_request_rate_limit" || codigo === "over_email_send_rate_limit") return MSG.limite;
  return mensagem || MSG.falhaCadastro;
}

// Com "Confirm email" ligado, signUp de um e-mail existente não dá erro: volta um usuário sem identidades.
export function cadastroJaExistente(user) {
  return Array.isArray(user?.identities) && user.identities.length === 0;
}

export function mensagemDoErroDeLogin(codigo, mensagem) {
  if (codigo === "invalid_credentials") return MSG.credenciais;
  if (codigo === "user_banned") return MSG.banida;
  return mensagem || MSG.falhaLogin;
}
