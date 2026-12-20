import React, { useCallback, useEffect, useState } from 'react';
import { Activity, CalendarDays, ChevronLeft, ChevronRight, ClipboardList, Info, Scale, ShieldCheck, Syringe, Trash2, TrendingDown } from 'lucide-react';
import './GLP1Tracking.css';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const SYMPTOMS = ['Náusea', 'Constipação', 'Diarreia', 'Refluxo', 'Desconforto abdominal'];
const SYMPTOM_LABELS = { 'Constipação': 'Prisão de ventre' };
const symptomLabel = (symptom) => SYMPTOM_LABELS[symptom] || symptom;
const WEEKDAYS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const today = () => {
  const local = new Date();
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 10);
};

async function glpRequest(path, options = {}) {
  const token = localStorage.getItem('menopausa_token') || '';
  try {
    const response = await fetch(`${API_URL}/api/glp1${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || 'Não foi possível concluir o pedido.');
    return data;
  } catch (err) {

    throw err;
  }
}

const display = (value, suffix = '') => value === null || value === undefined || value === '' ? 'não informado' : `${value}${suffix}`;
const dateLabel = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) : 'não informado';

export function GLP1SummaryCard({ onOpen }) {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await glpRequest('/summary/me');
      setSummary(data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <section className="glp-summary" aria-label="Resumo do uso das canetas emagrecedoras (GLP-1)">
      <div className="glp-summary-head">
        <div className="glp-icon"><Syringe size={22} /></div>
        <div className="glp-summary-title">
          <h2>{summary?.enabled ? 'Resumo do tratamento' : 'Acompanhamento das canetas emagrecedoras (GLP-1)'}</h2>
          <p>{summary?.enabled ? 'Sua evolução e suas aplicações em um só lugar.' : 'Área opcional para registros pessoais do tratamento prescrito.'}</p>
        </div>
        <button className="glp-open-button" type="button" onClick={onOpen}>
          {summary?.enabled ? 'Ver acompanhamento' : 'Conhecer'} <ChevronRight size={17} />
        </button>
      </div>
      {loading ? <div className="glp-loading" role="status">Carregando o resumo…</div> : error ? (
        <div className="glp-muted"><Info size={16} /> {error}</div>
      ) : summary?.enabled ? (
        <>
          {!summary.hide_weight&&<div className="glp-stats-grid">
            <div className="glp-stat"><Scale size={17} /><span>Peso inicial</span><strong>{display(summary.initial_weight, ' kg')}</strong></div>
            <div className="glp-stat"><Scale size={17} /><span>Peso atual</span><strong>{display(summary.current_weight, ' kg')}</strong></div>
            <div className="glp-stat"><Activity size={17} /><span>IMC inicial</span><strong>{display(summary.initial_bmi)}</strong></div>
            <div className="glp-stat"><TrendingDown size={17} /><span>Total perdido</span><strong>{display(summary.total_lost, ' kg')}</strong></div>
          </div>}
          <div className="glp-dates-grid">
            <div className="glp-date-card"><CalendarDays size={19} /><div><span>Última aplicação</span><strong>{dateLabel(summary.last_application?.date)}</strong></div></div>
            <div className="glp-date-card glp-next-date"><CalendarDays size={19} /><div><span>Próxima aplicação estimada</span><strong>{dateLabel(summary.next_application)}</strong></div><ChevronRight size={18} /></div>
          </div>
          <p className="glp-disclaimer" data-testid="glp1-proxima-explicacao"><Info size={15} /> Estimativa baseada no dia da semana que você informou. Siga a frequência prescrita pela sua equipe de saúde.</p>
        </>
      ) : (
        <div className="glp-optin-teaser"><ShieldCheck size={18} /><span>Os dados só são salvos após o seu consentimento explícito.</span></div>
      )}
    </section>
  );
}

export default function GLP1TrackingPage({ onBack, onOpenScan }) {
  const [preferences, setPreferences] = useState(null);
  const [summary, setSummary] = useState(null);
  const [applications, setApplications] = useState([]);
  const [symptomHistory, setSymptomHistory] = useState([]);
  const [consentChecked, setConsentChecked] = useState(false);
  const [application, setApplication] = useState({ date: today(), medication: '', prescribed_dose: '' });
  const [symptomDate, setSymptomDate] = useState(today());
  const [symptomValues, setSymptomValues] = useState({});
  const [applicationWeekday, setApplicationWeekday] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const prefs = await glpRequest('/preferences/me');
      setPreferences(prefs);
      setApplicationWeekday(prefs.application_weekday === null || prefs.application_weekday === undefined ? '' : String(prefs.application_weekday));
      if (prefs.health_consent?.accepted && prefs.glp1_tracking_enabled) {
        const [summaryData, applicationData, symptomsData] = await Promise.all([
          glpRequest('/summary/me'), glpRequest('/applications/me'), glpRequest('/symptoms/me'),
        ]);
        setSummary(summaryData);
        setApplications(applicationData.items || []);
        setSymptomHistory(symptomsData.items || []);
      } else {
        setSummary(null); setApplications([]); setSymptomHistory([]);
      }
    } catch (err) {
      setError(err.message);
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const updateConsent = async (accepted) => {
    setBusy(true); setError(''); setNotice('');
    try {
      await glpRequest('/preferences/me/consent', { method: 'PUT', body: JSON.stringify({ accepted }) });
      if (!accepted) {
        setNotice('Consentimento revogado. Os registros foram mantidos, mas deixaram de estar visíveis; pode apagá-los nesta página.');
      } else {
        await glpRequest('/preferences/me/tracking', { method: 'PUT', body: JSON.stringify({ enabled: true }) });
        setNotice('Acompanhamento ativado.');
      }
      await refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const saveApplication = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      await glpRequest('/applications/me', { method: 'POST', body: JSON.stringify(application) });
      setApplication((current) => ({ ...current, medication: '', prescribed_dose: '' }));
      setNotice('Aplicação registrada.'); await refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const saveSymptoms = async (event) => {
    event.preventDefault();
    const selected = Object.fromEntries(Object.entries(symptomValues).filter(([, value]) => value !== ''));
    if (!Object.keys(selected).length) { setError('Escolha pelo menos um sintoma para registrar.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      await glpRequest('/symptoms/me', { method: 'POST', body: JSON.stringify({ date: symptomDate, symptoms: Object.fromEntries(Object.entries(selected).map(([key, value]) => [key, Number(value)])) }) });
      setNotice('Registro salvo.'); await refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const saveWeekday = async (event) => {
    const value = event.target.value;
    setApplicationWeekday(value);
    try {
      await glpRequest('/preferences/me/application-day', { method: 'PUT', body: JSON.stringify({ weekday: value === '' ? null : Number(value) }) });
      setNotice('Dia habitual atualizado.'); await refresh();
    } catch (err) { setError(err.message); }
  };

  const deleteApplication = async (id) => {
    if (!window.confirm('Apagar este registro de aplicação?')) return;
    try { await glpRequest(`/applications/me/${encodeURIComponent(id)}`, { method: 'DELETE' }); await refresh(); }
    catch (err) { setError(err.message); }
  };
  const deleteSymptoms = async (date) => {
    if (!window.confirm(`Apagar os sintomas registrados em ${dateLabel(date)}?`)) return;
    try { await glpRequest(`/symptoms/me/${date}`, { method: 'DELETE' }); await refresh(); }
    catch (err) { setError(err.message); }
  };
  const eraseAll = async () => {
    if (!window.confirm('Apagar permanentemente todos os registros das canetas emagrecedoras (GLP-1) desta conta? Esta ação não pode ser desfeita.')) return;
    setBusy(true);
    try { await glpRequest('/records/me', { method: 'DELETE' }); setNotice('Registros das canetas emagrecedoras (GLP-1) apagados.'); await refresh(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const active = Boolean(preferences?.health_consent?.accepted && preferences?.glp1_tracking_enabled);
  return (
    <main className="glp-page">
      <header className="glp-page-head">
        {onBack && <button type="button" className="glp-back-button" onClick={onBack}><ChevronLeft size={17} /> Voltar ao Início</button>}
        <p className="glp-eyebrow">Área opcional</p>
        <h1>Acompanhamento das canetas emagrecedoras (GLP-1)</h1>
        <p>Registre informações que já fazem parte do seu acompanhamento profissional.</p>
      </header>
      {onOpenScan && <button type="button" className="glp-panel glp-scan-entry" onClick={onOpenScan} data-testid="glp1-jornada-abrir-scan" style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.85rem', textAlign: 'left', cursor: 'pointer' }}><ShieldCheck size={26} aria-hidden="true" /><span><strong style={{ display: 'block' }}>Scan Seguro</strong><small>Conferir o lote da embalagem por câmera, foto ou preenchimento manual.</small></span><ChevronRight size={20} aria-hidden="true" style={{ marginLeft: 'auto' }} /></button>}
      {error && <div className="glp-alert glp-alert-error" role="alert">{error}</div>}
      {notice && <div className="glp-alert glp-alert-ok" role="status">{notice}</div>}
      {loading ? <div className="glp-panel">Carregando…</div> : !active ? (
        <section className="glp-panel glp-consent-panel">
          <div className="glp-panel-title"><ShieldCheck size={22} /><h2>Privacidade e consentimento</h2></div>
          <p>O acompanhamento do uso das canetas emagrecedoras (GLP-1) é opcional. Se você ativar, a aplicação salvará na sua conta os registros de aplicações e sintomas que inserir. Estes dados são privados e não serão usados para recomendar, iniciar, alterar ou suspender medicação.</p>
          <p>Você pode revogar o consentimento a qualquer momento. Revogar oculta os registros; a eliminação definitiva também está disponível nesta página.</p>
          <label className="glp-consent-check"><input type="checkbox" checked={consentChecked} onChange={(event) => setConsentChecked(event.target.checked)} /> Li e autorizo o armazenamento destes registros de saúde para o meu acompanhamento pessoal.</label>
          <button className="glp-primary" type="button" disabled={!consentChecked || busy} onClick={() => updateConsent(true)}>{busy ? 'Salvando…' : 'Aceitar e ativar acompanhamento'}</button>
          {preferences?.health_consent?.accepted && <button className="glp-secondary" type="button" disabled={busy} onClick={() => glpRequest('/preferences/me/tracking', { method: 'PUT', body: JSON.stringify({ enabled: true }) }).then(refresh).catch((err) => setError(err.message))}>Reativar acompanhamento</button>}
          {preferences?.health_consent?.recorded_at && <button className="glp-danger" type="button" disabled={busy} onClick={eraseAll}>Apagar meus registros das canetas emagrecedoras (GLP-1)</button>}
        </section>
      ) : (
        <>
          {summary && <GLP1SummaryCard onOpen={() => document.getElementById('glp1-register')?.scrollIntoView({ behavior: 'smooth' })} />}
          <div className="glp-panel glp-schedule">
            <div className="glp-panel-title"><CalendarDays size={21} /><h2>Dia habitual informado</h2></div>
            <select value={applicationWeekday} onChange={saveWeekday} aria-label="Dia habitual da aplicação">
              <option value="">Não informar</option>{WEEKDAYS.map((day, index) => <option key={day} value={index}>{day}</option>)}
            </select>
          </div>
          <section className="glp-panel" id="glp1-register">
            <div className="glp-panel-title"><Syringe size={21} /><h2>Registrar aplicação</h2></div>
            <form className="glp-form" onSubmit={saveApplication}>
              <label>Data<input type="date" max={today()} value={application.date} onChange={(event) => setApplication({ ...application, date: event.target.value })} required /></label>
              <label>Medicamento, conforme prescrição<input type="text" maxLength="100" value={application.medication} onChange={(event) => setApplication({ ...application, medication: event.target.value })} required /></label>
              <label>Dose indicada na prescrição (opcional)<input type="text" maxLength="80" value={application.prescribed_dose} onChange={(event) => setApplication({ ...application, prescribed_dose: event.target.value })} /></label>
              <button className="glp-primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar aplicação'}</button>
            </form>
            <p className="glp-small-note"><Info size={14} /> Este campo salva apenas o que você indicar; a aplicação não calcula nem recomenda doses ou horários.</p>
            <div className="glp-record-list">{applications.map((item) => <div className="glp-record" key={item.id}><div><strong>{dateLabel(item.date)} · {item.medication}</strong><span>{item.prescribed_dose || 'Dose não registrada'}</span></div><button type="button" aria-label="Apagar aplicação" onClick={() => deleteApplication(item.id)}><Trash2 size={17} /></button></div>)}</div>
          </section>
          <section className="glp-panel">
            <div className="glp-panel-title"><Activity size={21} /><h2>Registrar como se sente</h2></div>
            <p>A escala é pessoal: 0 significa “não senti” e 5 “muito intenso”. O registro não avalia a causa do sintoma.</p>
            <form className="glp-form" onSubmit={saveSymptoms}>
              <label>Data<input type="date" max={today()} value={symptomDate} onChange={(event) => setSymptomDate(event.target.value)} required /></label>
              <div className="glp-symptoms-grid">{SYMPTOMS.map((symptom) => <label key={symptom}>{symptomLabel(symptom)}<select value={symptomValues[symptom] ?? ''} onChange={(event) => setSymptomValues({ ...symptomValues, [symptom]: event.target.value })}><option value="">Não registrar</option>{[0, 1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}</option>)}</select></label>)}</div>
              <button className="glp-primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar sintomas'}</button>
            </form>
            <div className="glp-record-list">{symptomHistory.map((item) => <div className="glp-record" key={item.date}><div><strong>{dateLabel(item.date)}</strong><span>{Object.entries(item.symptoms || {}).map(([name, value]) => `${symptomLabel(name)}: ${value}/5`).join(' · ')}</span></div><button type="button" aria-label="Apagar registro de sintomas" onClick={() => deleteSymptoms(item.date)}><Trash2 size={17} /></button></div>)}</div>
          </section>
          <section className="glp-data-controls"><div><ClipboardList size={19} /><span>O acompanhamento é privado e pode ser interrompido quando quiser.</span></div><button type="button" className="glp-secondary" disabled={busy} onClick={() => updateConsent(false)}>Revogar consentimento</button><button type="button" className="glp-danger" disabled={busy} onClick={eraseAll}>Apagar meus registros das canetas emagrecedoras (GLP-1)</button></section>
        </>
      )}
    </main>
  );
}
