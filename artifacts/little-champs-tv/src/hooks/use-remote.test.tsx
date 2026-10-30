// @vitest-environment jsdom
import { createElement } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRemote, type TvColorShortcut } from './use-remote';

const shortcut = vi.fn();
function Harness({dialogOpen=false}:{dialogOpen?:boolean}) {
  useRemote('home',dialogOpen,()=>{},undefined,undefined,shortcut);
  return <div className="tv"><main>
    <button data-testid="profile">Profil auswählen</button>
    <div data-remote-row>
      <button data-testid="tasks">Aufgaben</button>
      <button data-testid="rewards">Belohnungen</button>
      <button data-testid="goals">Familienziele</button>
      <button data-testid="skins">Character Skins</button>
    </div>
    <input aria-label="PIN"/>
    {dialogOpen && <div role="dialog"><button>Bestätigen</button></div>}
  </main></div>;
}
beforeEach(()=>{
  shortcut.mockReset();
  vi.stubGlobal('requestAnimationFrame',(callback:FrameRequestCallback)=>setTimeout(()=>callback(0),0));
  vi.stubGlobal('cancelAnimationFrame',clearTimeout);
  vi.spyOn(window,'scrollTo').mockImplementation(()=>{});
  vi.spyOn(window,'scrollBy').mockImplementation(()=>{});
  HTMLElement.prototype.scrollIntoView=vi.fn();
  vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockImplementation(function(this:HTMLElement){
    const id=this.getAttribute('data-testid');
    const left=id==='profile'?200:id==='rewards'?600:id==='goals'?1200:id==='skins'?1800:0;
    const top=id==='profile'?0:150;
    const width=id==='profile'?500:400;
    return {left,top,width,height:100,right:left+width,bottom:top+100,x:left,y:top,toJSON:()=>({})};
  });
});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});

describe('TV remote home navigation and color keys',()=>{
  it('moves both ways through the home row without jumping up to the profile button',()=>{
    render(createElement(Harness));
    screen.getByTestId('tasks').focus();
    fireEvent.keyDown(document,{key:'ArrowRight',keyCode:39});
    expect(document.activeElement).toBe(screen.getByTestId('rewards'));
    fireEvent.keyDown(document,{key:'ArrowRight',keyCode:39});
    expect(document.activeElement).toBe(screen.getByTestId('goals'));
    fireEvent.keyDown(document,{key:'ArrowRight',keyCode:39});
    expect(document.activeElement).toBe(screen.getByTestId('skins'));
    fireEvent.keyDown(document,{key:'ArrowLeft',keyCode:37});
    expect(document.activeElement).toBe(screen.getByTestId('goals'));
    fireEvent.keyDown(document,{key:'ArrowLeft',keyCode:37});
    expect(document.activeElement).toBe(screen.getByTestId('rewards'));
    fireEvent.keyDown(document,{key:'ArrowLeft',keyCode:37});
    expect(document.activeElement).toBe(screen.getByTestId('tasks'));
    fireEvent.keyDown(document,{key:'ArrowLeft',keyCode:37});
    expect(document.activeElement).toBe(screen.getByTestId('tasks'));
  });
  it.each([
    [403,'ColorF0Red','tasks'],
    [404,'ColorF1Green','rewards'],
    [405,'ColorF2Yellow','goals'],
    [406,'ColorF3Blue','skins'],
  ] as Array<[number,string,TvColorShortcut]>)('maps LG code %i and key %s to %s',(keyCode,key,destination)=>{
    render(createElement(Harness));
    fireEvent.keyDown(document,{keyCode});
    expect(shortcut).toHaveBeenLastCalledWith(destination);
    fireEvent.keyDown(document,{key});
    expect(shortcut).toHaveBeenCalledTimes(2);
    expect(shortcut).toHaveBeenLastCalledWith(destination);
  });
  it('does not navigate away from an open confirmation dialog',()=>{
    render(createElement(Harness,{dialogOpen:true}));
    fireEvent.keyDown(document,{keyCode:403});
    fireEvent.keyDown(document,{keyCode:404});
    fireEvent.keyDown(document,{keyCode:405});
    fireEvent.keyDown(document,{keyCode:406});
    expect(shortcut).not.toHaveBeenCalled();
  });
  it('does not navigate while entering a PIN',()=>{
    render(createElement(Harness));
    screen.getByLabelText('PIN').focus();
    fireEvent.keyDown(document,{keyCode:405});
    fireEvent.keyDown(document,{keyCode:406});
    expect(shortcut).not.toHaveBeenCalled();
  });
});
