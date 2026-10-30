// @vitest-environment jsdom
import { createElement } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { setTvLanguage } from './lib/tv-language';

const { complete, member, task, pendingPair, select, shortcut, sessionState } = vi.hoisted(() => ({
  sessionState:{isLoading:false,isError:false},
  select:vi.fn(),
  shortcut:{current:undefined as undefined|((destination:'tasks'|'rewards'|'goals'|'skins')=>void)},
  complete: vi.fn(),
  pendingPair: vi.fn<() => any>(() => null),
  member: {id:'child',displayName:'Mia',role:'child',totalPoints:0,activeSkinId:'test-skin'},
  task: {id:'task',title:'Aufräumen',points:10,requiresApproval:true},
}));

vi.mock('./hooks/use-remote', () => ({useRemote:vi.fn((_scope,_dialog,_back,_initial,_return,onShortcut)=>{shortcut.current=onShortcut;})}));
vi.mock('lucide-react', () => {
  const Icon = () => null;
  return Object.fromEntries([
    'ArrowLeft','ArrowRight','CalendarDays','Camera','Check','ChevronRight','CircleHelp',
    'Crown','Gamepad2','Home','Gift','ListChecks','Target','LockKeyhole','LogOut','RefreshCw','ShieldCheck','Shirt','Sparkles','Star','Trophy','Users','X',
  ].map(name=>[name,Icon]));
});
// Data hooks are mocked, so no real query provider is needed. Avoid loading
// the workspace package's separate React version into this isolated UI test.
vi.mock('@tanstack/react-query', () => ({
  QueryClient:class {},
  QueryClientProvider:({children}:any)=>children,
  useQueryClient:()=>({invalidateQueries:vi.fn()}),
}));
vi.mock('./components/tv-task-board', () => ({
  TvTaskBoard: ({onComplete}:any) => createElement('button', {onClick:()=>onComplete(task)}, 'Aufgabe erledigen'),
}));
vi.mock('./components/tv-rewards', () => ({TvRewards:()=>null}));
vi.mock('./components/tv-goal-contributions', () => ({TvGoalContributions:({goalId,member,dialogOnly,onBack}:any)=>createElement('section',{},
  createElement('div',{'data-testid':'tv-goal-contributions','data-dialog-only':String(!!dialogOnly)},`${goalId}:${member.id}`),
  createElement('button',{'data-testid':'cancel-contribution',onClick:onBack},'Abbrechen'),
)}));
vi.mock('./components/tv-skin-card-art', () => ({TvSkinCardArt:()=>null}));
vi.mock('./components/tv-shopping-list-dialog', () => ({TvShoppingListDialog:()=>null}));
vi.mock('./hooks/use-tv-family-overview', () => ({useTvFamilyOverview:()=>({data:{date:'2025-01-01',completedToday:2,members:[{memberId:'child',completedToday:2}],goals:[{id:'goal',title:'Familienausflug',currentPoints:10,targetPoints:100,completed:false}]},isLoading:false,isError:false,refetch:vi.fn()})}));
vi.mock('./hooks/use-tv-data', () => {
  const query = () => ({data:[],isLoading:false,isFetching:false,refetch:vi.fn()});
  const mutation = () => ({isPending:false,mutateAsync:vi.fn()});
  return {
    apiOrigin:'',isPrivateTvAvatar:()=>false,memberAvatarUrl:()=>null,skinAssetUrl:(id:string,kind:string)=>`/test-skins/${id}/${kind}.webp`,
    loadPrivateTvAvatar:vi.fn(),clearPendingPair:vi.fn(),getPendingPair:pendingPair,
    useSession:()=>({data:sessionState.isLoading||sessionState.isError?undefined:{authenticated:true,member,members:[member],selectedMemberId:member.id},isLoading:sessionState.isLoading,isError:sessionState.isError,refetch:vi.fn()}),
    useTasks:query,useAppointments:query,useTaskCategoryNames:()=>({data:{},isError:false}),
    useSkins:()=>({data:{skins:[]}}),usePairPoll:()=>({}),
    useCompleteTask:()=>({isPending:false,mutateAsync:complete}),
    useDiscoverSkin:mutation,useEquipSkin:mutation,useStartPair:mutation,useSelectMember:()=>({isPending:false,mutateAsync:select}),useUnpair:mutation,
  };
});

