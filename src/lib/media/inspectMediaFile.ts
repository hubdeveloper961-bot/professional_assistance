/**
 * Strict client-side media file inspector for the browser Video Studio.
 * Verifies real video frames (videoWidth > 0, videoHeight > 0), audio-only tracks,
 * images, and unsupported containers/codecs before anything enters the timeline.
 */

export type InspectedMediaKind = "video" | "audio-only" | "image" | "unsupported";

export interface InspectedMediaResult {
  kind: InspectedMediaKind;
  file: File;
  url: string;
  name: string;
  mimeType: string;
  extension: string;
  duration: number;
  width: number;
  height: number;
  sizeBytes: number;
  reason?: string;
  suggestion?: string;
}

const AUDIO_EXTENSIONS = new Set(["mp3", "wav", "m4a", "aac", "ogg", "oga", "opus", "flac", "wma", "weba", "amr", "aiff"]);
const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif", "bmp", "svg", "avif"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v", "ogv", "mkv", "avi", "wmv", "flv", "3gp", "ts"]);
const LIKELY_UNSUPPORTED_VIDEO_EXTS = new Set(["mkv", "avi", "wmv", "flv", "ts"]);

function getExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

function probeVideoElement(url: string, timeoutMs = 10000): Promise<{
  duration: number;
  width: number;
  height: number;
  hasDecodedFrame: boolean;
}> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";

    let settled = false;
    const cleanup = () => {
      video.onloadedmetadata = null;
      video.onloadeddata = null;
      video.onerror = null;
      video.oncanplay = null;
      try {
        video.pause();
        video.removeAttribute("src");
        video.load();
      } catch {
        // ignore cleanup error
      }
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      const w = video.videoWidth || 0;
      const h = video.videoHeight || 0;
      const d = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      cleanup();
      if (d > 0) {
        resolve({ duration: d, width: w, height: h, hasDecodedFrame: w > 0 && h > 0 });
      } else {
        reject(new Error("Timed out reading media metadata."));
      }
    }, timeoutMs);

    const finish = (hasDecodedFrame: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      const width = video.videoWidth || 0;
      const height = video.videoHeight || 0;
      const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      cleanup();
      resolve({
        duration,
        width,
        height,
        hasDecodedFrame: hasDecodedFrame && width > 0 && height > 0,
      });
    };

    video.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      reject(new Error("Browser could not decode this media file."));
    };

    video.onloadeddata = () => {
      // loadeddata guarantees first video frame (if any) has been decoded
      finish(video.videoWidth > 0 && video.videoHeight > 0);
    };

    video.onloadedmetadata = () => {
      // Some audio-only MP4/M4A/WebM containers never fire loadeddata with video frames.
      // If videoWidth is 0 after metadata, give the decoder a brief chance to decode frame 0.
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        finish(true);
        return;
      }
      window.setTimeout(() => {
        if (!settled) {
          finish(video.videoWidth > 0 && video.videoHeight > 0);
        }
      }, 600);
    };

    video.src = url;
    try {
      video.load();
    } catch {
      // ignore
    }
  });
}

function probeAudioElement(url: string, timeoutMs = 8000): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = document.createElement("audio");
    audio.preload = "metadata";

    let settled = false;
    const cleanup = () => {
      audio.onloadedmetadata = null;
      audio.onerror = null;
      try {
        audio.removeAttribute("src");
        audio.load();
      } catch {
        // ignore
      }
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error("Timed out reading audio metadata."));
    }, timeoutMs);

    audio.onloadedmetadata = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      const d = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      cleanup();
      if (d <= 0) {
        reject(new Error("Audio file has no playable duration."));
        return;
      }
      resolve(d);
    };

    audio.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      reject(new Error("Browser could not decode this audio file."));
    };

    audio.src = url;
  });
}

function probeImageElement(url: string, timeoutMs = 8000): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timer = window.setTimeout(() => reject(new Error("Timed out loading image.")), timeoutMs);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error("Browser could not decode this image file."));
    };
    img.src = url;
  });
}

