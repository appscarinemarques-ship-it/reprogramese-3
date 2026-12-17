import PontoDePartida from './PontoDePartida';
import { accountStorage } from '@/utils/accountStorage';
import React, { useState } from 'react';
import { toast } from 'sonner';
import TelaIntroducao from '@/components/TelaIntroducao';
import usePWA from '@/hooks/usePWA';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const InstalarAppOpcional = () => {
  const { isInstallable, isInstalled, installApp } = usePWA();
  if (!isInstallable || isInstalled) return null;
  return (
    <div className="rp-perfil-instalar" data-testid="perfil-instalar-app" style={{ margin: '4px 0 16px', padding: '12px 14px', border: '1px solid var(--rp-line, #e5dfe7)', borderRadius: '12px' }}>
      <strong style={{ display: 'block', fontSize: '15px' }}>Instale o App <span style={{ fontWeight: 400, opacity: 0.7 }}>(opcional)</span></strong>
      <span style={{ display: 'block', fontSize: '13px', margin: '2px 0 10px', opacity: 0.8 }}>Acesse suas receitas e planejamento offline, direto da sua tela inicial!</span>
      <button type="button" onClick={installApp} data-testid="perfil-instalar-app-button" style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid currentColor', background: 'transparent', color: 'inherit', cursor: 'pointer', fontWeight: 600 }}>Instalar agora</button>
    </div>
  );
};

const OBJETIVOS = [
  'Emagrecer com saúde',
  'Manter o peso após emagrecer',
  'Preservar massa muscular e força',
  'Mais energia e equilíbrio metabólico',
];

const USO_GLP1 = [
  { value: 'uso_atual', label: 'Uso atualmente' },
  { value: 'ja_usei', label: 'Já usei' },
  { value: 'nao_uso', label: 'Não uso' },
];

export const calcularImc = (peso, altura) => {
  const p = parseFloat(peso);
  const a = parseFloat(altura) / 100;
  if (!(p > 0) || !(a > 0)) return null;
  return p / (a * a);
};

const Campo = ({ label, children, opcional }) => (
  <label className="rp-perfil-field">
    <span>{label}{opcional ? <small> (opcional)</small> : ' *'}</span>
    {children}
  </label>
);

const Escolha = ({ legend, options, value, onChange, testid }) => (
  <fieldset className="rp-perfil-field">
    <legend>{legend} *</legend>
    <div className="rp-perfil-options">
      {options.map(opt => {
        const v = opt.value ?? opt;
        const label = opt.label ?? opt;
        return (
          <button key={v} type="button" aria-pressed={value === v} className={value === v ? 'is-selected' : ''}
            onClick={() => onChange(v)} data-testid={`${testid}-${v.replace(/\s+/g, '-').toLowerCase()}`}>
            {label}
          </button>
        );
      })}
    </div>
  </fieldset>
);

