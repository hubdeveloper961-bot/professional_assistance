/**
 * Browser-native Video & Safe Creative Voice/Audio Studio processing using
 * Web Audio API, OfflineAudioContext, Canvas, and MediaRecorder.
 * Zero server uploads, zero cross-origin isolation headers needed.
 *
 * Ethics guarantee: Voice presets are strictly stylized/funny creative DSP
 * effects only (no celebrity, leader, or real-person voice cloning/impersonation).
 */

export function isLikelyLowRamMobile(): boolean {
  if (typeof navigator === "undefined" || typeof window === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowMem = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;
  const isSmallScreen = window.innerWidth < 768;
  return lowMem || isSmallScreen;
}

export type SafeVoicePresetId =
  | "natural"
  | "chipmunk"
  | "announcer"
  | "robot"
  | "helium"
  | "podcast"
  | "reverb";

export interface SafeVoicePresetSpec {
  id: SafeVoicePresetId;
  pitchSemitones: number;
  formantShift: number; // -50 to 50
  robotMix: number; // 0 to 100
  reverbMix: number; // 0 to 80
  clarity: number; // 0 to 100
  warmth: number; // 0 to 100
  normalize: boolean;
}

export const SAFE_VOICE_PRESETS: Record<SafeVoicePresetId, SafeVoicePresetSpec> = {
  natural: {
    id: "natural",
    pitchSemitones: 0,
    formantShift: 0,
    robotMix: 0,
    reverbMix: 0,
    clarity: 28,
    warmth: 12,
    normalize: true,
  },
  chipmunk: {
    id: "chipmunk",
    pitchSemitones: 7,
    formantShift: 36,
    robotMix: 0,
    reverbMix: 8,
    clarity: 45,
    warmth: 0,
    normalize: true,
  },
  announcer: {
    id: "announcer",
    pitchSemitones: -4.5,
    formantShift: -28,
    robotMix: 0,
    reverbMix: 14,
    clarity: 42,
    warmth: 68,
    normalize: true,
  },
  robot: {
    id: "robot",
    pitchSemitones: -1,
    formantShift: 12,
    robotMix: 78,
    reverbMix: 16,
    clarity: 50,
    warmth: 10,
    normalize: true,
  },
  helium: {
    id: "helium",
    pitchSemitones: 10,
    formantShift: 44,
    robotMix: 0,
    reverbMix: 12,
    clarity: 55,
    warmth: 0,
    normalize: true,
  },
  podcast: {
    id: "podcast",
    pitchSemitones: 0,
    formantShift: -6,
    robotMix: 0,
    reverbMix: 6,
    clarity: 62,
    warmth: 58,
    normalize: true,
  },
  reverb: {
    id: "reverb",
    pitchSemitones: 0,
    formantShift: 0,
    robotMix: 0,
    reverbMix: 52,
    clarity: 32,
    warmth: 24,
    normalize: true,
  },
};

export interface AudioProcessOptions {
  trimStartSec: number;
  trimEndSec: number; // 0 = full length
  fadeInSec?: number;
  fadeOutSec?: number;
  normalize: boolean;
  bitrateKbps: 128 | 192 | 256;
  // Studio polish & noise reduction
  highPassHum?: boolean;
  notchFreq?: 0 | 50 | 60;
  noiseReduction?: number; // 0 to 100
  silenceGate?: number; // 0 to 100
  clarity?: number; // 0 to 100
  warmth?: number; // 0 to 100
  // Safe creative voice controls
  voicePreset?: SafeVoicePresetId;
  pitchSemitones?: number; // -12 to +12
  formantShift?: number; // -50 to +50
  robotMix?: number; // 0 to 100
  reverbMix?: number; // 0 to 80
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Duration-preserving Overlap-Add (OLA) pitch shifter.
 * Smooth Hann-windowed granular synthesis shifts pitch without altering playback speed.
 */
function pitchShiftChannelOLA(
  input: Float32Array,
  semitones: number,
  sampleRate: number
): Float32Array {
  if (Math.abs(semitones) < 0.05) return input;
  const factor = Math.pow(2, semitones / 12);
  const grainSize = sampleRate >= 40000 ? 2048 : 1024;
  const hop = Math.floor(grainSize / 4);
  const output = new Float32Array(input.length);
  const norm = new Float32Array(input.length);

  // Precompute Hann window
  const win = new Float32Array(grainSize);
  for (let i = 0; i < grainSize; i++) {
    win[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (grainSize - 1)));
  }

  for (let pos = 0; pos < input.length; pos += hop) {
    for (let i = 0; i < grainSize; i++) {
      const outIdx = pos + i;
      if (outIdx >= input.length) break;
      // Read inside grain at shifted rate centered around pos
      const readPos = pos + (i - grainSize / 2) * factor + grainSize / 2;
      if (readPos < 0 || readPos >= input.length - 1) continue;
      const idx0 = Math.floor(readPos);
      const frac = readPos - idx0;
      const sample = input[idx0] * (1 - frac) + input[idx0 + 1] * frac;
      const w = win[i];
      output[outIdx] += sample * w;
      norm[outIdx] += w * w;
    }
  }

  for (let i = 0; i < output.length; i++) {
    if (norm[i] > 1e-4) output[i] /= norm[i];
  }
  return output;
}

/**
 * Adaptive envelope noise reduction + silence gate.
 * Estimates quiet noise floor from RMS windows and softly attenuates hiss/hum during pauses.
 */
function applyNoiseAndGate(
  data: Float32Array,
  sampleRate: number,
  noiseReduction: number,
  silenceGate: number
) {
  if (noiseReduction <= 0 && silenceGate <= 0) return;

  const blockSize = Math.max(64, Math.floor(sampleRate * 0.02)); // 20ms frames
  const frameCount = Math.ceil(data.length / blockSize);
  const rmsFrames = new Float32Array(frameCount);

  for (let f = 0; f < frameCount; f++) {
    const start = f * blockSize;
    const end = Math.min(data.length, start + blockSize);
    let sumSq = 0;
    for (let i = start; i < end; i++) sumSq += data[i] * data[i];
    rmsFrames[f] = Math.sqrt(sumSq / Math.max(1, end - start));
  }

  // Estimate noise floor using 15th percentile RMS frame
  const sorted = Array.from(rmsFrames).sort((a, b) => a - b);
  const floorRms = sorted[Math.floor(sorted.length * 0.15)] || 0.004;

  const nrAmt = Math.max(0, Math.min(1, noiseReduction / 100));
  const gateAmt = Math.max(0, Math.min(1, silenceGate / 100));
  // Gate threshold maps softly from -58dB (0.0012) to -24dB (0.063)
  const gateThresh = gateAmt > 0 ? Math.pow(10, (-58 + gateAmt * 34) / 20) : 0;
  const nrThresh = floorRms * (1.6 + nrAmt * 2.4);

  let env = 1;
  const attack = Math.exp(-1 / (sampleRate * 0.006));
  const release = Math.exp(-1 / (sampleRate * 0.065));

  for (let i = 0; i < data.length; i++) {
    const f = Math.min(frameCount - 1, Math.floor(i / blockSize));
    const level = rmsFrames[f];

    let targetGain = 1;
    if (nrAmt > 0 && level < nrThresh) {
      const ratio = Math.max(0, level / Math.max(1e-6, nrThresh));
      const nrGain = 1 - nrAmt * 0.78 * (1 - ratio * ratio);
      targetGain = Math.min(targetGain, nrGain);
    }
    if (gateAmt > 0 && level < gateThresh) {
      const ratio = Math.max(0, level / Math.max(1e-6, gateThresh));
      const gGain = Math.pow(ratio, 2.2) * (1 - gateAmt * 0.88);
      targetGain = Math.min(targetGain, gGain);
    }

    const coef = targetGain > env ? attack : release;
    env = coef * env + (1 - coef) * targetGain;
    data[i] *= env;
  }
}

/**
 * Playful Robot ring modulation + subtle metallic comb delay.
 */
function applyRobotEffect(data: Float32Array, sampleRate: number, mixPercent: number) {
  const mix = Math.max(0, Math.min(1, mixPercent / 100));
  if (mix <= 0.01) return;
  const carrierHz = 68;
  const delaySamples = Math.max(1, Math.floor(sampleRate * 0.011)); // ~11ms metallic comb
  const copy = new Float32Array(data);

  for (let i = 0; i < data.length; i++) {
    const mod = Math.sin((2 * Math.PI * carrierHz * i) / sampleRate);
    const comb = i >= delaySamples ? copy[i - delaySamples] * 0.45 : 0;
    const wet = copy[i] * (0.45 + 0.55 * mod) + comb;
    data[i] = copy[i] * (1 - mix) + wet * mix;
  }
}

function createReverbImpulse(ctx: BaseAudioContext, durationSec = 1.65, decay = 2.6): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      // Deterministic gentle pseudo-noise for consistent lush reverb tail
      const r = Math.sin(i * 12.9898 + ch * 78.233) * 43758.5453;
      const white = (r - Math.floor(r)) * 2 - 1;
      data[i] = white * env * 0.6;
    }
  }
  return impulse;
}

