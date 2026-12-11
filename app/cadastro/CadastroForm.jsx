"use client";

import { useState } from "react";

const CAMPOS_NUMERICOS = [
  { id: "meta", rotulo: "Meta de motos", exemplo: "Ex: 35" },
  { id: "motos", rotulo: "Motos vendidas", exemplo: "Ex: 40" },
  { id: "pops", rotulo: "POPs", exemplo: "Ex: 10" },
  { id: "vendas_card", rotulo: "Vendas no cartão", exemplo: "Ex: 15" },
  { id: "vendas_other", rotulo: "Outras vendas", exemplo: "Ex: 20" },
];

export default function CadastroForm() {
  const [enviando, setEnviando] = useState(false);

  async function cadastrar(evento) {
    evento.preventDefault();
    const dados = Object.fromEntries(new FormData(evento.currentTarget));
    setEnviando(true);

    try {
      const resposta = await fetch("/api/vendedores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
      });
      const corpo = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        throw new Error(corpo.message || `O servidor respondeu com o status ${resposta.status}.`);
      }

      // Volta para a tela de bônus mostrando o vendedor cadastrado.
      window.location.href = `/?nome=${encodeURIComponent(dados.nome.trim())}`;
    } catch (erro) {
      console.error("Erro ao cadastrar vendedor", erro);
      window.alert(`Não foi possível cadastrar o vendedor. ${erro.message}`);
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={cadastrar}>
      <div className="form-grid">
        <div className="form-group full">
          <label htmlFor="nome">
            Nome do vendedor <span className="required">*</span>
          </label>
          <input type="text" id="nome" name="nome" placeholder="Digite o nome completo" autoComplete="name" required />
          <span className="field-hint">Utilize o nome completo conforme o cadastro da empresa.</span>
        </div>

        <div className="form-group">
          <label htmlFor="tipo">
            Tipo de vendedor <span className="required">*</span>
          </label>
          <select id="tipo" name="tipo" required defaultValue="">
            <option value="">Selecione o tipo</option>
            <option value="interno">INTERNO</option>
            <option value="externo">EXTERNO</option>
            <option value="online">ONLINE</option>
          </select>
        </div>

        {CAMPOS_NUMERICOS.map((campo) => (
          <div className="form-group" key={campo.id}>
            <label htmlFor={campo.id}>
              {campo.rotulo} <span className="required">*</span>
            </label>
            <input type="number" id={campo.id} name={campo.id} min="0" placeholder={campo.exemplo} required />
          </div>
        ))}
      </div>

      <div className="button-area">
        <a href="/" className="cancel-button">
          Cancelar
        </a>

        <button type="submit" disabled={enviando}>
          {enviando ? "Cadastrando..." : "Cadastrar vendedor"}
        </button>
      </div>
    </form>
  );
}
