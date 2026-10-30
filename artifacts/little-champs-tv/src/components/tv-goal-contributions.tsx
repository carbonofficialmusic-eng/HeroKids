import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type TvMember } from '../hooks/use-tv-data';
import { tvText } from '../lib/tv-language';
import { TvLoadingStatus } from './tv-loading-status';

export interface TvContributionGoal {
  id: string; title: string; isActive: boolean; completedAt: string | null;
  currentPoints: number; targetPoints: number; contributionAmount: number;
  contributionPeriod: string; currentPeriod: string;
  contributions: Array<{memberId:string;period:string}>;
}

export function goalContributionState(goal:TvContributionGoal, member:TvMember) {
  if (!goal.isActive || goal.completedAt || goal.currentPoints >= goal.targetPoints) return 'completed';
  if (goal.contributions.some(c=>c.memberId===member.id && c.period===goal.currentPeriod)) return 'contributed';
  if (typeof member.totalPoints !== 'number' || member.totalPoints < goal.contributionAmount) return 'insufficient';
  return 'available';
}

/** Uses the same fixed amount, period limits and atomic points ledger as the phone app. */
export function TvGoalContributions({member,goalId,onBack,onDialogChange,dialogOnly=false,onSuccess}:{
  member:TvMember; goalId?:string; onBack:()=>void; onDialogChange:(open:boolean)=>void;
  dialogOnly?:boolean; onSuccess?:()=>void;
}) {
  const qc=useQueryClient();
  const [selected,setConfirm]=useState<TvContributionGoal|null>(null);
  const [message,setMessage]=useState('');
  const submitting=useRef(false);
  const initialFocusSet=useRef(false);
  const trigger=useRef<HTMLElement|null>(null);
  const goals=useQuery({
    queryKey:['tv-goal-contributions',member.id],
    queryFn:()=>api<TvContributionGoal[]>('/api/family-goals'),
    refetchInterval:30000, staleTime:0,
  });
  const confirm=dialogOnly ? goals.data?.find(goal=>goal.id===goalId)??null : selected;
  const contribution=useMutation({
    mutationFn:(id:string)=>api(`/api/family-goals/${encodeURIComponent(id)}/contribute`,'POST',{}),
    onSettled:async()=>{
      await Promise.all([
        qc.invalidateQueries({queryKey:['tv-goal-contributions']}),
        qc.invalidateQueries({queryKey:['tv-session']}),
        qc.invalidateQueries({queryKey:['tv-family-overview']}),
      ]);
    },
  });
  useEffect(()=>{
    if (dialogOnly || goals.isLoading || initialFocusSet.current) return;
    initialFocusSet.current=true;
    const frame=requestAnimationFrame(()=>{
      document.querySelector<HTMLElement>('[data-testid^="button-contribute-"]:not(:disabled)')?.focus();
    });
    return ()=>cancelAnimationFrame(frame);
  },[goals.isLoading,dialogOnly]);
  useEffect(()=>{
    onDialogChange(dialogOnly || !!confirm);
    if (!dialogOnly && !confirm) return;
    const close=()=>{if (!submitting.current) {if(dialogOnly)onBack();else setConfirm(null);}};
    window.addEventListener('tv-reward-back',close);
    return ()=>window.removeEventListener('tv-reward-back',close);
  },[!!confirm,dialogOnly,onBack,onDialogChange]);
  useEffect(()=>()=>onDialogChange(false),[onDialogChange]);
  useEffect(()=>{
    if (dialogOnly || confirm) return;
    const frame=requestAnimationFrame(()=>{
      const previous=trigger.current;
      if (previous?.isConnected && !previous.hasAttribute('disabled')) previous.focus();
      else document.querySelector<HTMLElement>('[data-testid="button-contribution-back"]')?.focus();
    });
    return ()=>cancelAnimationFrame(frame);
  },[confirm,dialogOnly]);
  useEffect(()=>{
    if (!dialogOnly || !confirm || goals.isFetching) return;
    const frame=requestAnimationFrame(()=>{
      document.querySelector<HTMLElement>('[data-goal-contribute-confirm]:not(:disabled)')?.focus({preventScroll:true});
    });
    return ()=>cancelAnimationFrame(frame);
  },[dialogOnly,!!confirm,goals.isFetching]);
  const contribute=async()=>{
    if (!confirm || submitting.current || goals.isFetching || goals.isError || goalContributionState(confirm,member)!=='available') return;
    submitting.current=true;
    try {
      await contribution.mutateAsync(confirm.id);
      setMessage(tvText('Punkte eingezahlt.'));
      if(dialogOnly) {onSuccess?.();onBack();}
    } catch(error) {
      setMessage(error instanceof Error ? error.message : tvText('Keine Verbindung. Bitte erneut versuchen.'));
    } finally {
      submitting.current=false;
      setConfirm(null);
    }
  };
  if (dialogOnly) {
    const state=confirm ? goalContributionState(confirm,member) : undefined;
    const unavailable=state==='completed' ? tvText('Erreicht') : state==='contributed' ? tvText('Für diesen Zeitraum bereits eingezahlt') : state==='insufficient' ? tvText('Nicht genügend Punkte.') : '';
    return <div className="overlay"><div className="dialog" role="dialog" aria-modal="true" aria-labelledby="tv-goal-confirm-title">
      <h2 id="tv-goal-confirm-title">Einzahlung bestätigen</h2>
      {goals.isLoading ? <TvLoadingStatus/> : goals.isError ? <p role="alert">Ziele konnten nicht geladen werden</p> :
        confirm ? <><p>{tvText('{0} Punkte von {1} in „{2}“ einzahlen?',[confirm.contributionAmount,member.displayName,confirm.title])}</p>{unavailable && <p role="status">{unavailable}</p>}</> : <p>Kein offenes Familienziel</p>}
      {message && <p role="alert">{message}</p>}
      <div className="dialog-actions">
        <button className="button" disabled={contribution.isPending} onClick={onBack}>Abbrechen</button>
        {goals.isError ? <button className="button primary" onClick={()=>goals.refetch()}>Erneut versuchen</button> :
          <button className="button primary" data-goal-contribute-confirm data-testid="button-confirm-contribution"
            disabled={!confirm || state!=='available' || contribution.isPending || goals.isFetching}
            onClick={contribute}>{contribution.isPending ? tvText('Wird eingezahlt…') : tvText('Einzahlen')}</button>}
      </div>
    </div></div>;
  }
  const visible=(goals.data??[]).filter(g=>g.id===goalId || (!goalId && g.isActive));
  return <section className="tv-goals" data-testid="tv-goal-contributions">
    <h1>Familienziele</h1>
    <h2>{member.displayName}</h2>
    <p>{tvText('Verfügbar: {0} Punkte',[member.totalPoints??0])}</p>
    {message && <p role="status" data-testid="text-contribution-result">{message}</p>}
    {goals.isLoading ? <TvLoadingStatus/> :
     goals.isError ? <div className="empty"><h2>Ziele konnten nicht geladen werden</h2><button className="button" onClick={()=>goals.refetch()}>Erneut versuchen</button></div> :
     !visible.length ? <p>Kein offenes Familienziel</p> :
     <ul className="tv-goal-list">{visible.map(goal=>{
       const state=goalContributionState(goal,member);
       return <li className="tv-goal tv-scroll-stop" key={goal.id} data-testid={`contribution-goal-${goal.id}`}>
         <div className="tv-goal-head"><strong>{goal.title}</strong></div>
         <div className="tv-goal-bar" role="progressbar" aria-valuenow={goal.currentPoints} aria-valuemin={0} aria-valuemax={goal.targetPoints}><span style={{width:`${goal.targetPoints>0?Math.min(100,goal.currentPoints/goal.targetPoints*100):0}%`}}/></div>
         <p>{tvText('{0} / {1} Punkte',[goal.currentPoints,goal.targetPoints])}</p>
         <p>{goal.contributionPeriod==='weekly' ? tvText('Wöchentlicher Beitrag: {0} Punkte',[goal.contributionAmount]) : tvText('Monatlicher Beitrag: {0} Punkte',[goal.contributionAmount])}</p>
         <button className="button primary" disabled={state!=='available' || contribution.isPending || goals.isFetching}
           data-testid={`button-contribute-${goal.id}`} onClick={event=>{trigger.current=event.currentTarget;setMessage('');setConfirm(goal);}}>
           {state==='completed' ? tvText('Erreicht') : state==='contributed' ? tvText('Für diesen Zeitraum bereits eingezahlt') : state==='insufficient' ? tvText('Nicht genügend Punkte.') : tvText('Einzahlen')}
         </button>
       </li>;
     })}</ul>}
    <button className="button tv-goals-back" onClick={onBack} data-testid="button-contribution-back">Zur Familie</button>
    {confirm && <div className="overlay"><div className="dialog" role="dialog" aria-modal="true" aria-labelledby="tv-goal-confirm-title">
      <h2 id="tv-goal-confirm-title">Einzahlung bestätigen</h2>
      <p>{tvText('{0} Punkte von {1} in „{2}“ einzahlen?',[confirm.contributionAmount,member.displayName,confirm.title])}</p>
      <div className="dialog-actions">
        <button className="button" disabled={contribution.isPending} onClick={()=>setConfirm(null)}>Abbrechen</button>
        <button className="button primary" data-goal-contribute-confirm data-testid="button-confirm-contribution" disabled={contribution.isPending} onClick={contribute}>{contribution.isPending ? tvText('Wird eingezahlt…') : tvText('Einzahlen')}</button>
      </div>
    </div></div>}
  </section>;
}
