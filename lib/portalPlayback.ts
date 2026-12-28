// Keep the MP4 as the primary source. A visible clip can still be suspended
// by WebKit after play() resolves, including when Low Power Mode changes.
export function portalPlayback(video: HTMLVideoElement, clip: string) {
  let active = false;
  let timer = 0;
  let animation: HTMLImageElement | undefined;

  function clearAnimation() {
    window.clearTimeout(timer);
    animation?.remove();
    animation = undefined;
    delete video.dataset.replaced;
  }

  function animate() {
    if (!active || animation || document.hidden) return;
    const image = new Image();
    animation = image;
    image.alt = '';
    image.className = 'clip-motion';
    image.onload = () => {
      if (animation !== image || !active) return;
      video.after(image);
      video.dataset.replaced = 'true';
    };
    image.src = '/motion/' + clip + '.webp';
  }

  function watch() {
    window.clearTimeout(timer);
    const time = video.currentTime;
    timer = window.setTimeout(() => {
      if (video.paused || video.currentTime === time) animate();
    }, 1600);
  }

  function play() {
    if (!video.src || active) return;
    active = true;
    video.muted = video.defaultMuted = video.playsInline = true;
    video.addEventListener('playing', clearAnimation);
    video.addEventListener('pause', animate);
    video.addEventListener('waiting', watch);
    watch();
    video.play().catch(() => {
      if (video.paused) animate();
    });
  }

  function pause() {
    if (!active) return;
    active = false;
    video.removeEventListener('playing', clearAnimation);
    video.removeEventListener('pause', animate);
    video.removeEventListener('waiting', watch);
    clearAnimation();
    video.pause();
  }
  return {play, pause};
}
