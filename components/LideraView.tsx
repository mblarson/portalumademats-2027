import { Catalog, Brand, Backdrop } from './LideraCatalog';
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Building2, MapPin, Check, ChevronRight, LogOut, Loader2 } from 'lucide-react';

export interface Orientation {
  id: string;
  title: string;
  subtitle: string;
  comment: string;
  cover_url?: string;
  materials: { name: string; link: string }[];
}

export interface UserProfile {
  tipo_localidade: 'capital' | 'interior';
  setor?: string;
  congregacao?: string;
  cidade?: string;
}

const SECTORS = ["A", "B", "C1", "C2", "D", "E", "F", "G", "H", "I", "J", "M", "N"];

export interface Props {
  viewerId?: string;
  stage: 'checking' | 'login' | 'register' | 'library';
  name?: string;
  profile?: UserProfile;
  items: Orientation[];
  loading?: boolean;
  connecting?: boolean;
  saving?: boolean;
  notice?: string;
  loadError?: boolean;
  onBack: () => void;
  onLogout: () => void;
  onLogin: () => void;
  onPassword?: (password:string) => Promise<void>;
  onSave: (data: UserProfile) => void;
  onRetry: () => void;
}

function Register({onSave, saving, notice}: Props) {
  const [area, setArea] = useState<UserProfile['tipo_localidade']>();
  const [sector, setSector] = useState('');
  const [church, setChurch] = useState('');
  const [city, setCity] = useState('');
  const capital = area === 'capital';
  const valid = capital ? sector && church.trim() : city.trim();
  if (!area) return <div className="ld-form">
    <strong className="ld-step">01 / 02</strong>
    <h1>Primeiro acesso</h1>
    <p>Onde você exerce sua liderança?</p>
    <button className="ld-choice" onClick={() => setArea('capital')}>
      <Building2/><span><b>Capital</b>Campo Grande - MS</span><ChevronRight/>
    </button>
    <button className="ld-choice" onClick={() => setArea('interior')}>
      <MapPin/><span><b>Interior</b>Cidades do Interior</span><ChevronRight/>
    </button>
  </div>;
  return <form className="ld-form" onSubmit={e => {
    e.preventDefault();
    if (valid && !saving) onSave({tipo_localidade: area, setor: capital ? sector : null,
      congregacao: capital ? church.trim() : null, cidade: capital ? null : city.trim()});
  }}>
    <strong className="ld-step">02 / 02</strong>
    <h1>Mais detalhes</h1>
    {capital ? <>
      <label>Setor<select required value={sector} onChange={e=>setSector(e.target.value)}>
        <option value="">Selecione o Setor</option>
        {SECTORS.map(s=><option key={s} value={s}>Setor {s}</option>)}
      </select></label>
      <label>Congregação<input required value={church} onChange={e=>setChurch(e.target.value)} placeholder="Ex: Amambai, Central..."/></label>
    </> : <label>Cidade<input required value={city} onChange={e=>setCity(e.target.value)} placeholder="Nome da sua cidade"/></label>}
    {notice && <p role="alert">{notice}</p>}
    <button className="ld-action" disabled={!valid || saving}>{saving ? <Loader2 className="animate-spin"/> : <Check/>}Concluir registro</button>
    <button type="button" className="ld-back" disabled={saving} onClick={()=>setArea(undefined)}><ArrowLeft size={17}/>Voltar</button>
  </form>;
}

function LeadershipLogin({onPassword}: Pick<Props,'onPassword'>) {
  const [open,setOpen] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  if (!onPassword) return null;
  if (!open) return <button className="ld-password-toggle" onClick={()=>setOpen(true)}>Login UMADEMATS <ChevronRight size={18}/></button>;
  return <form className="ld-password" onSubmit={async event=>{
    event.preventDefault();
    if (busy) return;
    const password = new FormData(event.currentTarget).get('password');
    if (typeof password !== 'string' || !password) return;
    setBusy(true);
    setError('');
    try { await onPassword(password); }
    catch (e) { setError(e instanceof TypeError ? 'Confira sua conexão e tente novamente.' : (e as Error).message); }
    finally { setBusy(false); }
  }}>
    <label>Senha de líder
      <input name="password" type="password" required autoFocus autoComplete="current-password" />
    </label>
    {error && <p role="alert">{error}</p>}
    <div>
      <button disabled={busy} type="submit">{busy?'Entrando…':'Entrar'}</button>
      <button disabled={busy} type="button" onClick={()=>{setError('');setOpen(false)}}>Cancelar</button>
    </div>
  </form>;
}

export function LideraView(props: Props) {
  const {stage, onBack, onLogout, onLogin, connecting, notice} = props;
  const logged = stage === 'register' || stage === 'library';
  const [opening, setOpening] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setOpening(false), 1750);
    return () => window.clearTimeout(timer);
  }, []);
  return <div className={'lidera ld-'+stage}>
    {opening && <div className="ld-opening" aria-hidden="true"><Brand/><i/></div>}
    {stage === 'library' ? <Catalog {...props}/> : <>
      <Backdrop/>
      <nav className="ld-nav">
        <button onClick={onBack} aria-label="Voltar ao portal UMADEMATS"><Brand/></button>
        <button className="ld-exit" onClick={logged ? onLogout : onBack}>
          {logged ? <><LogOut size={17}/>Sair</> : <><ArrowLeft size={17}/>Voltar ao portal</>}
        </button>
      </nav>
      <main className="ld-center">
        {stage === 'checking' ? <div role="status" className="ld-wait"><Loader2 className="animate-spin"/>Verificando acesso…</div>
        : stage === 'register' ? <Register {...props}/> :
        <div className="ld-welcome">
          <h1>Lidera Umademats</h1>
          <p>Portal exclusivo da liderança.</p>
          <button className="ld-action" disabled={connecting} onClick={onLogin}>
            {connecting ? <Loader2 className="animate-spin"/> : <img width="23" height="23" alt="" src="/google-lidera.svg"/>}
            {connecting ? 'Conectando...' : 'Login com Google'}<ChevronRight size={24}/>
          </button>
          <LeadershipLogin onPassword={props.onPassword}/>
          {notice && <p role="alert">{notice} <button onClick={props.onRetry}>Tentar novamente</button></p>}
        </div>}
      </main>
      <div className="ld-curve" aria-hidden/>
    </>}
  </div>;
}
