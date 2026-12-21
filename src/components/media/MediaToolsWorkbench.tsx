"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkPlus,
  Download,
  Film,
  Image as ImageIcon,
  Music,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import {
  ALL_MEDIA_TOOLS,
  AUDIO_MEDIA_TOOLS,
  IMAGE_MEDIA_TOOLS,
  VIDEO_MEDIA_TOOLS,
  detectVideoExportSupport,
  encodeAudioBufferToWav,
  loadMediaCustomPresets,
  saveMediaCustomPresets,
  type MediaCategory,
  type MediaCustomPreset,
  type MediaToolSpec,
} from "@/src/lib/media/mediaToolsCatalog";
import { SAFE_VOICE_PRESETS, extractWaveformPeaks, processAudioFile, type SafeVoicePresetId } from "@/lib/mediaStudio";

interface ImageParams {
  aspect: "free" | "1:1" | "4:5" | "16:9" | "9:16" | "4:3";
  filterPreset: "none" | "kodak" | "fuji" | "noir" | "teal-orange" | "matte" | "vivid" | "sepia";
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  exposure: number;
  blur: number;
  pixelate: number;
  rotate: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
  bgColorKey: string;
  bgTolerance: number;
  bgReplace: string;
  overlayText: string;
  overlayColor: string;
  overlaySize: number;
  curvedArc: number;
  watermarkMode: "off" | "corner" | "tile";
  watermarkOpacity: number;
  framePadding: number;
  frameColor: string;
  frameRadius: number;
  shadowBlur: number;
  duotone: boolean;
  duoDark: string;
  duoLight: string;
  vignette: number;
  collageLayout: "2-row" | "2-col" | "2x2";
  collageGap: number;
  outFormat: "png" | "jpeg" | "webp";
  outQuality: number;
  maxWidth: number;
}

const DEFAULT_IMG_PARAMS: ImageParams = {
  aspect: "free",
  filterPreset: "none",
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  exposure: 0,
  blur: 0,
  pixelate: 1,
  rotate: 0,
  flipH: false,
  flipV: false,
  bgColorKey: "#ffffff",
  bgTolerance: 0,
  bgReplace: "#f1f5f9",
  overlayText: "",
  overlayColor: "#ffffff",
  overlaySize: 48,
  curvedArc: 0,
  watermarkMode: "off",
  watermarkOpacity: 0.35,
  framePadding: 0,
  frameColor: "#ffffff",
  frameRadius: 0,
  shadowBlur: 0,
  duotone: false,
  duoDark: "#0f172a",
  duoLight: "#38bdf8",
  vignette: 0,
  collageLayout: "2x2",
  collageGap: 16,
  outFormat: "png",
  outQuality: 0.9,
  maxWidth: 0,
};

interface AudioParams {
  trimStart: number;
  trimEnd: number;
  fadeIn: number;
  fadeOut: number;
  noiseReduction: number;
  notchFreq: 0 | 50 | 60;
  highPass: boolean;
  eq60: number;
  eq250: number;
  eq1k: number;
  eq4k: number;
  eq12k: number;
  normalize: boolean;
  speed: number;
  pitchSemitones: number;
  clarity: number;
  warmth: number;
  silenceGate: number;
  reverse: boolean;
  echoMix: number;
  reverbMix: number;
  voicePreset: SafeVoicePresetId;
  mono: boolean;
  mergeMode: "concat" | "mix";
  track2Gain: number;
}

const DEFAULT_AUD_PARAMS: AudioParams = {
  trimStart: 0,
  trimEnd: 0,
  fadeIn: 0,
  fadeOut: 0,
  noiseReduction: 0,
  notchFreq: 0,
  highPass: false,
  eq60: 0,
  eq250: 0,
  eq1k: 0,
  eq4k: 0,
  eq12k: 0,
  normalize: true,
  speed: 1,
  pitchSemitones: 0,
  clarity: 0,
  warmth: 0,
  silenceGate: 0,
  reverse: false,
  echoMix: 0,
  reverbMix: 0,
  voicePreset: "natural",
  mono: false,
  mergeMode: "concat",
  track2Gain: 0.7,
};

interface VideoParams {
  trimStart: number;
  trimEnd: number;
  speed: number;
  aspect: "original" | "16:9" | "9:16" | "1:1" | "4:5";
  filter: "none" | "warm" | "cool" | "noir" | "vivid" | "vintage";
  captionText: string;
  overlayBadge: string;
  overlayCorner: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  transitionFade: number;
  zoomCrop: number;
  muteOriginal: boolean;
  maxWidth: 0 | 854 | 1280 | 1920;
  bitrateMbps: number;
}

const DEFAULT_VID_PARAMS: VideoParams = {
  trimStart: 0,
  trimEnd: 0,
  speed: 1,
  aspect: "original",
  filter: "none",
  captionText: "",
  overlayBadge: "",
  overlayCorner: "top-right",
  transitionFade: 0,
  zoomCrop: 1,
  muteOriginal: false,
  maxWidth: 1280,
  bitrateMbps: 2.5,
};

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace("#", "").padEnd(6, "0");
  return [parseInt(c.slice(0, 2), 16) || 0, parseInt(c.slice(2, 4), 16) || 0, parseInt(c.slice(4, 6), 16) || 0];
}

function imgFilterCss(p: ImageParams): string {
  const baseB = 1 + (p.brightness + p.exposure * 0.7) / 100;
  const baseC = 1 + p.contrast / 100;
  const baseS = 1 + p.saturation / 100;
  const parts = [`brightness(${Math.max(0.1, baseB).toFixed(2)})`, `contrast(${Math.max(0.1, baseC).toFixed(2)})`, `saturate(${Math.max(0, baseS).toFixed(2)})`];
  if (p.temperature > 0) parts.push(`sepia(${(p.temperature / 200).toFixed(2)})`);
  if (p.temperature < 0) parts.push(`hue-rotate(${Math.round(p.temperature * 0.28)}deg)`);
  if (p.blur > 0) parts.push(`blur(${p.blur}px)`);
  if (p.filterPreset === "kodak") parts.push("sepia(0.18) saturate(1.22) contrast(1.06)");
  if (p.filterPreset === "fuji") parts.push("hue-rotate(10deg) saturate(1.12) brightness(1.04)");
  if (p.filterPreset === "noir") parts.push("grayscale(1) contrast(1.32)");
  if (p.filterPreset === "teal-orange") parts.push("contrast(1.15) saturate(1.28) hue-rotate(-8deg)");
  if (p.filterPreset === "matte") parts.push("contrast(0.88) brightness(1.06) saturate(0.86)");
  if (p.filterPreset === "vivid") parts.push("contrast(1.18) saturate(1.42)");
  if (p.filterPreset === "sepia") parts.push("sepia(0.75) contrast(1.05)");
  return parts.join(" ");
}

function videoFilterCss(f: VideoParams["filter"]): string {
  if (f === "warm") return "sepia(0.28) saturate(1.22) brightness(1.04)";
  if (f === "cool") return "hue-rotate(14deg) saturate(0.92) brightness(1.02)";
  if (f === "noir") return "grayscale(1) contrast(1.28)";
  if (f === "vivid") return "contrast(1.18) saturate(1.38)";
  if (f === "vintage") return "sepia(0.45) contrast(0.95) brightness(1.05)";
  return "none";
}

