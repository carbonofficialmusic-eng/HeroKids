// @vitest-environment jsdom
import { createElement } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TvLoadingStatus } from './tv-loading-status';
import { TvCredentialGate } from './tv-credential-gate';
import { setTvLanguage, TV_LANGUAGES } from '../lib/tv-language';

const {initialize}=vi.hoisted(()=>({initialize:vi.fn()}));
vi.mock('../lib/tv-credential-vault',()=>({tvCredentialVault:()=>({initialize})}));
vi.mock('../lib/tv-platform-back',()=>({leaveTvToHome:vi.fn()}));
beforeEach(()=>{
  initialize.mockReset();
  setTvLanguage('de');
  vi.spyOn(navigator,'languages','get').mockReturnValue(['de-DE']);
});
afterEach(()=>{cleanup();vi.restoreAllMocks();setTvLanguage('de');});

describe('unobtrusive TV loading indicators',()=>{
  it.each(TV_LANGUAGES)('uses real translated status text without placeholder boxes in %s',language=>{
    setTvLanguage(language);
    const {container}=render(createElement(TvLoadingStatus));
    expect(screen.getByRole('status').textContent?.endsWith('…')).toBe(true);
    expect(container.querySelector('.skeleton,.empty,.task-grid,.reward-grid')).toBeNull();
    expect(container.querySelector('button')).toBeNull();
  });
  it('keeps inline loading within its content rather than covering the screen',()=>{
    render(createElement(TvLoadingStatus,{compact:true}));
    expect(screen.getByRole('status').className).toContain('is-compact');
    expect(screen.getByRole('status').className).not.toContain('tv-startup');
  });
  it('shows the small startup status without exposing protected content before secure initialization finishes',async()=>{
    let finish!:()=>void;
    initialize.mockReturnValue(new Promise<void>(resolve=>{finish=resolve;}));
    const {container}=render(createElement(TvCredentialGate,{children:createElement('div',{'data-testid':'protected-content'},'Ready')}));
    await act(async()=>{});
    expect(screen.getByTestId('status-tv-startup').textContent).toContain('Verschlüsselte Anmeldung wird geladen');
    expect(container.querySelector('.empty,.skeleton')).toBeNull();
    expect(screen.queryByTestId('protected-content')).toBeNull();
    await act(async()=>finish());
    expect(screen.getByTestId('protected-content')).toBeTruthy();
    expect(screen.queryByTestId('status-tv-startup')).toBeNull();
  });
  it('preserves visible errors and retries without bypassing secure initialization',async()=>{
    initialize.mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValueOnce(undefined);
    render(createElement(TvCredentialGate,{children:createElement('div',{'data-testid':'protected-content'},'Ready')}));
    const retry=await screen.findByTestId('button-retry-secure-storage');
    expect(screen.getByRole('alert').textContent).toContain('nicht auf unverschlüsselte Speicherung');
    expect(screen.queryByTestId('protected-content')).toBeNull();
    fireEvent.click(retry);
    expect(await screen.findByTestId('protected-content')).toBeTruthy();
    expect(initialize).toHaveBeenCalledTimes(2);
  });
});
