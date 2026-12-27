import React from "react";
import { Link } from "react-router-dom";
import Seo from "@/components/Seo";

export default function PaginaNaoEncontrada() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--cv-ground)", color: "var(--cv-ink)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center" }}>
      <Seo titulo="Página não encontrada" descricao="Este endereço não existe no site da Convecta." noindex />
      <div>
        <p className="cv-olho" style={{ marginBottom: 12 }}>404</p>
        <h1 className="font-heading" style={{ fontSize: 34, marginBottom: 12 }}>Esta página <span className="cv-marca">não existe.</span></h1>
        <p style={{ color: "var(--cv-ink-2)", marginBottom: 28 }}>O endereço pode estar errado ou a página mudou de sítio.</p>
        <Link to="/" style={{ display: "inline-block", padding: "12px 22px", borderRadius: 100, background: "var(--cv-acento)", color: "var(--cv-acento-texto)", fontWeight: 700, textDecoration: "none" }}>Voltar ao início</Link>
      </div>
    </div>
  );
}
