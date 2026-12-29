import React, { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { Maximize, Minimize, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';

interface Player {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds:number,allowSeekAhead:boolean): void;
  getDuration(): number;
  getCurrentTime(): number;
  mute(): void;
  unMute(): void;
  isMuted(): boolean;
  getPlayerState(): number;
  destroy(): void;
}

type PlayerEvent = {target:Player};
type YoutubeAPI = {
  ready(callback:()=>void): void;
  Player: new (frame:HTMLIFrameElement, options:{
    events:{
      onReady:(event:PlayerEvent)=>void;
      onStateChange:(event:PlayerEvent & {data:number})=>void;
      onAutoplayBlocked:(event:PlayerEvent)=>void;
    }
  })=>Player;
};

function clock(seconds:number){
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
}

export function YoutubePlayer({embed,title,autoPlay=false}:{embed:string;title:string;autoPlay?:boolean}) {
  if(!autoPlay)return <iframe className="ld-youtube" title={title} src={embed}
    referrerPolicy="strict-origin-when-cross-origin"
    allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen/>;
  return <LessonPlayer key={embed} embed={embed} title={title}/>;
}

function LessonPlayer({embed,title}:{embed:string;title:string}){
  const container=useRef<HTMLDivElement>(null);
  const frame=useRef<HTMLIFrameElement>(null);
  const player=useRef<Player | null>(null);
  const [apiReady,setApiReady]=useState(false);
  const [native,setNative]=useState(false);
  const [ready,setReady]=useState(false);
  const [playing,setPlaying]=useState(false);
  const [muted,setMuted]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const [duration,setDuration]=useState(0);
  const [time,setTime]=useState(0);

  useEffect(()=>{
    if(ready || native)return;
    // Keep playback controls available when the browser blocks the IFrame API.
    const timer=setTimeout(()=>setNative(true),10000);
    return ()=>clearTimeout(timer);
  },[ready,native]);

  useEffect(()=>{
    if(!apiReady || native || !frame.current) return;
    const api=(window as Window & {YT?:YoutubeAPI}).YT;
    if(!api?.Player) return;
    let disposed=false, retried=false;
    const instance=new api.Player(frame.current,{events:{
      onReady({target}){
        if(disposed)return;
        player.current=target;
        setReady(true);
        const state=target.getPlayerState();
        setPlaying(state===1 || state===3);
        if(state===-1 || state===5)target.playVideo();
      },
      onStateChange({data}){
        if(!disposed)setPlaying(data===1 || data===3);
      },
      onAutoplayBlocked({target}){
        if(disposed || retried) return;
        retried=true;
        target.mute();
        setMuted(true);
        target.playVideo();
      }
    }});
    return ()=>{
      disposed=true;
      instance.destroy();
      player.current=null;
    };
  },[apiReady,native]);

  useEffect(()=>{
    if(!ready)return;
    const update=()=>{
      const video=player.current;
      if(!video || document.hidden)return;
      setTime(video.getCurrentTime()||0);
      setDuration(video.getDuration()||0);
      setMuted(video.isMuted());
    };
    update();
    if(!playing)return;
    const timer=setInterval(update,500);
    return ()=>clearInterval(timer);
  },[ready,playing]);

  useEffect(()=>{
    const changed=()=>setExpanded(document.fullscreenElement===container.current);
    document.addEventListener('fullscreenchange',changed);
    return ()=>document.removeEventListener('fullscreenchange',changed);
  },[]);

  async function fullscreen(){
    const box=container.current;
    if(!box)return;
    if(document.fullscreenElement===box){
      await document.exitFullscreen();
    }else if(expanded)setExpanded(false);
    else {
      try {await box.requestFullscreen();}
      catch {setExpanded(true);} // iPhone browsers without element fullscreen.
    }
  }
  function seek(seconds:number){
    const next=Math.min(duration,Math.max(0,seconds));
    player.current?.seekTo(next,true);
    setTime(next);
  }
  const src=embed+'&autoplay=1&rel=0&origin='+encodeURIComponent(window.location.origin)+
    (native?'&controls=1':'&controls=0&enablejsapi=1');
  return <div className={'ld-video-box'+(expanded?' ld-expanded':'')} ref={container}>
    <iframe key={String(native)} ref={frame} className="ld-youtube" title={title} src={src}
      referrerPolicy="strict-origin-when-cross-origin"
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen/>
    {!native && <Script src="https://www.youtube.com/iframe_api" onError={()=>setNative(true)} onReady={()=>{
      const api=(window as Window & {YT?:YoutubeAPI}).YT;
      if(api?.Player)setApiReady(true);
      else api?.ready(()=>setApiReady(true));
    }}/>}
    {!native && <div className="ld-video-controls" role="group" aria-label="Controles da aula">
      <input type="range" min={0} max={duration} step={1} value={time} disabled={!duration}
        aria-label="Posição do vídeo" aria-valuetext={clock(time)+' de '+clock(duration)}
        onChange={e=>seek(e.currentTarget.valueAsNumber)}/>
      <button disabled={!ready} aria-label={playing?'Pausar':'Reproduzir'}
        onClick={()=>playing?player.current?.pauseVideo():player.current?.playVideo()}>
        {playing?<Pause/>:<Play/>}
      </button>
      <button disabled={!duration} aria-label="Voltar 10 segundos" onClick={()=>seek(time-10)}><RotateCcw/><small>10</small></button>
      <button disabled={!duration} aria-label="Avançar 10 segundos" onClick={()=>seek(time+10)}><RotateCw/><small>10</small></button>
      <span>{clock(time)} / {clock(duration)}</span>
      <button disabled={!ready} aria-label={muted?'Ativar som':'Silenciar'} onClick={()=>{
        if(muted)player.current?.unMute();else player.current?.mute();
        setMuted(!muted);
      }}>{muted?<VolumeX/>:<Volume2/>}</button>
      <button aria-label={expanded?'Sair da tela cheia':'Tela cheia'} onClick={fullscreen}>
        {expanded?<Minimize/>:<Maximize/>}
      </button>
    </div>}
  </div>;
}
