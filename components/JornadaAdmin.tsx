import React, {useEffect, useRef, useState} from 'react';
import {CalendarCheck, ChevronLeft, ChevronRight, RefreshCw, Search, Trophy, Users, X, MapPin, CheckCircle2} from 'lucide-react';

import type {playerHistory} from '../jornada/admin-history.js';

type Mode = 'all' | 'ranking' | 'streak';
interface Player {
  user_id:string; name:string; email:string | null; checkpoints:number; position:number;
  days:number[]; estimated:boolean;
}
interface Report {
  dates:string[]; total:number; ranked:number; streak:number; found:number; rows:Player[];
}

const views = [
  {mode:'all', label:'Cadastrados', metric:'total', icon:Users},
  {mode:'ranking', label:'No ranking', metric:'ranked', icon:Trophy},
  {mode:'streak', label:'3 dias seguidos', metric:'streak', icon:CalendarCheck}
] as const;
const day=(iso:string)=>iso.slice(5).split('-').reverse().join('/');

export function JornadaAdmin(){
  const [selected,setSelected]=useState<Player>();
  const [mode,setMode]=useState<Mode>('all');
  const [report,setReport]=useState<Report>();
  const [term,setTerm]=useState('');
  const [page,setPage]=useState(0);
  const [revision,setRevision]=useState(0);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const refresh=()=>setRevision(n=>n+1);

  useEffect(()=>{
    const ctrl=new AbortController();
    setLoading(true);
    setError('');
    const timer=setTimeout(async()=>{
      try {
        const response=await fetch('/api/admin-session/jornada',{
          method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({mode,term,page}),signal:ctrl.signal,cache:'no-store'
        });
        if(response.status===401){
          setReport(undefined);
          setError('Sessão expirada. Entre novamente no Admin.');
          return;
        }
        if(!response.ok)throw Error();
        const data:Report=await response.json();
        if(!ctrl.signal.aborted){
          setReport(data);
          if(page>0 && !data.rows.length)setPage(0);
        }
      } catch {
        if(!ctrl.signal.aborted)setError('Não foi possível carregar a Jornada. Tente atualizar.');
      } finally {
        if(!ctrl.signal.aborted)setLoading(false);
      }
    },term?250:0);
    return ()=>{clearTimeout(timer);ctrl.abort();};
  },[mode,page,term,revision]);

  // Update the date window even when the dashboard stays open overnight.
  useEffect(()=>{
    const localDay=()=>new Date().toLocaleDateString('pt-BR',{timeZone:'America/Campo_Grande'});
    let date=localDay();
    const check=()=>{
      const current=localDay();
      if(!document.hidden && current!==date){date=current;refresh();}
    };
    const timer=setInterval(check,60000);
    document.addEventListener('visibilitychange',check);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',check);};
  },[]);

  const streak=mode==='streak';
  return <section className="jb-admin" aria-label="Jornada Bíblica">
    <header>
      <h1>Jornada Bíblica</h1>
      <button type="button" onClick={refresh} disabled={loading} aria-label="Atualizar dados">
        <RefreshCw size={17} className={loading?'animate-spin':''}/><span>Atualizar</span>
      </button>
    </header>
    <div className="jb-views">
      {views.map(view=><button type="button" key={view.mode} aria-pressed={mode===view.mode}
        onClick={()=>{setMode(view.mode);setPage(0);setTerm('');}}>
        <view.icon size={20}/><strong>{report?.[view.metric]??'–'}</strong>
        <span>{view.label}</span>
      </button>)}
    </div>
    <div className="jb-results">
      <div className="jb-heading">
        <h2>{mode==='all'?'Todos os usuários':streak?'3 dias seguidos':'Ranking de checkpoints'}</h2>
        <label><Search size={18}/><input type="search" maxLength={100} value={term} aria-label="Buscar por nome ou e-mail"
          placeholder="Buscar por nome ou e-mail" onChange={e=>{setTerm(e.target.value);setPage(0);}}/></label>
      </div>
      {streak && report && <p>De {day(report.dates[0])} a {day(report.dates[2])} · Horário de Campo Grande.
        Pelo menos um checkpoint concluído em cada dia. Hoje não entra na contagem.</p>}
      {mode==='ranking' && <p>Cada checkpoint vale uma vez. Quem tem a mesma quantidade divide a posição.</p>}
      {error?<p role="alert">{error}</p>:loading||!report?<p role="status">Carregando participantes…</p>:
        !report.found?<p role="status">{term?'Nenhum resultado para essa busca.':streak?'Ninguém completou a sequência nesse período.':
        mode==='ranking'?'Nenhum checkpoint concluído.':'Ainda não há usuários cadastrados.'}</p>:
        <>
          <table className={streak?'jb-streak':''}>
            <thead><tr>
              {mode==='ranking' && <th scope="col">Pos.</th>}
              <th scope="col">Participante</th>
              {streak && report.dates.map(date=><th scope="col" key={date}>{day(date)}</th>)}
              <th scope="col">{streak?'Total':'Checkpoints'}</th>
            </tr></thead>
            <tbody>{report.rows.map(player=><tr key={player.user_id} onClick={()=>setSelected(player)}>
              {mode==='ranking' && <td className="jb-rank">{player.position}º</td>}
              <td><button type="button" className="jb-player" aria-haspopup="dialog" aria-label={'Ver histórico de '+player.name}>
                <strong>{player.name} <ChevronRight size={16} aria-hidden="true"/></strong><small>{player.email}</small>
                {streak && player.estimated && <small className="jb-estimate">Data estimada</small>}</button></td>
              {streak && player.days.map((count,i)=><td key={i}>{count}</td>)}
              <td><b>{player.checkpoints}</b></td>
            </tr>)}</tbody>
          </table>
          {streak && <p>As datas mostram as conclusões por dia. O total inclui toda a jornada.
            {report.rows.some(p=>p.estimated) && ' Para registros antigos, a data foi estimada pela última leitura do checkpoint.'}</p>}
          <footer>
            <span>{page*25+1}–{page*25+report.rows.length} de {report.found}</span>
            {report.found>25 && <>
              <button type="button" aria-label="Página anterior" disabled={!page} onClick={()=>setPage(page-1)}><ChevronLeft/></button>
              <button type="button" aria-label="Próxima página" disabled={(page+1)*25>=report.found} onClick={()=>setPage(page+1)}><ChevronRight/></button>
            </>}
          </footer>
        </>}
    </div>
    {selected && <PlayerDialog key={selected.user_id} player={selected} dismiss={()=>setSelected(undefined)}/>}
  </section>;
}

