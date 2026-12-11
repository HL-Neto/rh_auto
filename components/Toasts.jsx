"use client";

import { useCallback, useRef, useState } from "react";

const ICONES = { success: "✓", error: "!" };

/** Lista de avisos e a função mostrar(tipo, titulo, mensagem); cada aviso some em 6 s. */
export function useToasts() {
  const [toasts, setToasts] = useState([]);
  const proximoId = useRef(0);

  const mostrar = useCallback((tipo, titulo, mensagem) => {
    const id = ++proximoId.current;
    setToasts((lista) => [...lista, { id, tipo, titulo, mensagem }]);
    setTimeout(() => setToasts((lista) => lista.filter((t) => t.id !== id)), 6000);
  }, []);

  return [toasts, mostrar];
}

export default function Toasts({ toasts }) {
  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tipo}`}>
          <div className="toast-icon">{ICONES[t.tipo] ?? "i"}</div>
          <div>
            <strong>{t.titulo}</strong>
            <p>{t.mensagem}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