beforeEach(() => {
  sessionState.isLoading=false;
  sessionState.isError=false;
  pendingPair.mockReturnValue(null);
  setTvLanguage('de');
  complete.mockReset();
  select.mockReset().mockResolvedValue({});
  member.role='child';
  shortcut.current=undefined;
  vi.stubGlobal('requestAnimationFrame',(callback:FrameRequestCallback)=>setTimeout(()=>callback(0),0));
  vi.stubGlobal('cancelAnimationFrame',clearTimeout);
  vi.spyOn(window,'scrollTo').mockImplementation(()=>{});
});
afterEach(() => {cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});

describe('TV task completion with one confirmation', () => {
  it('keeps startup artwork clear without skeleton panels and proceeds to the family home',async()=>{
    sessionState.isLoading=true;
    const {container,rerender}=render(createElement(App));
    expect(screen.getByTestId('status-tv-startup').textContent).toBe('Lädt…');
    expect(container.querySelector('.skeleton')).toBeNull();
    expect(container.querySelector('img[src="./brand/tv-adventure-background.jpg"]')).not.toBeNull();
    expect(screen.queryByTestId('tv-family-home')).toBeNull();
    sessionState.isLoading=false;
    rerender(createElement(App));
    expect(await screen.findByTestId('tv-family-home')).toBeTruthy();
    expect(screen.queryByTestId('status-tv-startup')).toBeNull();
  });
  it('shows the retry screen rather than getting stuck at the startup indicator on a connection error',()=>{
    sessionState.isError=true;
    render(createElement(App));
    expect(screen.getByText('Keine Verbindung')).toBeTruthy();
    expect(screen.getByTestId('button-empty-action').textContent).toBe('Erneut versuchen');
    expect(screen.queryByTestId('status-tv-startup')).toBeNull();
  });
  it.each(['child','parent'])('keeps the family background until %s selection succeeds',async role=>{
    member.role=role;
    let finishSelection!:()=>void;
    select.mockImplementation(()=>new Promise<void>(resolve=>{finishSelection=resolve;}));
    const {container}=render(createElement(App));
    await screen.findByTestId('tv-family-home');
    const background=()=>container.querySelector<HTMLImageElement>('.tv-skin-background')?.getAttribute('src');
    fireEvent.click(screen.getByTestId('button-start-family-round'));
    expect(screen.getByText('Wer ist heute dran?')).toBeTruthy();
    expect(background()).toBe('./brand/tv-adventure-background.jpg');
    expect(container.querySelector('img[src^="/test-skins/"]')).toBeNull();
    fireEvent.click(screen.getByTestId('button-select-member-child'));
    if(role==='parent'){
      expect(background()).toBe('./brand/tv-adventure-background.jpg');
      expect(select).not.toHaveBeenCalled();
      fireEvent.change(screen.getByTestId('input-parent-pin'),{target:{value:'1234'}});
      fireEvent.click(screen.getByTestId('button-submit-pin'));
    }
    expect(select).toHaveBeenCalledTimes(1);
    expect(background()).toBe('./brand/tv-adventure-background.jpg');
    await act(async()=>{finishSelection();});
    expect(await screen.findByText('Aufgabe erledigen')).toBeTruthy();
    expect(background()).toBe('/test-skins/test-skin/backgrounds.webp');
    fireEvent.click(screen.getByTestId('button-switch-member'));
    expect(background()).toBe('./brand/tv-adventure-background.jpg');
    expect(container.querySelector('img[src^="/test-skins/"]')).toBeNull();
  });
  it('selects a profile before showing goals and reuses it for contributions', async () => {
    render(createElement(App));
    fireEvent.click(await screen.findByTestId('button-home-goals'));
    expect(screen.getByText('Wer ist heute dran?')).toBeTruthy();
    expect(screen.queryByTestId('tv-family-goals')).toBeNull();
    fireEvent.click(screen.getByTestId('button-select-member-child'));
    expect(await screen.findByTestId('tv-family-goals')).toBeTruthy();
    fireEvent.click(screen.getByTestId('button-select-goal-goal'));
    expect(await screen.findByTestId('tv-goal-contributions')).toBeTruthy();
    expect(screen.getByTestId('tv-goal-contributions').textContent).toBe('goal:child');
    expect(select).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('button-switch-member'));
    fireEvent.click(screen.getByTestId('button-select-member-child'));
    expect(await screen.findByTestId('tv-goal-contributions')).toBeTruthy();
  });
  it('opens contribution confirmation over the unchanged goal list without dashboard headers or scroll resets',async()=>{
    render(createElement(App));
    fireEvent.click(await screen.findByTestId('button-home-goals'));
    fireEvent.click(screen.getByTestId('button-select-member-child'));
    const list=await screen.findByTestId('tv-family-goals');
    await act(async()=>{await new Promise(resolve=>setTimeout(resolve,10));});
    const scrollResets=vi.mocked(window.scrollTo).mock.calls.length;
    fireEvent.click(screen.getByTestId('button-select-goal-goal'));
    expect(screen.getByTestId('tv-goal-contributions').getAttribute('data-dialog-only')).toBe('true');
    expect(screen.getByTestId('tv-family-goals')).toBe(list);
    expect(screen.queryByTestId('tv-dashboard-profile')).toBeNull();
    expect(screen.queryByTestId('tv-dashboard-points')).toBeNull();
    fireEvent.click(screen.getByTestId('cancel-contribution'));
    expect(screen.queryByTestId('tv-goal-contributions')).toBeNull();
    expect(screen.getByTestId('tv-family-goals')).toBe(list);
    await act(async()=>{await new Promise(resolve=>setTimeout(resolve,10));});
    expect(vi.mocked(window.scrollTo).mock.calls.length).toBe(scrollResets);
  });
  it.each(['child','parent'])('puts goals between rewards and the family button for %s', async role => {
    member.role=role;
    render(createElement(App));
    fireEvent.click(await screen.findByTestId('button-start-family-round'));
    fireEvent.click(screen.getByTestId('button-select-member-child'));
    if(role==='parent') {
      expect(screen.queryByTestId('button-nav-goals')).toBeNull();
      fireEvent.change(screen.getByTestId('input-parent-pin'),{target:{value:'1234'}});
      fireEvent.click(screen.getByTestId('button-submit-pin'));
    }
    const goals=await screen.findByTestId('button-nav-goals');
    expect(goals.previousElementSibling?.getAttribute('data-testid')).toBe(role==='parent'?'button-nav-rewards':'button-nav-shop');
    expect(goals.nextElementSibling?.getAttribute('data-testid')).toBe('button-family-home');
    fireEvent.click(goals);
    expect(await screen.findByTestId('tv-family-goals')).toBeTruthy();
    expect(screen.getByTestId('tv-family-goals-background').getAttribute('src')).toBe('./brand/tv-family-goals-background.jpg');
    expect(document.querySelector('img[src="/test-skins/test-skin/backgrounds.webp"]')).toBeNull();
    fireEvent.click(screen.getByTestId('button-select-goal-goal'));
    expect(await screen.findByTestId('tv-goal-contributions')).toBeTruthy();
    expect(screen.getByTestId('tv-family-goals-background').getAttribute('src')).toBe('./brand/tv-family-goals-background.jpg');
    fireEvent.click(screen.getByTestId('button-switch-member'));
    expect(screen.getByText('Wer ist heute dran?')).toBeTruthy();
    expect(screen.queryByTestId('tv-family-goals-background')).toBeNull();
    expect(document.querySelector('img[src="./brand/tv-adventure-background.jpg"]')).not.toBeNull();
  });
  it.each(['tasks','rewards','goals','skins'] as const)('routes the %s color shortcut through profile selection on home', async destination => {
    render(createElement(App));
    await screen.findByTestId('tv-family-home');
    // The real remote hook calls this callback for LG keycodes 403/404/405.
    act(()=>shortcut.current?.(destination));
    expect(screen.getByText('Wer ist heute dran?')).toBeTruthy();
    fireEvent.click(screen.getByTestId('button-select-member-child'));
    if(destination==='goals') expect(await screen.findByTestId('tv-family-goals')).toBeTruthy();
    else expect((await screen.findByTestId(destination==='tasks'?'button-nav-tasks':destination==='skins'?'button-nav-skins':'button-nav-shop')).className).toContain('active');
  });
  it.each(['child','parent'])('opens Character Skins after profile selection for %s',async role=>{
    member.role=role;
    render(createElement(App));
    fireEvent.click(await screen.findByTestId('button-home-skins'));
    expect(screen.getByText('Wer ist heute dran?')).toBeTruthy();
    fireEvent.click(screen.getByTestId('button-select-member-child'));
    if(role==='parent'){
      expect(select).not.toHaveBeenCalled();
      fireEvent.change(screen.getByTestId('input-parent-pin'),{target:{value:'1234'}});
      fireEvent.click(screen.getByTestId('button-submit-pin'));
    }
    expect((await screen.findByTestId('button-nav-skins')).className).toContain('active');
    act(()=>shortcut.current?.('tasks'));
    expect(await screen.findByText('Aufgabe erledigen')).toBeTruthy();
    act(()=>shortcut.current?.('skins'));
    expect(screen.getByTestId('button-nav-skins').className).toContain('active');
    fireEvent.click(screen.getByTestId('button-switch-member'));
    fireEvent.click(screen.getByTestId('button-select-member-child'));
    if(role==='parent'){
      fireEvent.change(screen.getByTestId('input-parent-pin'),{target:{value:'1234'}});
      fireEvent.click(screen.getByTestId('button-submit-pin'));
    }
    expect((await screen.findByTestId('button-nav-skins')).className).toContain('active');
  });
  it('uses the active profile for color shortcuts inside the app',async()=>{
    render(createElement(App));
    fireEvent.click(await screen.findByTestId('button-start-family-round'));
    fireEvent.click(screen.getByTestId('button-select-member-child'));
    await screen.findByTestId('button-nav-goals');
    act(()=>shortcut.current?.('goals'));
    expect(await screen.findByTestId('tv-family-goals')).toBeTruthy();
    act(()=>shortcut.current?.('rewards'));
    expect(screen.getByTestId('button-nav-shop').className).toContain('active');
    act(()=>shortcut.current?.('tasks'));
    expect(await screen.findByText('Aufgabe erledigen')).toBeTruthy();
    expect(select).toHaveBeenCalledTimes(1);
  });
  it('opens the family home first with real progress', async () => {
    render(createElement(App));
    expect(await screen.findByTestId('tv-family-home')).toBeTruthy();
    expect(screen.getByTestId('text-completed-today').textContent).toBe('2');
    expect(screen.getByTestId('button-home-tasks')).toBeTruthy();
    expect(screen.getByTestId('button-home-rewards')).toBeTruthy();
    expect(screen.getByTestId('button-home-goals')).toBeTruthy();
  });
  it('shows member selection instead of a stale pairing code after restoring a verified session', async () => {
    pendingPair.mockReturnValue({id:'pending',secret:'synthetic-secret',code:'123456',expiresAt:new Date(Date.now()+60000).toISOString()});
    render(createElement(App));
    fireEvent.click(await screen.findByTestId('button-start-family-round'));
    fireEvent.click(await screen.findByTestId('button-select-member-child'));
    expect(await screen.findByText('Aufgabe erledigen')).toBeTruthy();
    expect(screen.queryByTestId('status-pair')).toBeNull();
  });
  it.each([
    {result:{},message:'Die Aufgabe wartet auf die Freigabe.'},
    {result:{partial:true,dailyProgress:1,dailyTarget:3},message:'1 von 3 Ausführungen heute. Die Aufgabe ist noch nicht fertig.'},
    {result:{isTeamTask:true,teamReadyForApproval:false},message:'Dein Teil ist eingereicht. Die anderen sind jetzt dran.'},
  ])('shows the result without a second confirmation: $message', async ({result,message}) => {
    complete.mockResolvedValue(result);
    render(createElement(App));
    fireEvent.click(await screen.findByTestId('button-start-family-round'));
    fireEvent.click(await screen.findByTestId('button-select-member-child'));
    fireEvent.click(await screen.findByText('Aufgabe erledigen'));
    expect(complete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('button-confirm-task'));
    await waitFor(()=>expect(screen.queryByTestId('button-confirm-task')).toBeNull());
    expect(complete).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalledWith('task');
    expect(screen.getByTestId('status-task-success').textContent).toContain(message);
    expect(screen.queryByTestId('button-close-success')).toBeNull();
  });

  it('keeps submission errors visible instead of claiming success', async () => {
    complete.mockRejectedValue(new Error('Verbindung unterbrochen'));
    render(createElement(App));
    fireEvent.click(await screen.findByTestId('button-start-family-round'));
    fireEvent.click(await screen.findByTestId('button-select-member-child'));
    fireEvent.click(await screen.findByText('Aufgabe erledigen'));
    fireEvent.click(screen.getByTestId('button-confirm-task'));
    expect((await screen.findByTestId('status-task-error')).textContent).toContain('Verbindung unterbrochen');
    expect(screen.queryByTestId('status-task-success')).toBeNull();
  });
});
