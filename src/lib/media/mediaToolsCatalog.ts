/**
 * Media Editing Suite Catalog & Client-Side Processing Helpers.
 * 36 distinct production-ready tools: 12 Image + 12 Audio + 12 Video.
 * Uses pure browser APIs (Canvas 2D, Web Audio OfflineAudioContext, MediaRecorder)
 * with graceful capability adapters and clear progress reporting.
 */

export type MediaCategory = "image" | "audio" | "video";

export interface MediaToolSpec {
  id: string;
  category: MediaCategory;
  name: string;
  shortDesc: string;
  capabilityNote?: string;
}

export interface MediaCustomPreset {
  id: string;
  name: string;
  toolId: string;
  category: MediaCategory;
  values: Record<string, string | number | boolean>;
  createdAt: string;
}

export const IMAGE_MEDIA_TOOLS: MediaToolSpec[] = [
  { id: "img-crop-aspect", category: "image", name: "Crop & Aspect Lock", shortDesc: "Lock 1:1, 4:5, 16:9, 9:16, 4:3, or free crop with clean center framing." },
  { id: "img-bg-cleanup", category: "image", name: "Background Cleanup", shortDesc: "Color-key subject cleanup with tolerance, softness & replacement fill." },
  { id: "img-filters-lut", category: "image", name: "Filters & LUTs", shortDesc: "Kodak Warm, Fuji Cool, Noir B&W, Teal-Orange, Matte Film & Vivid Pop." },
  { id: "img-color-grading", category: "image", name: "Color Grading", shortDesc: "Balance temperature, tint, saturation, and vibrance non-destructively." },
  { id: "img-exposure-curves", category: "image", name: "Curves & Exposure", shortDesc: "Dial exposure, brightness, contrast, and highlight/shadow lift." },
  { id: "img-typography-curved", category: "image", name: "Typography & Curved Text", shortDesc: "Add crisp straight or curved arc text with font, size, color & tracking." },
  { id: "img-shadows-strokes", category: "image", name: "Shadows & Strokes", shortDesc: "Apply drop shadows, rounded corners, custom frame padding & border stroke." },
  { id: "img-watermarks", category: "image", name: "Watermark Studio", shortDesc: "Single-corner or tiled diagonal text watermark with opacity & angle." },
  { id: "img-collage-grid", category: "image", name: "Collage Grid Maker", shortDesc: "Combine up to 4 images into 2-up, 3-up, or 2×2 grid with custom gap." },
  { id: "img-compress-export", category: "image", name: "Compress & Export", shortDesc: "Export PNG, JPG, or WEBP with max-width scaling & live quality slider." },
  { id: "img-duotone-vignette", category: "image", name: "Duotone & Vignette", shortDesc: "Two-color editorial duotone tint paired with soft edge vignette." },
  { id: "img-rotate-flip-sharpen", category: "image", name: "Rotate, Flip & Polish", shortDesc: "90° rotate, horizontal/vertical flip, blur, sharpen & pixelate controls." },
];

export const AUDIO_MEDIA_TOOLS: MediaToolSpec[] = [
  { id: "aud-trim-split", category: "audio", name: "Trim & Split", shortDesc: "Set exact start/end cut points or split at midpoint and export WAV." },
  { id: "aud-fade-in-out", category: "audio", name: "Fade In / Fade Out", shortDesc: "Apply smooth entrance and tail fades for clean loops and endings." },
  { id: "aud-noise-reduction", category: "audio", name: "Noise Reduction", shortDesc: "Adaptive noise-floor attenuation plus 90Hz rumble & 50/60Hz hum notch." },
  { id: "aud-eq-bass-treble", category: "audio", name: "5-Band EQ", shortDesc: "Sculpt 60Hz sub, 250Hz warmth, 1kHz mids, 4kHz presence & 12kHz air." },
  { id: "aud-normalize", category: "audio", name: "Volume Normalization", shortDesc: "Peak normalize audio cleanly with soft tanh limiter & gentle compression." },
  { id: "aud-speed-pitch", category: "audio", name: "Speed & Pitch Shifter", shortDesc: "Change playback speed (0.5×–2.0×) or shift pitch in semitones." },
  { id: "aud-voice-clarity", category: "audio", name: "Voice Clarity", shortDesc: "Podcast-ready vocal presence, warmth shelf & silence gate." },
  { id: "aud-merge-tracks", category: "audio", name: "Merge & Mix Tracks", shortDesc: "Combine two audio files sequentially or layered with gain balance." },
  { id: "aud-reverse-echo", category: "audio", name: "Reverse & Echo Delay", shortDesc: "Flip audio backwards and blend rhythmic stereo delay feedback." },
  { id: "aud-reverb-space", category: "audio", name: "Studio Reverb", shortDesc: "Add algorithmic hall/room convolution reverb with dry/wet balance." },
  { id: "aud-voice-fx", category: "audio", name: "Creative Voice FX", shortDesc: "Stylized presets: Podcast, Announcer, Robot, Chipmunk, Helium & Hall." },
  { id: "aud-export-convert", category: "audio", name: "Mono / WAV Export", shortDesc: "Fold stereo to mono, adjust gain & export lossless 16-bit PCM WAV." },
];

