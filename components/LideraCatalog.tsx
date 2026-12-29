import {groupLessons,youtubeSource} from '../lib/lideraYoutube';
import {YoutubePlayer} from './LideraYoutube';
import {SUPABASE_URL} from '../lib/supabaseClient';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, FileText, LogOut, Play, Search, X } from 'lucide-react';
import type { Orientation, Props } from './LideraView';

const hero = '/lidera/penteca.webp';
const art = [hero, '/lidera/1.webp', '/lidera/2.webp', '/lidera/3.webp', '/encontro-1.webp', '/encontro-2.webp', '/encontro-3.webp'];
export function Brand() {
  return <span className="ld-brand">LIDERA</span>;
}
export const Backdrop = React.memo(function Backdrop() {
  return <div className="ld-back" aria-hidden="true"><div>{Array.from({length:36},(_,i)=>
    <img key={i} src={art[(i*3+Math.floor(i/6))%art.length]} alt="" decoding="async"/>)}</div></div>;
});

function ImageArt({item,index}: {item:Orientation;index:number}) {
  const [failed,setFailed] = useState(false);
  return <img className="ld-image" loading={index === 0 ? 'eager' : 'lazy'} decoding="async" alt="" src={(!failed && item.cover_url) || art[index%art.length]} onError={()=>setFailed(true)}/>;
}

type Lesson = {name:string;link:string;text?:string;youtube?:string};
function lessons(item:Orientation):Lesson[] {
  return item.materials.length ? groupLessons(item.materials) : [{name:item.title,link:'',text:item.comment || item.subtitle}];
}
function media(link:string) {
  try {
    const url = new URL(link, 'https://portal.invalid');
    if (!['http:','https:'].includes(url.protocol)) return {};
    if(link?.startsWith(SUPABASE_URL+'/storage/v1/object/sign/lidera-files/')){
      const path=url.pathname;
      return {link,video:/\.(mp4|webm)$/.test(path),image:/\.(jpg|webp|png)$/.test(path),pdf:path.endsWith('.pdf')};
    }
    const host=url.hostname.replace(/^(www\.|m\.)/,'');
    const path=url.pathname.split('/');
    const youtube=youtubeSource(link);
    if(youtube?.embed) return {link:youtube.link,embed:youtube.embed,video:true};
    if(host==='drive.google.com' && path[1]==='file' && path[2]==='d' && /^[\w-]+$/.test(path[3]||''))
      return {link,embed:'https://drive.google.com/file/d/'+path[3]+'/preview'};
    if(/\.(mp4|webm|m4v)$/i.test(url.pathname)) return {link,video:true};
    return {link};
  } catch {return {}}
}

function Rail({title,children}:{title:string;children:React.ReactNode}){
  const ref=useRef<HTMLDivElement>(null);
  const [edges,setEdges]=useState([false,false]);
  useEffect(()=>{
    const el=ref.current!;
    const update=()=>{
      const left=el.scrollLeft>2, right=el.scrollLeft+el.clientWidth<el.scrollWidth-2;
      setEdges(prev=>prev[0]===left && prev[1]===right ? prev : [left,right]);
    };
    const ro=new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener('scroll',update);
    update();
    return ()=>{ro.disconnect();el.removeEventListener('scroll',update)};
  },[children]);
  function move(direction:number){
    const rail=ref.current;
    if (!rail) return;
    let distance=rail.clientWidth*.8;
    if (window.matchMedia('(min-width:761px)').matches && rail.children.length>1) {
      const stride=rail.children[1].getBoundingClientRect().left-rail.children[0].getBoundingClientRect().left;
      distance=stride*Math.max(1,Math.round(distance/stride));
    }
    rail.scrollBy({left:direction*distance});
  }
  return <section className="ld-row"><div><h2>{title}</h2>
    {edges.some(Boolean) && <div>{[ChevronLeft,ChevronRight].map((Icon,i)=><button key={i}
      disabled={!edges[i]} aria-label={(i?'Avançar em ':'Voltar em ')+title}
      onClick={()=>move(i?1:-1)}><Icon/></button>)}</div>}
    </div><div className="ld-rail" ref={ref}>{children}</div></section>;
}

