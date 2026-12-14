/**
 * CoraChat - Copiloto Metabólico Feminino
 * Assistente IA contextual com convite proativo e animação de digitação
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, Sparkles, Loader2 } from 'lucide-react';
import { getValidToken } from '@/utils/sanitize';
import { coraContext } from '@/utils/coraContext';
import CoraMentorPanel from './CoraMentorPanel';
import './CoraMentorPanel.css';

const CoraChat = ({
  contextPage = 'home',
  userData = null
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [conversation, setConversation] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [shareJourney, setShareJourney] = useState(false);
  const messageTimer = useRef(null);
  const busyRef = useRef(false);
  const mounted = useRef(true);
  const requestController = useRef(null);
  const requestGeneration = useRef(0);
  const [mode, setMode] = useState('mentor');
  const messagesEndRef = useRef(null);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const fabRef = useRef(null);
  const openerRef = useRef(null);
  const API_URL = process.env.REACT_APP_BACKEND_URL || '';
  const owner = userData?.user_id;
  // Every Cora route requires the current account JWT. Never use a legacy or anonymous ID.
  const authenticatedFetch = useCallback(async (path, body, signal) => {
    const token = getValidToken();
    if (!owner || !token || localStorage.getItem('menopausa_user_id') !== owner) throw new Error('Sessão indisponível');
    return fetch(`${API_URL}/api/cora/${path}`, {
      method: 'POST', cache: 'no-store', signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body)
    });
  }, [API_URL, owner]);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; requestGeneration.current++; clearTimeout(messageTimer.current); requestController.current?.abort(); };
  }, []);

  const quickActions = [
    { id: 'entender_sintoma', label: 'Entender meu sintoma', icon: '🩺' },
    { id: 'o_que_comer', label: 'O que comer hoje', icon: '🥗' },
    { id: 'sem_energia', label: 'Estou sem energia', icon: '⚡' },
    ...(shareJourney ? [{ id: 'jornada_hoje', label: 'Minha jornada de hoje', icon: '📖' }] : [])
  ];

  const getTimeOfDay = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 18) return 'afternoon';
    return 'evening';
  };

  const buildContextPayload = () => coraContext({ userId: owner, consent: shareJourney, page: contextPage, timeOfDay: getTimeOfDay() });

  // Show the actual reply immediately; no simulated typing or artificial delay.
  const addMessageWithTyping = useCallback((content) => {
    if (!mounted.current) return;
    setIsTyping(false);
    setConversation(prev => [...prev,{role:'assistant',content,timestamp:new Date().toISOString(),isTyping:false}]);
    busyRef.current=false;
  }, []);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({behavior:'auto',block:'nearest'});
  }, [conversation, isLoading]);
  // Native modal: background inert, focus containment and Escape. No mobile keyboard on opening.
  useEffect(()=>{
    if(!isOpen)return;
    const dialog=dialogRef.current;
    if(!dialog)return;
    if(!dialog.open)dialog.showModal();
    closeRef.current?.focus({preventScroll:true});
    const old=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return()=>{
      if(dialog.open)dialog.close();
      document.body.style.overflow=old;
      const opener=openerRef.current;
      requestAnimationFrame(()=>{if(opener?.isConnected)opener.focus({preventScroll:true});else fabRef.current?.focus({preventScroll:true});});
    };
  },[isOpen]);

  // Open guided mentoring by default; explicit opt-in for every AI session.
  const resetAI = () => {
    requestGeneration.current++;
    requestController.current?.abort();
    clearTimeout(messageTimer.current);
    busyRef.current = false;
    setIsLoading(false); setIsTyping(false); setShareJourney(false);
    setMessage(''); setConversation([]);
  };
  const handleOpen = () => { openerRef.current=document.activeElement; resetAI(); setMode('mentor'); setIsOpen(true); };
  const closeChat = () => { resetAI(); setMode('mentor'); setIsOpen(false); };
  const changeMode = next => {
    if(next===mode)return;
    resetAI(); setMode(next);
    if(next==='ai'){
      const greeting = { morning: 'Bom dia', afternoon: 'Boa tarde', evening: 'Boa noite' }[getTimeOfDay()];
      setConversation([{role:'assistant',content:`${greeting}! Como posso ajudar hoje?`,isTyping:false}]);
    }
  };

  // The home shortcut opens the existing chat, not a second conversation.
  useEffect(() => {
    const openFromHome = () => { if (!isOpen) handleOpen(); };
    window.addEventListener('reprograme:open-cora', openFromHome);
    return () => window.removeEventListener('reprograme:open-cora', openFromHome);
  });

  const requestReply = async (text, actionId = null) => {
    if (mode !== 'ai' || !text.trim() || busyRef.current || isLoading || isTyping || conversation.some(m => m.isTyping)) return;
    busyRef.current = true;
    const generation = ++requestGeneration.current;
    const controller = new AbortController();
    requestController.current = controller;
    const timeout = setTimeout(() => controller.abort(), 30000);
    const history = conversation.slice(-6).map(({ role, content }) => ({ role, content: content.slice(0, 4000) }));
    setConversation(prev => [...prev, { role: 'user', content: text, timestamp: new Date().toISOString() }]);
    setMessage('');
    setIsLoading(true);
    try {
      const context = buildContextPayload();
      const response = await authenticatedFetch(actionId ? 'quick-action' : 'chat', {
        user_id: owner, ...(actionId ? { action: actionId } : { message: text }), context, conversation_history: history
      }, controller.signal);
      if (!response.ok) throw Object.assign(new Error('Cora indisponível'), { status: response.status });
      const data = await response.json();
      if (!mounted.current || generation !== requestGeneration.current || localStorage.getItem('menopausa_user_id') !== owner) return;
      setIsLoading(false);
      addMessageWithTyping(data.response);
    } catch (error) {
      if (!mounted.current || generation !== requestGeneration.current || localStorage.getItem('menopausa_user_id') !== owner) return;
      setIsLoading(false);
      addMessageWithTyping(error.status===429 ? 'O limite mensal de conversas com IA foi atingido. A mentoria guiada continua disponível, sem consumir tokens.' : [401,403].includes(error.status) ? 'Não consegui confirmar seu acesso. Confira sua sessão e assinatura.' : 'Não consegui responder agora. Você pode tentar novamente em instantes.');
    } finally { clearTimeout(timeout); }
  };
  const sendMessage = text => requestReply(text);
  const handleQuickAction = actionId => {
    const action = quickActions.find(a => a.id === actionId);
    if (action) requestReply(action.label, actionId);
  };
  const changeConsent = checked => {
    setShareJourney(checked);
    if (!checked) {
      requestGeneration.current++;
      requestController.current?.abort();
      clearTimeout(messageTimer.current);
      busyRef.current = false;
      setIsLoading(false);
      setIsTyping(false);
      // Do not resend old contextual answers via conversation history after opt-out.
      setConversation([{ role: 'assistant', content: 'Vamos continuar sem consultar sua jornada. Como posso ajudar?', isTyping: false }]);
      setMessage('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(message);
    }
  };

  return <>
    {!isOpen&&<div className="cora-fab-wrap"><button type="button" ref={fabRef} className="cora-fab" onClick={handleOpen} aria-label="Abrir Cora" aria-haspopup="dialog" data-testid="cora-fab"><Sparkles size={25} aria-hidden="true"/></button></div>}
    {isOpen&&<dialog ref={dialogRef} className="cora-dialog" data-testid="cora-modal" aria-labelledby="cora-dialog-title" onCancel={e=>{e.preventDefault();closeChat();}}>
      <header className="cora-header"><span className="cora-header-icon"><Sparkles size={23} aria-hidden="true"/></span><div className="cora-header-copy"><h2 id="cora-dialog-title">Cora</h2><p>Sua mentora de hábitos</p></div><button type="button" className="cora-close" ref={closeRef} onClick={closeChat} aria-label="Fechar Cora" data-testid="cora-close"><X size={21} aria-hidden="true"/></button></header>
      <div className="cora-mode" role="group" aria-label="Modo de acompanhamento">
        <button type="button" aria-pressed={mode==='mentor'} onClick={()=>changeMode('mentor')}>Mentoria guiada</button>
        <button type="button" aria-pressed={mode==='ai'} onClick={()=>changeMode('ai')}>Conversar com IA</button>
      </div>
      <div className="cora-body">
        {mode==='mentor'?<CoraMentorPanel owner={owner} onNavigate={closeChat}/>:<>
          <details className="cora-mentor-consent cora-ai-consent"><summary>Privacidade da conversa com IA</summary><label><input type="checkbox" checked={shareJourney} onChange={e=>changeConsent(e.target.checked)} disabled={!shareJourney && (isLoading || isTyping || conversation.some(m => m.isTyping))} data-testid="cora-share-journey"/><span><strong>Usar minha jornada nesta conversa</strong><small>Compartilha semana, dia e atividade com a IA. Não envia automaticamente relatos, medidas ou medicamentos. Desativar limpa este chat, não os envios anteriores.</small></span></label></details>
          <p className="cora-ai-notice">Mensagens são enviadas ao serviço de IA. Evite dados pessoais desnecessários. Cora não substitui profissionais.</p>
          <div className="cora-quick-actions" aria-label="Sugestões de conversa">{quickActions.map(action=><button type="button" key={action.id} onClick={()=>handleQuickAction(action.id)} disabled={isLoading || isTyping || conversation.some(m=>m.isTyping)} data-testid={`cora-action-${action.id}`}>{action.label}</button>)}</div>
          <div className="cora-ai-messages" role="log" aria-label="Conversa com IA" aria-live="polite">
            {conversation.map((msg,idx)=><p key={idx} className={'cora-mentor-'+msg.role}>{msg.content}</p>)}
            {isLoading&&<p role="status" className="cora-loading"><Loader2 size={16} aria-hidden="true"/> Preparando resposta…</p>}
            <div ref={messagesEndRef}/>
          </div>
        </>}
      </div>
      {mode==='ai'&&<form className="cora-composer" onSubmit={e=>{e.preventDefault();sendMessage(message);}}><input aria-label="Sua pergunta para Cora" type="text" value={message} onChange={e=>setMessage(e.target.value)} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;handleKeyPress(e);}} placeholder="Digite sua pergunta…" maxLength={4000} disabled={isLoading || isTyping || conversation.some(m=>m.isTyping)} data-testid="cora-input"/><button type="submit" disabled={isLoading || isTyping || conversation.some(m=>m.isTyping)||!message.trim()} aria-label="Enviar mensagem" data-testid="cora-send"><Send size={19} aria-hidden="true"/></button></form>}
    </dialog>}
  </>;
};
export default CoraChat;
