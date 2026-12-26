import React, {useEffect, useState} from 'react';
import {ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole} from 'lucide-react';

export const AdminLogo = () => <img className="adm-logo" src="/umademats.svg" alt="UMADEMATS"/>;

export function AdminAccess({onBack, children}: {onBack:()=>void;children:(exit:()=>void)=>React.ReactNode}) {
  const [status,setStatus]=useState<'wait'|'open'|'locked'>('wait');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    localStorage.removeItem('admin_dashboard_authenticated');
    const ctrl=new AbortController();
    async function check(){
      try{
        const r=await fetch('/api/admin-session',{signal:ctrl.signal,cache:'no-store'});
        if(r.status===204) setStatus('open');
        else if(r.status===401) setStatus('locked');
        else throw new Error();
      }catch{
        if(!ctrl.signal.aborted){setStatus('locked');setError('Não foi possível verificar o acesso. Tente novamente.')}
      }
    }
    if(status==='wait') check();
    const refresh=()=>{if(status==='open'&&!document.hidden) check()};
    const timer=setInterval(refresh,60000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{ctrl.abort();clearInterval(timer);document.removeEventListener('visibilitychange',refresh)};
  },[status]);
  async function exit(){
    try {
      const r=await fetch('/api/admin-session',{method:'DELETE'});
      if(![204,401].includes(r.status)) throw new Error();
      setStatus('locked');setError('');setVisible(false);
      if(location.pathname==='/estoque') history.replaceState(null,'','/admin');
    }catch{alert('Não foi possível encerrar a sessão. Tente novamente.')}
  }
  const login=async(e:React.FormEvent<HTMLFormElement>)=>{
    e.preventDefault();
    if(busy)return;
    const password=new FormData(e.currentTarget).get('password');
    setBusy(true);setError('');
    try{
      const r=await fetch('/api/admin-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});
      if(r.status===401) setError('Senha incorreta. Confira e tente novamente.');
      else if(r.status===204 && (await fetch('/api/admin-session',{cache:'no-store'})).status===204) setStatus('open');
      else throw new Error();
    }catch{setError('Não foi possível entrar. Confira a conexão e os cookies.')}
    finally{setBusy(false)}
  };
  return <div className="adm">{status==='open'?children(exit):
    <main className="adm-login">
      <div className="adm-photo">
        <AdminLogo/>
        <h1>PAINEL<br/><em>ADMIN</em></h1>
      </div>
      <div className="adm-side">
        <button className="adm-back" onClick={onBack}><ArrowLeft size={18}/> Voltar ao portal</button>
        <form onSubmit={login}>
          <span className="adm-lock"><LockKeyhole size={24}/></span>
          <h2>Acesso restrito</h2>
          <label htmlFor="adm-pass">Senha de administrador</label>
          <div className="adm-field">
            <input id="adm-pass" type={visible?'text':'password'} required name="password" autoComplete="current-password" placeholder="Digite sua senha"/>
            <button type="button" aria-label={visible?'Ocultar senha':'Mostrar senha'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff/>:<Eye/>}</button>
          </div>
          {error&&<p role="alert">{error}</p>}
          <button className="adm-enter" disabled={busy||status==='wait'}>{busy?'Entrando…':status==='wait'?'Verificando…':'Acessar painel'}<ArrowRight/></button>
        </form>
      </div>
    </main>}
  </div>
}
