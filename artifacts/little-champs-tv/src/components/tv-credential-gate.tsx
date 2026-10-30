import { useEffect, useState, type ReactNode } from 'react';
import { detectTvLanguage } from '../lib/tv-language';
import { tvCredentialVault } from '../lib/tv-credential-vault';
import { leaveTvToHome } from '../lib/tv-platform-back';
import { TvStartupScreen } from './tv-startup-screen';

const copy = {
  de: ['TV-Anmeldung', 'Verschlüsselte Anmeldung wird geladen…', 'Die verschlüsselte Anmeldung konnte nicht geladen werden. Es wird nicht auf unverschlüsselte Speicherung zurückgegriffen. Deine gespeicherten Daten bleiben erhalten. Bitte erneut versuchen.', 'Erneut versuchen'],
  en: ['TV sign-in', 'Loading encrypted sign-in…', 'Encrypted sign-in could not be loaded. Unencrypted storage will not be used. Your stored data has been preserved. Please try again.', 'Try again'],
  fr: ['Connexion TV', 'Chargement de la connexion chiffrée…', 'La connexion chiffrée est indisponible. Aucun stockage non chiffré ne sera utilisé. Vos données enregistrées sont conservées. Réessayez.', 'Réessayer'],
  es: ['Acceso al TV', 'Cargando el acceso cifrado…', 'No se pudo cargar el acceso cifrado. No se usará almacenamiento sin cifrar. Tus datos guardados se conservan. Inténtalo de nuevo.', 'Reintentar'],
  pt: ['Acesso à TV', 'A carregar o acesso encriptado…', 'Não foi possível carregar o acesso encriptado. Não será utilizado armazenamento sem encriptação. Os dados guardados foram preservados. Tente novamente.', 'Tentar novamente'],
  sv: ['TV-inloggning', 'Läser in krypterad inloggning…', 'Den krypterade inloggningen kunde inte läsas in. Okrypterad lagring används inte. Dina sparade data finns kvar. Försök igen.', 'Försök igen'],
  ja: ['テレビへのログイン', '暗号化されたログインを読み込み中…', '暗号化されたログインを読み込めませんでした。暗号化されていない保存には切り替えません。保存済みのデータは保持されています。もう一度お試しください。', '再試行'],
  zh: ['电视登录', '正在加载加密登录信息…', '无法加载加密登录信息。不会改用未加密存储。已保存的数据仍然保留。请重试。', '重试'],
  ko: ['TV 로그인', '암호화된 로그인 정보를 불러오는 중…', '암호화된 로그인 정보를 불러올 수 없습니다. 암호화되지 않은 저장 방식은 사용하지 않습니다. 저장된 데이터는 유지됩니다. 다시 시도해 주세요.', '다시 시도'],
} as const;

/** Do not render authenticated queries or pairing until migration succeeds. */
export function TvCredentialGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const language = detectTvLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]);
  const text = copy[language];
  useEffect(() => {
    let cancelled = false;
    let timedOut = false;
    setStatus('loading');
    const timeout = setTimeout(() => {
      timedOut = true;
      if (!cancelled) setStatus('error');
    }, 15000);
    // Promise.resolve also handles browsers rejecting access to storage itself.
    void Promise.resolve().then(() => tvCredentialVault().initialize()).then(
      () => { clearTimeout(timeout); if (!cancelled && !timedOut) setStatus('ready'); },
      () => { clearTimeout(timeout); if (!cancelled) setStatus('error'); },
    );
    return () => { cancelled = true; clearTimeout(timeout); };
  }, [attempt]);
  useEffect(() => {
    if (status === 'error') document.querySelector<HTMLButtonElement>('[data-testid="button-retry-secure-storage"]')?.focus();
  }, [status]);
  useEffect(() => {
    if (status === 'ready') return;
    const back = (event: KeyboardEvent) => {
      if (event.keyCode === 461 || ['Back', 'Escape', 'BrowserBack', 'GoBack'].includes(event.key)) {
        event.preventDefault();
        leaveTvToHome();
      }
    };
    document.addEventListener('keydown', back);
    return () => document.removeEventListener('keydown', back);
  }, [status]);
  if (status === 'ready') return children;
  return <div className="tv dark is-adventure">
    <img className="tv-skin-background tv-adventure-background" src="./brand/tv-adventure-background.jpg" alt="" aria-hidden="true"/>
    <main>{status === 'error' ? <section className="empty" role="alert" data-testid="secure-storage-status">
    <h1>{text[0]}</h1><p>{text[2]}</p>
    <button className="button primary" data-testid="button-retry-secure-storage" onClick={() => setAttempt(value => value + 1)}>{text[3]}</button>
  </section> : <div data-testid="secure-storage-status"><TvStartupScreen label={text[1]}/></div>}</main></div>;
}
