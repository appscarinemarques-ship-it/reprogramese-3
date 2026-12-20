export async function commercial(path, token, body) {
  const response = await fetch((process.env.REACT_APP_BACKEND_URL || '') + '/api/commercial/' + path, {
    method: body === undefined ? 'GET' : 'POST', cache: 'no-store',
    headers: {...(token ? {Authorization: `Bearer ${token}`} : {}), ...(body === undefined ? {} : {'Content-Type':'application/json'})},
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  if (!response.ok) { const error = new Error('Não foi possível concluir. Tente novamente.'); error.status = response.status; throw error; }
  return response.json();
}
export const money = cents => (cents / 100).toLocaleString('pt-BR', {style:'currency',currency:'BRL'});
