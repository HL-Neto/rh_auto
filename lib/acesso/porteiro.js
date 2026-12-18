// Lógica pura do porteiro (proxy). Sem imports e sem dependência do Next,
// para rodar no teste e ser igual no Portal, na Intranet e no RH.

export const TEMPO_LIMITE_MS = 2000;

// IP de quem fez o pedido: x-real-ip, senão o 1º item de x-forwarded-for.
// IP inválido vira null; IPv4 mapeado em IPv6 (::ffff:1.2.3.4) vira IPv4.
export function lerIp(cabecalhos) {
  const real = (cabecalhos.get("x-real-ip") ?? "").trim();
  const encaminhado = (cabecalhos.get("x-forwarded-for") ?? "").split(",")[0].trim();
  let ip = real || encaminhado;
  if (!ip) return null;
  const mapeado = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip);
  if (mapeado) ip = mapeado[1];
  return /^[0-9a-fA-F:.]{2,45}$/.test(ip) ? ip : null;
}

// Pedido que o Next faz só para adiantar a página (não é uma visita de verdade).
export function ehPrefetch(cabecalhos) {
  if (cabecalhos.get("next-router-prefetch") !== null) return true;
  if ((cabecalhos.get("sec-purpose") ?? "").toLowerCase().includes("prefetch")) return true;
  return (cabecalhos.get("purpose") ?? "").toLowerCase().includes("prefetch");
}

// Pedido de página (navegação do navegador ou transição do Next), não de arquivo/API.
export function ehNavegacao(cabecalhos) {
  if (cabecalhos.get("sec-fetch-mode") === "navigate") return true;
  if (cabecalhos.get("rsc") !== null) return true;
  return (cabecalhos.get("accept") ?? "").includes("text/html");
}

// Cookie de sessão do Supabase: sb-<projeto>-auth-token, podendo vir em pedaços (.0, .1...).
export function temCookieDeSessao(nomes) {
  return nomes.some((nome) => /^sb-.+-auth-token(\.\d+)?$/.test(nome));
}

export function ehRotaDeLogin(caminho) {
  return (
    caminho === "/login" ||
    caminho.startsWith("/login/") ||
    caminho === "/criar-conta" ||
    caminho.startsWith("/criar-conta/")
  );
}

// Rotas que o porteiro nunca checa.
export function ehRotaLivre(caminho) {
  return caminho === "/sair";
}

export function decidir({ resultado, logado, caminho, busca }) {
  const noLogin = ehRotaDeLogin(caminho);
  if (resultado === "ip_bloqueado" || resultado === "pessoa_bloqueada") return { tipo: "bloqueado" };
  if (resultado === "sem_permissao") return noLogin ? { tipo: "seguir" } : { tipo: "sem_permissao" };
  if (resultado === "permitido") return { tipo: "seguir" };
  // sem_login ou controle de acesso fora do ar (null): decide só pela sessão
  if (resultado === null && logado) return { tipo: "seguir" };
  if (noLogin) return { tipo: "seguir" };
  return { tipo: "login", destino: caminho + busca };
}

