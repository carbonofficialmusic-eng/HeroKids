// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TvGoalContributions, goalContributionState, type TvContributionGoal } from './tv-goal-contributions';
import { setTvLanguage } from '../lib/tv-language';

const {request}=vi.hoisted(()=>({request:vi.fn()}));
vi.mock('../hooks/use-tv-data',()=>({api:request}));
const member={id:'child',displayName:'Testkind',role:'child' as const,totalPoints:100};
const goal:TvContributionGoal={
  id:'goal',title:'Ausflug',isActive:true,completedAt:null,currentPoints:20,targetPoints:200,
  contributionAmount:10,contributionPeriod:'weekly',currentPeriod:'2026-W44',contributions:[],
};
afterEach(()=>{cleanup();vi.resetAllMocks();});
describe('TV family goal contribution rules',()=>{
  it('uses the active profile, correct period, balance and completed state',()=>{
    expect(goalContributionState(goal,member)).toBe('available');
    expect(goalContributionState(goal,{...member,totalPoints:9})).toBe('insufficient');
    expect(goalContributionState({...goal,isActive:false},member)).toBe('completed');
    expect(goalContributionState({...goal,currentPoints:200},member)).toBe('completed');
    expect(goalContributionState({...goal,contributions:[{memberId:'child',period:'2026-W44'}]},member)).toBe('contributed');
    expect(goalContributionState({...goal,contributions:[{memberId:'child',period:'2026-W43'},{memberId:'other',period:'2026-W44'}]},member)).toBe('available');
    expect(goalContributionState({...goal,contributionPeriod:'monthly',currentPeriod:'2026-10',contributions:[{memberId:'child',period:'2026-10'}]},member)).toBe('contributed');
  });
  it('requires confirmation, cancels without spending, and refreshes after a contribution',async()=>{
    setTvLanguage('de');
    let contributed=false;
    request.mockImplementation(async(path:string,method='GET')=>{
      if(method==='POST'){contributed=true;return {id:'contribution'};}
      return [{...goal,contributions:contributed?[{memberId:'child',period:goal.currentPeriod}]:[]}];
    });
    const client=new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}});
    render(createElement(QueryClientProvider,{client},createElement(TvGoalContributions,{member,goalId:'goal',onBack:vi.fn(),onDialogChange:vi.fn()})));
    fireEvent.click(await screen.findByTestId('button-contribute-goal'));
    expect(screen.getByRole('dialog').textContent).toContain('10 Punkte von Testkind');
    fireEvent.click(screen.getByText('Abbrechen'));
    expect(request.mock.calls.filter(c=>c[1]==='POST')).toHaveLength(0);
    fireEvent.click(screen.getByTestId('button-contribute-goal'));
    fireEvent.click(screen.getByTestId('button-confirm-contribution'));
    await screen.findByText('Punkte eingezahlt.');
    expect(request.mock.calls.filter(c=>c[1]==='POST')).toEqual([['/api/family-goals/goal/contribute','POST',{}]]);
    expect((screen.getByTestId('button-contribute-goal') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Für diesen Zeitraum bereits eingezahlt')).toBeTruthy();
    client.clear();
  });
});
