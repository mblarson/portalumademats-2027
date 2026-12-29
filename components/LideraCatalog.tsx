import {youtubeSource} from '../lib/lideraYoutube';
import Image from 'next/image';
import {YoutubePlayer} from './LideraYoutube';
import {SUPABASE_URL} from '../lib/supabaseClient';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Download, ExternalLink, LogOut, Search, X } from 'lucide-react';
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

function ImageArt({item,index,position=0,single=false}: {item:Orientation;index:number;position?:number;single?:boolean}) {
  const [failed,setFailed] = useState<'optimized'|'original'>();
  const original=item.cover_url;
  const prefix=SUPABASE_URL+'/storage/v1/object/public/lider_covers/';
  const optimize=!failed && original?.startsWith(prefix) &&
    /^cover-[\da-f-]+\.(jpe?g|png|webp|avif)$/i.test(original.slice(prefix.length));
  const priority=position<2;
  const props={
    className:'ld-image',alt:'',decoding:'async',
    loading:position<5?'eager':'lazy',fetchPriority:priority?'high':'auto',
  } as const;
  if(optimize) return <Image {...props} width={single?640:384} height={single?360:216}
    src={original} onError={()=>setFailed('optimized')}/>;
  return <img {...props} src={(failed!=='original' && original) || art[index%art.length]}
    onError={()=>setFailed('original')}/>;
}

