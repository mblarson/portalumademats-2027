// Browsers can cap hardwareConcurrency for privacy. Never use it alone.
export function lightMotion() {
  if (typeof navigator === 'undefined') return false;
  const device = navigator as Navigator & {deviceMemory?:number; connection?:{saveData?:boolean}};
  if (device.connection?.saveData) return true;

  const ram = device.deviceMemory;
  if (!ram || ram <= 0) return false;
  const cores = device.hardwareConcurrency;
  return ram <= 2 || (ram <= 4 && cores > 0 && cores <= 4);
}
