import React, { useState, useEffect } from 'react';
import { accountStorage } from '@/utils/accountStorage';
import './PersonalizacaoJornada.css';

const key = 'ponto_de_partida_v1';
const momentos = {
  inicio: 'Estou começando',
  processo: 'Já estou fazendo mudanças',
  retomada: 'Quero retomar',
  manutencao: 'Quero manter minhas conquistas',
};
export const focos = {
  sono: 'Sono e energia',
  refeicoes: 'Organização das refeições',
  fome: 'Fome e saciedade',
  movimento: 'Movimento e força',
  constancia: 'Constância',
};

export function readPontoDePartida() {
  try {
    return JSON.parse(accountStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}

export default function PontoDePartida() {
  const [answers, setAnswers] = useState(readPontoDePartida);
  const [status, setStatus] = useState('');
  useEffect(() => {
    const refresh = () => setAnswers(readPontoDePartida());
    window.addEventListener('rp:account-sync-pulled', refresh);
    return () => window.removeEventListener('rp:account-sync-pulled', refresh);
  }, []);
  function update(field, value) {
    const next = { ...answers, [field]: value };
    setAnswers(next);
    try {
      accountStorage.setItem(key, JSON.stringify(next));
      setStatus('Preferência guardada. A sincronização ocorre quando houver conexão.');
    } catch {
      setStatus('Não foi possível guardar a preferência. Tente selecionar novamente.');
    }
  }
  return <details className="rp-start-point">
    <summary>Meu ponto de partida <small>Opcional</small></summary>
    <p>Escolha o que faz sentido para você hoje. Suas respostas orientam a sugestão na tela Início.</p>
    {[
      ['momento', 'Em que momento você está?', momentos],
      ['dificuldade', 'O que mais dificulta sua rotina hoje?', focos],
      ['prioridade', 'O que você quer priorizar nesta semana?', focos],
    ].map(([field, label, options]) => <label key={field}>
      {label}
      <select value={answers[field] || ''} onChange={event => update(field, event.target.value)}>
        <option value="">Sem preferência</option>
        {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>)}
    <small role="status">{status}</small>
  </details>;
}
