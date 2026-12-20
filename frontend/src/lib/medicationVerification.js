import {getValidToken} from '@/utils/sanitize';
const normalize = value => String(value || '').normalize('NFKC').toUpperCase().replace(/^(LOTE|LOT|L)\s*[:#-]?/i, '').replace(/[\s._:/\\-]/g, '').trim();

function unavailableResult(input) {
  return {
    status: 'fonte_indisponivel',
    title: 'Não foi possível consultar a Anvisa agora',
    message: 'A fonte oficial de alertas está temporariamente indisponível. Este resultado não confirma segurança.',
    sourceLabel: 'Anvisa — consulta não concluída',
    checkedAt: new Date().toISOString(),
    differences: ['Consulta à fonte oficial não concluída'],
    recommendations: ['Tente novamente mais tarde.', 'Se houver suspeita sobre a embalagem, não utilize o produto e contacte a farmácia, o fabricante ou a Anvisa.'],
    canConfirmAuthenticity: false,
    lot: normalize(input.lot),
  };
}

export async function verifyMedication(input) {
  const apiUrl = process.env.REACT_APP_BACKEND_URL || '';
  try {
    const response = await fetch(`${apiUrl}/api/glp1-seguranca/verificar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getValidToken()||''}` },
      cache: 'no-store',
      body: JSON.stringify(input),
    });
    if (response.ok) return response.json();
  } catch (error) {
    console.debug('Consulta oficial da Anvisa indisponível.', error);
  }
  return unavailableResult(input);
}
