import React, {useEffect, useState} from 'react';
import {Activity, ArrowDownToLine, Clock, Globe, MonitorSmartphone, RefreshCw, TrendingUp} from 'lucide-react';

type Row = {age:number;hour:number;label:string;device:string|null;source:string|null;n:number};
type Report = {today:string;updated:string;total:number;day:number;rows:Row[]};
const number = (n:number) => n.toLocaleString('pt-BR',{maximumFractionDigits:1});
const sum = (rows:Row[]) => rows.reduce((n,r)=>n+r.n,0);
const clock = (h:number) => String(h).padStart(2,'0')+'h';
const percent = (n:number,total:number) => total ? number(n*100/total)+'%' : '—';
const colors = ['#c6ff00','#22d3ee','#a78bfa','#f8fafc'];

function ranking(rows:Row[],key:'label'|'device'|'source'|'hour') {
  const counts = new Map<string,number>();
  for(const row of rows) {
    const name = key==='hour' ? clock(row.hour) : row[key] || 'Sem informação';
    counts.set(name,(counts.get(name)||0)+row.n);
  }
  return [...counts].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]));
}

function Breakdown({rows,title,field,icon}:{rows:Row[];title:string;field:'label'|'device'|'source';icon:React.ReactNode}) {
  const total=sum(rows);
  return <section className="vis-panel">
    <h2>{icon}{title}</h2>
    {ranking(rows,field).map(([name,n],i)=><div key={name} className="vis-rank">
      <div>{name}<b>{number(n)}</b><small>{percent(n,total)}</small></div>
      <div className="vis-meter"><i style={{width:percent(n,total),background:colors[i%4]}}/></div>
    </div>)}
    {!total && <p>Sem entradas no período.</p>}
  </section>
}