function media(link:string) {
  try {
    const url = new URL(link);
    if (url.username || url.password || !['http:','https:'].includes(url.protocol)) return {link:''};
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
  } catch {return {link:''}}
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

// Signed Storage links support Content-Disposition without routing the file
// through Vercel. Leave other providers in control of their own permissions.
function downloadLink(link:string) {
  const url=new URL(link);
  if(url.origin===SUPABASE_URL && url.pathname.startsWith('/storage/v1/object/sign/lidera-files/')){
    url.searchParams.set('download','');
  }
  if(url.hostname==='drive.google.com'){
    const id=url.pathname.match(/^\/file\/d\/([\w-]+)/)?.[1] || url.searchParams.get('id');
    if(id && /^[\w-]+$/.test(id)){
      url.pathname='/uc';
      url.searchParams.set('export','download');
      url.searchParams.set('id',id);
    }
  }
  return url.href;
}

function LessonVideo({src}:{src:string}){
  const ref=useRef<HTMLVideoElement>(null);
  useEffect(()=>{
    const video=ref.current!;
    video.play().catch(error=>{
      if(error.name==='NotAllowedError' && video.isConnected){
        video.muted=true;
        void video.play().catch(()=>{}); // Native controls remain available.
      }
    });
  },[]);
  return <video controls playsInline autoPlay src={src} ref={ref}/>;
}

function Lesson({item,close}:{item:Orientation;close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  const [active,setActive]=useState(0);
  // Accept separate video rows and the #lidera-video companion format.
  const files=item.materials.map(file=>({name:file.name,...media(file.link)}));
  const videos=files.filter(f=>f.video);
  const materials=files.filter(f=>f.link && !f.video);
  const source=videos[active] ?? materials[0];
  const youtube=source && youtubeSource(source.link);
  React.useLayoutEffect(()=>{
    const el=ref.current!;
    const old=document.body.style.overflow;
    document.body.style.overflow='hidden';
    el.showModal();
    return ()=>{el.close();document.body.style.overflow=old};
  },[]);
  return <dialog className="ld-course" ref={ref} aria-label={item.title} onCancel={close}
    onClick={e=>{if(e.currentTarget===e.target)close()}}>
    <article>
      <div className="ld-toolbar">
        <button className="ld-round" aria-label="Fechar" onClick={close}><X/></button>
      </div>
      {source && (source.embed || source.video || source.image || source.pdf) &&
        <div className="ld-player" key={active}>
          {youtube?.embed ? <YoutubePlayer autoPlay title="Vídeo da aula" embed={youtube.embed}/> :
           source.embed ? <iframe title={source.name} src={source.embed} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen/> :
           source.video ? <LessonVideo src={source.link}/> :
           source.image ? <img className="ld-attachment" src={source.link} alt={source.name}/> :
           <iframe className="ld-pdf" title={source.name} src={source.link}/>}
        </div>}
      <div className="ld-read">
        <h2>{item.title}</h2>
        {item.subtitle && <p>{item.subtitle}</p>}
        {item.comment && <p>{item.comment}</p>}
        {videos.length>1 && <div className="ld-more">{videos.map((_,i)=>
          <button key={i} className="ld-secondary" disabled={active===i} onClick={()=>{
            setActive(i);
            if(ref.current)ref.current.scrollTop=0;
          }}>Vídeo {i+1}</button>)}</div>}
        {materials.length>0 && <section className="ld-materials" aria-labelledby="ld-materials-title">
          <h3 id="ld-materials-title">Materiais de Apoio</h3>
          <ul>
            {materials.map((file,i)=><li key={i} className="ld-download">
              <a className="ld-material-link" href={file.link} target="_blank" rel="noopener noreferrer">
                <span>{file.name}</span><ExternalLink size={16} aria-hidden="true"/>
              </a>
              <a className="ld-primary" href={downloadLink(file.link)} target="_blank" rel="noopener noreferrer"
                 download aria-label={'Baixar '+file.name}><Download size={18} aria-hidden="true"/>Baixar</a>
            </li>)}
          </ul>
        </section>}
      </div>
    </article>
  </dialog>;
}

export function Catalog({name,profile,items,loading,loadError,onRetry,onLogout,onBack}:Props) {
  const [current,setCurrent]=useState<Orientation>();
  const [query,setQuery]=useState('');
  const [search,setSearch]=useState(false);
  const [account,setAccount]=useState(false);
  const visible=items.filter(item=>
    [item.title,item.subtitle,...item.materials.map(m=>m.name)].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
  const featured=visible[0];
  const filtered=!!query.trim();

  return <>
    <nav className="ld-nav">
      <button aria-label="Voltar ao portal" onClick={onBack}><Brand/></button>
      <button className="ld-tab" aria-current="page" onClick={()=>{setQuery('');setSearch(false);window.scrollTo(0,0)}}>Início</button>
      <button className="ld-search" aria-label="Pesquisar" onClick={()=>{setSearch(!search);setQuery('');window.scrollTo(0,0)}}>{search?<X/>:<Search/>}</button>
      <button className="ld-avatar" aria-label="Minha conta" aria-expanded={account} onClick={()=>setAccount(!account)}>{(name||'L')[0]}</button>
      {account && <div className="ld-account"><b>{name||'Liderança'}</b>
        <small>{profile?.tipo_localidade==='capital'?'Setor '+profile.setor+' • '+profile.congregacao:profile?.cidade}</small>
        <button onClick={onBack}><ArrowLeft size={16}/>Voltar ao portal</button>
        <button onClick={onLogout}><LogOut size={16}/>Sair</button></div>}
    </nav>
    {search && <input className="ld-input" type="search" aria-label="Pesquisar cursos e aulas" autoFocus value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar cursos e aulas"/>}
    {!filtered && !loadError && (loading || featured) && <header className="ld-feature">
      <img className="ld-image" fetchPriority="high" src={hero} alt=""/>
      <div><h1>LIDERA UMADEMATS</h1></div>
    </header>}
    {loadError || loading || !featured ? <div role="status" className="ld-wait">
      {loadError ? <button className="ld-action" onClick={onRetry}>Erro ao carregar. Tentar novamente</button> :
       loading?'Carregando catálogo…':query?'Nenhum resultado encontrado.':'Nenhuma orientação disponível.'}</div>
    : <>
      <div className={'ld-shelves'+(filtered?' filtered':'')}>
        <Rail title={query?'Resultados da busca':'Cursos em destaque'}>
          {visible.map((item,i)=>items.length===1 ? (
            <button className="ld-cover" key={item.id} onClick={()=>setCurrent(item)}>
              <ImageArt key={item.cover_url} item={item} index={0} single/><b>{item.title}</b>
            </button>
          ) : <button className="ld-poster" key={item.id} onClick={()=>setCurrent(item)}>
            <span><ImageArt key={item.cover_url} item={item} index={items.indexOf(item)} position={i}/><i>L</i><b>{item.title}</b></span>
            <em aria-hidden>{i+1}</em>
          </button>)}
        </Rail>
      </div>
    </>}
    {current && <Lesson item={current} close={()=>setCurrent(undefined)}/>}
  </>;
}
