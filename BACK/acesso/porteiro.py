"""
Porteiro do RH: só entra quem veio do Portal com um passe de uso único
e continua sendo do setor RH, aprovado e não bloqueado.

Usa apenas a biblioteca padrão e o Flask, sem importar o resto do RH.
"""
import html
import json
import os
import re
import secrets
import time
import urllib.error
import urllib.request

from flask import current_app, jsonify, redirect, request, session

ROTAS_LIVRES = ("/entrar", "/entrar/retorno", "/sair", "/login-google", "/oauth2callback", "/logout-google")
PREFIXO_LIVRE = "/static/"
INTERVALO_DE_CONFERENCIA_S = 60
TOLERANCIA_SEM_REDE_S = 300
VALIDADE_DO_ESTADO_S = 300
CHAVES_DA_SESSAO = (
    "acesso_user",
    "acesso_email",
    "acesso_nome",
    "acesso_setor",
    "acesso_conferido_em",
    "acesso_ultima_ok",
)

_HEX64 = re.compile(r"^[0-9a-f]{64}$")

_TEXTOS = {
    "passe_invalido": "O link de entrada venceu ou já foi usado. Entre de novo pelo Portal.",
    "dados_divergentes": "Seus dados mudaram desde o clique. Entre de novo pelo Portal.",
    "pessoa_bloqueada": "Seu acesso foi bloqueado. Fale com o administrador.",
    "indisponivel": "Não foi possível conferir o seu acesso agora. Tente de novo em instantes.",
}
_TEXTO_PADRAO = "Entre pelo Portal Motomar. Só quem é do setor RH e foi aprovado pelo administrador acessa o RH."


class ErroDeRede(Exception):
    """Banco fora do ar, sem conexão, timeout ou erro 5xx."""


class ErroDoBanco(Exception):
    """O banco respondeu com erro 4xx (por exemplo, chave do RH errada)."""


def configuracao():
    cfg = {
        "url": os.getenv("SUPABASE_URL"),
        "anon": os.getenv("SUPABASE_ANON_KEY"),
        "chave": os.getenv("RH_CHAVE_SISTEMA"),
        "portal": os.getenv("PORTAL_URL"),
    }
    if not all(cfg.values()):
        return None
    cfg["url"] = cfg["url"].rstrip("/")
    cfg["portal"] = cfg["portal"].rstrip("/")
    return cfg


