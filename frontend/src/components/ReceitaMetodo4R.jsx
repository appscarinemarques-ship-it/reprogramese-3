import React, { useState } from 'react';
import { ChevronDown, Heart, Lightbulb } from 'lucide-react';
import { adaptRecipeForMetodo4R } from '@/utils/receitaMetodo4R';

function AccordionHeader({ children, expanded, onClick, color = '#5C3B87' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      style={{
        width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: '0.5rem', padding: 0, border: 0, background: 'transparent', color,
        cursor: 'pointer', textAlign: 'left', font: 'inherit'
      }}
    >
      <span>{children}</span>
      <ChevronDown size={16} style={{ flex: '0 0 auto', transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }} aria-hidden="true" />
    </button>
  );
}

export default function ReceitaMetodo4R({ receita, compact = false, showTips = true, onlyTips = false, semanaId }) {
  const adapted = adaptRecipeForMetodo4R(receita || {}, semanaId);
  const rationales = adapted.rationales || [];
  const tips = adapted.tips || [];
  const faq = adapted.faq || [];
  const [openFaq, setOpenFaq] = useState(null);
  const [tipsOpen, setTipsOpen] = useState(false);

  if (onlyTips && (!showTips || !tips.length)) return null;

  return (
    <div style={{ display: 'grid', gap: compact ? '0.45rem' : '0.65rem' }}>
      {!onlyTips && rationales.length > 0 && <div style={{
        background: compact ? '#F5F2FA' : 'linear-gradient(135deg, #E7F5F1 0%, #E7F5F1 100%)',
        borderRadius: compact ? '8px' : '12px',
        padding: compact ? '0.75rem' : '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.55rem' }}>
          <Heart size={compact ? 15 : 16} color={compact ? '#6D28D9' : '#3D806E'} />
          <span style={{ fontWeight: 700, color: compact ? '#6D28D9' : '#3D806E', fontSize: compact ? '0.78rem' : '0.86rem' }}>
            Como esta receita apoia o Método 4R
          </span>
        </div>
        <div style={{ display: 'grid', gap: compact ? '0.55rem' : '0.75rem' }}>
          {rationales.map((item) => (
            <div key={item.key}>
              <p style={{ margin: '0 0 0.2rem', color: compact ? '#5B21B6' : '#2F5E54', fontSize: compact ? '0.74rem' : '0.82rem', fontWeight: 700 }}>
                {item.question}
              </p>
              <p style={{ margin: 0, color: compact ? '#5D5870' : '#2F5E54', fontSize: compact ? '0.76rem' : '0.84rem', lineHeight: 1.5 }}>
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </div>}

      {!onlyTips && !compact && faq.length > 0 && <div style={{ border: '1px solid #DED4ED', borderRadius: '10px', padding: '0.8rem', background: 'var(--rp-surface)' }}>
        <h4 style={{ margin: '0 0 0.6rem', color: 'var(--rp-plum)' }}>Perguntas nutricionais</h4>
        {faq.map((item, i) => {
          const expanded = openFaq === i;
          return (
            <div key={i} style={{ borderTop: i === 0 ? 0 : '1px solid #EEE8DF', paddingTop: i === 0 ? 0 : '0.6rem', marginTop: i === 0 ? 0 : '0.6rem' }}>
              <AccordionHeader expanded={expanded} onClick={() => setOpenFaq(expanded ? null : i)}>
                <strong>{item.question}</strong>
              </AccordionHeader>
              {expanded && <p style={{ margin: '0.55rem 0 0', color: '#555', lineHeight: 1.5 }}>{item.answer}</p>}
            </div>
          );
        })}
      </div>}
      {!onlyTips && !compact && receita?.nutritionStatus && <p>{receita.nutritionStatus}</p>}
      {showTips && tips.length > 0 && (
        <div style={{
          background: '#FEF9E7',
          borderRadius: compact ? '8px' : '10px',
          padding: compact ? '0.75rem' : '0.9rem',
          borderLeft: '3px solid #5C3B87'
        }}>
          <AccordionHeader expanded={tipsOpen} onClick={() => setTipsOpen(value => !value)} color="#5C3B87">
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: compact ? '0.75rem' : '0.82rem' }}>
            <Lightbulb size={compact ? 14 : 16} color="#5C3B87" />
            Dicas e substituições
            </span>
          </AccordionHeader>
          {tipsOpen && <ul style={{ margin: '0.65rem 0 0', paddingLeft: '1.1rem', color: '#78350F', fontSize: compact ? '0.74rem' : '0.8rem', lineHeight: 1.55 }}>
            {tips.map((tip, index) => <li key={index}>{tip}</li>)}
          </ul>}
        </div>
      )}
    </div>
  );
}
