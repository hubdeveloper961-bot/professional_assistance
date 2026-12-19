/**
 * Browser-native Video & Audio Studio processing using Web Audio API, Canvas, and MediaRecorder.
 * Requires zero cross-origin isolation headers (works smoothly inside iframes and mobile browsers).
 */

export function isLikelyLowRamMobile(): boolean {
  if (typeof navigator === "undefined" || typeof window === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowMem = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;
  const isSmallScreen = window.innerWidth < 768;
  return lowMem || isSmallScreen;
}

export interface AudioProcessOptions {
  trimStartSec: number;
  trimEndSec: number; // 0 = full length
  normalize: boolean;
  bitrateKbps: 128 | 192 | 256;
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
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
      gain = 0.96 / peak;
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
      const s = Math.max(-1, Math.min(1, channels[ch][i] * gain));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([ab], { type: "audio/wav" });
}

export async function processAudioFile(
  file: File,
  opts: AudioProcessOptions
): Promise<{ blob: Blob; ext: string; durationSec: number }> {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

    const trimmed = ctx.createBuffer(
      Math.min(2, decoded.numberOfChannels),
      frameCount,
      decoded.sampleRate
    );
    for (let ch = 0; ch < trimmed.numberOfChannels; ch++) {
      const src = decoded.getChannelData(ch);
      trimmed.getChannelData(ch).set(src.subarray(startSample, startSample + frameCount));
    }

    const blob = audioBufferToWavBlob(trimmed, opts.normalize);
    return { blob, ext: "wav", durationSec: endSec - startSec };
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

    // Audio routing: either custom replacement audio or original video audio
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
