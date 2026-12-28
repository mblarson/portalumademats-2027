import React,{useCallback,useEffect,useRef,useState} from 'react';
import {AlertTriangle,ArrowUpRight,Bell,RefreshCw,SlidersHorizontal,X,Zap} from 'lucide-react';
import {levels,metrics,providers,severity,total,type Report,type Metric} from '../lib/usage';

const fmt=(v:number)=>v.toLocaleString('pt-BR',{maximumFractionDigits:2});
const date=(s:string)=>new Date(s).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'America/Campo_Grande'});
const day=(s:string)=>s.slice(5).split('-').reverse().join('/');
type Changes=Record<string,number|null>;
export async function loadUsage(changes?:Changes):Promise<Report>{
  const response=await fetch('/api/admin-session/usage',changes?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(changes)}:{cache:'no-store'});
  if(!response.ok)throw Error(response.status===401?'Entre novamente no Admin.':'Falha ao consultar ou salvar o consumo. Tente novamente.');
  return response.json();
}
export function useUsage(active:boolean,load=loadUsage){
  const [report,setReport]=useState<Report>();
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);
  const update=useCallback(async(changes?:Changes)=>{
    if(pending.current)return false;
    pending.current=true;setBusy(true);
    try{setReport(await load(changes));setError('');return true}
    catch(e){setError((e as Error).message);return false}
    finally{pending.current=false;setBusy(false)}
  },[load]);
  useEffect(()=>{
    if(!active)return;
    let last=0;
    const refresh=()=>{
      if(!document.hidden && Date.now()-last>=900000){last=Date.now();void update()}
    };
    refresh();
    const interval=setInterval(refresh,900000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{clearInterval(interval);document.removeEventListener('visibilitychange',refresh)}
  },[active,update]);
  const groups=report?metrics(report):[];
  const alerts=groups.flat().filter(m=>m.percent>=70).sort((a,b)=>b.percent-a.percent);
  return {report,groups,alerts,error,busy,update};
}

