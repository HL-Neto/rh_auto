import os
import re
import unittest

FRONT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "FRONT"))
FORMULARIO = "https://rh-form.onrender.com"


def ler_turnover():
    with open(os.path.join(FRONT_DIR, "desligamento.html"), encoding="utf-8") as arquivo:
        return arquivo.read()


class TestTurnover(unittest.TestCase):

    def test_tem_o_link_do_formulario_de_desligamento(self):
        link = re.search(r'<a\b([^>]*)href="' + re.escape(FORMULARIO) + r'/?"([^>]*)>(.*?)</a>', ler_turnover(), re.S)
        self.assertIsNotNone(link, "falta o link do formulário de desligamento")
        atributos = link.group(1) + link.group(2)
        self.assertIn("Formulário de desligamento", link.group(3))
        self.assertIn('target="_blank"', atributos)
        self.assertIn('rel="noopener noreferrer"', atributos)


if __name__ == "__main__":
    unittest.main()
