import type { ReactNode } from 'react';
import { ArrowRight, Gift, ListChecks, Shirt, Star, Target, Trophy } from 'lucide-react';
import type { TvFamilyOverview } from '../hooks/use-tv-family-overview';
import type { TvMember } from '../hooks/use-tv-data';
import { tvText } from '../lib/tv-language';
import { TvLoadingStatus } from './tv-loading-status';

export type { TvFamilyOverview };

/** Daily start screen. Progress numbers come only from real approved completions. */
export function TvFamilyHome({familyName,members,overview,loading,error,onRetry,renderAvatar,onStart,onTasks,onRewards,onGoals,onSkins}:{
  familyName?:string; members:TvMember[]; overview?:TvFamilyOverview; loading:boolean; error:boolean; onRetry:()=>void;
  renderAvatar:(member:TvMember)=>ReactNode; onStart:()=>void; onTasks:()=>void; onRewards:()=>void; onGoals:()=>void; onSkins:()=>void;
}) {
  const name = familyName?.trim();
  const ready = !loading && !error && !!overview;
  const stats = new Map((overview?.members ?? []).map(m=>[m.memberId,m] as [string,TvFamilyOverview['members'][number]]));
  const num = (v?:number) => typeof v === 'number' && isFinite(v) ? v.toLocaleString() : '–';
  return <section className="tv-home" data-testid="tv-family-home">
    <div className="tv-home-copy">
      <h1 className="tv-home-title" data-testid="text-home-greeting">{name ? tvText('Hallo, Familie {0}',[name]) : tvText('Hallo, Familie')}</h1>
      <div className="tv-home-progress" data-testid="status-home-progress">
        {loading ? <TvLoadingStatus compact/> :
         error || !overview ? <span className="tv-home-progress-error">Fortschritt gerade nicht verfügbar <button className="text-button" onClick={onRetry} data-testid="button-retry-overview">Erneut versuchen</button></span> :
         <><strong data-testid="text-completed-today">{overview.completedToday}</strong><span>Aufgaben heute gemeinsam geschafft</span></>}
      </div>
      <ul className="tv-home-members">
        {members.map(m=><li key={m.id} data-testid={`home-member-${m.id}`}>
          {renderAvatar(m)}
          <strong>{m.displayName}</strong>
          {(()=>{const st = ready ? stats.get(m.id) : undefined;
            const pts = ready && typeof st?.totalPoints === 'number' ? st.totalPoints : m.totalPoints;
            return <span className="tv-home-member-stats">
              <span className="tv-home-stat points" data-testid={`text-member-points-${m.id}`} aria-label={tvText('Verfügbar: {0} Punkte',[num(pts)])}><Trophy size={16} aria-hidden="true"/><b>{num(pts)}</b></span>
              <span className="tv-home-stat stars" data-testid={`text-member-stars-${m.id}`} aria-label={`${tvText('Gefundene Sterne')}: ${num(st?.starsFound)}/${num(st?.totalStars)}`}><Star size={16} aria-hidden="true"/><b>{num(st?.starsFound)}/{num(st?.totalStars)}</b></span>
            </span>;})()}
          {ready && <small data-testid={`text-member-today-${m.id}`}>{tvText('{0} heute',[stats.get(m.id)?.completedToday ?? 0])}</small>}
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
      <button className="tv-home-tile" onClick={onSkins} data-testid="button-home-skins" data-remote-color="blue"><span className="tv-home-tile-icon blue"><Shirt size={34}/></span><span className="tv-home-tile-text"><strong>Character Skins</strong><small>Figuren und Sterne sammeln · Blau</small></span><ArrowRight size={26}/></button>
    </div>
  </section>;
}

/** Family-wide progress; spending points requires a PIN-gated profile selection first. */
export function TvFamilyGoals({overview,loading,error,onRetry,onBack,onContribute,message}:{overview?:TvFamilyOverview;loading:boolean;error:boolean;onRetry:()=>void;onBack:()=>void;onContribute:(goalId:string)=>void;message?:string}) {
  return <section className="tv-goals" aria-labelledby="tv-goals-title" data-testid="tv-family-goals">
    <h1 id="tv-goals-title">Familienziele</h1>
    {message && <p role="status">{message}</p>}
    {loading ? <TvLoadingStatus/> :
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
