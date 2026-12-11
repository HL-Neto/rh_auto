"use client";

import { useEffect } from "react";

/** Tela de carregamento em tela cheia. `estado`: { titulo, mensagem } ou null. */
export default function LoadingOverlay({ estado }) {
  const ativo = Boolean(estado);

  useEffect(() => {
    document.body.classList.toggle("loading-active", ativo);
    return () => document.body.classList.remove("loading-active");
  }, [ativo]);

  return (
    <div className={`loading-screen${ativo ? " active" : ""}`} aria-live="polite" aria-busy={ativo}>
      <div className="loading-content">
        <div className="loading-logo">
          MOTO<span>MAR</span>
        </div>
        <div className="loader"></div>
        <h2>{estado?.titulo ?? "Processando..."}</h2>
        <p>{estado?.mensagem ?? "Aguarde enquanto o sistema executa sua solicitação."}</p>
        <div className="loading-progress">
          <span></span>
        </div>
      </div>
    </div>
  );
}
