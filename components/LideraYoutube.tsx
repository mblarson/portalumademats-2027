import React from 'react';

export function YoutubePlayer({embed,title,autoPlay=false}:{embed:string;title:string;autoPlay?:boolean}) {
  return <iframe className="ld-youtube" title={title} src={autoPlay ? embed+'&autoplay=1&controls=0&rel=0' : embed}
    referrerPolicy="strict-origin-when-cross-origin"
    allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen/>;
}
