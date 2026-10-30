// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
  function openDialog(onBack=vi.fn(),onSuccess=vi.fn()) {
    const client=new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}});
    render(createElement(QueryClientProvider,{client},createElement(TvGoalContributions,{
      member,goalId:goal.id,dialogOnly:true,onBack,onSuccess,onDialogChange:vi.fn(),
    })));
    return client;
  }
  it('opens the confirmation directly, without a contribution page or a second launch button',async()=>{
    setTvLanguage('de');
    request.mockResolvedValue([goal]);
    const onBack=vi.fn();
    const client=openDialog(onBack);
    await screen.findByText('10 Punkte von Testkind in „Ausflug“ einzahlen?');
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByTestId('tv-goal-contributions')).toBeNull();
    expect(screen.queryByTestId('button-contribute-goal')).toBeNull();
    fireEvent.click(screen.getByText('Abbrechen'));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(request.mock.calls.filter(c=>c[1]==='POST')).toHaveLength(0);
    client.clear();
  });
  it('keeps Back available while loading and never spends before data and explicit confirmation',async()=>{
    request.mockReturnValue(new Promise(()=>{}));
    const onBack=vi.fn();
    const client=openDialog(onBack);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect((screen.getByTestId('button-confirm-contribution') as HTMLButtonElement).disabled).toBe(true);
    await act(async()=>{window.dispatchEvent(new Event('tv-reward-back'));});
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(request.mock.calls.filter(c=>c[1]==='POST')).toHaveLength(0);
    client.clear();
  });
  it.each([
    {...goal,currentPoints:goal.targetPoints},
    {...goal,contributionAmount:101},
    {...goal,contributions:[{memberId:member.id,period:goal.currentPeriod}]},
  ])('blocks unavailable direct contributions: %o',async unavailable=>{
    request.mockResolvedValue([unavailable]);
    const client=openDialog();
    await screen.findByText(`${unavailable.contributionAmount} Punkte von Testkind in „Ausflug“ einzahlen?`);
    const button=screen.getByTestId('button-confirm-contribution') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(request.mock.calls.filter(c=>c[1]==='POST')).toHaveLength(0);
    client.clear();
  });
  it('submits once, refreshes the data, and closes without a further confirmation',async()=>{
    let finish!:()=>void;
    let contributed=false;
    request.mockImplementation(async(_path:string,method='GET')=>{
      if(method==='POST') {await new Promise<void>(resolve=>{finish=resolve;});contributed=true;return {};}
      return [{...goal,contributions:contributed?[{memberId:member.id,period:goal.currentPeriod}]:[]}];
    });
    const onBack=vi.fn(),onSuccess=vi.fn();
    const client=openDialog(onBack,onSuccess);
    await screen.findByText('10 Punkte von Testkind in „Ausflug“ einzahlen?');
    const button=screen.getByTestId('button-confirm-contribution');
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(()=>expect(request.mock.calls.filter(c=>c[1]==='POST')).toHaveLength(1));
    expect(onBack).not.toHaveBeenCalled();
    await act(async()=>finish());
    await waitFor(()=>expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(request.mock.calls.filter(c=>c[1]==='POST')).toEqual([['/api/family-goals/goal/contribute','POST',{}]]);
    expect(client.getQueryData<TvContributionGoal[]>(['tv-goal-contributions',member.id])?.[0].contributions).toHaveLength(1);
    client.clear();
  });
  it('keeps a failed contribution in the same dialog for a safe retry',async()=>{
    request.mockImplementation(async(_path:string,method='GET')=>{
      if(method==='POST')throw new Error('Verbindung unterbrochen');
      return [goal];
    });
    const onBack=vi.fn(),onSuccess=vi.fn();
    const client=openDialog(onBack,onSuccess);
    await screen.findByText('10 Punkte von Testkind in „Ausflug“ einzahlen?');
    fireEvent.click(screen.getByTestId('button-confirm-contribution'));
    expect((await screen.findByRole('alert')).textContent).toBe('Verbindung unterbrochen');
    expect(onBack).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeTruthy();
    client.clear();
  });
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