// Para onde ir depois do login: só uma página do próprio sistema, nunca outro site nem /login.
export function destinoDepoisDoLogin(de) {
  if (typeof de !== "string") return "/";
  if (!de.startsWith("/") || /[\x00-\x1f\x7f\\]/.test(de)) return "/";
  try {
    const url = new URL(de, "http://x");
    if (url.origin !== "http://x" || url.pathname.startsWith("//") || ehRotaDeLogin(url.pathname)) return "/";
    // devolve o destino normalizado, nunca a string recebida (ex.: "/..//site.com" viraria "//site.com")
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

// Espera a promessa por no máximo `ms`; estouro ou rejeição viram null (nunca rejeita).
export function comTempoLimite(promessa, ms) {
  let timer;
  const limite = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  const segura = promessa.then(
    (valor) => valor,
    () => null,
  );
  return Promise.race([segura, limite]).finally(() => clearTimeout(timer));
}

const RESULTADOS_VALIDOS = ["permitido", "sem_login", "sem_permissao", "pessoa_bloqueada", "ip_bloqueado"];

// Confere a sessão e registra o acesso, tudo dentro de um prazo único de `ms`. Nunca rejeita.
// - Exceção ou erro (que não seja de rede) ao ler a sessão: não logado (cookie forjado não passa).
// - Falha de rede ou prazo estourado ao ler a sessão: decide pelo nome do cookie.
// - Falha ao registrar: resultado null, mantendo o `logado` já verificado.
// Devolve { logado, resultado, chaveRecusada }.
export async function consultarAcesso({ lerSessao, registrar, ehFalhaDeRede, nomesDosCookies, ms }) {
  const inicio = Date.now();
  const timers = [];

  const esperar = (passo) => {
    const restante = Math.max(0, ms - (Date.now() - inicio));
    const limite = new Promise((resolve) => {
      timers.push(setTimeout(() => resolve({ tipo: "prazo" }), restante));
    });
    const execucao = new Promise((resolve) => {
      try {
        Promise.resolve(passo()).then(
          (valor) => resolve({ tipo: "ok", valor }),
          () => resolve({ tipo: "erro" }),
        );
      } catch {
        resolve({ tipo: "erro" });
      }
    });
    return Promise.race([execucao, limite]);
  };

  try {
    const sessao = await esperar(lerSessao);
    let logado;
    if (sessao.tipo === "prazo") {
      return { logado: temCookieDeSessao(nomesDosCookies), resultado: null, chaveRecusada: false };
    } else if (sessao.tipo === "erro") {
      logado = false;
    } else if (sessao.valor?.error) {
      let rede = false;
      try {
        rede = ehFalhaDeRede(sessao.valor.error);
      } catch {
        rede = false;
      }
      logado = rede ? temCookieDeSessao(nomesDosCookies) : false;
    } else {
      logado = !!sessao.valor?.data?.claims;
    }

    const registro = await esperar(registrar);
    if (registro.tipo !== "ok" || !registro.valor) return { logado, resultado: null, chaveRecusada: false };
    const { data, error } = registro.valor;
    if (error) return { logado, resultado: null, chaveRecusada: error.code === "28000" };
    const resultado = typeof data === "string" && RESULTADOS_VALIDOS.includes(data) ? data : null;
    return { logado, resultado, chaveRecusada: false };
  } catch {
    return { logado: false, resultado: null, chaveRecusada: false };
  } finally {
    timers.forEach((t) => clearTimeout(t));
  }
}

// 604800 s = 7 dias.
export const DURACAO_DA_SESSAO_S = 604800;

// O @supabase/ssr troca o maxAge por 400 dias a cada gravação; isto devolve os 7 dias. Remoção (maxAge 0) continua remoção.
export function comDuracaoDaSessao(opcoes) {
  return { ...opcoes, maxAge: opcoes.maxAge === 0 ? 0 : DURACAO_DA_SESSAO_S };
}

// Opções do cookie de sessão. Objeto novo a cada chamada.
export function opcoesDoCookie({ httpOnly, producao }) {
  return { path: "/", sameSite: "lax", httpOnly, secure: producao, maxAge: DURACAO_DA_SESSAO_S };
}

// Página HTML completa e sem recursos externos, usada nas respostas 403 e 503.
export function paginaDeAviso(tipo) {
  const avisos = {
    bloqueado: { titulo: "Acesso bloqueado", texto: "Fale com o administrador do sistema." },
    sem_permissao: {
      titulo: "Acesso ainda não liberado",
      texto: "Seu acesso a este sistema ainda não foi liberado pelo administrador. Se você acabou de se cadastrar, aguarde a liberação e tente de novo mais tarde.",
    },
    indisponivel: {
      titulo: "Sistema indisponível",
      texto: "O controle de acesso está com problema. Tente de novo em alguns minutos.",
    },
  };
  const { titulo, texto } = avisos[tipo];
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo}</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f4f4f5;color:#18181b;font-family:system-ui,sans-serif}
main{max-width:380px;padding:32px;background:#fff;border-radius:12px;box-shadow:0 2px 12px rgba(0,0,0,.08);text-align:center}
h1{margin:0 0 12px;font-size:22px}
p{margin:0 0 24px;color:#52525b}
button{padding:10px 24px;border:0;border-radius:8px;background:#18181b;color:#fff;font-size:15px;cursor:pointer}
</style>
</head>
<body>
<main>
<h1>${titulo}</h1>
<p>${texto}</p>
<form method="post" action="/sair"><button type="submit">Sair</button></form>
</main>
</body>
</html>`;
}