export const VIDEO_MEDIA_TOOLS: MediaToolSpec[] = [
  { id: "vid-trim-cut", category: "video", name: "Trim & Cut", shortDesc: "Cut start/end range precisely and export a fresh WebM clip." },
  { id: "vid-splice-merge", category: "video", name: "Splice & Clip Queue", shortDesc: "Queue multiple clips, preview total runtime & export sequenced reel.", capabilityNote: "Uses browser MediaRecorder realtime sequencing." },
  { id: "vid-transitions", category: "video", name: "Transitions", shortDesc: "Add smooth fade-in / fade-out or cross-fade black envelopes." },
  { id: "vid-captions-subtitles", category: "video", name: "Burn-In Captions", shortDesc: "Stamp styled subtitle text directly onto video frames during export." },
  { id: "vid-speed-ramp", category: "video", name: "Speed & Slow-Mo", shortDesc: "Render slow-motion (0.5×) or timelapse (1.5×–2.0×) playback rate." },
  { id: "vid-pip-overlay", category: "video", name: "PIP & Badge Overlay", shortDesc: "Overlay a text badge or PNG logo watermark in any corner." },
  { id: "vid-aspect-reframe", category: "video", name: "Aspect-Ratio Reframe", shortDesc: "Reframe to 16:9, 9:16 Reels, 1:1 Square, or 4:5 Portrait with pad/crop." },
  { id: "vid-color-filters", category: "video", name: "Color Filters & LUTs", shortDesc: "Warm, Cool, Noir B&W, Vivid & Vintage look grading on export." },
  { id: "vid-stabilize-sharpen", category: "video", name: "Edge-Crop Polish", shortDesc: "Safe edge zoom crop (100–120%) plus contrast clarity tuning.", capabilityNote: "Client-side zoom stabilization crop; no cloud processing." },
  { id: "vid-audio-ducking", category: "video", name: "Audio Mixer & Ducking", shortDesc: "Mute original audio or layer a background track with balanced gain." },
  { id: "vid-frame-grab", category: "video", name: "Frame & Contact Sheet", shortDesc: "Capture single PNG frame or export a 4-frame thumbnail sheet." },
  { id: "vid-export-compress", category: "video", name: "Export & Compress", shortDesc: "Choose 480p/720p/1080p & bitrate Mbps with codec check." },
];

export const ALL_MEDIA_TOOLS: MediaToolSpec[] = [
  ...IMAGE_MEDIA_TOOLS,
  ...AUDIO_MEDIA_TOOLS,
  ...VIDEO_MEDIA_TOOLS,
];

export const MEDIA_PRESETS_KEY = "nagafile-media-presets-v1";

export function loadMediaCustomPresets(): MediaCustomPreset[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MEDIA_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMediaCustomPresets(items: MediaCustomPreset[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MEDIA_PRESETS_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function detectVideoExportSupport(): { supported: boolean; mime: string; label: string } {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return { supported: false, mime: "", label: "MediaRecorder unavailable in this browser" };
  }
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return { supported: true, mime, label: mime };
    }
  }
  return { supported: true, mime: "video/webm", label: "video/webm (default fallback)" };
}

/** Shared PCM WAV encoder for all 12 browser-native Audio tools. */
export function encodeAudioBufferToWav(buffer: AudioBuffer, normalize = false, mono = false): Blob {
  const srcChannels = Math.min(2, buffer.numberOfChannels);
  const outChannels = mono ? 1 : srcChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;

  const chData: Float32Array[] = [];
  if (mono && srcChannels === 2) {
    const L = buffer.getChannelData(0);
    const R = buffer.getChannelData(1);
    const mixed = new Float32Array(numFrames);
    for (let i = 0; i < numFrames; i++) mixed[i] = (L[i] + R[i]) * 0.5;
    chData.push(mixed);
  } else {
    for (let ch = 0; ch < outChannels; ch++) chData.push(buffer.getChannelData(ch));
  }

  let gain = 1;
  if (normalize) {
    let peak = 0;
    for (const d of chData) {
      for (let i = 0; i < d.length; i++) {
        const a = Math.abs(d[i]);
        if (a > peak) peak = a;
      }
    }
    if (peak > 0.001) gain = 0.92 / peak;
  }

  const blockAlign = outChannels * 2;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, outChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < outChannels; ch++) {
      const raw = chData[ch][i] * gain;
      const s = Math.max(-1, Math.min(1, Math.abs(raw) > 0.9 ? Math.tanh(raw) : raw));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: "audio/wav" });
}
