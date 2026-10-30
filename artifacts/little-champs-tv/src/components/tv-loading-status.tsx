import { tvText } from '../lib/tv-language';

/** Small, non-blocking feedback; never covers artwork with placeholder cards. */
export function TvLoadingStatus({startup=false,compact=false,label}:{
  startup?:boolean;compact?:boolean;label?:string;
}) {
  return <span className={`tv-loading-status${startup?' tv-startup':''}${compact?' is-compact':''}`}
    role="status" data-testid={startup?'status-tv-startup':'status-tv-loading'}>
    <span className="tv-loading-indicator" aria-hidden="true"/>
    <span>{label ?? `${tvText('Lädt')}…`}</span>
  </span>;
}
