import { useEffect, useSyncExternalStore } from 'react';
import { Play } from 'lucide-react';

// Only visible videos blocked by the browser belong in this group.
const blocked = new Set<() => void>();
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function resume() {
  // Keep every play() inside the same user gesture on iOS.
  blocked.forEach(play => play());
}

export function portalPlayback(video: HTMLVideoElement) {
  let generation = 0;
  const update = (denied: boolean) => {
    const previous = blocked.size;
    if (denied) blocked.add(play);
    else blocked.delete(play);
    if (previous !== blocked.size) listeners.forEach(listener => listener());
  };
  function play() {
    if (!video.paused || !video.src) return;
    const attempt = ++generation;
    video.muted = true;
    video.playsInline = true;
    video.play().then(() => {
      if (generation === attempt) update(false);
    }).catch(error => {
      if (generation === attempt) update(error?.name === 'NotAllowedError');
    });
  }
  function pause() {
    generation++;
    update(false);
    video.pause();
  }
  return {play, pause};
}

export function PortalPlayback() {
  const count = useSyncExternalStore(subscribe, () => blocked.size, () => 0);
  useEffect(() => {
    if (!count) return;
    // A normal tap on the page can also enable playback.
    document.addEventListener('click', resume, true);
    return () => document.removeEventListener('click', resume, true);
  }, [count]);
  if (!count) return null;
  return <button type="button" className="play-portal-video">
    <Play size={16} fill="currentColor" aria-hidden />
    {count === 1 ? 'Reproduzir vídeo' : 'Reproduzir vídeos'}
  </button>;
}