function Course({item,index,initial,close}:{
  item:Orientation;index:number;initial:number;
  close:()=>void
}){
  const ref=useRef<HTMLDialogElement>(null);
  const [active,setActive]=useState(initial);
  const files=lessons(item);
  const file=files[active];
  const [showOriginal,setShowOriginal]=useState(false);
  const youtube=!showOriginal && file ? youtubeSource(file.youtube || file.link) : undefined;
  const source=media(youtube?.embed ? youtube.link : file?.link);
  useEffect(()=>{
    const el=ref.current!;
    const old=document.body.style.overflow;
    document.body.style.overflow='hidden';
    el.showModal();
    return ()=>{el.close();document.body.style.overflow=old};
  },[]);
  function open(i:number){
    setShowOriginal(false);
    setActive(i);
    if(ref.current) ref.current.scrollTop=0;
  }
  return <dialog className="ld-course" ref={ref} aria-label={item.title} onCancel={close}
    onClick={e=>{if(e.currentTarget===e.target)close()}}>
    <article>
      <button className="ld-round ld-close" aria-label="Fechar" onClick={close}><X/></button>
      {file ? <>
        <div className="ld-player" key={active}>
          {youtube?.embed ? <YoutubePlayer title={file.name} embed={youtube.embed}/> :
           source.embed ? <iframe title={file.name} src={source.embed} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen/> :
           source.video ? <video controls playsInline preload="metadata" src={source.link}/> :
           source.image ? <img className="ld-attachment" src={source.link} alt={file.name}/> :
           source.pdf ? <iframe className="ld-pdf" title={file.name} src={source.link}/> :
           <div><FileText size={36}/><h2>{file.name}</h2>{file.text && <p>{file.text}</p>}
           {source.link && <a className="ld-primary" href={source.link} target="_blank" rel="noopener noreferrer">Abrir material <ArrowUpRight/></a>}</div>}
        </div>
        <div className="ld-read">
          <button onClick={()=>open(-1)}><ArrowLeft size={17}/>{item.title}</button>
          <h2>{active+1}. {file.name}</h2>
          <div className="ld-controls">
            {file.youtube && <button className="ld-secondary" onClick={()=>setShowOriginal(!showOriginal)}>
              {showOriginal?'Ver vídeo':'Ver material da aula'}
            </button>}
            {active+1<files.length && <button className="ld-primary" onClick={()=>open(active+1)}>Próxima aula <ChevronRight size={18}/></button>}
            {source.link && (source.embed||source.video||source.image||source.pdf) && <a href={source.link} target="_blank" rel="noopener noreferrer">Abrir em nova aba <ArrowUpRight size={17}/></a>}
          </div>
        </div>
      </> : <>
        <div className="ld-detail"><ImageArt item={item} index={index}/><div>
          <h2>{item.title}</h2>
          <div className="ld-controls">
            <button className="ld-primary" onClick={()=>open(0)}><Play fill="currentColor" size={19}/>Iniciar</button>
          </div>
        </div></div>
        <div className="ld-read"><strong>{item.subtitle}</strong><p>{item.comment}</p></div>
      </>}
      <section><h3>Aulas e materiais</h3>
        {files.map((l,i)=><button className="ld-episode" key={i} aria-current={i===active} onClick={()=>open(i)}>
          <b>{i+1}</b><span><ImageArt item={item} index={index+i}/><Play size={19} fill="white"/></span>
          <div>{l.name}<small>{media(l.youtube||l.link).video?'Videoaula':l.text?'Leitura':'Material de apoio'}</small></div>
        </button>)}
      </section>
    </article>
  </dialog>;
}

