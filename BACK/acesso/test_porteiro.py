import os
import time
import unittest
from unittest import mock

from flask import Flask, session

from BACK.acesso import porteiro
from BACK.acesso.porteiro import (
    CHAVES_DA_SESSAO,
    ErroDeRede,
    ErroDoBanco,
    instalar_porteiro,
)

AMBIENTE = {
    "SUPABASE_URL": "https://banco.test",
    "SUPABASE_ANON_KEY": "anon",
    "RH_CHAVE_SISTEMA": "chave",
    "PORTAL_URL": "https://portal.test/",
}
CHAVES_DO_AMBIENTE = tuple(AMBIENTE)
HTML = {"Accept": "text/html"}
PASSE = "a" * 64
ESTADO = "b" * 64
RECUSA = "Acesso ao RH não liberado"
TEXTO_PASSE_INVALIDO = "O link de entrada venceu ou já foi usado. Entre de novo pelo Portal."
TEXTO_INDISPONIVEL = "Não foi possível conferir o seu acesso agora. Tente de novo em instantes."
LINHA_OK = {"resultado": "ok", "user_id": "u1", "email": "a@b", "nome": "Ana", "setor": "rh"}


def criar_app():
    app = Flask(__name__)
    app.secret_key = "teste"
    instalar_porteiro(app)

    @app.route("/")
    def inicio():
        return "inicio"

    @app.route("/cadastrar", methods=["POST"])
    def cadastrar():
        return "cadastrado"

    @app.route("/static/x.css")
    def css():
        return "css"

    @app.route("/login-google")
    def login_google():
        return "google"

    return app