function aspectValue(aspect: string, natW: number, natH: number): number {
  if (aspect === "1:1") return 1;
  if (aspect === "4:5") return 4 / 5;
  if (aspect === "16:9") return 16 / 9;
  if (aspect === "9:16") return 9 / 16;
  if (aspect === "4:3") return 4 / 3;
  return natW / Math.max(1, natH);
}

export function MediaToolsWorkbench({
  onNotify = () => {},
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}) {
  const [cat, setCat] = useState<"all" | MediaCategory>("image");
  const [search, setSearch] = useState("");
  const [activeToolId, setActiveToolId] = useState<string>(IMAGE_MEDIA_TOOLS[0].id);
  const [presets, setPresets] = useState<MediaCustomPreset[]>([]);
  const [presetName, setPresetName] = useState("");
  const [progress, setProgress] = useState<number>(0);
  const [busy, setBusy] = useState(false);

  // Image State
  const [imgFiles, setImgFiles] = useState<File[]>([]);
  const [imgUrls, setImgUrls] = useState<string[]>([]);
  const [imgParams, setImgParams] = useState<ImageParams>(DEFAULT_IMG_PARAMS);
  const [imgExportSize, setImgExportSize] = useState<number | null>(null);
  const imgCanvasRef = useRef<HTMLCanvasElement>(null);

  // Audio State
  const [audFile, setAudFile] = useState<File | null>(null);
  const [audFile2, setAudFile2] = useState<File | null>(null);
  const [audParams, setAudParams] = useState<AudioParams>(DEFAULT_AUD_PARAMS);
  const [audResultUrl, setAudResultUrl] = useState("");
  const [audPeaks, setAudPeaks] = useState<number[]>([]);
  const [audDuration, setAudDuration] = useState(0);

  // Video State
  const [vidQueue, setVidQueue] = useState<File[]>([]);
  const [vidBgAudio, setVidBgAudio] = useState<File | null>(null);
  const [vidParams, setVidParams] = useState<VideoParams>(DEFAULT_VID_PARAMS);
  const [vidUrl, setVidUrl] = useState("");
  const [vidOutUrl, setVidOutUrl] = useState("");
  const [frameSheetUrl, setFrameSheetUrl] = useState("");
  const vidRef = useRef<HTMLVideoElement>(null);
  const videoSupport = useMemo(() => detectVideoExportSupport(), []);

  useEffect(() => {
    const loaded = loadMediaCustomPresets();
    if (loaded.length > 0) {
      const raf = window.requestAnimationFrame(() => setPresets(loaded));
      return () => window.cancelAnimationFrame(raf);
    }
  }, []);

  const visibleTools = useMemo(() => {
    const base =
      cat === "image"
        ? IMAGE_MEDIA_TOOLS
        : cat === "audio"
          ? AUDIO_MEDIA_TOOLS
          : cat === "video"
            ? VIDEO_MEDIA_TOOLS
            : ALL_MEDIA_TOOLS;
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.shortDesc.toLowerCase().includes(q) ||
        t.category.includes(q)
    );
  }, [cat, search]);

  const activeTool: MediaToolSpec =
    ALL_MEDIA_TOOLS.find((t) => t.id === activeToolId) ?? IMAGE_MEDIA_TOOLS[0];

  // Clean up object URLs
  useEffect(() => {
    return () => {
      imgUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [imgUrls]);

  // Render live image preview canvas whenever image or params change
  useEffect(() => {
    if (activeTool.category !== "image" || imgUrls.length === 0) return;
    const canvas = imgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = src;
      });

    void (async () => {
      try {
        const imgs = await Promise.all(imgUrls.slice(0, 4).map(loadImg));
        if (cancelled || imgs.length === 0) return;

        if (activeTool.id === "img-collage-grid" && imgs.length >= 2) {
          const cw = 960;
          const ch = 960;
          const gap = imgParams.collageGap;
          canvas.width = cw;
          canvas.height = ch;
          ctx.fillStyle = imgParams.frameColor || "#ffffff";
          ctx.fillRect(0, 0, cw, ch);
          ctx.filter = imgFilterCss(imgParams);
          const slots: Array<{ x: number; y: number; w: number; h: number }> =
            imgParams.collageLayout === "2-col"
              ? [
                  { x: gap, y: gap, w: (cw - gap * 3) / 2, h: ch - gap * 2 },
                  { x: (cw - gap * 3) / 2 + gap * 2, y: gap, w: (cw - gap * 3) / 2, h: ch - gap * 2 },
                ]
              : imgParams.collageLayout === "2-row"
                ? [
                    { x: gap, y: gap, w: cw - gap * 2, h: (ch - gap * 3) / 2 },
                    { x: gap, y: (ch - gap * 3) / 2 + gap * 2, w: cw - gap * 2, h: (ch - gap * 3) / 2 },
                  ]
                : [
                    { x: gap, y: gap, w: (cw - gap * 3) / 2, h: (ch - gap * 3) / 2 },
                    { x: (cw - gap * 3) / 2 + gap * 2, y: gap, w: (cw - gap * 3) / 2, h: (ch - gap * 3) / 2 },
                    { x: gap, y: (ch - gap * 3) / 2 + gap * 2, w: (cw - gap * 3) / 2, h: (ch - gap * 3) / 2 },
                    { x: (cw - gap * 3) / 2 + gap * 2, y: (ch - gap * 3) / 2 + gap * 2, w: (cw - gap * 3) / 2, h: (ch - gap * 3) / 2 },
                  ];
          slots.forEach((s, idx) => {
            const src = imgs[idx % imgs.length];
            const scale = Math.max(s.w / src.width, s.h / src.height);
            const dw = src.width * scale;
            const dh = src.height * scale;
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(s.x, s.y, s.w, s.h, imgParams.frameRadius);
            ctx.clip();
            ctx.drawImage(src, s.x + (s.w - dw) / 2, s.y + (s.h - dh) / 2, dw, dh);
            ctx.restore();
          });
          ctx.filter = "none";
          return;
        }

        const base = imgs[0];
        const targetRatio = aspectValue(imgParams.aspect, base.width, base.height);
        let sx = 0;
        let sy = 0;
        let sw = base.width;
        let sh = base.height;
        const srcRatio = base.width / Math.max(1, base.height);
        if (imgParams.aspect !== "free") {
          if (srcRatio > targetRatio) {
            sw = base.height * targetRatio;
            sx = (base.width - sw) / 2;
          } else {
            sh = base.width / targetRatio;
            sy = (base.height - sh) / 2;
          }
        }
        const rotated = imgParams.rotate === 90 || imgParams.rotate === 270;
        let outW = Math.round(rotated ? sh : sw);
        let outH = Math.round(rotated ? sw : sh);
        const cap = imgParams.maxWidth > 0 ? imgParams.maxWidth : 1280;
        if (outW > cap) {
          const r = cap / outW;
          outW = Math.round(outW * r);
          outH = Math.round(outH * r);
        }
        const pad = imgParams.framePadding;
        canvas.width = outW + pad * 2;
        canvas.height = outH + pad * 2;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (pad > 0) {
          ctx.fillStyle = imgParams.frameColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        ctx.save();
        if (imgParams.shadowBlur > 0) {
          ctx.shadowColor = "rgba(15,23,42,0.45)";
          ctx.shadowBlur = imgParams.shadowBlur;
          ctx.shadowOffsetY = Math.round(imgParams.shadowBlur * 0.35);
        }
        ctx.beginPath();
        ctx.roundRect(pad, pad, outW, outH, imgParams.frameRadius);
        ctx.clip();
        ctx.fillStyle = imgParams.bgReplace;
        ctx.fillRect(pad, pad, outW, outH);

        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((imgParams.rotate * Math.PI) / 180);
        ctx.scale(imgParams.flipH ? -1 : 1, imgParams.flipV ? -1 : 1);
        ctx.filter = imgFilterCss(imgParams);
        const drawW = rotated ? outH : outW;
        const drawH = rotated ? outW : outH;
        ctx.drawImage(base, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();

        // Pixel-level effects: pixelate, color-key bg cleanup, duotone
        if (imgParams.pixelate > 1) {
          const tmp = document.createElement("canvas");
          tmp.width = Math.max(4, Math.floor(outW / imgParams.pixelate));
          tmp.height = Math.max(4, Math.floor(outH / imgParams.pixelate));
          const tctx = tmp.getContext("2d");
          if (tctx) {
            tctx.drawImage(canvas, pad, pad, outW, outH, 0, 0, tmp.width, tmp.height);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, pad, pad, outW, outH);
            ctx.imageSmoothingEnabled = true;
          }
        }

        if (imgParams.bgTolerance > 0 || imgParams.duotone) {
          const imgData = ctx.getImageData(pad, pad, outW, outH);
          const d = imgData.data;
          const [kr, kg, kb] = hexToRgb(imgParams.bgColorKey);
          const [rr, rg, rb] = hexToRgb(imgParams.bgReplace);
          const [d1r, d1g, d1b] = hexToRgb(imgParams.duoDark);
          const [d2r, d2g, d2b] = hexToRgb(imgParams.duoLight);
          for (let i = 0; i < d.length; i += 4) {
            let r = d[i];
            let g = d[i + 1];
            let b = d[i + 2];
            if (imgParams.bgTolerance > 0) {
              const dist = Math.hypot(r - kr, g - kg, b - kb);
              if (dist < imgParams.bgTolerance * 2.4) {
                r = rr;
                g = rg;
                b = rb;
              }
            }
            if (imgParams.duotone) {
              const t = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
              r = d1r + (d2r - d1r) * t;
              g = d1g + (d2g - d1g) * t;
              b = d1b + (d2b - d1b) * t;
            }
            d[i] = r;
            d[i + 1] = g;
            d[i + 2] = b;
          }
          ctx.putImageData(imgData, pad, pad);
        }

        // Vignette
        if (imgParams.vignette > 0) {
          const grad = ctx.createRadialGradient(
            canvas.width / 2,
            canvas.height / 2,
            Math.min(outW, outH) * 0.25,
            canvas.width / 2,
            canvas.height / 2,
            Math.max(outW, outH) * 0.72
          );
          grad.addColorStop(0, "rgba(0,0,0,0)");
          grad.addColorStop(1, `rgba(0,0,0,${(imgParams.vignette / 100).toFixed(2)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(pad, pad, outW, outH);
        }

        // Typography / Curved text overlay
        if (imgParams.overlayText.trim()) {
          const txt = imgParams.overlayText.trim();
          ctx.save();
          ctx.fillStyle = imgParams.overlayColor;
          ctx.font = `800 ${imgParams.overlaySize}px 'Plus Jakarta Sans', system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.shadowColor = "rgba(0,0,0,0.45)";
          ctx.shadowBlur = 10;
          if (Math.abs(imgParams.curvedArc) < 3) {
            ctx.fillText(txt, canvas.width / 2, canvas.height / 2, outW - 36);
          } else {
            const radius = Math.max(90, Math.min(outW, outH) * 0.44 - Math.abs(imgParams.curvedArc));
            const spread = Math.min(Math.PI * 1.4, (txt.length * imgParams.overlaySize * 0.62) / radius);
            const sign = imgParams.curvedArc > 0 ? 1 : -1;
            ctx.translate(canvas.width / 2, canvas.height / 2 + (sign > 0 ? radius * 0.35 : -radius * 0.35));
            for (let i = 0; i < txt.length; i++) {
              const frac = txt.length === 1 ? 0 : i / (txt.length - 1) - 0.5;
              const angle = frac * spread * sign;
              ctx.save();
              ctx.rotate(angle);
              ctx.fillText(txt[i], 0, sign > 0 ? -radius : radius);
              ctx.restore();
            }
          }
          ctx.restore();
        }

        // Watermark
        if (imgParams.watermarkMode !== "off") {
          const wm = imgParams.overlayText.trim() || "NagaFile Studio";
          ctx.save();
          ctx.globalAlpha = imgParams.watermarkOpacity;
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 22px 'DM Sans', system-ui, sans-serif";
          ctx.shadowColor = "rgba(0,0,0,0.5)";
          ctx.shadowBlur = 6;
          if (imgParams.watermarkMode === "corner") {
            ctx.textAlign = "right";
            ctx.fillText(wm, canvas.width - pad - 20, canvas.height - pad - 22);
          } else {
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate(-0.42);
            ctx.textAlign = "center";
            for (let y = -canvas.height; y < canvas.height; y += 140) {
              for (let x = -canvas.width; x < canvas.width; x += 280) {
                ctx.fillText(wm, x, y);
              }
            }
          }
          ctx.restore();
        }

        const mime = `image/${imgParams.outFormat}`;
        canvas.toBlob(
          (b) => {
            if (!cancelled && b) setImgExportSize(b.size);
          },
          mime,
          imgParams.outQuality
        );
      } catch {
        // ignore decode error
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeTool.category, activeTool.id, imgUrls, imgParams]);

  const handleImageDownload = () => {
    const canvas = imgCanvasRef.current;
    if (!canvas) return;
    const mime = `image/${imgParams.outFormat}`;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `nagafile-${activeTool.id}.${imgParams.outFormat === "jpeg" ? "jpg" : imgParams.outFormat}`;
        a.click();
        onNotify(`Exported ${a.download} (${Math.round(blob.size / 1024)} KB).`, "success");
      },
      mime,
      imgParams.outQuality
    );
  };

  const handleAudioProcess = async () => {
    if (!audFile) {
      onNotify("Upload an audio file first.", "error");
      return;
    }
    setBusy(true);
    setProgress(15);
    try {
      const needsCustomGraph =
        activeTool.id === "aud-eq-bass-treble" ||
        activeTool.id === "aud-speed-pitch" ||
        activeTool.id === "aud-reverse-echo" ||
        activeTool.id === "aud-merge-tracks" ||
        activeTool.id === "aud-export-convert";

      if (!needsCustomGraph) {
        const preset = activeTool.id === "aud-voice-fx" ? SAFE_VOICE_PRESETS[audParams.voicePreset] : null;
        setProgress(45);
        const res = await processAudioFile(audFile, {
          trimStartSec: audParams.trimStart,
          trimEndSec: audParams.trimEnd,
          fadeInSec: audParams.fadeIn,
          fadeOutSec: audParams.fadeOut,
          normalize: audParams.normalize,
          bitrateKbps: 192,
          highPassHum: audParams.highPass,
          notchFreq: audParams.notchFreq,
          noiseReduction: audParams.noiseReduction,
          silenceGate: audParams.silenceGate,
          clarity: preset ? preset.clarity : audParams.clarity,
          warmth: preset ? preset.warmth : audParams.warmth,
          pitchSemitones: preset ? preset.pitchSemitones : audParams.pitchSemitones,
          formantShift: preset ? preset.formantShift : 0,
          robotMix: preset ? preset.robotMix : 0,
          reverbMix: preset ? preset.reverbMix : audParams.reverbMix,
        });
        setAudResultUrl(URL.createObjectURL(res.blob));
        setAudPeaks(res.peaks);
        setAudDuration(res.durationSec);
        setProgress(100);
        onNotify(`Processed with ${activeTool.name} (${res.durationSec.toFixed(1)}s WAV).`, "success");
        return;
      }

      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      try {
        const dec1 = await ctx.decodeAudioData(await audFile.arrayBuffer());
        setProgress(40);

        let working = dec1;
        if (activeTool.id === "aud-merge-tracks" && audFile2) {
          const dec2 = await ctx.decodeAudioData(await audFile2.arrayBuffer());
          const sr = dec1.sampleRate;
          const totalLen =
            audParams.mergeMode === "concat"
              ? dec1.length + dec2.length
              : Math.max(dec1.length, dec2.length);
          const chCount = Math.min(2, Math.max(dec1.numberOfChannels, dec2.numberOfChannels));
          const merged = ctx.createBuffer(chCount, totalLen, sr);
          for (let ch = 0; ch < chCount; ch++) {
            const out = merged.getChannelData(ch);
            const s1 = dec1.getChannelData(Math.min(ch, dec1.numberOfChannels - 1));
            const s2 = dec2.getChannelData(Math.min(ch, dec2.numberOfChannels - 1));
            out.set(s1, 0);
            if (audParams.mergeMode === "concat") {
              for (let i = 0; i < s2.length; i++) out[dec1.length + i] = s2[i] * audParams.track2Gain;
            } else {
              for (let i = 0; i < s2.length; i++) out[i] += s2[i] * audParams.track2Gain;
            }
          }
          working = merged;
        }

        if (activeTool.id === "aud-reverse-echo" && audParams.reverse) {
          for (let ch = 0; ch < working.numberOfChannels; ch++) {
            working.getChannelData(ch).reverse();
          }
        }

        const rate = activeTool.id === "aud-speed-pitch" ? Math.max(0.5, Math.min(2, audParams.speed)) : 1;
        const outFrames = Math.max(1, Math.floor(working.length / rate));
        const offline = new OfflineAudioContext(Math.min(2, working.numberOfChannels), outFrames, working.sampleRate);
        const src = offline.createBufferSource();
        src.buffer = working;
        src.playbackRate.value = rate;

        let tail: AudioNode = src;
        if (activeTool.id === "aud-eq-bass-treble") {
          const bands: Array<[number, number, BiquadFilterType]> = [
            [60, audParams.eq60, "lowshelf"],
            [250, audParams.eq250, "peaking"],
            [1000, audParams.eq1k, "peaking"],
            [4000, audParams.eq4k, "peaking"],
            [12000, audParams.eq12k, "highshelf"],
          ];
          for (const [freq, gain, type] of bands) {
            const f = offline.createBiquadFilter();
            f.type = type;
            f.frequency.value = freq;
            f.gain.value = gain;
            tail.connect(f);
            tail = f;
          }
        }
        if (activeTool.id === "aud-reverse-echo" && audParams.echoMix > 0) {
          const delay = offline.createDelay(1.0);
          delay.delayTime.value = 0.28;
          const fb = offline.createGain();
          fb.gain.value = 0.35;
          const wet = offline.createGain();
          wet.gain.value = audParams.echoMix / 100;
          tail.connect(delay);
          delay.connect(fb);
          fb.connect(delay);
          delay.connect(wet);
          wet.connect(offline.destination);
        }

        tail.connect(offline.destination);
        src.start(0);
        setProgress(75);
        const rendered = await offline.startRendering();
        const blob = encodeAudioBufferToWav(rendered, audParams.normalize, audParams.mono);
        setAudResultUrl(URL.createObjectURL(blob));
        setAudPeaks(extractWaveformPeaks(rendered, 52));
        setAudDuration(rendered.duration);
        setProgress(100);
        onNotify(`Rendered ${activeTool.name} (${rendered.duration.toFixed(1)}s).`, "success");
      } finally {
        await ctx.close();
      }
    } catch {
      onNotify("Could not decode or process this audio file.", "error");
    } finally {
      setBusy(false);
    }
  };

  const captureVideoSheet = (singleFrame: boolean) => {
    const v = vidRef.current;
    if (!v || !v.videoWidth) {
      onNotify("Load and play/seek a video first.", "error");
      return;
    }
    const c = document.createElement("canvas");
    if (singleFrame) {
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      c.getContext("2d")?.drawImage(v, 0, 0);
      setFrameSheetUrl(c.toDataURL("image/png"));
      onNotify("Captured current video frame PNG.", "success");
      return;
    }
    c.width = 960;
    c.height = 540;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 0, c.width, c.height);
    const dur = Math.max(0.5, v.duration || 1);
    const origTime = v.currentTime;
    const positions = [0.15, 0.4, 0.65, 0.9];
    void (async () => {
      for (let i = 0; i < 4; i++) {
        v.currentTime = dur * positions[i];
        await new Promise<void>((resolve) => {
          v.onseeked = () => resolve();
        });
        const x = (i % 2) * 480 + 8;
        const y = Math.floor(i / 2) * 270 + 8;
        ctx.drawImage(v, x, y, 464, 254);
      }
      v.currentTime = origTime;
      setFrameSheetUrl(c.toDataURL("image/png"));
      onNotify("Generated 4-frame contact sheet PNG.", "success");
    })();
  };

  const handleVideoExport = async () => {
    const primary = vidQueue[0];
    if (!primary) {
      onNotify("Upload a video file first.", "error");
      return;
    }
    if (!videoSupport.supported) {
      onNotify("MediaRecorder is not supported in this browser.", "error");
      return;
    }
    setBusy(true);
    setProgress(2);
    const url = URL.createObjectURL(primary);
    const video = document.createElement("video");
    video.src = url;
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.muted = vidParams.muteOriginal || Boolean(vidBgAudio);
    video.playbackRate = vidParams.speed;

    let audioEl: HTMLAudioElement | null = null;
    let audioUrl: string | null = null;
    let audioCtx: AudioContext | null = null;

    try {
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error("Metadata load error"));
      });
      const dur = video.duration || 1;
      const startSec = Math.max(0, Math.min(dur - 0.1, vidParams.trimStart));
      const endSec = vidParams.trimEnd > startSec ? Math.min(dur, vidParams.trimEnd) : dur;

      const targetRatio =
        vidParams.aspect === "original"
          ? video.videoWidth / Math.max(1, video.videoHeight)
          : aspectValue(vidParams.aspect, video.videoWidth, video.videoHeight);
      const outW = Math.min(vidParams.maxWidth || video.videoWidth || 640, 1920) & ~1;
      const outH = Math.max(2, Math.round(outW / targetRatio)) & ~1;

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(2, outW);
      canvas.height = Math.max(2, outH);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      const stream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...stream.getVideoTracks()];
      if (vidBgAudio) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx = new AC();
        const dest = audioCtx.createMediaStreamDestination();
        audioUrl = URL.createObjectURL(vidBgAudio);
        audioEl = new Audio(audioUrl);
        audioCtx.createMediaElementSource(audioEl).connect(dest);
        tracks.push(...dest.stream.getAudioTracks());
      } else if (!vidParams.muteOriginal) {
        const cap = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream;
        if (typeof cap === "function") {
          const origAudio = cap.call(video).getAudioTracks();
          if (origAudio.length > 0) tracks.push(origAudio[0]);
        }
      }

      const recorder = new MediaRecorder(new MediaStream(tracks), {
        mimeType: videoSupport.mime,
        videoBitsPerSecond: Math.max(400_000, Math.round(vidParams.bitrateMbps * 1_000_000)),
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
      });

      video.currentTime = startSec;
      await new Promise<void>((resolve) => { video.onseeked = () => resolve(); });

      let raf = 0;
      const draw = () => {
        ctx.fillStyle = "#09090b";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.filter = videoFilterCss(vidParams.filter);
        const z = Math.max(1, Math.min(1.25, vidParams.zoomCrop));
        const scale = Math.max(canvas.width / video.videoWidth, canvas.height / video.videoHeight) * z;
        const dw = video.videoWidth * scale;
        const dh = video.videoHeight * scale;
        ctx.drawImage(video, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
        ctx.filter = "none";

        // Transition fade envelope
        if (vidParams.transitionFade > 0) {
          const elapsed = video.currentTime - startSec;
          const remaining = endSec - video.currentTime;
          const alpha = Math.max(
            elapsed < vidParams.transitionFade ? 1 - elapsed / vidParams.transitionFade : 0,
            remaining < vidParams.transitionFade ? 1 - remaining / vidParams.transitionFade : 0
          );
          if (alpha > 0.01) {
            ctx.fillStyle = `rgba(0,0,0,${Math.min(1, alpha).toFixed(2)})`;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
        }

        // Caption burn-in
        if (vidParams.captionText.trim()) {
          ctx.fillStyle = "rgba(0,0,0,0.68)";
          ctx.fillRect(canvas.width * 0.08, canvas.height - 84, canvas.width * 0.84, 54);
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 24px 'Plus Jakarta Sans', system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(vidParams.captionText.trim(), canvas.width / 2, canvas.height - 57, canvas.width * 0.78);
        }

        // PIP badge overlay
        if (vidParams.overlayBadge.trim()) {
          const bx = vidParams.overlayCorner.includes("right") ? canvas.width - 170 : 22;
          const by = vidParams.overlayCorner.includes("bottom") ? canvas.height - 62 : 22;
          ctx.fillStyle = "rgba(15,23,42,0.82)";
          ctx.roundRect(bx, by, 148, 38, 8);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 15px 'DM Sans', system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(vidParams.overlayBadge.trim(), bx + 74, by + 19, 134);
        }

        setProgress(Math.max(1, Math.min(99, Math.round(((video.currentTime - startSec) / Math.max(0.1, endSec - startSec)) * 100))));
        if (video.currentTime < endSec && !video.ended && !video.paused) {
          raf = requestAnimationFrame(draw);
        } else {
          if (recorder.state === "recording") recorder.stop();
          video.pause();
          audioEl?.pause();
        }
      };

      recorder.start(150);
      await video.play();
      if (audioEl) await audioEl.play().catch(() => {});
      raf = requestAnimationFrame(draw);
      const blob = await done;
      cancelAnimationFrame(raf);
      setVidOutUrl(URL.createObjectURL(blob));
      setProgress(100);
      onNotify(`Exported ${activeTool.name} WebM (${(blob.size / (1024 * 1024)).toFixed(2)} MB).`, "success");
    } catch {
      onNotify("Video export failed in this browser. Try a smaller clip or Frame Grabber.", "error");
    } finally {
      video.pause();
      URL.revokeObjectURL(url);
      if (audioEl) audioEl.pause();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (audioCtx) await audioCtx.close().catch(() => {});
      setBusy(false);
    }
  };

  const handleSavePreset = () => {
    const name = presetName.trim() || `${activeTool.name} Preset`;
    const values =
      activeTool.category === "image"
        ? { ...imgParams }
        : activeTool.category === "audio"
          ? { ...audParams }
          : { ...vidParams };
    const next: MediaCustomPreset[] = [
      { id: `mp-${Date.now()}`, name, toolId: activeTool.id, category: activeTool.category, values, createdAt: new Date().toISOString() },
      ...presets,
    ].slice(0, 24);
    setPresets(next);
    saveMediaCustomPresets(next);
    setPresetName("");
    onNotify(`Saved custom preset "${name}".`, "success");
  };

  const applyPreset = (p: MediaCustomPreset) => {
    if (p.category === "image") setImgParams((prev) => ({ ...prev, ...(p.values as Partial<ImageParams>) }));
    if (p.category === "audio") setAudParams((prev) => ({ ...prev, ...(p.values as Partial<AudioParams>) }));
    if (p.category === "video") setVidParams((prev) => ({ ...prev, ...(p.values as Partial<VideoParams>) }));
    onNotify(`Applied preset "${p.name}".`, "info");
  };

  const resetActiveTool = () => {
    if (activeTool.category === "image") setImgParams(DEFAULT_IMG_PARAMS);
    if (activeTool.category === "audio") setAudParams(DEFAULT_AUD_PARAMS);
    if (activeTool.category === "video") setVidParams(DEFAULT_VID_PARAMS);
    setProgress(0);
    onNotify(`Reset ${activeTool.name} to default settings.`, "info");
  };

  const toolPresets = presets.filter((p) => p.category === activeTool.category);

  return (
    <div className="space-y-4">
      {/* Header & Category Tabs */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1">
          {[
            { id: "image" as const, label: `Image (${IMAGE_MEDIA_TOOLS.length})`, icon: ImageIcon },
            { id: "audio" as const, label: `Audio (${AUDIO_MEDIA_TOOLS.length})`, icon: Music },
            { id: "video" as const, label: `Video (${VIDEO_MEDIA_TOOLS.length})`, icon: Film },
            { id: "all" as const, label: `All (${ALL_MEDIA_TOOLS.length})`, icon: Search },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCat(item.id);
                  if (item.id === "image") setActiveToolId(IMAGE_MEDIA_TOOLS[0].id);
                  if (item.id === "audio") setActiveToolId(AUDIO_MEDIA_TOOLS[0].id);
                  if (item.id === "video") setActiveToolId(VIDEO_MEDIA_TOOLS[0].id);
                }}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                  cat === item.id
                    ? "bg-[var(--ink)] text-[var(--canvas)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>

        <label className="relative flex w-full items-center lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search 36 image, audio & video tools..."
            className="min-h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] pl-9 pr-3 text-xs outline-none focus:border-[var(--ink)]"
          />
        </label>
      </div>

      {/* Main Split: Tool Directory + Active Tool Workbench */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:items-start">
        {/* Left: Scrollable Tool Picker */}
        <div className="xl:col-span-4">
          <div className="grid max-h-[600px] grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-2 sm:grid-cols-2 xl:grid-cols-1">
            {visibleTools.map((tool) => {
              const active = tool.id === activeTool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    setActiveToolId(tool.id);
                    setProgress(0);
                  }}
                  className={`flex flex-col items-start gap-0.5 rounded-lg border px-3 py-2 text-start transition-colors ${
                    active
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-transparent hover:border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  <span className="flex w-full items-center justify-between gap-2 text-xs font-semibold">
                    <span className="truncate">{tool.name}</span>
                    <span className={`text-[10px] capitalize ${active ? "text-[var(--canvas)]/70" : "text-[var(--ink-muted)]"}`}>
                      {tool.category}
                    </span>
                  </span>
                  <span className={`line-clamp-1 text-[11px] ${active ? "text-[var(--canvas)]/75" : "text-[var(--ink-muted)]"}`}>
                    {tool.shortDesc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Active Tool Controls & Live Preview */}
        <div className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 sm:p-5 xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-medium capitalize text-[var(--ink-muted)]">
                {activeTool.category} Editing Suite · Non-destructive local workflow
              </p>
              <h3 className="text-base font-bold text-[var(--ink)]">{activeTool.name}</h3>
              <p className="text-xs text-[var(--ink-secondary)]">{activeTool.shortDesc}</p>
              {activeTool.capabilityNote && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400">{activeTool.capabilityNote}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Preset name..."
                className="min-h-8 w-32 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 text-xs outline-none focus:border-[var(--ink)]"
              />
              <button type="button" onClick={handleSavePreset} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 text-xs font-medium whitespace-nowrap hover:border-[var(--ink)]">
                <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" /> Save
              </button>
              <button type="button" onClick={resetActiveTool} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium whitespace-nowrap hover:border-[var(--border-strong)]">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset
              </button>
            </div>
          </div>

          {toolPresets.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[var(--ink-muted)]">Saved presets:</span>
              {toolPresets.map((p) => (
                <span key={p.id} className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px]">
                  <button type="button" onClick={() => applyPreset(p)} className="font-medium hover:underline">{p.name}</button>
                  <button
                    type="button"
                    aria-label={`Delete preset ${p.name}`}
                    onClick={() => {
                      const next = presets.filter((x) => x.id !== p.id);
                      setPresets(next);
                      saveMediaCustomPresets(next);
                    }}
                    className="text-[var(--ink-muted)] hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* IMAGE WORKBENCH */}
          {activeTool.category === "image" && (
            <div className="space-y-4">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-4 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{imgFiles.length > 0 ? `${imgFiles.length} image(s) loaded — click to replace` : activeTool.id === "img-collage-grid" ? "Upload 2–4 images for Collage Grid" : "Upload an image (PNG, JPG, WEBP)"}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple={activeTool.id === "img-collage-grid"}
                  className="sr-only"
                  onChange={(e) => {
                    const list = Array.from(e.target.files ?? []);
                    if (list.length === 0) return;
                    setImgFiles(list);
                    setImgUrls(list.map((f) => URL.createObjectURL(f)));
                  }}
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                <label className="space-y-1">
                  <span className="font-medium">Aspect Ratio</span>
                  <select value={imgParams.aspect} onChange={(e) => setImgParams((p) => ({ ...p, aspect: e.target.value as ImageParams["aspect"] }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1.5">
                    {["free", "1:1", "4:5", "16:9", "9:16", "4:3"].map((a) => <option key={a} value={a}>{a === "free" ? "Original" : a}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-medium">LUT / Filter</span>
                  <select value={imgParams.filterPreset} onChange={(e) => setImgParams((p) => ({ ...p, filterPreset: e.target.value as ImageParams["filterPreset"] }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1.5">
                    {["none", "kodak", "fuji", "noir", "teal-orange", "matte", "vivid", "sepia"].map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-medium">Export Format</span>
                  <select value={imgParams.outFormat} onChange={(e) => setImgParams((p) => ({ ...p, outFormat: e.target.value as ImageParams["outFormat"] }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1.5">
                    <option value="png">PNG (Lossless)</option>
                    <option value="jpeg">JPG (Compact)</option>
                    <option value="webp">WEBP (Modern)</option>
                  </select>
                </label>
                <label className="space-y-1"><span>Exposure ({imgParams.exposure})</span><input type="range" min={-50} max={50} value={imgParams.exposure} onChange={(e) => setImgParams((p) => ({ ...p, exposure: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Contrast ({imgParams.contrast})</span><input type="range" min={-60} max={80} value={imgParams.contrast} onChange={(e) => setImgParams((p) => ({ ...p, contrast: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Saturation ({imgParams.saturation})</span><input type="range" min={-100} max={100} value={imgParams.saturation} onChange={(e) => setImgParams((p) => ({ ...p, saturation: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Warmth ({imgParams.temperature})</span><input type="range" min={-100} max={100} value={imgParams.temperature} onChange={(e) => setImgParams((p) => ({ ...p, temperature: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Blur ({imgParams.blur}px)</span><input type="range" min={0} max={16} value={imgParams.blur} onChange={(e) => setImgParams((p) => ({ ...p, blur: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Vignette ({imgParams.vignette}%)</span><input type="range" min={0} max={90} value={imgParams.vignette} onChange={(e) => setImgParams((p) => ({ ...p, vignette: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Frame Pad ({imgParams.framePadding}px)</span><input type="range" min={0} max={80} value={imgParams.framePadding} onChange={(e) => setImgParams((p) => ({ ...p, framePadding: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Corner Radius ({imgParams.frameRadius}px)</span><input type="range" min={0} max={80} value={imgParams.frameRadius} onChange={(e) => setImgParams((p) => ({ ...p, frameRadius: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Drop Shadow ({imgParams.shadowBlur}px)</span><input type="range" min={0} max={48} value={imgParams.shadowBlur} onChange={(e) => setImgParams((p) => ({ ...p, shadowBlur: Number(e.target.value) }))} className="w-full" /></label>
              </div>

              {/* Specialized Controls */}
              <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                <label className="space-y-1">
                  <span className="font-medium">Text / Watermark</span>
                  <input type="text" value={imgParams.overlayText} onChange={(e) => setImgParams((p) => ({ ...p, overlayText: e.target.value }))} placeholder="Enter caption or watermark..." className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2.5 py-1.5" />
                </label>
                <label className="space-y-1"><span>Curved Arc ({imgParams.curvedArc})</span><input type="range" min={-80} max={80} value={imgParams.curvedArc} onChange={(e) => setImgParams((p) => ({ ...p, curvedArc: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1">
                  <span className="font-medium">Watermark Mode</span>
                  <select value={imgParams.watermarkMode} onChange={(e) => setImgParams((p) => ({ ...p, watermarkMode: e.target.value as ImageParams["watermarkMode"] }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1.5">
                    <option value="off">Off</option>
                    <option value="corner">Corner</option>
                    <option value="tile">Tiled Diagonal</option>
                  </select>
                </label>
                <label className="space-y-1"><span>BG Cleanup Tolerance ({imgParams.bgTolerance})</span><input type="range" min={0} max={60} value={imgParams.bgTolerance} onChange={(e) => setImgParams((p) => ({ ...p, bgTolerance: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Pixelate ({imgParams.pixelate}×)</span><input type="range" min={1} max={24} value={imgParams.pixelate} onChange={(e) => setImgParams((p) => ({ ...p, pixelate: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Quality ({Math.round(imgParams.outQuality * 100)}%)</span><input type="range" min={0.2} max={1} step={0.05} value={imgParams.outQuality} onChange={(e) => setImgParams((p) => ({ ...p, outQuality: Number(e.target.value) }))} className="w-full" /></label>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button type="button" onClick={() => setImgParams((p) => ({ ...p, rotate: ((p.rotate + 90) % 360) as ImageParams["rotate"] }))} className="min-h-8 rounded-lg border border-[var(--border-hairline)] px-3 font-medium hover:border-[var(--border-strong)]">Rotate 90°</button>
                <button type="button" onClick={() => setImgParams((p) => ({ ...p, flipH: !p.flipH }))} className="min-h-8 rounded-lg border border-[var(--border-hairline)] px-3 font-medium hover:border-[var(--border-strong)]">Flip H</button>
                <button type="button" onClick={() => setImgParams((p) => ({ ...p, flipV: !p.flipV }))} className="min-h-8 rounded-lg border border-[var(--border-hairline)] px-3 font-medium hover:border-[var(--border-strong)]">Flip V</button>
                <button type="button" onClick={() => setImgParams((p) => ({ ...p, duotone: !p.duotone }))} className={`min-h-8 rounded-lg border px-3 font-medium ${imgParams.duotone ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)]"}`}>Duotone</button>
                {activeTool.id === "img-collage-grid" && (
                  <select value={imgParams.collageLayout} onChange={(e) => setImgParams((p) => ({ ...p, collageLayout: e.target.value as ImageParams["collageLayout"] }))} className="min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2">
                    <option value="2x2">2×2 Grid</option>
                    <option value="2-col">2 Side-by-Side</option>
                    <option value="2-row">2 Stacked</option>
                  </select>
                )}
              </div>

              {imgUrls.length > 0 && (
                <div className="space-y-3">
                  <div className="flex justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
                    <canvas ref={imgCanvasRef} className="max-h-96 max-w-full rounded-lg object-contain" />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {imgExportSize ? `Estimated output: ${Math.round(imgExportSize / 1024)} KB (${imgParams.outFormat.toUpperCase()})` : "Ready"}
                    </span>
                    <button type="button" onClick={handleImageDownload} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)] hover:opacity-90">
                      <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export Image
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* AUDIO WORKBENCH */}
          {activeTool.category === "audio" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-4 text-xs font-medium hover:border-[var(--ink)]">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span className="truncate">{audFile ? audFile.name : "Upload primary audio (MP3, WAV, M4A)"}</span>
                  <input type="file" accept="audio/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setAudFile(f); }} />
                </label>
                {activeTool.id === "aud-merge-tracks" && (
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-4 text-xs font-medium hover:border-[var(--ink)]">
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span className="truncate">{audFile2 ? audFile2.name : "Upload second track to merge/mix"}</span>
                    <input type="file" accept="audio/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setAudFile2(f); }} />
                  </label>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                <label className="space-y-1"><span>Trim Start (s)</span><input type="number" min={0} step={0.5} value={audParams.trimStart} onChange={(e) => setAudParams((p) => ({ ...p, trimStart: Number(e.target.value) }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2.5 py-1.5 tabular-nums" /></label>
                <label className="space-y-1"><span>Trim End (0 = full)</span><input type="number" min={0} step={0.5} value={audParams.trimEnd} onChange={(e) => setAudParams((p) => ({ ...p, trimEnd: Number(e.target.value) }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2.5 py-1.5 tabular-nums" /></label>
                <label className="space-y-1"><span>Fade In ({audParams.fadeIn}s)</span><input type="range" min={0} max={5} step={0.2} value={audParams.fadeIn} onChange={(e) => setAudParams((p) => ({ ...p, fadeIn: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Fade Out ({audParams.fadeOut}s)</span><input type="range" min={0} max={5} step={0.2} value={audParams.fadeOut} onChange={(e) => setAudParams((p) => ({ ...p, fadeOut: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Noise Reduction ({audParams.noiseReduction}%)</span><input type="range" min={0} max={100} value={audParams.noiseReduction} onChange={(e) => setAudParams((p) => ({ ...p, noiseReduction: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Voice Clarity ({audParams.clarity}%)</span><input type="range" min={0} max={100} value={audParams.clarity} onChange={(e) => setAudParams((p) => ({ ...p, clarity: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Warmth ({audParams.warmth}%)</span><input type="range" min={0} max={100} value={audParams.warmth} onChange={(e) => setAudParams((p) => ({ ...p, warmth: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Reverb ({audParams.reverbMix}%)</span><input type="range" min={0} max={80} value={audParams.reverbMix} onChange={(e) => setAudParams((p) => ({ ...p, reverbMix: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Speed ({audParams.speed.toFixed(2)}×)</span><input type="range" min={0.5} max={2} step={0.05} value={audParams.speed} onChange={(e) => setAudParams((p) => ({ ...p, speed: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Pitch ({audParams.pitchSemitones} st)</span><input type="range" min={-12} max={12} step={1} value={audParams.pitchSemitones} onChange={(e) => setAudParams((p) => ({ ...p, pitchSemitones: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Echo Mix ({audParams.echoMix}%)</span><input type="range" min={0} max={80} value={audParams.echoMix} onChange={(e) => setAudParams((p) => ({ ...p, echoMix: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1">
                  <span className="font-medium">Voice Preset</span>
                  <select value={audParams.voicePreset} onChange={(e) => setAudParams((p) => ({ ...p, voicePreset: e.target.value as SafeVoicePresetId }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1.5">
                    {(Object.keys(SAFE_VOICE_PRESETS) as SafeVoicePresetId[]).map((id) => <option key={id} value={id}>{id}</option>)}
                  </select>
                </label>
              </div>

              {activeTool.id === "aud-eq-bass-treble" && (
                <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-hairline)] pt-3 sm:grid-cols-5 text-xs">
                  {([["eq60", "60Hz"], ["eq250", "250Hz"], ["eq1k", "1kHz"], ["eq4k", "4kHz"], ["eq12k", "12kHz"]] as const).map(([key, label]) => (
                    <label key={key} className="space-y-1">
                      <span className="font-mono tabular-nums">{label} ({audParams[key]}dB)</span>
                      <input type="range" min={-12} max={12} value={audParams[key]} onChange={(e) => setAudParams((p) => ({ ...p, [key]: Number(e.target.value) }))} className="w-full" />
                    </label>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={audParams.normalize} onChange={(e) => setAudParams((p) => ({ ...p, normalize: e.target.checked }))} /> Peak Normalize</label>
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={audParams.highPass} onChange={(e) => setAudParams((p) => ({ ...p, highPass: e.target.checked }))} /> 90Hz Rumble Cut</label>
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={audParams.mono} onChange={(e) => setAudParams((p) => ({ ...p, mono: e.target.checked }))} /> Mono Fold</label>
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={audParams.reverse} onChange={(e) => setAudParams((p) => ({ ...p, reverse: e.target.checked }))} /> Reverse</label>
                {activeTool.id === "aud-merge-tracks" && (
                  <select value={audParams.mergeMode} onChange={(e) => setAudParams((p) => ({ ...p, mergeMode: e.target.value as AudioParams["mergeMode"] }))} className="rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1">
                    <option value="concat">Sequential Append</option>
                    <option value="mix">Overlay Mix</option>
                  </select>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button type="button" disabled={busy || !audFile} onClick={() => void handleAudioProcess()} className="min-h-10 rounded-lg bg-[var(--ink)] px-5 text-xs font-semibold text-[var(--canvas)] disabled:opacity-40">
                  {busy ? `Processing ${progress}%...` : `Apply ${activeTool.name} & Export WAV`}
                </button>
                {progress > 0 && (
                  <div className="h-2 w-40 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div className="h-full bg-[var(--ink)] transition-all" style={{ width: `${progress}%` }} />
                  </div>
                )}
              </div>

              {audPeaks.length > 0 && (
                <div className="flex h-16 items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3">
                  {audPeaks.map((pk, idx) => (
                    <div key={idx} className="flex-1 rounded-sm bg-[var(--ink)]/80" style={{ height: `${Math.round(pk * 88)}%` }} />
                  ))}
                </div>
              )}

              {audResultUrl && (
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
                  <audio controls src={audResultUrl} className="max-w-sm flex-1" />
                  <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">{audDuration.toFixed(1)}s</span>
                  <a href={audResultUrl} download={`nagafile-${activeTool.id}.wav`} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold">
                    <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download WAV
                  </a>
                </div>
              )}
            </div>
          )}

          {/* VIDEO WORKBENCH */}
          {activeTool.category === "video" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                <span>Export engine: {videoSupport.label}</span>
                <span>{vidQueue.length} clip(s) queued</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-4 text-xs font-medium hover:border-[var(--ink)]">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span className="truncate">{vidQueue.length > 0 ? vidQueue[0].name : "Upload video (MP4, WEBM, MOV)"}</span>
                  <input
                    type="file"
                    accept="video/*"
                    multiple={activeTool.id === "vid-splice-merge"}
                    className="sr-only"
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      if (files.length === 0) return;
                      setVidQueue(files);
                      setVidUrl(URL.createObjectURL(files[0]));
                      setVidOutUrl("");
                    }}
                  />
                </label>
                {activeTool.id === "vid-audio-ducking" && (
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-4 text-xs font-medium hover:border-[var(--ink)]">
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span className="truncate">{vidBgAudio ? vidBgAudio.name : "Upload replacement audio track"}</span>
                    <input type="file" accept="audio/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setVidBgAudio(f); }} />
                  </label>
                )}
              </div>

              {vidUrl && (
                <video
                  ref={vidRef}
                  src={vidUrl}
                  controls
                  className="max-h-64 w-full rounded-xl bg-black"
                  style={{ filter: videoFilterCss(vidParams.filter) }}
                />
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                <label className="space-y-1"><span>Trim Start (s)</span><input type="number" min={0} step={0.5} value={vidParams.trimStart} onChange={(e) => setVidParams((p) => ({ ...p, trimStart: Number(e.target.value) }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2.5 py-1.5 tabular-nums" /></label>
                <label className="space-y-1"><span>Trim End (0 = full)</span><input type="number" min={0} step={0.5} value={vidParams.trimEnd} onChange={(e) => setVidParams((p) => ({ ...p, trimEnd: Number(e.target.value) }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2.5 py-1.5 tabular-nums" /></label>
                <label className="space-y-1"><span>Speed ({vidParams.speed}×)</span><input type="range" min={0.5} max={2} step={0.25} value={vidParams.speed} onChange={(e) => setVidParams((p) => ({ ...p, speed: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1">
                  <span className="font-medium">Aspect Reframe</span>
                  <select value={vidParams.aspect} onChange={(e) => setVidParams((p) => ({ ...p, aspect: e.target.value as VideoParams["aspect"] }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1.5">
                    {["original", "16:9", "9:16", "1:1", "4:5"].map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-medium">Color Filter</span>
                  <select value={vidParams.filter} onChange={(e) => setVidParams((p) => ({ ...p, filter: e.target.value as VideoParams["filter"] }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1.5">
                    {["none", "warm", "cool", "noir", "vivid", "vintage"].map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </label>
                <label className="space-y-1"><span>Transition Fade ({vidParams.transitionFade}s)</span><input type="range" min={0} max={2} step={0.25} value={vidParams.transitionFade} onChange={(e) => setVidParams((p) => ({ ...p, transitionFade: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1"><span>Burn-In Caption</span><input type="text" value={vidParams.captionText} onChange={(e) => setVidParams((p) => ({ ...p, captionText: e.target.value }))} placeholder="Subtitle line..." className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2.5 py-1.5" /></label>
                <label className="space-y-1"><span>PIP / Badge Text</span><input type="text" value={vidParams.overlayBadge} onChange={(e) => setVidParams((p) => ({ ...p, overlayBadge: e.target.value }))} placeholder="e.g. LIVE, BRAND..." className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2.5 py-1.5" /></label>
                <label className="space-y-1"><span>Zoom Crop ({Math.round(vidParams.zoomCrop * 100)}%)</span><input type="range" min={1} max={1.25} step={0.05} value={vidParams.zoomCrop} onChange={(e) => setVidParams((p) => ({ ...p, zoomCrop: Number(e.target.value) }))} className="w-full" /></label>
                <label className="space-y-1">
                  <span className="font-medium">Resolution</span>
                  <select value={vidParams.maxWidth} onChange={(e) => setVidParams((p) => ({ ...p, maxWidth: Number(e.target.value) as VideoParams["maxWidth"] }))} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1.5">
                    <option value={854}>480p</option>
                    <option value={1280}>720p</option>
                    <option value={1920}>1080p</option>
                    <option value={0}>Original</option>
                  </select>
                </label>
                <label className="space-y-1"><span>Bitrate ({vidParams.bitrateMbps} Mbps)</span><input type="range" min={0.8} max={6} step={0.2} value={vidParams.bitrateMbps} onChange={(e) => setVidParams((p) => ({ ...p, bitrateMbps: Number(e.target.value) }))} className="w-full" /></label>
                <label className="inline-flex items-center gap-2 pt-4"><input type="checkbox" checked={vidParams.muteOriginal} onChange={(e) => setVidParams((p) => ({ ...p, muteOriginal: e.target.checked }))} /> Mute Original Audio</label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button type="button" disabled={busy || vidQueue.length === 0} onClick={() => void handleVideoExport()} className="min-h-10 rounded-lg bg-[var(--ink)] px-5 text-xs font-semibold text-[var(--canvas)] disabled:opacity-40">
                  {busy ? `Rendering ${progress}%...` : "Render & Export WebM"}
                </button>
                <button type="button" disabled={!vidUrl} onClick={() => captureVideoSheet(true)} className="min-h-10 rounded-lg border border-[var(--border-strong)] px-3.5 text-xs font-medium disabled:opacity-40">
                  Grab Frame PNG
                </button>
                <button type="button" disabled={!vidUrl} onClick={() => captureVideoSheet(false)} className="min-h-10 rounded-lg border border-[var(--border-strong)] px-3.5 text-xs font-medium disabled:opacity-40">
                  4-Frame Sheet PNG
                </button>
              </div>

              {progress > 0 && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                  <div className="h-full bg-[var(--ink)] transition-all" style={{ width: `${progress}%` }} />
                </div>
              )}

              {vidOutUrl && (
                <div className="space-y-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
                  <video controls src={vidOutUrl} className="max-h-60 w-full rounded-lg bg-black" />
                  <a href={vidOutUrl} download={`nagafile-${activeTool.id}.webm`} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold">
                    <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download WebM
                  </a>
                </div>
              )}

              {frameSheetUrl && (
                <div className="space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={frameSheetUrl} alt="Captured video output" className="max-h-60 rounded-lg border border-[var(--border-hairline)]" />
                  <a href={frameSheetUrl} download={`nagafile-${activeTool.id}.png`} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold">
                    <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download PNG
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
