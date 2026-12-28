import { isIPhone } from './lightMotion';
// Prepare the same media element that will move into the Lidera card.
// Starting during the app loader avoids a second MP4 request on mount.
let cover: HTMLVideoElement | undefined;

export function prepareMobileCover() {
  if (!cover) {
    cover = document.createElement('video');
    cover.defaultMuted = cover.muted = cover.loop = cover.playsInline = true;
    cover.poster = '/congresso-mobile.webp';
    cover.className = 'absolute inset-0 h-full w-full object-cover pointer-events-none';
    cover.setAttribute('aria-hidden', 'true');
  }
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!cover.src && (!saveData || isIPhone()) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    cover.preload = 'auto';
    cover.src = '/congresso-mobile.mp4';
  }
  return cover;
}