class PorteiroTest(unittest.TestCase):
    def setUp(self):
        self.app = criar_app()
        self.client = self.app.test_client()
        env = mock.patch.dict(os.environ, AMBIENTE)
        env.start()
        self.addCleanup(env.stop)

    def logar(self, **extra):
        agora = time.time()
        with self.client.session_transaction() as s:
            s["acesso_user"] = "u1"
            s["acesso_email"] = "a@b"
            s["acesso_nome"] = "Ana"
            s["acesso_setor"] = "rh"
            s["acesso_conferido_em"] = agora
            s["acesso_ultima_ok"] = agora
            for chave, valor in extra.items():
                s[chave] = valor

    def test_sem_configuracao_fecha_tudo(self):
        with mock.patch.dict(os.environ, {}, clear=False):
            for nome in CHAVES_DO_AMBIENTE:
                os.environ.pop(nome, None)
            r = self.client.get("/")
        self.assertEqual(r.status_code, 403)
        self.assertIn(RECUSA, r.get_data(as_text=True))

    def test_sem_sessao_pagina_vai_para_entrar_e_post_recebe_401(self):
        r = self.client.get("/", headers=HTML)
        self.assertEqual(r.status_code, 302)
        self.assertTrue(r.headers["Location"].endswith("/entrar"))
        r = self.client.post("/cadastrar")
        self.assertEqual(r.status_code, 401)
        self.assertEqual(r.get_json(), {"success": False, "acesso_negado": True})

    def test_rotas_livres_passam_sem_sessao(self):
        self.assertEqual(self.client.get("/static/x.css").get_data(as_text=True), "css")
        self.assertEqual(self.client.get("/login-google").get_data(as_text=True), "google")

    def test_entrar_manda_ao_portal_com_estado(self):
        r = self.client.get("/entrar")
        self.assertEqual(r.status_code, 302)
        destino = r.headers["Location"]
        self.assertRegex(destino, r"^https://portal\.test/entrar/rh\?estado=[0-9a-f]{64}$")
        with self.client.session_transaction() as s:
            self.assertEqual(destino.split("estado=")[1], s["acesso_estado"])

    def test_retorno_ok_abre_sessao(self):
        with self.client.session_transaction() as s:
            s["acesso_estado"] = ESTADO
            s["acesso_estado_em"] = time.time()
        with mock.patch.object(porteiro, "chamar_rpc", return_value=[LINHA_OK]) as rpc:
            r = self.client.get("/entrar/retorno?passe=" + PASSE)
        self.assertEqual(r.status_code, 302)
        self.assertTrue(r.headers["Location"].endswith("/"))
        nome, corpo, _ = rpc.call_args[0]
        self.assertEqual(nome, "resgatar_passe")
        self.assertEqual(corpo["p_passe"], PASSE)
        self.assertEqual(corpo["p_estado"], ESTADO)
        with self.client.session_transaction() as s:
            self.assertEqual(s["acesso_user"], "u1")
            self.assertEqual(s["acesso_setor"], "rh")
            self.assertNotIn("acesso_estado", s)

    def test_retorno_sem_estado_recusa_sem_chamar_o_banco(self):
        with mock.patch.object(porteiro, "chamar_rpc") as rpc:
            r = self.client.get("/entrar/retorno?passe=" + PASSE)
        self.assertEqual(r.status_code, 403)
        self.assertIn(TEXTO_PASSE_INVALIDO, r.get_data(as_text=True))
        rpc.assert_not_called()

    def test_retorno_com_estado_vencido_recusa_sem_chamar_o_banco(self):
        for em in (time.time() - 301, None):
            with self.client.session_transaction() as s:
                s["acesso_estado"] = ESTADO
                s.pop("acesso_estado_em", None)
                if em is not None:
                    s["acesso_estado_em"] = em
            with mock.patch.object(porteiro, "chamar_rpc") as rpc:
                r = self.client.get("/entrar/retorno?passe=" + PASSE)
            self.assertEqual(r.status_code, 403)
            self.assertIn(TEXTO_PASSE_INVALIDO, r.get_data(as_text=True))
            rpc.assert_not_called()
            with self.client.session_transaction() as s:
                self.assertNotIn("acesso_estado", s)
                self.assertNotIn("acesso_estado_em", s)

    def test_retorno_passe_ja_usado_recusa(self):
        with self.client.session_transaction() as s:
            s["acesso_estado"] = ESTADO
            s["acesso_estado_em"] = time.time()
        linha = {"resultado": "passe_invalido", "user_id": None, "email": None, "nome": None, "setor": None}
        with mock.patch.object(porteiro, "chamar_rpc", return_value=[linha]):
            r = self.client.get("/entrar/retorno?passe=" + PASSE)
        self.assertEqual(r.status_code, 403)
        self.assertIn(TEXTO_PASSE_INVALIDO, r.get_data(as_text=True))
        with self.client.session_transaction() as s:
            self.assertNotIn("acesso_user", s)

    def test_retorno_chave_invalida_recusa_como_indisponivel(self):
        with self.client.session_transaction() as s:
            s["acesso_estado"] = ESTADO
            s["acesso_estado_em"] = time.time()
        linha = {"resultado": "chave_invalida", "user_id": None, "email": None, "nome": None, "setor": None}
        with mock.patch.object(porteiro, "chamar_rpc", return_value=[linha]):
            r = self.client.get("/entrar/retorno?passe=" + PASSE)
        self.assertEqual(r.status_code, 403)
        self.assertIn(TEXTO_INDISPONIVEL, r.get_data(as_text=True))
        with self.client.session_transaction() as s:
            self.assertNotIn("acesso_user", s)

    def test_retorno_ok_com_setor_diferente_de_rh_recusa(self):
        for setor in ("caixa", None):
            with self.client.session_transaction() as s:
                s["acesso_estado"] = ESTADO
                s["acesso_estado_em"] = time.time()
            with mock.patch.object(porteiro, "chamar_rpc", return_value=[{**LINHA_OK, "setor": setor}]):
                r = self.client.get("/entrar/retorno?passe=" + PASSE)
            self.assertEqual(r.status_code, 403)
            with self.client.session_transaction() as s:
                for chave in CHAVES_DA_SESSAO:
                    self.assertNotIn(chave, s)

    def test_retorno_com_erro_do_banco_ou_rede_recusa_indisponivel(self):
        for erro in (ErroDoBanco("x"), ErroDeRede("y")):
            with self.client.session_transaction() as s:
                s["acesso_estado"] = ESTADO
                s["acesso_estado_em"] = time.time()
            with mock.patch.object(porteiro, "chamar_rpc", side_effect=erro):
                r = self.client.get("/entrar/retorno?passe=" + PASSE)
            self.assertEqual(r.status_code, 403)
            self.assertIn(TEXTO_INDISPONIVEL, r.get_data(as_text=True))

    def test_conferencia_so_depois_de_60s(self):
        agora = time.time()
        self.logar(acesso_conferido_em=agora - 30)
        with mock.patch.object(porteiro, "conferir", return_value="permitido") as conf:
            self.assertEqual(self.client.get("/").status_code, 200)
            conf.assert_not_called()
        self.logar(acesso_conferido_em=agora - 61)
        with mock.patch.object(porteiro, "conferir", return_value="permitido") as conf:
            self.assertEqual(self.client.get("/").status_code, 200)
            conf.assert_called_once()
        with self.client.session_transaction() as s:
            self.assertGreater(s["acesso_conferido_em"], agora - 5)

    def test_conferencia_recusada_limpa_a_sessao(self):
        self.logar(acesso_conferido_em=time.time() - 61)
        with mock.patch.object(porteiro, "conferir", return_value="sem_permissao"):
            r = self.client.get("/", headers=HTML)
        self.assertEqual(r.status_code, 403)
        with self.client.session_transaction() as s:
            for chave in CHAVES_DA_SESSAO:
                self.assertNotIn(chave, s)

    def test_conferencia_com_erro_do_banco_recusa(self):
        self.logar(acesso_conferido_em=time.time() - 61)
        with mock.patch.object(porteiro, "conferir", side_effect=ErroDoBanco("chave")):
            r = self.client.get("/", headers=HTML)
        self.assertEqual(r.status_code, 403)
        self.assertIn(TEXTO_INDISPONIVEL, r.get_data(as_text=True))
        with self.client.session_transaction() as s:
            for chave in CHAVES_DA_SESSAO:
                self.assertNotIn(chave, s)

    def test_rede_fora_tolera_5_minutos(self):
        agora = time.time()
        self.logar(acesso_conferido_em=agora - 61, acesso_ultima_ok=agora - 120)
        with mock.patch.object(porteiro, "conferir", side_effect=ErroDeRede("x")):
            self.assertEqual(self.client.get("/", headers=HTML).status_code, 200)
        self.logar(acesso_conferido_em=agora - 400, acesso_ultima_ok=agora - 301)
        with mock.patch.object(porteiro, "conferir", side_effect=ErroDeRede("x")):
            r = self.client.get("/", headers=HTML)
        self.assertEqual(r.status_code, 403)
        self.assertIn(TEXTO_INDISPONIVEL, r.get_data(as_text=True))

    def test_sair_limpa_e_manda_ao_portal(self):
        self.logar()
        with self.client.session_transaction() as s:
            s["google_token"] = "mantem"
        r = self.client.get("/sair")
        self.assertEqual(r.status_code, 302)
        self.assertEqual(r.headers["Location"], "https://portal.test")
        with self.client.session_transaction() as s:
            self.assertFalse([k for k in s if k.startswith("acesso_")])
            self.assertEqual(s["google_token"], "mantem")


if __name__ == "__main__":
    unittest.main()
