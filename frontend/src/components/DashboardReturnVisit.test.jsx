import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Jornada12Semanas from './Jornada12Semanas';
import { ReturnVisitProvider } from '@/context/ReturnVisitContext';
import { bindAccount, accountStorage } from '@/utils/accountStorage';
import { RETURN_VISIT_KEY, ABSENCE_MS } from '@/utils/returnVisit';

test('retomada usa a atividade oficial, abre a Cora existente e preserva progresso', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  localStorage.setItem('menopausa_user_id', 'return-test');
  bindAccount('return-test');
  const original = JSON.stringify({ dn: Array(7).fill(false), start: new Date().toLocaleDateString('sv-SE'), dailyOrder: [4,1,2,3,0,5,6] });
  accountStorage.setItem('rpa_s1', original);
  accountStorage.setItem(RETURN_VISIT_KEY, JSON.stringify({ lastSeen: Date.now()-ABSENCE_MS-1000, pending:false }));
  const node = document.createElement('div'); document.body.appendChild(node);
  const root = createRoot(node);
  const openToday = jest.fn(), openCora = jest.fn(), openWeek = jest.fn();
  const click = button => act(() => button.dispatchEvent(new MouseEvent('click', {bubbles:true})));
  try {
    act(() => root.render(<ReturnVisitProvider owner="return-test"><Jornada12Semanas view="inicio" userScope="return-test" onOpenToday={openToday} onOpenWeek={openWeek} onOpenCora={openCora} /></ReturnVisitProvider>));
    expect(node.querySelector('[data-testid="inicio-retomada"]').textContent).toContain('Que bom ter você de volta!');
    expect(node.querySelector('[data-testid="inicio-atividade"]').textContent.toLowerCase()).toContain('sódio');
    click([...node.querySelectorAll('button')].find(b => b.textContent.includes('Preciso de ajuda para retomar')));
    expect(openCora).toHaveBeenCalledTimes(1);
    click([...node.querySelectorAll('button')].find(b => b.textContent.includes('Rever conteúdo da semana')));
    expect(openWeek).toHaveBeenCalledWith(1);
    click(node.querySelector('[data-testid="inicio-abrir-atividade"]'));
    expect(openToday).toHaveBeenCalledWith(1);
    expect(node.querySelector('[data-testid="inicio-retomada"]')).toBeNull();
    expect(accountStorage.getItem('rpa_s1')).toBe(original);
  } finally { act(() => root.unmount()); node.remove(); bindAccount(null); localStorage.clear(); }
});
