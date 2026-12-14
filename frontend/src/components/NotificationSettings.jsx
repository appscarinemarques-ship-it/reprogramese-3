import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { notificationRequest } from '@/utils/notificationApi';
import { reminderPrefs, paused, validTime } from '@/utils/journeyReminders';

// Existing settings entry; only channels that actually work are offered.
export default function NotificationSettings({userId,onClose,onSaved}) {
  const [prefs,setPrefs]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [saved,setSaved]=useState('');
  useEffect(()=>{
    const ctrl=new AbortController();
    notificationRequest(userId,'preferences/{owner}','GET',undefined,ctrl.signal).then(p=>{if(!ctrl.signal.aborted)setPrefs(reminderPrefs(p));}).catch(()=>{if(!ctrl.signal.aborted)setError('Não foi possível carregar seus lembretes. Feche e tente novamente.');});
    return ()=>ctrl.abort();
  },[userId]);
  const save=async()=>{
    if (!prefs || !validTime(prefs.journey_reminder_time)) return;
    setBusy(true);setError('');setSaved('');
    try {
      await notificationRequest(userId,'preferences/{owner}','PUT',{journey_reminders_enabled:prefs.journey_reminders_enabled,journey_reminder_time:prefs.journey_reminder_time});
      onSaved?.();setSaved('Preferências salvas.');
    } catch {setError('Não foi possível salvar. Tente novamente.');} finally {setBusy(false);}
  };
  const togglePause=async()=>{
    setBusy(true);setError('');setSaved('');
    try {
      const isPaused=paused(prefs,new Date());
      const result=await notificationRequest(userId,isPaused?'resume/{owner}':'pause/{owner}?days=7','POST');
      setPrefs(p=>({...p,notifications_paused:!isPaused,pause_until:isPaused?null:result.pause_until}));
      onSaved?.();setSaved(isPaused?'Lembretes retomados.':'Lembretes pausados por sete dias.');
    } catch {setError('Não foi possível confirmar a alteração.');} finally {setBusy(false);}
  };
  return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}><DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md max-h-[85dvh] overflow-auto" onEscapeKeyDown={e=>{if(busy)e.preventDefault();}}>
    <DialogTitle className="flex items-center gap-2"><Bell size={20}/> Meus lembretes</DialogTitle>
    <DialogDescription>Um convite ao cuidado, no seu ritmo. Os lembretes são opcionais e aparecem somente na página inicial aberta, no horário local do aparelho.</DialogDescription>
    {prefs?<>
      <label className="flex gap-3 items-center min-h-11"><input type="checkbox" checked={prefs.journey_reminders_enabled} disabled={busy} onChange={e=>{setPrefs(p=>({...p,journey_reminders_enabled:e.target.checked}));setSaved('');}}/> Receber lembretes da jornada</label>
      <label className="grid gap-2">Horário preferido<input className="border rounded-md p-2 min-h-11 bg-background" type="time" value={prefs.journey_reminder_time} disabled={busy} onChange={e=>{setPrefs(p=>({...p,journey_reminder_time:e.target.value}));setSaved('');}}/></label>
      <p className="text-sm text-muted-foreground">Até um lembrete por dia neste navegador, durante as duas horas seguintes ao horário escolhido. O retorno após ausência já é acolhido na página inicial.</p>
      <button type="button" className="rounded-md bg-primary text-primary-foreground p-3 min-h-11 disabled:opacity-50" disabled={busy||!validTime(prefs.journey_reminder_time)} onClick={save}>Salvar preferências</button>
      <button type="button" className="rounded-md border p-3 min-h-11 disabled:opacity-50" disabled={busy} onClick={togglePause}>{paused(prefs,new Date())?'Retomar lembretes':'Pausar por 7 dias'}</button>
    </>:!error&&<p role="status">Carregando preferências…</p>}
    <p className="text-sm text-muted-foreground">Notificações com o aplicativo fechado e WhatsApp ainda não estão disponíveis.</p>
    {saved&&<p role="status">{saved}</p>}{error&&<p role="alert">{error}</p>}
  </DialogContent></Dialog>;
}
