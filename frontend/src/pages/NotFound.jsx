import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function NotFound() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <main
      role="main"
      aria-labelledby="not-found-title"
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '2rem',
        background: 'var(--color-background, #F5F2FA)',
        color: 'var(--color-text, #2F2F2F)',
      }}
    >
      <section
        style={{
          width: '100%',
          maxWidth: '620px',
          padding: 'clamp(2rem, 6vw, 4rem)',
          textAlign: 'center',
          background: 'var(--color-card, #FFFFFF)',
          border: '1px solid var(--color-border, #DED4ED)',
          borderRadius: 'var(--border-radius-lg, 16px)',
          boxShadow: 'var(--shadow-md, 0 4px 12px rgba(63, 53, 99, 0.08))',
        }}
      >
        <p style={{ margin: 0, color: 'var(--color-accent, #8E6BBF)', fontWeight: 700 }}>
          Vamos retomar sua jornada
        </p>
        <h1 id="not-found-title" style={{ margin: '0.75rem 0 1rem' }}>
          Página não encontrada
        </h1>
        <p style={{ margin: '0 auto 0.75rem', maxWidth: '46ch' }}>
          O endereço acessado não corresponde a uma página disponível no Método 4R.
        </p>
        <p style={{ margin: '0 auto 1.75rem', maxWidth: '54ch', color: 'var(--color-text-secondary, #6E6E6E)' }}>
          Verifique o link ou volte para a entrada da sua jornada.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          style={{
            border: 0,
            borderRadius: 'var(--border-radius-md, 12px)',
            padding: '0.8rem 1.25rem',
            background: 'var(--color-primary, #5C3B87)',
            color: '#FFFFFF',
            font: 'inherit',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Voltar para o início
        </button>
        <p style={{ margin: '1.5rem 0 0', fontSize: '0.85rem', color: 'var(--color-text-muted, #8B8B8B)', overflowWrap: 'anywhere' }}>
          Você pode continuar de onde parou.
        </p>
      </section>
    </main>
  );
}
