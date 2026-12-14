import React from 'react';
import { Lock, Crown, ArrowRight, X } from 'lucide-react';

export default function UpgradeModal({ isOpen, onClose, onUpgrade, feature }) {
  if (!isOpen) return null;

  const features = {
    default: {
      title: 'Conteúdo Exclusivo',
      description: 'Acesse todo o conteúdo do programa completo'
    },
    semanas: {
      title: 'Semanas 2, 3 e 4',
      description: 'Continue sua jornada de transformação com os próximos módulos'
    },
    hormonios: {
      title: 'Guia Hormonal Completo',
      description: 'Entenda profundamente como seus hormônios funcionam'
    },
    rituais: {
      title: 'Rituais Avançados',
      description: 'Rituais personalizados para sua fase do ReprogrAme-se 4 Fases'
    },
    cartas_completas: {
      title: 'Todas as 20 Cartas',
      description: 'Acesse a coleção completa de cartas de reflexão e transformação'
    }
  };

  const currentFeature = features[feature] || features.default;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.6)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1rem'
    }} onClick={onClose}>
      <div style={{
        background: 'white',
        borderRadius: '20px',
        maxWidth: '420px',
        width: '100%',
        overflow: 'hidden',
        position: 'relative'
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #5C3B87 0%, #6F3AA0 100%)',
          padding: '2rem',
          textAlign: 'center',
          color: 'white'
        }}>
          <button
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={18} color="white" />
          </button>

          <div style={{
            width: '64px',
            height: '64px',
            background: 'rgba(255,255,255,0.15)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1rem'
          }}>
            <Crown size={32} color="#CCFF00" />
          </div>

          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: 700,
            marginBottom: '0.5rem',
            fontFamily: "'Playfair Display', serif"
          }}>
            {currentFeature.title}
          </h2>
          <p style={{ opacity: 0.9, fontSize: '0.95rem' }}>
            {currentFeature.description}
          </p>
        </div>

        {/* Body */}
        <div style={{ padding: '2rem' }}>
          <p style={{
            textAlign: 'center',
            color: '#5D5870',
            fontSize: '0.95rem',
            marginBottom: '1.5rem'
          }}>
            Este conteúdo faz parte do <strong style={{ color: '#5C3B87' }}>Plano Completo</strong>
          </p>

          {/* Benefícios */}
          <div style={{ marginBottom: '1.5rem' }}>
            {[
              'Acesso à jornada de 12 semanas',
              'Guia Hormonal detalhado',
              'Rituais personalizados',
              'Suporte via WhatsApp'
            ].map((item, idx) => (
              <div key={idx} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem 0',
                borderBottom: idx < 3 ? '1px solid #F0F0F0' : 'none'
              }}>
                <div style={{
                  width: '20px',
                  height: '20px',
                  background: '#E7F5F1',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <span style={{ color: '#5A9E8C', fontSize: '0.75rem' }}>✓</span>
                </div>
                <span style={{ color: '#5C3B87', fontSize: '0.9rem' }}>{item}</span>
              </div>
            ))}
          </div>

          {/* CTA */}
          <button
            onClick={onUpgrade}
            style={{
              width: '100%',
              padding: '1rem',
              background: '#5C3B87',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem'
            }}
            data-testid="upgrade-btn"
          >
            Ver Planos
            <ArrowRight size={18} />
          </button>

          <p style={{
            textAlign: 'center',
            color: '#B8977C',
            fontSize: '0.8rem',
            marginTop: '1rem'
          }}>
            Cancele quando quiser • Sem compromisso
          </p>
        </div>
      </div>
    </div>
  );
}