const digits=(n:number)=>String(n).padStart(2,'0');

function PlayerDialog({player,dismiss}:{player:Player;dismiss:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [data,setData]=useState<ReturnType<typeof playerHistory>>();
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);

  useEffect(()=>{
    const el=dialog.current;
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    el.showModal();
    return ()=>{
      el.close();
      document.body.style.overflow=overflow;
    };
  },[]);

  useEffect(()=>{
    const ctrl=new AbortController();
    setError('');
    async function load(){
      try {
        const response=await fetch('/api/admin-session/jornada',{
          method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
          signal:ctrl.signal,body:JSON.stringify({mode:'history',userId:player.user_id})
        });
        if(response.status===401)return setError('Sessão expirada. Entre novamente no Admin.');
        if(response.status===404)return setError('Participante não encontrado. Atualize a lista.');
        if(!response.ok)throw Error();
        const record=await response.json();
        if(!ctrl.signal.aborted)setData(record);
      }catch{
        if(!ctrl.signal.aborted)setError('Não foi possível carregar o histórico.');
      }
    }
    void load();
    return ()=>ctrl.abort();
  },[player.user_id,retry]);

  return <dialog ref={dialog} className="jb-history" aria-labelledby="jb-person"
    onCancel={dismiss} onClick={e=>{if(e.target===dialog.current)dismiss();}}>
    <div className="jb-profile">
      <div className="jb-person-head">
        <div><h2 id="jb-person">{player.name}</h2><p>{player.email}</p></div>
        <button type="button" aria-label="Fechar histórico" onClick={dismiss}><X size={20}/></button>
      </div>
      <div className="jb-history-content">
        {error?<div role="alert">{error}<button type="button" onClick={()=>setRetry(n=>n+1)}>Tentar novamente</button></div>:
          !data?<p role="status">Carregando histórico…</p>:<>
            <div className="jb-current">
              <span><MapPin size={16}/>Mundo atual · {digits(data.current.number)}</span>
              <h3>{data.current.title}</h3>
              <p>{data.current.done} de {data.current.total} checkpoints neste mundo</p>
              <progress aria-label="Checkpoints no mundo atual" value={data.current.done} max={data.current.total}/>
            </div>
            <h3 className="jb-history-title">Checkpoints concluídos <b>{data.count}</b></h3>
            {!data.count && <p>Nenhum checkpoint concluído até agora.</p>}
            {data.groups.some(g=>g.stages.some(s=>s.estimated && s.date)) &&
              <p>Datas estimadas usam a última leitura registrada no checkpoint.</p>}
            {data.groups.map(group=><section key={group.number}>
              <h4>Mundo {digits(group.number)} · {group.title}</h4>
              <ol>
                {group.stages.map(stage=><li key={stage.number}>
                  <CheckCircle2 size={18} aria-hidden="true"/>
                  <div><strong>{digits(stage.number)} · {stage.title}</strong><small>{stage.reference}</small></div>
                  <div className="jb-when">{stage.date?
                    <><time dateTime={stage.date}>{stage.date.split('-').reverse().join('/')}</time>
                      {stage.estimated && <small>Estimada</small>}</>:'Sem data'}</div>
                </li>)}
              </ol>
            </section>)}
          </>}
      </div>
    </div>
  </dialog>;
}
