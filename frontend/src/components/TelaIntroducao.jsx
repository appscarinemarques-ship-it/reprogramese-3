import { accountStorage } from '@/utils/accountStorage';
import React, { useState } from 'react';
import { ArrowRight, Sprout, Scale, Dumbbell, Compass } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const FASES = [
  { nome: 'Desinflamar', semanas: 'Semanas 1–3', Icon: Sprout },
  { nome: 'Reequilibrar', semanas: 'Semanas 4–6', Icon: Scale },
  { nome: 'Fortalecer', semanas: 'Semanas 7–9', Icon: Dumbbell },
  { nome: 'Sustentar', semanas: 'Semanas 10–12', Icon: Compass },
];

const getSaudacao = () => {
  const hora = new Date().getHours();
  if (hora >= 5 && hora < 12) return 'Bom dia';
  if (hora >= 12 && hora < 18) return 'Boa tarde';
  return 'Boa noite';
};

export default function TelaIntroducao({ userId, nomePreferido, onComplete }) {
  const [loading, setLoading] = useState(false);

  const handleContinuar = async () => {
    setLoading(true);
    accountStorage.setItem('introducao_concluida', 'true');
    try {
      await fetch(`${API_URL}/api/user/onboarding/introducao/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId })
      });
    } catch {
      // Registo opcional; a entrada no app não depende dele.
    }
    try { await onComplete(); } finally { setLoading(false); }
  };

  return (
    <div className="rp-intro" data-testid="tela-introducao">
      <section className="rp-intro-card">
        <p className="rp-intro-eyebrow">ReprogrAme-se · Método 4R</p>
        <h1 data-testid="intro-saudacao">{getSaudacao()}, {nomePreferido}.</h1>
        <p className="rp-intro-lead">Emagrecer é o começo. Sustentar é o que transforma.</p>
        <p>
          Nas próximas 12 semanas, você vai construir, passo a passo, uma nova relação com a comida,
          o corpo e você — com ou sem uso das canetas emagrecedoras (GLP-1) — e preservar o que mais importa: saúde, força e autonomia.
        </p>
        <ol className="rp-intro-phases" aria-label="Fases do Método 4R">
          {FASES.map(({ nome, semanas, Icon }) => (
            <li key={nome}><Icon size={22} aria-hidden="true" /><strong>{nome}</strong><small>{semanas}</small></li>
          ))}
        </ol>
        <p className="rp-intro-note">
          Este aplicativo organiza informação e hábitos. Ele não substitui o acompanhamento da sua equipe de saúde
          nem orienta iniciar, alterar ou suspender medicação.
        </p>
        <button type="button" className="rp-intro-cta" onClick={handleContinuar} disabled={loading} data-testid="btn-continuar-introducao">
          {loading ? 'Abrindo…' : 'Começar minha jornada'} <ArrowRight size={18} aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
