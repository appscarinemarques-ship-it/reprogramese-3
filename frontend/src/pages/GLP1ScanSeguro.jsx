import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LeitorMedicamento from '@/components/medication/LeitorMedicamento';
import ManualMedicationForm from '@/components/medication/ManualMedicationForm';
import ResultadoVerificacao from '@/components/medication/ResultadoVerificacao';
import { emptyMedicationData } from '@/lib/medicationParser';
import { verifyMedication } from '@/lib/medicationVerification';
import './GLP1ScanSeguro.css';

export default function GLP1ScanSeguro() {
  const navigate = useNavigate(); const [step, setStep] = useState('reader'); const [data, setData] = useState(emptyMedicationData()); const [result, setResult] = useState(null); const [loading, setLoading] = useState(false);
  const handleDetected = next => { setData(current => ({ ...current, ...next })); setStep('form'); };
  const handleConfirm = async next => { setData(next); setLoading(true); try { const response = await verifyMedication(next); setResult(response); setStep('result'); } finally { setLoading(false); } };
  const restart = () => { setData(emptyMedicationData()); setResult(null); setStep('reader'); };
  return <main className="scan-page"><div className="scan-shell"><button className="scan-back" onClick={() => navigate('/fluxo-4d?section=glp1')}><ArrowLeft size={17} /> Voltar ao Acompanhamento das canetas emagrecedoras (GLP-1)</button><header className="scan-hero"><div className="scan-hero-icon"><ShieldCheck size={30} /></div><div><p className="form-kicker">Segurança do medicamento</p><h1>Scan Seguro das canetas emagrecedoras (GLP-1)</h1><p>Leia ou informe os dados da embalagem para comparar com a base de verificação disponível.</p></div></header><div className="scan-stepper"><span className={step === 'reader' ? 'active' : ''}>1. Ler</span><span className={step === 'form' ? 'active' : ''}>2. Confirmar</span><span className={step === 'result' ? 'active' : ''}>3. Resultado</span></div>{loading ? <section className="scan-card scan-loading-card"><div className="scan-spinner" /><h2>Consultando o lote…</h2><p>Validando os dados na fonte disponível.</p></section> : step === 'reader' ? <LeitorMedicamento onDetected={handleDetected} onManual={() => { setData(emptyMedicationData('manual')); setStep('form'); }} /> : step === 'form' ? <ManualMedicationForm initialData={data} onConfirm={handleConfirm} onBack={() => setStep('reader')} /> : <ResultadoVerificacao result={result} onRestart={restart} />}<p className="scan-footer">Privacidade: a leitura de código e o OCR da foto são processados localmente no navegador. Não use esta demonstração para decidir iniciar, interromper ou alterar um tratamento.</p></div></main>;
}
