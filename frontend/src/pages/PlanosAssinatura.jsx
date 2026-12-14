import React from 'react';
export default function PlanosAssinatura({onBack}) { return <section><h1>Escolha seu plano</h1><a href="/pagamento">Consultar planos disponíveis</a>{onBack && <button onClick={onBack}>Voltar</button>}</section>; }
