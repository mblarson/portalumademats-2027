export function isIPhone() {
  return /iPhone/i.test(navigator.userAgent) || navigator.platform === 'iPhone';
}

// Browsers can cap hardwareConcurrency for privacy. Never use it alone.
export function lightMotion() {
  if (typeof navigator === 'undefined') return false;
  // Keep iPhone playback restrictions separate from hardware classification.
  if (isIPhone()) return false;
  const device = navigator as Navigator & {deviceMemory?:number};

  const ram = device.deviceMemory;
  if (!ram || ram <= 0) return false;
  const cores = device.hardwareConcurrency;
  return ram <= 2 || (ram <= 4 && cores > 0 && cores <= 4);
}
