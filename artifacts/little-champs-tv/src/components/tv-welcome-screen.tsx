import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

/** First-run welcome: the scenic world stays visible, copy sits on the left. */
export function TvWelcomeScreen({onConnect,pending,notice,codePanel,onReturnLinked}:{
  onConnect:()=>void; pending:boolean; notice?:string; codePanel?:ReactNode; onReturnLinked?:()=>void;
}) {
  return <section className="tv-welcome" data-testid="tv-welcome">
    <div className="tv-welcome-copy">
      <div className="tv-welcome-brand"><img src="./brand/littlechamps_logo.png" alt="Little Champs"/><strong>Little Champs</strong></div>
      <h1 className="tv-welcome-title"><span>Große Abenteuer.</span><span>Gemeinsam erleben.</span></h1>
      <p className="tv-welcome-sub">Euer Familienalltag auf dem großen Bildschirm.</p>
      {codePanel ? codePanel : <>
        <button className="tv-welcome-connect" onClick={onConnect} disabled={pending} data-testid="button-start-pair">
          <span>{pending ? 'Code wird erstellt…' : 'TV verbinden'}</span><kbd aria-hidden="true">OK</kbd>
        </button>
        <p className="tv-welcome-note">Einmal verbinden. Gemeinsam loslegen.</p>
      </>}
      {notice && <p className="status-line" role="alert" data-testid="status-pair-error">{notice}</p>}
      {onReturnLinked && <button className="button tv-welcome-return" onClick={onReturnLinked} data-testid="button-return-linked"><ArrowLeft size={19}/> Zurück zum Kinderprofil</button>}
    </div>
    {!codePanel && <ol className="tv-welcome-steps" aria-label="TV verbinden">
      <li><b>1</b><span>Code am TV anzeigen</span></li>
      <li><b>2</b><span>App am Handy öffnen</span></li>
      <li><b>3</b><span>TV freigeben</span></li>
    </ol>}
  </section>;
}
