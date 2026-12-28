// Hints only. Unsupported APIs should not force the lightweight mode.
export function lightMotion() {
  if (typeof navigator === 'undefined') return false;
  const device = navigator as Navigator & {deviceMemory?:number; connection?:{saveData?:boolean}};
  return !!device.connection?.saveData ||
    (device.deviceMemory ?? Infinity) <= 4 ||
    (device.hardwareConcurrency > 0 && device.hardwareConcurrency <= 4);
}
