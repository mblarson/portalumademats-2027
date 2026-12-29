import React from 'react';

export function YoutubePlayer({embed,title}:{embed:string;title:string}) {
  return <iframe className="ld-youtube" title={title} src={embed}
    referrerPolicy="strict-origin-when-cross-origin"
    allow="autoplay; encrypted-media; fullscreen; picture-in-picture; web-share" allowFullScreen/>;
}
