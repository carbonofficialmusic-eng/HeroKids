import { TvLoadingStatus } from './tv-loading-status';

/** Leave the local adventure artwork unobstructed while the session loads. */
export function TvStartupScreen({label}:{label?:string}) {
  return <TvLoadingStatus startup label={label}/>;
}
