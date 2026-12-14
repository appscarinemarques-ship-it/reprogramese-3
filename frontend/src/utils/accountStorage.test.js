import { accountStorage, bindAccount } from './accountStorage';
import { isTokenExpired } from './sanitize';
afterEach(() => { bindAccount(null); localStorage.clear(); });

test('dados de perfil, atividades e NutriScan permanecem separados após a troca A/B/A', () => {
  for (const key of ['nutrition_profile','nutriscan_history','nutriscan_today','rpa_s1','home_favoritos']) {
    localStorage.setItem(key,'antigo');
    localStorage.setItem('menopausa_user_id','A');
    bindAccount('A');
    expect(accountStorage.getItem(key)).toBeNull();
    accountStorage.setItem(key,'primeira');
    localStorage.setItem('menopausa_user_id','B');
    expect(() => accountStorage.setItem(key,'atrasada')).toThrow();
    bindAccount('B');
    expect(accountStorage.getItem(key)).toBeNull();
    accountStorage.setItem(key,'segunda');
    localStorage.setItem('menopausa_user_id','A');
    bindAccount('A');
    expect(accountStorage.getItem(key)).toBe('primeira');
    expect(localStorage.getItem(key)).toBe('antigo');
  }
});

test('rejeita sessão sem prazo, vencida ou incompleta', () => {
  const token = payload => 'h.'+btoa(JSON.stringify(payload))+'.s';
  expect(isTokenExpired(token({user_id:'A'}))).toBe(true);
  expect(isTokenExpired(token({exp:1,user_id:'A'}))).toBe(true);
  expect(isTokenExpired('quebrado')).toBe(true);
  expect(isTokenExpired(token({exp:Date.now()/1000+600,user_id:'A'}))).toBe(false);
});