function ReportView({data}:{data:Report}) {
  const [days,setDays]=useState(7);
  const [portal,setPortal]=useState('all');
  const [selected,setSelected]=useState<number|null>(null);
  const [page,setPage]=useState('');
  const all=data.rows.filter(r=>portal==='all'||(portal==='new' ? !!r.device : !r.device));
  const filtered=all.filter(r=>!page||r.label===page);
  const rows=filtered.filter(r=>r.age<days);
  const prior=filtered.filter(r=>r.age>=days && r.age<days*2);
  const total=sum(rows), previous=sum(prior);
  const change=previous ? ((total-previous)/previous)*100 : null;
  const date=(age:number)=>new Date(Date.parse(data.today+'T12:00:00Z')-age*86400000)
    .toLocaleDateString('pt-BR',{timeZone:'UTC',day:'2-digit',month:'2-digit'});
  const series=Array.from({length:days===1?24:days},(_,i)=>{
    const age=days-1-i;
    const current=sum(rows.filter(r=>days===1?r.hour===i:r.age===age));
    const before=sum(prior.filter(r=>days===1?r.hour===i:r.age===age+days));
    return {label:days===1?clock(i):date(age),current,before};
  });
  const peak=ranking(rows,'hour')[0];
  const best=ranking(rows,'label')[0];
  const max=Math.max(1,...series.flatMap(s=>[s.current,s.before]));
  const focus=series[selected??series.length-1];
  const hourly=Array.from({length:24},(_,i)=>sum(rows.filter(r=>r.hour===i)));
  const known=rows.filter(r=>r.device);
  function download(){
    const lines=[['Data','Hora local','Página de entrada','Tela','Origem','Visitas'],
      ...[...rows].sort((a,b)=>b.age-a.age||a.hour-b.hour).map(r=>[
        new Date(Date.parse(data.today+'T12:00:00Z')-r.age*86400000).toISOString().slice(0,10),
        clock(r.hour),r.label,r.device||'Sem informação',r.source||'Sem informação',r.n])];
    const file=new Blob(['\uFEFF'+lines.map(row=>row.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download='acessos-'+data.today+'-'+days+'d.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  return <>
    <div className="vis-filters">
      <div className="vis-period">{[1,7,30].map(n=><button key={n} aria-pressed={days===n}
        onClick={()=>{setDays(n);setSelected(null)}}>{n===1?'Hoje':n+' dias'}</button>)}</div>
      <select aria-label="Portal" value={portal} onChange={e=>{setPortal(e.target.value);setPage('')}}>
        <option value="all">Todos os registros</option><option value="new">Portal 2027</option><option value="old">Portal não identificado</option>
      </select>
      <select aria-label="Página de entrada" value={page} onChange={e=>setPage(e.target.value)}>
        <option value="">Todas as páginas</option>{ranking(all,'label').map(([name])=><option key={name}>{name}</option>)}
      </select>
      <button className="vis-export" disabled={!total} onClick={download}><ArrowDownToLine size={16}/>CSV</button>
    </div>
    <div className="vis-kpis">
      <article><span>Visitas</span><strong>{number(total)}</strong>
        <small>{change===null?'Sem base anterior':(change>0?'+':'')+number(change)+'% vs. anterior'}</small></article>
      <article><span>{days===1?'Ontem':'Período anterior'}</span><strong>{number(previous)}</strong>
        <small>{date(2*days-1)}{days>1?' – '+date(days):''}</small></article>
      <article><span>Horário de pico</span><strong>{peak?.[0]||'—'}</strong>
        <small>{peak?number(peak[1])+' visitas':'Sem visitas'}</small></article>
      <article><span>Página líder</span><strong>{best?.[0]||'—'}</strong>
        <small>{best?percent(best[1],total)+' das entradas':'Sem visitas'}</small></article>
    </div>
    <section className="vis-panel">
      <div className="vis-head"><h2><TrendingUp size={19}/>Evolução das visitas</h2><small>{date(days-1)}{days>1?' – '+date(0):''} · inclui hoje até agora</small></div>
      <div className="vis-key"><b>{focus.label}</b><span>Atual <b>{number(focus.current)}</b></span><span>Anterior <b>{number(focus.before)}</b></span></div>
      <div className="vis-plot">
        {series.map((s,i)=><button key={i} aria-label={s.label+', '+s.current+' visitas, anterior '+s.before}
          onFocus={()=>setSelected(i)} onPointerEnter={()=>setSelected(i)} onClick={()=>setSelected(i)} data-current={i===(selected??series.length-1)}>
          <i style={{height:s.before/max*100+'%'}}/><i style={{height:s.current/max*100+'%'}}/>
          {(series.length<=7 || i%5===0 || i===series.length-1)&&<small>{s.label}</small>}
        </button>)}
      </div>
      {!total && <p role="status">Nenhuma entrada para estes filtros.</p>}
    </section>
    <div className="vis-split">
      <Breakdown rows={rows} title="Páginas de entrada" field="label" icon={<Globe size={18}/>}/>
      <section className="vis-panel"><h2><Clock size={18}/>Visitas por hora</h2>
        <div className="vis-hours">{hourly.map((n,h)=><div key={h} style={{background:'rgba(34,211,238,'+(.045+n/Math.max(1,...hourly)*.35)+')'}}>
          <small>{clock(h)}</small><b>{number(n)}</b></div>)}</div>
        <p>Horário de Campo Grande, MS.</p>
      </section>
    </div>
    <div className="vis-split">
      <Breakdown rows={known} title="Origem das visitas" field="source" icon={<Activity size={18}/>}/>
      <Breakdown rows={known} title="Tipo de tela" field="device" icon={<MonitorSmartphone size={18}/>}/>
    </div>
    <p>Origem e tela disponíveis em {number(sum(known))} de {number(total)} visitas. O tamanho da tela estima o dispositivo. Links sem referência entram como diretos ou desconhecidos.</p>
    <section className="vis-panel"><h2>Histórico geral</h2>
      <div className="vis-history">{[['Últimas 24h',data.day],['7 dias',sum(data.rows.filter(r=>r.age<7))],['30 dias',sum(data.rows.filter(r=>r.age<30))],['Desde o início',data.total]].map(([label,n])=><div key={label}><small>{label}</small><b>{number(+n)}</b></div>)}</div>
      <p>Sem filtros. Uma visita por aba, sem contar Admin e Estoque. Os dois portais compartilham o histórico. Só as novas entradas identificadas entram no filtro Portal 2027. Visitas não representam pessoas únicas nem cliques internos.</p>
    </section>
  </>
}

export function AccessDashboard(){
  const [data,setData]=useState<Report>();
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [revision,refresh]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);
    setError('');
    fetch('/api/admin-session/visit_report',{signal:controller.signal,cache:'no-store'})
      .then(async res=>{
        if(!res.ok) throw new Error(res.status===401?'Sua sessão expirou. Entre novamente.':'Falha ao consultar os acessos.');
        return res.json();
      }).then(setData).catch(e=>{
        if(!controller.signal.aborted){
          setData(undefined);
          setError(e.message);
        }
      }).finally(()=>{if(!controller.signal.aborted)setLoading(false)});
    return ()=>controller.abort();
  },[revision]);
  return <div className="vis" aria-busy={loading}>
    <div className="vis-head"><h1>Acessos</h1>
      <button className="vis-reload" disabled={loading} onClick={()=>refresh(v=>v+1)}><RefreshCw size={15}/>
        {loading?'Carregando…':data?'Atualizado às '+new Date(data.updated).toLocaleTimeString('pt-BR',{timeZone:'America/Campo_Grande',hour:'2-digit',minute:'2-digit'}):'Tentar novamente'}</button>
    </div>
    {error&&<p role="alert">{error}</p>}
    {data&&<ReportView data={data}/>}
  </div>
}