const FluxoConfiguracaoObrigatorio = ({ userId, etapasCompletas, onComplete }) => {
  const [etapa, setEtapa] = useState(etapasCompletas?.includes(2) ? 3 : 2);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [dados, setDados] = useState({
    nome: '', data_nascimento: '', whatsapp: '', peso: '', altura: '', objetivo: '', uso_glp1: ''
  });
  const set = (campo) => (valor) => setDados(prev => ({ ...prev, [campo]: valor }));
  const imc = calcularImc(dados.peso, dados.altura);

  const postJson = async (path, body) => {
    const resp = await fetch(`${API_URL}/api/configuracao/${path}/${userId}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      throw new Error(data.detail || 'Não foi possível salvar o perfil.');
    }
    return resp.json();
  };

  const salvarPerfil = async () => {
    if (!dados.nome.trim() || !dados.data_nascimento || !dados.peso || !dados.altura) {
      setErro('Preencha nome, data de nascimento, peso e altura.');
      return;
    }
    if (!imc || dados.altura < 100 || dados.altura > 230 || dados.peso < 30 || dados.peso > 350) {
      setErro('Confira o peso (kg) e a altura (cm).');
      return;
    }
    if (!dados.objetivo) { setErro('Escolha o seu objetivo principal.'); return; }
    if (!dados.uso_glp1) { setErro('Informe se faz uso das canetas emagrecedoras (GLP-1).'); return; }

    setLoading(true);
    setErro('');
    try {
      await postJson('etapa1', {
        nome: dados.nome.trim(), data_nascimento: dados.data_nascimento,
        whatsapp: dados.whatsapp.trim(), objetivo_principal: dados.objetivo
      });
      await postJson('etapa2', {
        peso: parseFloat(dados.peso), altura: parseFloat(dados.altura),
        uso_glp1: dados.uso_glp1, sintomas: []
      });
      accountStorage.setItem('nome_preferido', dados.nome.trim());
      accountStorage.setItem('onboarding_dados_perfil', JSON.stringify({
        nome: dados.nome.trim(), data_nascimento: dados.data_nascimento, peso: dados.peso, altura: dados.altura,
        imc: Number(imc.toFixed(1)), objetivo: dados.objetivo, uso_glp1: dados.uso_glp1, sintomas: []
      }));
      toast.success('Perfil configurado!');
      setEtapa(3);
    } catch (error) {
      setErro(error.message || 'Erro ao conectar com o servidor.');
    }
    setLoading(false);
  };

  const handleIntroducaoComplete = async () => {
    try {
      await postJson('etapa3', {
        meta_selecionada: dados.objetivo || 'Emagrecer com saúde',
        frase_intencao: 'Iniciando o Método 4R'
      });
    } catch (error) {
      toast.error('Não foi possível salvar a configuração. Tente novamente.');
      return;
    }
    accountStorage.setItem('menopausa_config_complete', 'true');
    onComplete();
  };

  if (etapa === 3) {
    return <TelaIntroducao userId={userId} nomePreferido={dados.nome || accountStorage.getItem('nome_preferido') || 'você'} onComplete={handleIntroducaoComplete} />;
  }

  return (
    <div className="rp-perfil" data-testid="perfil-inicial">
      <form className="rp-perfil-card" onSubmit={(e) => { e.preventDefault(); salvarPerfil(); }} noValidate>
        <p className="rp-intro-eyebrow">Seu ponto de partida</p>
        <h1>Vamos conhecer você</h1>
        <p className="rp-perfil-lead">Estes dados personalizam a sua jornada de emagrecimento e manutenção. Você pode atualizá-los depois.</p>

        <Campo label="Nome">
          <input type="text" value={dados.nome} onChange={e => set('nome')(e.target.value)} placeholder="Como gostaria de ser chamada?" data-testid="input-nome" />
        </Campo>
        <Campo label="Data de nascimento">
          <input type="date" value={dados.data_nascimento} onChange={e => set('data_nascimento')(e.target.value)} data-testid="input-nascimento" />
        </Campo>
        <div className="rp-perfil-grid">
          <Campo label="Peso atual (kg)">
            <input type="number" inputMode="decimal" min="30" max="350" value={dados.peso} onChange={e => set('peso')(e.target.value)} placeholder="Ex.: 78" data-testid="input-peso" />
          </Campo>
          <Campo label="Altura (cm)">
            <input type="number" inputMode="numeric" min="100" max="230" value={dados.altura} onChange={e => set('altura')(e.target.value)} placeholder="Ex.: 165" data-testid="input-altura" />
          </Campo>
        </div>
        <div className="rp-perfil-imc" role="status" data-testid="perfil-imc">
          {imc ? <><strong>IMC {imc.toFixed(1).replace('.', ',')}</strong><small>Referência informativa calculada com peso e altura. Não é diagnóstico.</small></>
            : <small>Informe peso e altura para ver o seu IMC.</small>}
        </div>
        <Escolha legend="Objetivo principal" options={OBJETIVOS} value={dados.objetivo} onChange={set('objetivo')} testid="objetivo" />
        <Escolha legend="Faz uso das canetas emagrecedoras (GLP-1)?" options={USO_GLP1} value={dados.uso_glp1} onChange={set('uso_glp1')} testid="glp1" />
        <Campo label="WhatsApp" opcional>
          <input type="tel" value={dados.whatsapp} onChange={e => set('whatsapp')(e.target.value)} placeholder="(00) 00000-0000" data-testid="input-whatsapp" />
        </Campo>

        <PontoDePartida />
        <InstalarAppOpcional />
        {erro && <p className="rp-perfil-erro" role="alert" data-testid="perfil-erro">{erro}</p>}
        <button type="submit" className="rp-intro-cta" disabled={loading} data-testid="btn-salvar-perfil">
          {loading ? 'Salvando…' : 'Continuar'}
        </button>
      </form>
    </div>
  );
};

export default FluxoConfiguracaoObrigatorio;