function applyFades(buffer: AudioBuffer, fadeInSec: number, fadeOutSec: number) {
  const sr = buffer.sampleRate;
  const fadeInSamples = Math.min(buffer.length, Math.max(0, Math.floor(fadeInSec * sr)));
  const fadeOutSamples = Math.min(buffer.length, Math.max(0, Math.floor(fadeOutSec * sr)));

  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < fadeInSamples; i++) {
      data[i] *= i / Math.max(1, fadeInSamples);
    }
    for (let i = 0; i < fadeOutSamples; i++) {
      const idx = buffer.length - 1 - i;
      if (idx >= 0) data[idx] *= i / Math.max(1, fadeOutSamples);
    }
  }
}

function audioBufferToWavBlob(buffer: AudioBuffer, normalize: boolean): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;

  let gain = 1;
  if (normalize) {
    let peak = 0;
    for (let ch = 0; ch < numChannels; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        const abs = Math.abs(data[i]);
        if (abs > peak) peak = abs;
      }
    }
    if (peak > 0.001) {
      gain = 0.92 / peak;
    }
  }

  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      // Soft tanh saturation ceiling prevents harsh digital clipping
      const raw = channels[ch][i] * gain;
      const s = Math.max(-1, Math.min(1, Math.abs(raw) > 0.9 ? Math.tanh(raw) : raw));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([ab], { type: "audio/wav" });
}

