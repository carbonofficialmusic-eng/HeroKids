// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TvFamilyHome, TvFamilyGoals, type TvFamilyOverview } from './tv-family-home';
import { setTvLanguage, TV_LANGUAGES } from '../lib/tv-language';

vi.mock('lucide-react',()=>Object.fromEntries(['ArrowRight','Gift','ListChecks','Shirt','Star','Target','Trophy'].map(name=>[name,()=>null])));
afterEach(()=>{cleanup();setTvLanguage('de');});
beforeEach(()=>setTvLanguage('de'));
const members=[
  {id:'kid',displayName:'Mia',role:'child' as const,totalPoints:120},
  {id:'parent',displayName:'Papa',role:'parent' as const,totalPoints:0},
];
const overview:TvFamilyOverview={
  date:'2026-10-30',completedToday:3,goals:[],
  members:[
    {memberId:'kid',completedToday:2,totalPoints:150,starsFound:7,totalStars:48},
    {memberId:'parent',completedToday:1,totalPoints:0,starsFound:0,totalStars:48},
  ],
};
function home(props:Partial<Parameters<typeof TvFamilyHome>[0]>={}){
  return render(<TvFamilyHome members={members} overview={overview} loading={false} error={false} onRetry={()=>{}} renderAvatar={()=>null} onStart={()=>{}} onTasks={()=>{}} onRewards={()=>{}} onGoals={()=>{}} onSkins={()=>{}} {...props}/>);
}
describe('TV family home profile information and four shortcuts',()=>{
  it('keeps family progress loading compact without skeleton panels',()=>{
    const {container}=home({loading:true});
    expect(screen.getByTestId('status-tv-loading').textContent).toBe('Lädt…');
    expect(container.querySelector('.skeleton,.tv-home-progress-skeleton')).toBeNull();
  });
  it('keeps family goal loading compact without placeholder cards',()=>{
    const {container}=render(<TvFamilyGoals loading error={false} onRetry={()=>{}} onBack={()=>{}} onContribute={()=>{}}/>);
    expect(screen.getByTestId('status-tv-loading').textContent).toBe('Lädt…');
    expect(container.querySelector('.skeleton,.tv-goal')).toBeNull();
  });
  it('shows each real balance, stars out of 48, and daily progress, including zero values',()=>{
    home();
    expect(screen.getByTestId('text-member-points-kid').textContent).toBe('150');
    expect(screen.getByTestId('text-member-stars-kid').textContent).toBe('7/48');
    expect(screen.getByTestId('text-member-points-parent').textContent).toBe('0');
    expect(screen.getByTestId('text-member-stars-parent').textContent).toBe('0/48');
    expect(screen.getByTestId('text-member-points-kid').getAttribute('aria-label')).toBe('Verfügbar: 150 Punkte');
    expect(screen.getByTestId('text-member-stars-kid').getAttribute('aria-label')).toBe('Gefundene Sterne: 7/48');
    expect(screen.getByTestId('text-member-points-kid').parentElement).toBe(screen.getByTestId('text-member-stars-kid').parentElement);
    expect(screen.getByTestId('text-member-today-kid').previousElementSibling).toBe(screen.getByTestId('text-member-stars-kid').parentElement);
    expect(screen.getByTestId('text-member-today-kid').textContent).toBe('2 heute');
  });
  it.each([{loading:true},{error:true},{overview:undefined}])('does not invent zero star counts before stats are available: %o',props=>{
    home(props);
    expect(screen.getByTestId('text-member-stars-kid').textContent).toContain('–/–');
    expect(screen.getByTestId('text-member-points-kid').textContent).toBe('120');
  });
  it('handles an older server response without inventing stars',()=>{
    home({overview:{...overview,members:[{memberId:'kid',completedToday:2}]}});
    expect(screen.getByTestId('text-member-stars-kid').textContent).toContain('–/–');
  });
  it('adds a blue skins shortcut after the other three cards',()=>{
    const onSkins=vi.fn();home({onSkins});
    const skins=screen.getByTestId('button-home-skins');
    expect(skins.previousElementSibling).toBe(screen.getByTestId('button-home-goals'));
    expect(skins.getAttribute('data-remote-color')).toBe('blue');
    fireEvent.click(skins);
    expect(onSkins).toHaveBeenCalledTimes(1);
  });
  it.each(TV_LANGUAGES)('keeps numeric profile stats and the new tile available in %s',language=>{
    setTvLanguage(language);home();
    expect(screen.getByTestId('text-member-stars-kid').textContent).toContain('7/48');
    expect(screen.getByTestId('button-home-skins').textContent).toBeTruthy();
  });
});
