import CadastroForm from "./CadastroForm";
import "./cadastro.css";

import Sidebar from "@/components/Sidebar";

export const metadata = { title: "Motomar · Novo Vendedor" };

export default function Page() {
  return (
    <div className="layout">
      <Sidebar
        ativo="cadastro"
        rodape={
          <div className="system-status">
            <span className="online"></span>
            Sistema conectado
          </div>
        }
      />

      <main className="main">
        <div className="content">
          <header className="page-head">
            <div>
              <h1>
                Novo <span>vendedor</span>
              </h1>
              <p>
                Cadastre as informações comerciais do vendedor. Os dados são armazenados no Firestore e
                usados no cálculo automático de bônus.
              </p>
            </div>

            <div className="status-chip">
              <span className="dot"></span>
              Gestão comercial
            </div>
          </header>

          <div className="livery" aria-hidden="true"></div>

          <div className="breadcrumb">
            <a href="/">Bônus</a>
            <span>/</span>
            <span>Novo vendedor</span>
          </div>

          <div className="form-layout">
            <section className="card">
              <div className="card-header">
                <div className="card-icon red">＋</div>
                <div>
                  <h3>Dados do vendedor</h3>
                  <p>Informações básicas e comerciais</p>
                </div>
              </div>

              <CadastroForm />
            </section>

            <aside className="side-card">
              <div className="side-icon">✓</div>
              <h3>Como funciona?</h3>
              <p>O cadastro alimenta automaticamente o sistema de bônus de vendedores.</p>

              <div className="steps">
                <div className="step">
                  <div className="step-number">01</div>
                  <div>
                    <strong>Cadastro</strong>
                    <span>Informe os dados do vendedor.</span>
                  </div>
                </div>

                <div className="step">
                  <div className="step-number">02</div>
                  <div>
                    <strong>Firestore</strong>
                    <span>Os dados são salvos no banco.</span>
                  </div>
                </div>

                <div className="step">
                  <div className="step-number">03</div>
                  <div>
                    <strong>Cálculo</strong>
                    <span>O bônus é calculado pelo backend.</span>
                  </div>
                </div>
              </div>

              <div className="bonus-box">
                <strong>Bônus automático</strong>
                <span>O valor será calculado conforme a meta e os dados de vendas informados.</span>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
