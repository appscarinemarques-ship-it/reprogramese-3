import React, { useEffect, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';

const fields = [
  ['productName', 'Nome do medicamento', 'Ex.: nome impresso na embalagem da caneta'],
  ['manufacturer', 'Fabricante', 'Como aparece na embalagem'],
  ['lot', 'Lote *', 'Ex.: DEMOLIMPO001'],
  ['expiration', 'Validade', 'MM/AAAA'],
  ['registration', 'Registo', 'Opcional'],
  ['serial', 'Número serial', 'Opcional'],
];

export default function ManualMedicationForm({ initialData, onConfirm, onBack }) {
  const [data, setData] = useState(initialData); useEffect(() => setData(initialData), [initialData]);
  return <section className="scan-card"><div className="form-kicker">Etapa 2 de 3</div><h2>Confirme os dados encontrados</h2><p className="scan-lead">A leitura automática é apenas uma sugestão. Confirme o lote diretamente na embalagem.</p><div className="medication-fields">{fields.map(([key, label, placeholder]) => <label key={key} className={key === 'productName' ? 'wide' : ''}><span>{label}</span><input value={data[key] || ''} placeholder={placeholder} onChange={e => setData(current => ({ ...current, [key]: e.target.value }))} /></label>)}</div><div className="scan-note"><strong>Importante:</strong> a demonstração não confirma autenticidade, qualidade ou segurança clínica.</div><div className="scan-actions scan-actions-between"><button onClick={onBack}><RotateCcw size={16} /> Voltar</button><button className="scan-primary" disabled={!data.lot?.trim()} onClick={() => onConfirm(data)}><Check size={16} /> Consultar lote</button></div></section>;
}