export function Catalog({name,profile,items,loading,loadError,onRetry,onLogout,onBack}:Props) {
  const [current,setCurrent]=useState<{item:Orientation;lesson:number}>();
  const [playing,setPlaying]=useState('');
  const playerCard=useRef<HTMLElement>(null);
  useEffect(()=>{
    if (playing) playerCard.current?.scrollIntoView({block:'nearest',inline:'nearest'});
  },[playing]);
  const [query,setQuery]=useState('');
  const [search,setSearch]=useState(false);
  const [account,setAccount]=useState(false);
  function open(item:Orientation,lesson=-1){
    setPlaying('');
    setCurrent({item,lesson});
  }
  const visible=items.filter(item=>
    [item.title,item.subtitle,...item.materials.map(m=>m.name)].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
  const featured=visible[0];
  const filtered=!!query.trim();

  return <>
    <nav className="ld-nav">
      <button aria-label="Voltar ao portal" onClick={onBack}><Brand/></button>
      <button className="ld-tab" aria-current="page" onClick={()=>{setQuery('');setSearch(false);window.scrollTo(0,0)}}>Início</button>
      <button className="ld-search" aria-label="Pesquisar" onClick={()=>{setPlaying('');setSearch(!search);setQuery('');window.scrollTo(0,0)}}>{search?<X/>:<Search/>}</button>
      <button className="ld-avatar" aria-label="Minha conta" aria-expanded={account} onClick={()=>setAccount(!account)}>{(name||'L')[0]}</button>
      {account && <div className="ld-account"><b>{name||'Liderança'}</b>
        <small>{profile?.tipo_localidade==='capital'?'Setor '+profile.setor+' • '+profile.congregacao:profile?.cidade}</small>
        <button onClick={onBack}><ArrowLeft size={16}/>Voltar ao portal</button>
        <button onClick={onLogout}><LogOut size={16}/>Sair</button></div>}
    </nav>
    {search && <input className="ld-input" type="search" aria-label="Pesquisar cursos e aulas" autoFocus value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar cursos e aulas"/>}
    {loadError || loading || !featured ? <div role="status" className="ld-wait">
      {loadError ? <button className="ld-action" onClick={onRetry}>Erro ao carregar. Tentar novamente</button> :
       loading?'Carregando catálogo…':query?'Nenhum resultado encontrado.':'Nenhuma orientação disponível.'}</div>
    : <>
      {!filtered && <header className="ld-feature">
        <img className="ld-image" fetchPriority="high" src={hero} alt=""/>
        <div><h1>LIDERA UMADEMATS</h1></div>
      </header>}
      <div className={'ld-shelves'+(filtered?' filtered':'')}>
        <Rail title={query?'Resultados da busca':'Cursos em destaque'}>
          {visible.map((item,i)=>items.length===1 ? (
            <button className="ld-cover" key={item.id} onClick={()=>open(item)}>
              <ImageArt item={item} index={0}/><b>{item.title}</b>
            </button>
          ) : <button className="ld-poster" key={item.id} onClick={()=>open(item)}>
            <span><ImageArt item={item} index={items.indexOf(item)}/><i>L</i><b>{item.title}</b></span>
            <em aria-hidden>{i+1}</em>
          </button>)}
        </Rail>
        {!filtered && <Rail title={items.length===1?'Aulas e materiais':'Explore as aulas'}>
          {visible.flatMap(item=>lessons(item).map((lesson,i)=>{
            const id=item.id+':'+i;
            const video=youtubeSource(lesson.youtube || lesson.link);
            if(video?.embed && playing===id) return <article ref={playerCard} className="ld-inline-player" key={id}>
              <YoutubePlayer title={lesson.name} embed={video.embed}/>
              <strong>{lesson.name}</strong>
              <div>
                <button onClick={()=>open(item,i)}>Abrir aula</button>
                <a href={video.link} target="_blank" rel="noopener noreferrer">YouTube ↗</a>
                <button onClick={()=>setPlaying('')}>Fechar</button>
              </div>
            </article>;
            return <button key={id} className="ld-wide" onClick={()=>video?.embed?setPlaying(id):open(item,i)}>
              <ImageArt item={item} index={items.indexOf(item)+i}/>
              {media(lesson.youtube||lesson.link).video?<Play fill="white"/>:<BookOpen/>}
              <b>{lesson.name}</b><small>{video?.embed?'YouTube · ':''}{item.title}</small>
            </button>;
          }))}
        </Rail>}
      </div>
    </>}
    {current && <Course {...current} index={items.indexOf(current.item)} initial={current.lesson}
      close={()=>setCurrent(undefined)}/>}
  </>;
}