function Meter({item:m}:{item:Metric}){
  const level=severity(m.percent);
  const old=m.previous&&m.source!=='Informado';
  return <div className="u-meter" data-level={level} data-empty={m.value==null}>
    <div><strong>{m.name}</strong><small>{m.source}</small></div>
    <div className="u-track"><i style={{width:Math.min(100,m.percent||0)+'%'}}/></div>
    <div><span>{m.value==null?'Sem leitura':fmt(m.value)} / {fmt(m.limit)} {m.unit}</span>
    {m.percent!=null&&<b>{level>0&&levels[level]+' · '}{fmt(m.percent)}%</b>}</div>
    {m.previous&&<small>{old?'Vencido · '+fmt(m.previous.value)+' '+m.unit+' · ':'Registro de '}{date(m.previous.at)}</small>}
  </div>
}
function Entries({items,close,state}:{items:Metric[];close:()=>void;state:ReturnType<typeof useUsage>}){
  const [edits,setEdits]=useState<Record<string,string>>({});
  return <form className="u-form" onSubmit={async e=>{
    e.preventDefault();
    const changes=Object.fromEntries(Object.entries(edits).map(([k,v])=>[k,v===''?null:Number(v)]));
    if(await state.update(changes))close();
  }}>
    <div className="u-line"><h3>Registrar consumo</h3><button type="button" onClick={close} aria-label="Fechar"><X/></button></div>
    <p>Copie os totais dos painéis oficiais. Preencha somente as cotas consultadas. Apague um valor para remover a leitura. Após 24 h, atualize os registros.</p>
    {providers.map(p=><fieldset key={p.name}><legend><a href={p.href} target="_blank" rel="noreferrer">{p.name} ↗</a></legend>
      {p.items.map(([key,name,unit])=>{
        const metric=items.find(m=>m.key===key);
        if(!metric||metric.source==='Medido')return null;
        return <label key={key}>{name} {unit&&'('+unit+')'}
          <input name={key} type="number" step={unit?'any':'1'} min="0" max="1000000000000" placeholder="—"
           value={edits[key]??metric.previous?.value??''} onChange={e=>setEdits({...edits,[key]:e.target.value})}/>
        </label>
      })}
    </fieldset>)}
    <button className="u-btn primary" disabled={!Object.keys(edits).length||state.busy}>Salvar leituras</button>
  </form>
}
export function UsageDashboard({state}:{state:ReturnType<typeof useUsage>}){
  const {report,groups,alerts,error,busy,update}=state;
  const [edit,setEdit]=useState(false);
  const [range,setRange]=useState(30);
  const [selected,setSelected]=useState('');
  const days=report?.days.slice(-range)||[];
  const peak=Math.max(1,...days.map(d=>d.visits));
  const focus=days.find(d=>d.date===selected);
  const pending=groups.flat().filter(m=>m.value==null).length;
  const expired=groups.flat().filter(m=>m.previous&&m.source!=='Informado').length;
  return <div className="usage">
    <div className="u-line u-head"><div><h1>Consumo</h1><p>{report?'Consulta de '+date(report.at)+' · Campo Grande':'Monitoramento dos planos gratuitos'}</p></div>
      <div className="u-actions"><button className="u-btn" disabled={busy} onClick={()=>update()}><RefreshCw size={16} className={busy?'animate-spin':''}/>Atualizar</button>
      <button className="u-btn primary" aria-expanded={edit} disabled={!report} onClick={()=>setEdit(!edit)}><SlidersHorizontal size={16}/>Registrar uso</button></div>
    </div>
    {error&&<p className="u-error" role="alert">{error} {report&&'Última leitura mantida.'}</p>}
    {!report&&busy&&<p role="status">Consultando cotas…</p>}
    {report&&<>
      {edit&&<Entries items={groups.flat()} close={()=>setEdit(false)} state={state}/>}
      <section className="u-summary" aria-live="polite" data-level={severity(alerts[0]?.percent)}>
        {alerts.length?<AlertTriangle/>:<Bell/>}
        <div><strong>{alerts.length?alerts.length===1?'1 alerta de consumo':alerts.length+' alertas de consumo':error?'Leituras desatualizadas':'Sem alertas nas cotas avaliadas'}</strong>
        <p>{pending?pending+' cotas sem leitura atual. ':''}{expired?expired+' registros vencidos. ':''} {alerts.length?'Confira os limites abaixo.':'Alertas em 70%, 85% e 95%.'}</p>
        {alerts.map(m=><p key={m.key}><b>{m.name} · {fmt(m.percent)}% · {m.source}</b> — {m.advice}</p>)}</div>
      </section>
      <section className="u-panel u-graph">
        <div className="u-line"><h3>Visitas ao portal</h3><div className="u-switch">{[7,30].map(n=><button key={n} aria-pressed={range===n} onClick={()=>{setRange(n);setSelected('')}}>{n} dias</button>)}</div></div>
        <div className="u-figure">{fmt(total(days))}<small>{focus?day(focus.date)+' · '+focus.visits+' visitas':'Média de '+fmt(total(days)/range)+' por dia'}</small></div>
        <div className="u-bars">{days.map(d=><button key={d.date} aria-label={day(d.date)+' · '+d.visits+' visitas'} onClick={()=>setSelected(d.date)} onFocus={()=>setSelected(d.date)} onMouseEnter={()=>setSelected(d.date)} aria-pressed={focus?.date===d.date}><i style={{height:Math.max(2,d.visits/peak*100)+'%'}}/></button>)}</div>
        <div className="u-line"><small>{day(days[0].date)}</small><small>{day(days.at(-1).date)}</small></div>
      </section>
      <div className="u-columns">{providers.map((provider,i)=><section className="u-panel" key={provider.name}>
        <div className="u-line"><h3>{i?<Zap fill="#43d89b" color="#43d89b"/>:<span className="u-triangle"/>}{provider.name}<small>{provider.plan}</small></h3>
        <a href={provider.href} target="_blank" rel="noreferrer" aria-label={'Abrir painel '+provider.name}><ArrowUpRight/></a></div>
        {groups[i].map(m=><Meter item={m} key={m.key}/>)}
        <p>{i?'O Admin limita anexos a 800 MB de uso total. Tráfego com e sem cache tem cotas separadas.':'Estimativa por entrada nos últimos 30 dias, com 5 MB e 60 requisições. Outros projetos e recargas podem aumentar o uso.'}</p>
      </section>)}</div>
      <details className="u-panel"><summary>Como funcionam os alertas?</summary>
      <p>Enquanto Gestão estiver aberta e visível, a consulta se repete a cada 15 minutos. Os avisos aparecem no Admin. Aos 70%, acompanhe o consumo. Aos 85%, reduza transferências. Aos 95%, priorize a revisão imediata.</p>
      <p>Banco e arquivos são medidos no projeto Supabase. O contador de visitas é compartilhado pelos portais e registra uma entrada por aba. A previsão usa o plano Hobby como referência. Leituras informadas pelo Admin prevalecem por 24 horas, depois voltam a aparecer as estimativas ou a indicação de pendência. Consulte cada provedor para confirmar o ciclo e a cota da conta.</p></details>
    </>}
  </div>
}
