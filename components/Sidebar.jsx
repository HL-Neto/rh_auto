import "./Sidebar.css";

const svg = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "1.8",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

const ITENS = [
  {
    id: "bonus",
    href: "/",
    rotulo: "Bônus",
    icone: (
      <svg {...svg}>
        <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
        <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
        <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
        <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
      </svg>
    ),
  },
  {
    id: "cadastro",
    href: "/cadastro",
    rotulo: "Novo vendedor",
    icone: (
      <svg {...svg}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <line x1="19" y1="8" x2="19" y2="14" />
        <line x1="16" y1="11" x2="22" y2="11" />
      </svg>
    ),
  },
  {
    id: "curriculo",
    href: "/curriculo",
    rotulo: "Triagem de currículos",
    icone: (
      <svg {...svg}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="13" y2="17" />
      </svg>
    ),
  },
  {
    id: "desligamento",
    href: "/desligamento",
    rotulo: "TurnOver",
    icone: (
      <svg {...svg}>
        <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
        <polyline points="16 7 22 7 22 13" />
      </svg>
    ),
  },
];

/**
 * Menu lateral comum às telas. Os links usam <a> (recarga completa) porque
 * cada tela carrega o próprio CSS original, com regras diferentes entre telas.
 * `rodape` é o conteúdo do rodapé do menu, que varia por tela.
 */
export default function Sidebar({ ativo, hrefs = {}, rodape }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="brand-logo-img" src="/static/motomar_rh.svg" alt="Motomar · Recursos Humanos" />
      </div>

      <div className="menu-title">Menu</div>

      <nav className="menu" aria-label="Navegação principal">
        {ITENS.map((item) => (
          <a key={item.id} href={hrefs[item.id] ?? item.href} className={item.id === ativo ? "active" : undefined}>
            <span className="menu-icon">{item.icone}</span>
            {item.rotulo}
          </a>
        ))}
      </nav>

      <form method="post" action="/sair" className="sidebar-sair">
        <button type="submit">
          <span className="menu-icon">
            <svg {...svg}>
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </span>
          Sair
        </button>
      </form>

      <div className="sidebar-bottom">{rodape}</div>
    </aside>
  );
}
