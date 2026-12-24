import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Building2, MapPin, Check, ChevronRight, GraduationCap, LogOut, Download, X, Loader2, BookOpen, Users, CalendarDays, Star } from 'lucide-react';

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

interface Props {
  stage: 'checking' | 'login' | 'register' | 'library';
  name?: string;
  profile?: UserProfile;
  items: Orientation[];
  loading?: boolean;
  connecting?: boolean;
  saving?: boolean;
  notice?: string;
  loadError?: boolean;
  demo?: boolean;
  onBack: () => void;
  onLogout: () => void;
  onLogin: () => void;
  onPassword?: (password:string) => Promise<void>;
  onSave: (data: UserProfile) => void;
  onRetry: () => void;
}

function Material({item, close}: {item: Orientation; close: () => void}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { dialog.close(); document.body.style.overflow = overflow; };
  }, []);
  return <dialog className="ld-modal" ref={ref} onCancel={close} aria-labelledby="ld-title"
    onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <article>
      <header>
        <button className="ld-round" aria-label="Fechar material" onClick={close}><X/></button>
        <h2 id="ld-title">{item.title}</h2>
        <p>{item.subtitle}</p>
      </header>
      <div>
        {!!item.materials.length && <section>
          <h3>Materiais disponíveis</h3>
          {item.materials.map((file,i) => <a key={i} href={file.link} target="_blank" rel="noopener noreferrer">
            {file.name}<Download size={19}/>
          </a>)}
        </section>}
        <h3>Conteúdo</h3>
        <p>{item.comment}</p>
        <button className="ld-action" onClick={close}>Fechar</button>
      </div>
    </article>
  </dialog>;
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
    <h1>Primeiro<br/>acesso</h1>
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
    <h1>Mais<br/>detalhes</h1>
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

function Library({profile, name, items, loading, loadError, onRetry}: Props) {
  const [selected, select] = useState<Orientation | null>(null);
  const icons = [BookOpen, CalendarDays, Users];
  return <div className="ld-library">
    <div className="ld-intro">
      <h1>Lidera<br/><span>Umademats</span></h1>
      <div className="ld-user"><b>{name}</b>
        {profile?.tipo_localidade === 'capital' ? 'Setor '+profile.setor+' • '+profile.congregacao : profile?.cidade}
      </div>
    </div>
    <h2>Orientações</h2>
    {loadError ? <button className="ld-action" onClick={onRetry}>Erro ao carregar orientações. Tentar novamente</button>
      : loading ? <p role="status">Sincronizando...</p>
      : !items.length ? <p>Nenhuma orientação disponível.</p>
      : <div className="ld-grid">{items.map((item,i) => {
        const Icon = icons[i%icons.length];
        return <button className="ld-item" key={item.id} onClick={()=>select(item)}>
          <div className="ld-art">{item.cover_url ? <img src={item.cover_url} alt=""/> :
            <><img className="ld-bolt" src="/spark-2.svg" alt=""/><Icon size={70} strokeWidth={2.4}/></>}
          </div>
          <div className="ld-summary"><h3>{item.title}</h3><p>{item.subtitle}</p></div>
          <span>Acessar material <ArrowUpRight/></span>
        </button>;
      })}</div>}
    {selected && <Material item={selected} close={()=>select(null)}/>}
  </div>;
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
  const {stage, onBack, onLogout, onLogin, connecting, notice, demo} = props;
  const logged = stage === 'register' || stage === 'library';
  return <div className={'lidera ld-'+stage}>
    <div className="ld-ticker" aria-hidden="true"><div>{Array.from({length:16},(_,i)=>
      <span key={i}>Lidera Umademats <Star size={13} fill="currentColor"/> IEADMS 2027 <Star size={13} fill="currentColor"/></span>)}</div></div>
    <nav>
      <button className="ld-logo" onClick={onBack} aria-label="Voltar ao portal UMADEMATS"><img src="/umademats.svg" alt="Umademats"/></button>
      {demo && <small>Prévia</small>}
      <button className="ld-nav" onClick={logged ? onLogout : onBack}>
        {logged ? <><LogOut size={17}/>Sair</> : <><ArrowLeft size={17}/>Voltar</>}
      </button>
    </nav>
    {stage === 'checking' ? <div role="status" className="ld-wait"><Loader2 className="animate-spin"/>Verificando acesso…</div>
    : stage === 'library' ? <Library {...props}/> :
      <div className="ld-split">
        {stage === 'login' ? <div className="ld-welcome">
          <div className="ld-heading">
            <h1>Lidera<br/>Umademats</h1>
            <div className="ld-seal"><GraduationCap strokeWidth={2.5}/></div>
          </div>
          <p>Portal exclusivo da liderança.</p>
          <button className="ld-action" disabled={connecting} onClick={onLogin}>
            {connecting ? <Loader2 className="animate-spin"/> : <img width="22" height="22" alt="" src="/google-lidera.svg"/>}
            {connecting ? 'Conectando...' : 'Login com Google'}<ArrowUpRight size={21}/>
          </button>
          <LeadershipLogin onPassword={props.onPassword}/>
          {demo && <small>Simulação sem conta Google ou gravação de dados</small>}
          {notice && <p role="alert">{notice} <button onClick={props.onRetry}>Tentar novamente</button></p>}
        </div> : <Register {...props}/>}
        <div className="ld-photo" aria-hidden="true">
          <img src="/congresso-mobile.webp" alt=""/>
          <img src="/spark-1.svg" alt=""/>
          <b>Aqui Jesus Reina</b>
        </div>
      </div>}
  </div>;
}
