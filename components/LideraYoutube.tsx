import React, { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { Volume2 } from 'lucide-react';

interface Player {
  playVideo(): void;
  mute(): void;
  unMute(): void;
  getPlayerState(): number;
  destroy(): void;
}

type PlayerEvent = {target:Player};
type YoutubeAPI = {
  ready(callback:()=>void): void;
  Player: new (frame:HTMLIFrameElement, options:{
    events:{onReady:(event:PlayerEvent)=>void;onAutoplayBlocked:(event:PlayerEvent)=>void}
  })=>Player;
};

export function YoutubePlayer({embed,title,autoPlay=false}:{embed:string;title:string;autoPlay?:boolean}) {
  const frame=useRef<HTMLIFrameElement>(null);
  const [ready,setReady]=useState(false);
  const [muted,setMuted]=useState(false);
  const player=useRef<Player | null>(null);

  useEffect(()=>{
    if(!autoPlay || !ready || !frame.current) return;
    const api=(window as Window & {YT?:YoutubeAPI}).YT;
    if(!api?.Player) return;
    let disposed=false, retried=false;
    player.current=new api.Player(frame.current,{events:{
      onReady({target}){
        // The frame can finish loading before the API attaches.
        if(!disposed && [-1,5].includes(target.getPlayerState())) target.playVideo();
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
      player.current?.destroy();
      player.current=null;
    };
  },[autoPlay,ready,embed]);

  // Start the embed immediately, without waiting for the optional JS API.
  const src=autoPlay ? embed+'&autoplay=1&controls=0&rel=0&enablejsapi=1&origin='+encodeURIComponent(window.location.origin) : embed;
  return <>
    <iframe ref={frame} className="ld-youtube" title={title} src={src}
      referrerPolicy="strict-origin-when-cross-origin"
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen/>
    {autoPlay && <Script src="https://www.youtube.com/iframe_api" onReady={()=>{
      const api=(window as Window & {YT?:YoutubeAPI}).YT;
      api?.ready(()=>setReady(true));
    }}/>}
    {muted && <button className="ld-primary my-2" onClick={()=>{
      player.current?.unMute();
      player.current?.playVideo();
      setMuted(false);
    }}><Volume2 size={18}/>Ativar som</button>}
  </>;
}