export function extractWaveformPeaks(buffer: AudioBuffer, bars = 64): number[] {
  const ch = buffer.getChannelData(0);
  const step = Math.max(1, Math.floor(ch.length / bars));
  const peaks: number[] = [];
  let maxPeak = 0.01;
  for (let b = 0; b < bars; b++) {
    const start = b * step;
    const end = Math.min(ch.length, start + step);
    let p = 0;
    for (let i = start; i < end; i += 2) {
      const a = Math.abs(ch[i]);
      if (a > p) p = a;
    }
    peaks.push(p);
    if (p > maxPeak) maxPeak = p;
  }
  return peaks.map((p) => Math.max(0.08, Math.min(1, p / maxPeak)));
}

export async function processAudioFile(
  file: File,
  opts: AudioProcessOptions
): Promise<{ blob: Blob; ext: string; durationSec: number; peaks: number[] }> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const raw = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(raw);

    const startSec = Math.max(0, Math.min(decoded.duration - 0.1, opts.trimStartSec || 0));
    const endSec =
      opts.trimEndSec > startSec
        ? Math.min(decoded.duration, opts.trimEndSec)
        : decoded.duration;
    const startSample = Math.floor(startSec * decoded.sampleRate);
    const frameCount = Math.max(1, Math.floor((endSec - startSec) * decoded.sampleRate));
    const numChannels = Math.min(2, decoded.numberOfChannels);

    const working = ctx.createBuffer(numChannels, frameCount, decoded.sampleRate);
    const noiseReduction = opts.noiseReduction ?? 0;
    const silenceGate = opts.silenceGate ?? 0;
    const pitchSemitones = opts.pitchSemitones ?? 0;
    const robotMix = opts.robotMix ?? 0;

    for (let ch = 0; ch < numChannels; ch++) {
      const srcSlice = new Float32Array(
        decoded.getChannelData(ch).subarray(startSample, startSample + frameCount)
      );
      applyNoiseAndGate(srcSlice, decoded.sampleRate, noiseReduction, silenceGate);
      const shifted = pitchShiftChannelOLA(srcSlice, pitchSemitones, decoded.sampleRate);
      applyRobotEffect(shifted, decoded.sampleRate, robotMix);
      working.getChannelData(ch).set(shifted);
    }

    // Run OfflineAudioContext filter/EQ/compression/reverb graph
    const reverbMix = Math.max(0, Math.min(0.8, (opts.reverbMix ?? 0) / 100));
    const tailExtra = reverbMix > 0.05 ? Math.floor(decoded.sampleRate * 0.6) : 0;
    const offline = new OfflineAudioContext(
      numChannels,
      working.length + tailExtra,
      decoded.sampleRate
    );

    const source = offline.createBufferSource();
    source.buffer = working;
    let tailNode: AudioNode = source;

    // 1. High-pass rumble filter
    if (opts.highPassHum) {
      const hp = offline.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 90;
      hp.Q.value = 0.707;
      tailNode.connect(hp);
      tailNode = hp;
    }

    // 2. Mains hum notch filter (50Hz or 60Hz + 1st harmonic)
    if (opts.notchFreq === 50 || opts.notchFreq === 60) {
      const notch1 = offline.createBiquadFilter();
      notch1.type = "notch";
      notch1.frequency.value = opts.notchFreq;
      notch1.Q.value = 18;
      tailNode.connect(notch1);
      tailNode = notch1;

      const notch2 = offline.createBiquadFilter();
      notch2.type = "notch";
      notch2.frequency.value = opts.notchFreq * 2;
      notch2.Q.value = 14;
      tailNode.connect(notch2);
      tailNode = notch2;
    }

    // 3. Formant / timbre shaping filters
    const formant = Math.max(-50, Math.min(50, opts.formantShift ?? 0));
    if (Math.abs(formant) >= 3) {
      const fLow = offline.createBiquadFilter();
      fLow.type = "lowshelf";
      fLow.frequency.value = 320;
      fLow.gain.value = -formant * 0.14;
      tailNode.connect(fLow);
      tailNode = fLow;

      const fPeak = offline.createBiquadFilter();
      fPeak.type = "peaking";
      fPeak.frequency.value = formant > 0 ? 2200 + formant * 28 : 900 + formant * 9;
      fPeak.Q.value = 1.6;
      fPeak.gain.value = formant > 0 ? formant * 0.16 : -formant * 0.12;
      tailNode.connect(fPeak);
      tailNode = fPeak;
    }

    // 4. Vocal warmth & presence clarity EQ
    const warmth = Math.max(0, Math.min(100, opts.warmth ?? 0));
    if (warmth > 2) {
      const lowShelf = offline.createBiquadFilter();
      lowShelf.type = "lowshelf";
      lowShelf.frequency.value = 190;
      lowShelf.gain.value = (warmth / 100) * 6.5;
      tailNode.connect(lowShelf);
      tailNode = lowShelf;
    }

    const clarity = Math.max(0, Math.min(100, opts.clarity ?? 0));
    if (clarity > 2) {
      const presence = offline.createBiquadFilter();
      presence.type = "peaking";
      presence.frequency.value = 3200;
      presence.Q.value = 1.1;
      presence.gain.value = (clarity / 100) * 6.0;
      tailNode.connect(presence);
      tailNode = presence;

      const air = offline.createBiquadFilter();
      air.type = "highshelf";
      air.frequency.value = 8500;
      air.gain.value = (clarity / 100) * 3.5;
      tailNode.connect(air);
      tailNode = air;
    }

    // 5. Gentle hiss lowpass rolloff if noise reduction is aggressive
    if (noiseReduction >= 35) {
      const lp = offline.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = Math.max(5500, 14500 - (noiseReduction - 35) * 115);
      tailNode.connect(lp);
      tailNode = lp;
    }

    // 6. Studio dynamics compressor
    if (opts.normalize || clarity > 25 || warmth > 25) {
      const comp = offline.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 24;
      comp.ratio.value = 3.2;
      comp.attack.value = 0.006;
      comp.release.value = 0.16;
      tailNode.connect(comp);
      tailNode = comp;
    }

    // 7. Dry / Wet Studio Reverb bus
    if (reverbMix > 0.02) {
      const dryGain = offline.createGain();
      dryGain.gain.value = 1 - reverbMix * 0.4;
      tailNode.connect(dryGain);
      dryGain.connect(offline.destination);

      const wetGain = offline.createGain();
      wetGain.gain.value = reverbMix;
      const convolver = offline.createConvolver();
      convolver.buffer = createReverbImpulse(offline, 1.5, 2.7);
      tailNode.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(offline.destination);
    } else {
      tailNode.connect(offline.destination);
    }

    source.start(0);
    const rendered = await offline.startRendering();

    // Trim / apply fades cleanly
    if ((opts.fadeInSec ?? 0) > 0 || (opts.fadeOutSec ?? 0) > 0) {
      applyFades(rendered, opts.fadeInSec ?? 0, opts.fadeOutSec ?? 0);
    }

    const blob = audioBufferToWavBlob(rendered, opts.normalize);
    const peaks = extractWaveformPeaks(rendered, 56);
    return { blob, ext: "wav", durationSec: rendered.duration, peaks };
  } finally {
    await ctx.close();
  }
}

