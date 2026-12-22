import os
import unittest

from flask import Flask, render_template, session

FRONT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "FRONT"))


def renderizar(**sessao):
    """Desenha o bloco de quem está logado com a sessão dada (como o porteiro a deixa)."""
    app = Flask(__name__, template_folder=FRONT_DIR)
    app.secret_key = "teste"
    with app.test_request_context("/"):
        session.update(sessao)
        return render_template("_conta_logada.html")


class TestContaLogada(unittest.TestCase):

    def test_mostra_o_nome_em_destaque_e_o_email_embaixo(self):
        html = renderizar(acesso_user="u1", acesso_nome="Ana Souza", acesso_email="ana@motomar.com.br")
        self.assertIn('class="conta-logada-nome"', html)
        self.assertIn("Ana Souza", html)
        self.assertIn('class="conta-logada-email"', html)
        self.assertIn("ana@motomar.com.br", html)
        self.assertLess(html.index("Ana Souza"), html.index("ana@motomar.com.br"))
        self.assertIn(">A<", html)  # a inicial na bolinha

    def test_sem_nome_o_email_vira_o_nome_e_nao_se_repete(self):
        html = renderizar(acesso_user="u1", acesso_nome=None, acesso_email="caio@motomar.com.br")
        self.assertEqual(html.count("caio@motomar.com.br"), 2)  # o texto e o title do nome
        self.assertNotIn('class="conta-logada-email"', html)

    def test_sem_sessao_nao_mostra_nada(self):
        self.assertEqual(renderizar().strip(), "")

    def test_o_nome_nao_vira_html(self):
        html = renderizar(acesso_user="u1", acesso_nome="<b>Ana</b>", acesso_email="a@b.c")
        self.assertNotIn("<b>Ana</b>", html)
        self.assertIn("&lt;b&gt;Ana&lt;/b&gt;", html)

    def test_as_quatro_telas_incluem_o_bloco(self):
        for tela in ("index", "cadastro", "curriculo", "desligamento"):
            with open(os.path.join(FRONT_DIR, f"{tela}.html"), encoding="utf-8") as arquivo:
                texto = arquivo.read()
            self.assertTrue('{% include "_conta_logada.html" %}' in texto, f"{tela}: falta o include")
            self.assertTrue('href="/static/conta-logada.css"' in texto, f"{tela}: falta o estilo")


if __name__ == "__main__":
    unittest.main()
