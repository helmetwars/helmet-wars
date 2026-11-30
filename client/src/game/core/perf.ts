/**
 * Which devices count as slow enough to start on the Low preset: Chromebooks, older laptops, and
 * phones with few cores or little memory. Pure, so it can be tested without a browser.
 */
export interface DeviceInfo {
  /** navigator.hardwareConcurrency, when known. */
  cores?: number;
  /** navigator.deviceMemory in gigabytes, when known. */
  memory?: number;
  agent: string;
}

export const isLowEnd = (device: DeviceInfo): boolean =>
  (device.cores ?? 8) <= 4 || (device.memory ?? 8) <= 4 || /CrOS/.test(device.agent);

/** What the Low preset turns off. Matches the Low button in Settings. */
export const LOW_PRESET = { quality: 'low', shadows: false, glow: false, extraShading: false, dusk: false } as const;