export interface VideoProcessOptions {
  trimStartSec: number;
  trimEndSec: number; // 0 = full length
  maxWidth: number; // 0 = original, 1280, 854, 640
  videoBitrateMbps: number; // 1.0 to 6.0
  brightness: number; // 0.5 to 1.5
  contrast: number; // 0.5 to 1.5
  saturation: number; // 0.0 to 2.0
  replaceAudioFile?: File | null;
  muteOriginal?: boolean;
}

function pickSupportedVideoMime(): string {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return "video/webm";
}

export async function processVideoFile(
  videoFile: File,
  opts: VideoProcessOptions,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; ext: string }> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Your browser does not support video recording export.");
  }

  const videoUrl = URL.createObjectURL(videoFile);
  const video = document.createElement("video");
  video.src = videoUrl;
  video.playsInline = true;
  video.crossOrigin = "anonymous";
  video.muted = Boolean(opts.muteOriginal || opts.replaceAudioFile);

  let audioEl: HTMLAudioElement | null = null;
  let audioUrl: string | null = null;
  let audioCtx: AudioContext | null = null;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("Could not load video metadata."));
    });

    const duration = video.duration || 1;
    const startSec = Math.max(0, Math.min(duration - 0.2, opts.trimStartSec || 0));
    const endSec =
      opts.trimEndSec > startSec ? Math.min(duration, opts.trimEndSec) : duration;

    let outW = video.videoWidth || 640;
    let outH = video.videoHeight || 360;
    if (opts.maxWidth > 0 && outW > opts.maxWidth) {
      const ratio = opts.maxWidth / outW;
      outW = Math.round(opts.maxWidth);
      outH = Math.round(outH * ratio);
    }
    // Keep even dimensions for codecs
    outW = outW % 2 === 0 ? outW : outW - 1;
    outH = outH % 2 === 0 ? outH : outH - 1;

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(2, outW);
    canvas.height = Math.max(2, outH);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");

    const canvasStream = canvas.captureStream(30);
    const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioCtx();
    const dest = audioCtx.createMediaStreamDestination();

    if (opts.replaceAudioFile) {
      audioUrl = URL.createObjectURL(opts.replaceAudioFile);
      audioEl = new Audio(audioUrl);
      audioEl.crossOrigin = "anonymous";
      const srcNode = audioCtx.createMediaElementSource(audioEl);
      srcNode.connect(dest);
      combinedTracks.push(...dest.stream.getAudioTracks());
    } else if (!opts.muteOriginal) {
      const captureFn = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream;
      if (typeof captureFn === "function") {
        const origStream = captureFn.call(video);
        const origAudioTracks = origStream.getAudioTracks();
        if (origAudioTracks.length > 0) {
          combinedTracks.push(origAudioTracks[0]);
        }
      }
    }

    const mimeType = pickSupportedVideoMime();
    const recorder = new MediaRecorder(new MediaStream(combinedTracks), {
      mimeType,
      videoBitsPerSecond: Math.max(400_000, Math.round((opts.videoBitrateMbps || 2) * 1_000_000)),
    });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: mimeType.split(";")[0] || "video/webm" }));
      };
    });

    video.currentTime = startSec;
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
    });

    const filterCss = `brightness(${opts.brightness}) contrast(${opts.contrast}) saturate(${opts.saturation})`;
    let rafId = 0;
    const drawFrame = () => {
      ctx.filter = filterCss;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const pct = Math.round(((video.currentTime - startSec) / Math.max(0.1, endSec - startSec)) * 100);
      onProgress?.(Math.max(0, Math.min(99, pct)));
      if (video.currentTime < endSec && !video.ended && !video.paused) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        if (recorder.state === "recording") recorder.stop();
        video.pause();
        audioEl?.pause();
      }
    };

    recorder.start(120);
    await video.play();
    if (audioEl) {
      audioEl.currentTime = 0;
      await audioEl.play().catch(() => {});
    }
    rafId = window.requestAnimationFrame(drawFrame);

    const blob = await donePromise;
    window.cancelAnimationFrame(rafId);
    onProgress?.(100);
    return { blob, ext: "webm" };
  } finally {
    video.pause();
    URL.revokeObjectURL(videoUrl);
    if (audioEl) audioEl.pause();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    if (audioCtx) await audioCtx.close().catch(() => {});
  }
}
