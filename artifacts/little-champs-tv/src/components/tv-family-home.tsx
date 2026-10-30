import type { ReactNode } from 'react';
import { ArrowRight, Gift, ListChecks, Target } from 'lucide-react';
import type { TvMember } from '../hooks/use-tv-data';
import { tvText } from '../lib/tv-language';

export interface TvFamilyOverview {
  date: string; completedToday: number;
  members: Array<{memberId:string;completedToday:number}>;
  goals: Array<{id:string;title:string;currentPoints:number;targetPoints:number;completed:boolean}>;
}

/** Daily start screen. Progress numbers come only from real approved completions. */
export function TvFamilyHome({familyName,members,overview,loading,error,onRetry,renderAvatar,onStart,onTasks,onRewards,onGoals}:{
  familyName?:string; members:TvMember[]; overview?:TvFamilyOverview; loading:boolean; error:boolean; onRetry:()=>void;
  renderAvatar:(member:TvMember)=>ReactNode; onStart:()=>void; onTasks:()=>void; onRewards:()=>void; onGoals:()=>void;
}) {
  const name = familyName?.trim();
  const counts = new Map((overview?.members ?? []).map(m=>[m.memberId,m.completedToday] as [string,number]));
  return <section className="tv-home" data-testid="tv-family-home">
    <div className="tv-home-copy">
      <h1 className="tv-home-title" data-testid="text-home-greeting">{name ? tvText('Hallo, Familie {0}',[name]) : tvText('Hallo, Familie')}</h1>
      <div className="tv-home-progress" data-testid="status-home-progress">
        {loading ? <span className="tv-home-progress-skeleton" aria-label="Lädt"/> :
         error || !overview ? <span className="tv-home-progress-error">Fortschritt gerade nicht verfügbar <button className="text-button" onClick={onRetry} data-testid="button-retry-overview">Erneut versuchen</button></span> :
         <><strong data-testid="text-completed-today">{overview.completedToday}</strong><span>Aufgaben heute gemeinsam geschafft</span></>}
      </div>
      <ul className="tv-home-members">
        {members.map(m=><li key={m.id} data-testid={`home-member-${m.id}`}>
          {renderAvatar(m)}
          <strong>{m.displayName}</strong>
          {!loading && !error && overview && <small data-testid={`text-member-today-${m.id}`}>{tvText('{0} heute',[counts.get(m.id) ?? 0])}</small>}
        </li>)}
      </ul>
      <button className="tv-welcome-connect tv-home-start" onClick={onStart} data-testid="button-start-family-round">
        <span>Profil auswählen</span><kbd aria-hidden="true">OK</kbd>
      </button>
    </div>
    <div className="tv-home-tiles" data-remote-row>
      <button className="tv-home-tile" onClick={onTasks} data-testid="button-home-tasks" data-remote-color="red"><span className="tv-home-tile-icon red"><ListChecks size={34}/></span><span className="tv-home-tile-text"><strong>Aufgaben</strong><small>Profil wählen und loslegen · Rot</small></span><ArrowRight size={26}/></button>
      <button className="tv-home-tile" onClick={onRewards} data-testid="button-home-rewards" data-remote-color="green"><span className="tv-home-tile-icon green"><Gift size={34}/></span><span className="tv-home-tile-text"><strong>Belohnungen</strong><small>Punkte gegen Wünsche tauschen · Grün</small></span><ArrowRight size={26}/></button>
      <button className="tv-home-tile" onClick={onGoals} data-testid="button-home-goals" data-remote-color="yellow"><span className="tv-home-tile-icon yellow"><Target size={34}/></span><span className="tv-home-tile-text"><strong>Familienziele</strong><small>Gemeinsam auf etwas sparen · Gelb</small></span><ArrowRight size={26}/></button>
    </div>
  </section>;
}

/** Family-wide progress; spending points requires a PIN-gated profile selection first. */
export function TvFamilyGoals({overview,loading,error,onRetry,onBack,onContribute}:{overview?:TvFamilyOverview;loading:boolean;error:boolean;onRetry:()=>void;onBack:()=>void;onContribute:(goalId:string)=>void}) {
  return <section className="tv-goals" aria-labelledby="tv-goals-title" data-testid="tv-family-goals">
    <h1 id="tv-goals-title">Familienziele</h1>
    {loading ? <div className="tv-goal-list"><div className="skeleton"/></div> :
     error || !overview ? <div className="empty"><h2>Ziele konnten nicht geladen werden</h2><button className="button" onClick={onRetry} data-testid="button-retry-goals">Erneut versuchen</button></div> :
     !overview.goals.length ? <div className="empty"><Target size={42}/><h2>Noch kein Familienziel</h2><p>Familienziele legt ihr in der Handy-App an.</p></div> :
     <ul className="tv-goal-list">{overview.goals.map(goal=>{
       const pct = goal.targetPoints > 0 ? Math.min(100, goal.currentPoints / goal.targetPoints * 100) : 0;
       return <li key={goal.id} className={`tv-goal tv-scroll-stop ${goal.completed?'done':''}`} tabIndex={0} data-testid={`card-goal-${goal.id}`}>
         <div className="tv-goal-head"><strong>{goal.title}</strong>{goal.completed && <span className="pill mint">Erreicht</span>}</div>
         <div className="tv-goal-bar" role="progressbar" aria-valuenow={goal.currentPoints} aria-valuemin={0} aria-valuemax={goal.targetPoints}><span style={{width:`${pct}%`}}/></div>
         <small>{tvText('{0} / {1} Punkte',[goal.currentPoints.toLocaleString(),goal.targetPoints.toLocaleString()])}</small>
         {!goal.completed && <button className="button primary" onClick={()=>onContribute(goal.id)} data-testid={`button-select-goal-${goal.id}`}>Einzahlen</button>}
       </li>;
     })}</ul>}
    <button className="button tv-goals-back" onClick={onBack} data-testid="button-goals-back">Zur Familie</button>
  </section>;
}