export async function inspectMediaFile(file: File): Promise<InspectedMediaResult> {
  const mime = (file.type || "").toLowerCase();
  const ext = getExtension(file.name);
  const url = URL.createObjectURL(file);

  const base = {
    file,
    url,
    name: file.name,
    mimeType: mime || "unknown",
    extension: ext || "unknown",
    sizeBytes: file.size,
  };

  if (file.size === 0) {
    URL.revokeObjectURL(url);
    return {
      ...base,
      url: "",
      kind: "unsupported",
      duration: 0,
      width: 0,
      height: 0,
      reason: `"${file.name}" is empty (0 bytes).`,
      suggestion: "Choose a valid, non-empty video, audio, or image file.",
    };
  }

  // 1. Check images
  if (mime.startsWith("image/") || IMAGE_EXTENSIONS.has(ext)) {
    try {
      const dims = await probeImageElement(url);
      if (dims.width > 0 && dims.height > 0) {
        return {
          ...base,
          kind: "image",
          duration: 0,
          width: dims.width,
          height: dims.height,
        };
      }
    } catch {
      URL.revokeObjectURL(url);
      return {
        ...base,
        url: "",
        kind: "unsupported",
        duration: 0,
        width: 0,
        height: 0,
        reason: `Could not decode image "${file.name}".`,
        suggestion: "Convert it to PNG, JPG, or WEBP and try again.",
      };
    }
  }

  // 2. Explicit audio MIME or extension
  if (mime.startsWith("audio/") || (AUDIO_EXTENSIONS.has(ext) && !VIDEO_EXTENSIONS.has(ext))) {
    try {
      const duration = await probeAudioElement(url);
      return {
        ...base,
        kind: "audio-only",
        duration,
        width: 0,
        height: 0,
        reason: "This file only contains audio. Send it to the Audio Track instead.",
      };
    } catch (err) {
      URL.revokeObjectURL(url);
      return {
        ...base,
        url: "",
        kind: "unsupported",
        duration: 0,
        width: 0,
        height: 0,
        reason: err instanceof Error ? err.message : `Could not decode audio file "${file.name}".`,
        suggestion: "Re-export or convert this audio to MP3, M4A (AAC), WAV, or OGG.",
      };
    }
  }

  // 3. Probe potential video file strictly for decoded video frames (videoWidth > 0 && videoHeight > 0)
  if (mime.startsWith("video/") || VIDEO_EXTENSIONS.has(ext) || mime === "" || mime === "application/octet-stream") {
    try {
      const probe = await probeVideoElement(url);
      if (probe.width > 0 && probe.height > 0 && probe.duration > 0) {
        return {
          ...base,
          kind: "video",
          duration: probe.duration,
          width: probe.width,
          height: probe.height,
        };
      }

      // Container decoded duration > 0, but NO video track/frames decoded!
      if (probe.duration > 0) {
        return {
          ...base,
          kind: "audio-only",
          duration: probe.duration,
          width: 0,
          height: 0,
          reason:
            "This file only contains audio (or its video codec like HEVC/H.265 could not be decoded by your browser). Send it to the Audio Track instead, or convert the video to MP4 (H.264) / WebM (VP8/VP9).",
          suggestion: "Re-encode to MP4 (H.264 + AAC) or WebM (VP8/VP9 + Opus) for full video track playback.",
        };
      }

      // Neither video frames nor duration decoded
      URL.revokeObjectURL(url);
      return {
        ...base,
        url: "",
        kind: "unsupported",
        duration: 0,
        width: 0,
        height: 0,
        reason: `"${file.name}" has no playable video or audio frames in this browser.`,
        suggestion: "Convert it to standard MP4 (H.264 + AAC) or WebM (VP9 + Opus) and re-import.",
      };
    } catch {
      // Fallback: check if browser can at least decode it as audio (some audio-only .webm/.mp4 fail video probe)
      try {
        const audioDur = await probeAudioElement(url);
        return {
          ...base,
          kind: "audio-only",
          duration: audioDur,
          width: 0,
          height: 0,
          reason: "This file only contains audio. Send it to the Audio Track instead.",
        };
      } catch {
        URL.revokeObjectURL(url);
        const codecHint = LIKELY_UNSUPPORTED_VIDEO_EXTS.has(ext)
          ? ` (${ext.toUpperCase()} containers are often unsupported in web browsers.)`
          : " (For example, HEVC/H.265, ProRes, or proprietary codecs are not supported in all browsers.)";
        return {
          ...base,
          url: "",
          kind: "unsupported",
          duration: 0,
          width: 0,
          height: 0,
          reason: `Your browser could not decode "${file.name}"${codecHint}`,
          suggestion:
            "Convert the file locally to MP4 (H.264 video + AAC audio) or WebM (VP8/VP9) using VLC or HandBrake, then drop it into the Video Track.",
        };
      }
    }
  }

  URL.revokeObjectURL(url);
  return {
    ...base,
    url: "",
    kind: "unsupported",
    duration: 0,
    width: 0,
    height: 0,
    reason: `Unsupported file format for "${file.name}" (${mime || ext || "unknown"}).`,
    suggestion: "Use MP4/WebM/MOV (H.264) for video, MP3/WAV/M4A/OGG for audio, or PNG/JPG/WEBP for image overlays.",
  };
}