def chamar_rpc(nome, corpo, cfg):
    pedido = urllib.request.Request(
        f"{cfg['url']}/rest/v1/rpc/{nome}",
        data=json.dumps(corpo).encode("utf-8"),
        method="POST",
        headers={
            "apikey": cfg["anon"],
            "Authorization": f"Bearer {cfg['anon']}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(pedido, timeout=5) as resposta:
            return json.loads(resposta.read().decode("utf-8"))
    except urllib.error.HTTPError as erro:
        if erro.code >= 500:
            raise ErroDeRede(f"HTTP {erro.code}") from erro
        raise ErroDoBanco(f"HTTP {erro.code}") from erro
    except (urllib.error.URLError, OSError, ValueError) as erro:
        raise ErroDeRede(str(erro)) from erro


def resgatar(passe, estado, cfg):
    linhas = chamar_rpc(
        "resgatar_passe",
        {"p_passe": passe, "p_estado": estado, "p_sistema": "rh", "p_chave": cfg["chave"]},
        cfg,
    )
    if not isinstance(linhas, list) or not linhas or not isinstance(linhas[0], dict):
        raise ErroDoBanco("resposta inesperada")
    return linhas[0]


def conferir(user_id, cfg):
    resultado = chamar_rpc(
        "registrar_acesso_rh",
        {
            "p_chave": cfg["chave"],
            "p_user": user_id,
            "p_ip": request.remote_addr,
            "p_pagina": request.path,
            "p_metodo": request.method,
            "p_user_agent": request.user_agent.string,
        },
        cfg,
    )
    return resultado if isinstance(resultado, str) else ""


def pagina_de_recusa(motivo, portal_url):
    texto = html.escape(_TEXTOS.get(motivo, _TEXTO_PADRAO))
    botao = ""
    if portal_url:
        botao = f'<p><a class="botao" href="{html.escape(portal_url, quote=True)}">Ir para o Portal</a></p>'
    return (
        '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        "<title>Acesso ao RH não liberado</title>"
        "<style>body{font-family:system-ui,sans-serif;background:#f4f4f5;display:flex;"
        "align-items:center;justify-content:center;min-height:100vh;margin:0}"
        ".caixa{background:#fff;padding:2rem;border-radius:12px;max-width:420px;"
        "box-shadow:0 2px 12px rgba(0,0,0,.1);text-align:center}"
        ".botao{display:inline-block;background:#d71920;color:#fff;padding:.7rem 1.4rem;"
        "border-radius:8px;text-decoration:none}</style></head><body>"
        f'<div class="caixa"><h1>Acesso ao RH não liberado</h1><p>{texto}</p>{botao}</div>'
        "</body></html>"
    )


def _limpar_sessao():
    for chave in CHAVES_DA_SESSAO:
        session.pop(chave, None)


def _quer_pagina():
    return request.method == "GET" and "text/html" in request.headers.get("Accept", "")


def _recusar(motivo, cfg):
    portal = cfg["portal"] if cfg else os.getenv("PORTAL_URL", "").rstrip("/") or None
    return pagina_de_recusa(motivo, portal), 403


def _negar_sessao(motivo, cfg):
    """Recusa a requisição de quem já tinha sessão ou não tinha nenhuma."""
    if _quer_pagina():
        return _recusar(motivo, cfg)
    resposta = jsonify({"success": False, "acesso_negado": True})
    resposta.status_code = 401
    return resposta


def instalar_porteiro(app):
    @app.before_request
    def porteiro():
        caminho = request.path
        if caminho in ROTAS_LIVRES or caminho.startswith(PREFIXO_LIVRE):
            return None

        cfg = configuracao()
        if cfg is None:
            return _recusar(None, None)

        if not session.get("acesso_user"):
            if _quer_pagina():
                return redirect("/entrar")
            return _negar_sessao(None, cfg)

        agora = time.time()
        if agora - session.get("acesso_conferido_em", 0) < INTERVALO_DE_CONFERENCIA_S:
            return None

        try:
            resultado = conferir(session["acesso_user"], cfg)
        except ErroDeRede as erro:
            current_app.logger.warning("porteiro: rede fora na conferência (%s)", erro)
            if agora - session.get("acesso_ultima_ok", 0) <= TOLERANCIA_SEM_REDE_S:
                return None
            _limpar_sessao()
            return _negar_sessao("indisponivel", cfg)
        except ErroDoBanco as erro:
            current_app.logger.warning("porteiro: banco recusou a conferência (%s)", erro)
            _limpar_sessao()
            return _negar_sessao("indisponivel", cfg)

        if resultado == "permitido":
            session["acesso_conferido_em"] = agora
            session["acesso_ultima_ok"] = agora
            return None

        _limpar_sessao()
        return _negar_sessao(resultado, cfg)

    @app.route("/entrar")
    def entrar():
        cfg = configuracao()
        if cfg is None:
            return _recusar(None, None)
        if session.get("acesso_user") and time.time() - session.get("acesso_conferido_em", 0) < INTERVALO_DE_CONFERENCIA_S:
            return redirect("/")
        estado = secrets.token_hex(32)
        session["acesso_estado"] = estado
        session["acesso_estado_em"] = time.time()
        return redirect(f"{cfg['portal']}/entrar/rh?estado={estado}")

    @app.route("/entrar/retorno")
    def entrar_retorno():
        cfg = configuracao()
        if cfg is None:
            return _recusar(None, None)
        estado = session.pop("acesso_estado", None)
        estado_em = session.pop("acesso_estado_em", None)
        passe = request.args.get("passe", "")
        if (
            not isinstance(estado, str)
            or not _HEX64.match(estado)
            or not _HEX64.match(passe)
            or not isinstance(estado_em, (int, float))
            or time.time() - estado_em > VALIDADE_DO_ESTADO_S
        ):
            return _recusar("passe_invalido", cfg)
        try:
            linha = resgatar(passe, estado, cfg)
        except (ErroDeRede, ErroDoBanco) as erro:
            current_app.logger.warning("porteiro: falha ao resgatar o passe (%s)", erro)
            return _recusar("indisponivel", cfg)
        if linha.get("resultado") == "chave_invalida":
            # chave do sistema errada no Render: problema de configuração, não de permissão
            current_app.logger.warning("porteiro: resgate recusado (chave_invalida)")
            return _recusar("indisponivel", cfg)
        if linha.get("resultado") != "ok" or not linha.get("user_id"):
            return _recusar(linha.get("resultado"), cfg)
        if linha.get("setor") != "rh":
            current_app.logger.warning("porteiro: resgate ok, mas o setor não é rh")
            return _recusar("sem_permissao", cfg)
        agora = time.time()
        session["acesso_user"] = linha["user_id"]
        session["acesso_email"] = linha.get("email")
        session["acesso_nome"] = linha.get("nome")
        session["acesso_setor"] = linha.get("setor")
        session["acesso_conferido_em"] = agora
        session["acesso_ultima_ok"] = agora
        session.permanent = True
        return redirect("/")

    @app.route("/sair")
    def sair():
        _limpar_sessao()
        session.pop("acesso_estado", None)
        session.pop("acesso_estado_em", None)
        cfg = configuracao()
        if cfg is None:
            return _recusar(None, None)
        return redirect(cfg["portal"])
