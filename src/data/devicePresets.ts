/**
 * Single source of truth for all prototype device hardware presets.
 * Never derive `devicePresetId` from `window.innerWidth` — always store the
 * selected preset id in explicit React state so iPhone/Android/Tablet/Watch
 * never silently fall back to Desktop.
 */

export type DeviceCategory = "ios" | "android" | "tablet" | "wearable" | "desktop";

export type DeviceChromeStyle =
  | "dynamic-island"
  | "home-button"
  | "punch-hole"
  | "galaxy-ultra"
  | "tablet-bezel"
  | "watch-squircle"
  | "watch-round"
  | "macbook-notch"
  | "desktop-monitor"
  | "ultrawide-monitor";

export type DeviceOrientation = "portrait" | "landscape";

export interface DeviceSafeArea {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface DevicePreset {
  id: DevicePresetId;
  label: string;
  shortLabel: string;
  category: DeviceCategory;
  categoryLabel: string;
  width: number;
  height: number;
  chrome: DeviceChromeStyle;
  defaultOrientation: DeviceOrientation;
  supportsRotation: boolean;
  frameColor: string;
  screenRadius: number;
  shellRadius: number;
  bezelPx: number;
  safeArea: DeviceSafeArea;
}

export type DevicePresetId =
  | "iphone-16-pro"
  | "iphone-se"
  | "pixel-9-pro"
  | "galaxy-s-ultra"
  | "android-compact"
  | "ipad-pro-11"
  | "galaxy-tab"
  | "apple-watch"
  | "galaxy-watch"
  | "macbook-14"
  | "desktop-fhd"
  | "ultrawide";

export const DEVICE_PRESETS: DevicePreset[] = [
  // Mobile (iOS)
  {
    id: "iphone-16-pro",
    label: "iPhone 16 Pro (393×852)",
    shortLabel: "iPhone 16 Pro",
    category: "ios",
    categoryLabel: "Mobile (iOS)",
    width: 393,
    height: 852,
    chrome: "dynamic-island",
    defaultOrientation: "portrait",
    supportsRotation: true,
    frameColor: "#1f242c",
    screenRadius: 46,
    shellRadius: 56,
    bezelPx: 12,
    safeArea: { top: 54, right: 0, bottom: 34, left: 0 },
  },
  {
    id: "iphone-se",
    label: "iPhone SE (375×667)",
    shortLabel: "iPhone SE",
    category: "ios",
    categoryLabel: "Mobile (iOS)",
    width: 375,
    height: 667,
    chrome: "home-button",
    defaultOrientation: "portrait",
    supportsRotation: true,
    frameColor: "#18181b",
    screenRadius: 4,
    shellRadius: 44,
    bezelPx: 14,
    safeArea: { top: 20, right: 0, bottom: 0, left: 0 },
  },

  // Mobile (Android)
  {
    id: "pixel-9-pro",
    label: "Pixel 9 Pro (412×915)",
    shortLabel: "Pixel 9 Pro",
    category: "android",
    categoryLabel: "Mobile (Android)",
    width: 412,
    height: 915,
    chrome: "punch-hole",
    defaultOrientation: "portrait",
    supportsRotation: true,
    frameColor: "#262a2e",
    screenRadius: 38,
    shellRadius: 48,
    bezelPx: 11,
    safeArea: { top: 38, right: 0, bottom: 20, left: 0 },
  },
  {
    id: "galaxy-s-ultra",
    label: "Galaxy S Ultra (412×915)",
    shortLabel: "Galaxy S Ultra",
    category: "android",
    categoryLabel: "Mobile (Android)",
    width: 412,
    height: 915,
    chrome: "galaxy-ultra",
    defaultOrientation: "portrait",
    supportsRotation: true,
    frameColor: "#2b2a27",
    screenRadius: 14,
    shellRadius: 20,
    bezelPx: 9,
    safeArea: { top: 36, right: 0, bottom: 18, left: 0 },
  },
  {
    id: "android-compact",
    label: "Android Compact (360×800)",
    shortLabel: "Android Compact",
    category: "android",
    categoryLabel: "Mobile (Android)",
    width: 360,
    height: 800,
    chrome: "punch-hole",
    defaultOrientation: "portrait",
    supportsRotation: true,
    frameColor: "#1f2937",
    screenRadius: 28,
    shellRadius: 36,
    bezelPx: 10,
    safeArea: { top: 28, right: 0, bottom: 18, left: 0 },
  },

  // Tablet
  {
    id: "ipad-pro-11",
    label: "iPad Pro 11 (834×1194)",
    shortLabel: "iPad Pro 11",
    category: "tablet",
    categoryLabel: "Tablet",
    width: 834,
    height: 1194,
    chrome: "tablet-bezel",
    defaultOrientation: "portrait",
    supportsRotation: true,
    frameColor: "#27272a",
    screenRadius: 18,
    shellRadius: 34,
    bezelPx: 18,
    safeArea: { top: 24, right: 0, bottom: 20, left: 0 },
  },
  {
    id: "galaxy-tab",
    label: "Galaxy Tab (800×1280)",
    shortLabel: "Galaxy Tab",
    category: "tablet",
    categoryLabel: "Tablet",
    width: 800,
    height: 1280,
    chrome: "tablet-bezel",
    defaultOrientation: "portrait",
    supportsRotation: true,
    frameColor: "#1f2430",
    screenRadius: 14,
    shellRadius: 26,
    bezelPx: 14,
    safeArea: { top: 20, right: 0, bottom: 16, left: 0 },
  },

  // Wearable
  {
    id: "apple-watch",
    label: "Apple Watch (198×242)",
    shortLabel: "Apple Watch",
    category: "wearable",
    categoryLabel: "Wearable",
    width: 198,
    height: 242,
    chrome: "watch-squircle",
    defaultOrientation: "portrait",
    supportsRotation: false,
    frameColor: "#171717",
    screenRadius: 44,
    shellRadius: 56,
    bezelPx: 14,
    safeArea: { top: 22, right: 10, bottom: 18, left: 10 },
  },
  {
    id: "galaxy-watch",
    label: "Galaxy Watch (220×220)",
    shortLabel: "Galaxy Watch",
    category: "wearable",
    categoryLabel: "Wearable",
    width: 220,
    height: 220,
    chrome: "watch-round",
    defaultOrientation: "portrait",
    supportsRotation: false,
    frameColor: "#23252a",
    screenRadius: 9999,
    shellRadius: 9999,
    bezelPx: 14,
    safeArea: { top: 28, right: 24, bottom: 28, left: 24 },
  },

  // Desktop & Wide
  {
    id: "macbook-14",
    label: "MacBook Pro 14 (1280×832)",
    shortLabel: "MacBook 14",
    category: "desktop",
    categoryLabel: "Desktop & Wide",
    width: 1280,
    height: 832,
    chrome: "macbook-notch",
    defaultOrientation: "landscape",
    supportsRotation: false,
    frameColor: "#1e1e22",
    screenRadius: 10,
    shellRadius: 20,
    bezelPx: 16,
    safeArea: { top: 32, right: 0, bottom: 0, left: 0 },
  },
  {
    id: "desktop-fhd",
    label: "Desktop FHD (1440×900)",
    shortLabel: "Desktop FHD",
    category: "desktop",
    categoryLabel: "Desktop & Wide",
    width: 1440,
    height: 900,
    chrome: "desktop-monitor",
    defaultOrientation: "landscape",
    supportsRotation: false,
    frameColor: "#18181b",
    screenRadius: 6,
    shellRadius: 14,
    bezelPx: 14,
    safeArea: { top: 0, right: 0, bottom: 0, left: 0 },
  },
  {
    id: "ultrawide",
    label: "Ultrawide (1920×1080)",
    shortLabel: "Ultrawide",
    category: "desktop",
    categoryLabel: "Desktop & Wide",
    width: 1920,
    height: 1080,
    chrome: "ultrawide-monitor",
    defaultOrientation: "landscape",
    supportsRotation: false,
    frameColor: "#111317",
    screenRadius: 6,
    shellRadius: 12,
    bezelPx: 12,
    safeArea: { top: 0, right: 0, bottom: 0, left: 0 },
  },
];

export const DEVICE_PRESET_GROUPS: Array<{ category: DeviceCategory; label: string; items: DevicePreset[] }> = [
  { category: "ios", label: "Mobile (iOS)", items: DEVICE_PRESETS.filter((p) => p.category === "ios") },
  { category: "android", label: "Mobile (Android)", items: DEVICE_PRESETS.filter((p) => p.category === "android") },
  { category: "tablet", label: "Tablet", items: DEVICE_PRESETS.filter((p) => p.category === "tablet") },
  { category: "wearable", label: "Wearable", items: DEVICE_PRESETS.filter((p) => p.category === "wearable") },
  { category: "desktop", label: "Desktop & Wide", items: DEVICE_PRESETS.filter((p) => p.category === "desktop") },
];

export function getDevicePreset(id: string | undefined | null): DevicePreset {
  const found = DEVICE_PRESETS.find((p) => p.id === id);
  return found ?? DEVICE_PRESETS[0]; // Default to iPhone 16 Pro, NEVER silently Desktop
}

export function getOrientedDimensions(preset: DevicePreset, orientation: DeviceOrientation): { width: number; height: number } {
  if (!preset.supportsRotation) return { width: preset.width, height: preset.height };
  const isBasePortrait = preset.height >= preset.width;
  const wantLandscape = orientation === "landscape";
  if ((isBasePortrait && wantLandscape) || (!isBasePortrait && !wantLandscape)) {
    return { width: preset.height, height: preset.width };
  }
  return { width: preset.width, height: preset.height };
}

export function inferPresetFromLegacyShell(shell: string | undefined, width: number, height: number): DevicePresetId {
  if (shell === "watch") return width === height ? "galaxy-watch" : "apple-watch";
  if (shell === "mobile") return "iphone-16-pro";
  if (shell === "tablet") return "ipad-pro-11";
  if (shell === "desktop") return "desktop-fhd";
  if (shell === "ultrawide") return "ultrawide";
  if (height >= width * 1.4 && width <= 430) return "iphone-16-pro";
  if (width >= 1600) return "ultrawide";
  if (width >= 1100) return "macbook-14";
  return "iphone-16-pro";
}
