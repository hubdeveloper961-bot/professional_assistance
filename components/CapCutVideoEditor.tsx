"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  Download,
  Film,
  ImagePlus,
  Music,
  Pause,
  Play,
  Plus,
  Redo2,
  Scissors,
  SlidersHorizontal,
  Smile,
  Square,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { inspectMediaFile, type InspectedMediaResult } from "@/src/lib/media/inspectMediaFile";

type AspectRatioKey = "16:9" | "9:16" | "1:1" | "4:5";
type TransitionKind = "none" | "fade" | "dissolve" | "slide";
type FilterKind = "none" | "warm" | "cool" | "bw" | "vivid";
type ExportProfileKey = "auto" | "480p" | "720p" | "1080p";

interface VideoClip {
  id: string;
  name: string;
  url: string;
  width: number;
  height: number;
  sourceDuration: number;
  trimStart: number;
  trimEnd: number;
  speed: number;
  transition: TransitionKind;
  transitionDuration: number;
  volume: number;
  filter: FilterKind;
}

interface OverlayItem {
  id: string;
  text: string;
  imageUrl?: string;
  imageAspect?: number;
  start: number;
  duration: number;
  x: number;
  y: number;
  widthRatio: number;
  color: string;
  bgColor: string;
  fontSize: number;
  kind: "caption" | "sticker" | "image";
}

interface AudioClip {
  id: string;
  name: string;
  url: string;
  sourceDuration: number;
  start: number;
  trimStart: number;
  trimEnd: number;
  volume: number;
}

interface ProjectState {
  aspect: AspectRatioKey;
  videos: VideoClip[];
  overlays: OverlayItem[];
  audios: AudioClip[];
}

interface DeviceCaps {
  memoryGb: number | null;
  cores: number;
  webCodecs: boolean;
  preferredMime: string;
  preferredExt: "mp4" | "webm";
  recommended: Exclude<ExportProfileKey, "auto">;
  tierLabel: string;
  summary: string;
}

interface RoutedNotice {
  kind: "audio-redirect" | "unsupported" | "error";
  title: string;
  message: string;
  suggestion?: string;
  pendingAudio?: InspectedMediaResult;
}

type SelectedItem =
  | { track: "video"; id: string }
  | { track: "overlay"; id: string }
  | { track: "audio"; id: string }
  | null;

const ASPECT_LABELS: Record<AspectRatioKey, { label: string; ratio: number }> = {
  "16:9": { label: "16:9 Landscape", ratio: 16 / 9 },
  "9:16": { label: "9:16 Reels / TikTok", ratio: 9 / 16 },
  "1:1": { label: "1:1 Square", ratio: 1 },
  "4:5": { label: "4:5 Portrait", ratio: 4 / 5 },
};

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const TRANSITIONS: Array<{ id: TransitionKind; label: string }> = [
  { id: "none", label: "Cut" },
  { id: "fade", label: "Fade" },
  { id: "dissolve", label: "Dissolve" },
  { id: "slide", label: "Slide" },
];
const FILTERS: Array<{ id: FilterKind; label: string; css: string }> = [
  { id: "none", label: "Original", css: "none" },
  { id: "warm", label: "Warm", css: "sepia(0.28) saturate(1.22) brightness(1.04)" },
  { id: "cool", label: "Cool", css: "saturate(0.9) hue-rotate(14deg) brightness(1.03)" },
  { id: "bw", label: "Mono B&W", css: "grayscale(1) contrast(1.1)" },
  { id: "vivid", label: "Vivid", css: "contrast(1.14) saturate(1.38)" },
];
const STICKER_PRESETS = ["NEW", "SALE", "LIVE", "HOT", "LIKE", "100%", "OK", "TIP"];

function makeId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36).slice(-4)}`;
}

function fmtTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  return `${mins}:${rem.toFixed(1).padStart(4, "0")}`;
}

function clipDuration(clip: { trimStart: number; trimEnd: number; speed?: number }) {
  const raw = Math.max(0.1, clip.trimEnd - clip.trimStart);
  return raw / (clip.speed || 1);
}

function getFilterCss(kind: FilterKind) {
  return FILTERS.find((f) => f.id === kind)?.css ?? "none";
}

function getExportDimensions(aspect: AspectRatioKey, profile: Exclude<ExportProfileKey, "auto">) {
  const shortSide = profile === "480p" ? 480 : profile === "720p" ? 720 : 1080;
  if (aspect === "16:9") return { width: Math.round((shortSide * 16) / 9 / 2) * 2, height: shortSide };
  if (aspect === "9:16") return { width: shortSide, height: Math.round((shortSide * 16) / 9 / 2) * 2 };
  if (aspect === "4:5") return { width: shortSide, height: Math.round((shortSide * 5) / 4 / 2) * 2 };
  return { width: shortSide, height: shortSide };
}

function detectDeviceCaps(): DeviceCaps {
  if (typeof window === "undefined") {
    return {
      memoryGb: null,
      cores: 4,
      webCodecs: false,
      preferredMime: "video/webm",
      preferredExt: "webm",
      recommended: "720p",
      tierLabel: "Standard device",
      summary: "Client-side MediaRecorder export ready.",
    };
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const memoryGb = typeof nav.deviceMemory === "number" ? nav.deviceMemory : null;
  const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 4;
  const webCodecs = "VideoEncoder" in window && "VideoDecoder" in window;

  const candidates: Array<{ mime: string; ext: "mp4" | "webm" }> = [
    { mime: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", ext: "mp4" },
    { mime: "video/mp4", ext: "mp4" },
    { mime: "video/webm;codecs=vp9,opus", ext: "webm" },
    { mime: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mime: "video/webm", ext: "webm" },
  ];

  let preferredMime = "video/webm";
  let preferredExt: "mp4" | "webm" = "webm";
  if (typeof MediaRecorder !== "undefined" && typeof MediaRecorder.isTypeSupported === "function") {
    const match = candidates.find((c) => MediaRecorder.isTypeSupported(c.mime));
    if (match) {
      preferredMime = match.mime;
      preferredExt = match.ext;
    }
  }

  let recommended: Exclude<ExportProfileKey, "auto"> = "720p";
  let tierLabel = "Balanced device";
  if ((memoryGb !== null && memoryGb <= 2) || cores <= 2) {
    recommended = "480p";
    tierLabel = "Battery / low-RAM safe";
  } else if ((memoryGb === null || memoryGb >= 6) && cores >= 6 && webCodecs) {
    recommended = "1080p";
    tierLabel = "High-spec device";
  }

  const memText = memoryGb !== null ? `${memoryGb} GB RAM` : "Memory auto";
  const summary = `${memText} · ${cores} CPU cores · ${webCodecs ? "WebCodecs available" : "Canvas + MediaRecorder"} · Output ${preferredExt.toUpperCase()}`;

  return { memoryGb, cores, webCodecs, preferredMime, preferredExt, recommended, tierLabel, summary };
}

function drawCoverVideo(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  filterCss: string,
  alpha = 1
) {
  const vw = video.videoWidth || 16;
  const vh = video.videoHeight || 9;
  const srcRatio = vw / vh;
  const dstRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = vw;
  let sh = vh;
  if (srcRatio > dstRatio) {
    sw = vh * dstRatio;
    sx = (vw - sw) / 2;
  } else {
    sh = vw / dstRatio;
    sy = (vh - sh) / 2;
  }
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.filter = filterCss;
  ctx.drawImage(video, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

function drawOverlays(
  ctx: CanvasRenderingContext2D,
  overlays: OverlayItem[],
  time: number,
  width: number,
  height: number,
  imageMap: Map<string, HTMLImageElement>
) {
  const scale = width / 720;
  for (const ov of overlays) {
    if (time < ov.start || time > ov.start + ov.duration) continue;

    if (ov.kind === "image" && ov.imageUrl) {
      const img = imageMap.get(ov.id);
      if (img && img.complete && img.naturalWidth > 0) {
        const w = Math.max(40, width * ov.widthRatio);
        const h = w / (ov.imageAspect || img.naturalWidth / img.naturalHeight || 1);
        ctx.drawImage(img, ov.x * width - w / 2, ov.y * height - h / 2, w, h);
      }
      continue;
    }

    const text = ov.text.trim();
    if (!text) continue;
    ctx.save();
    const fontPx = Math.max(12, Math.round(ov.fontSize * scale));
    ctx.font = ov.kind === "sticker" ? `800 ${fontPx}px system-ui, sans-serif` : `700 ${fontPx}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const x = ov.x * width;
    const y = ov.y * height;
    const metrics = ctx.measureText(text);
    const padX = (ov.kind === "sticker" ? 18 : 14) * scale;
    const padY = (ov.kind === "sticker" ? 10 : 8) * scale;
    const boxW = Math.min(width - 24 * scale, metrics.width + padX * 2);
    const boxH = fontPx + padY * 2;

    if (ov.bgColor !== "transparent") {
      ctx.fillStyle = ov.bgColor;
      const r = ov.kind === "sticker" ? boxH / 2 : 8 * scale;
      ctx.beginPath();
      ctx.roundRect(x - boxW / 2, y - boxH / 2, boxW, boxH, r);
      ctx.fill();
    }
    ctx.fillStyle = ov.color;
    ctx.fillText(text, x, y, width - 32 * scale);
    ctx.restore();
  }
}

export function CapCutVideoEditor({
  onNotify = () => {},
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}) {
  const [caps, setCaps] = useState<DeviceCaps>(() => detectDeviceCaps());
  const [project, setProject] = useState<ProjectState>({
    aspect: "16:9",
    videos: [],
    overlays: [],
    audios: [],
  });
  const [undoStack, setUndoStack] = useState<ProjectState[]>([]);
  const [redoStack, setRedoStack] = useState<ProjectState[]>([]);
  const [selected, setSelected] = useState<SelectedItem>(null);
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [frameTick, setFrameTick] = useState(0);
  const [probingLabel, setProbingLabel] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [exportProfile, setExportProfile] = useState<ExportProfileKey>("auto");
  const [exportFps, setExportFps] = useState<24 | 30>(24);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState("");
  const [exportedUrl, setExportedUrl] = useState("");
  const [exportedName, setExportedName] = useState("nagafile-video.webm");
  const [exportedSize, setExportedSize] = useState(0);
  const [notice, setNotice] = useState<RoutedNotice | null>(null);
  const [dragClipId, setDragClipId] = useState<string | null>(null);
  const [dragOverZone, setDragOverZone] = useState<"video" | "audio" | "image" | null>(null);
  const [newCaptionText, setNewCaptionText] = useState("Your caption here");

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const videoElMapRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const audioElMapRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const imageElMapRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);
  const abortExportRef = useRef<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setCaps(detectDeviceCaps()));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const videoSegments = useMemo(() => {
    return project.videos.reduce<Array<{ clip: VideoClip; start: number; end: number; duration: number }>>(
      (acc, clip) => {
        const start = acc.length > 0 ? acc[acc.length - 1].end : 0;
        const dur = clipDuration(clip);
        acc.push({ clip, start, end: start + dur, duration: dur });
        return acc;
      },
      []
    );
  }, [project.videos]);

  const totalDuration = useMemo(() => {
    const vidEnd = videoSegments.reduce((acc, s) => Math.max(acc, s.end), 0);
    const ovEnd = project.overlays.reduce((acc, o) => Math.max(acc, o.start + o.duration), 0);
    const audEnd = project.audios.reduce((acc, a) => Math.max(acc, a.start + clipDuration(a)), 0);
    return Math.max(vidEnd, ovEnd, audEnd, 0);
  }, [videoSegments, project.overlays, project.audios]);

  const effectiveProfile: Exclude<ExportProfileKey, "auto"> =
    exportProfile === "auto" ? caps.recommended : exportProfile;

  const isAboveRecommended =
    (caps.recommended === "480p" && effectiveProfile !== "480p") ||
    (caps.recommended === "720p" && effectiveProfile === "1080p");

  const commit = useCallback((updater: (prev: ProjectState) => ProjectState) => {
    setProject((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-29), prev]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = () => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const previous = u[u.length - 1];
      setRedoStack((r) => [...r.slice(-29), project]);
      setProject(previous);
      return u.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setUndoStack((u) => [...u.slice(-29), project]);
      setProject(next);
      return r.slice(0, -1);
    });
  };

  // Sync hidden video elements and re-render canvas as soon as first frame decodes
  useEffect(() => {
    const vMap = videoElMapRef.current;
    const activeIds = new Set(project.videos.map((v) => v.id));
    for (const [id, el] of vMap.entries()) {
      if (!activeIds.has(id)) {
        el.pause();
        el.src = "";
        vMap.delete(id);
      }
    }
    for (const v of project.videos) {
      if (!vMap.has(v.id)) {
        const el = document.createElement("video");
        el.src = v.url;
        el.muted = true;
        el.playsInline = true;
        el.preload = "auto";
        el.onloadeddata = () => setFrameTick((t) => t + 1);
        el.onseeked = () => setFrameTick((t) => t + 1);
        vMap.set(v.id, el);
      }
    }
  }, [project.videos]);

  useEffect(() => {
    const aMap = audioElMapRef.current;
    const activeIds = new Set(project.audios.map((a) => a.id));
    for (const [id, el] of aMap.entries()) {
      if (!activeIds.has(id)) {
        el.pause();
        el.src = "";
        aMap.delete(id);
      }
    }
    for (const a of project.audios) {
      if (!aMap.has(a.id)) {
        const el = document.createElement("audio");
        el.src = a.url;
        el.preload = "auto";
        aMap.set(a.id, el);
      }
    }
  }, [project.audios]);

  useEffect(() => {
    const iMap = imageElMapRef.current;
    const activeIds = new Set(project.overlays.filter((o) => o.kind === "image").map((o) => o.id));
    for (const id of iMap.keys()) {
      if (!activeIds.has(id)) iMap.delete(id);
    }
    for (const o of project.overlays) {
      if (o.kind === "image" && o.imageUrl && !iMap.has(o.id)) {
        const img = new Image();
        img.onload = () => setFrameTick((t) => t + 1);
        img.src = o.imageUrl;
        iMap.set(o.id, img);
      }
    }
  }, [project.overlays]);

  const renderPreviewFrame = useCallback(
    (time: number, syncSeek: boolean) => {
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dims = getExportDimensions(project.aspect, "480p");
      if (canvas.width !== dims.width || canvas.height !== dims.height) {
        canvas.width = dims.width;
        canvas.height = dims.height;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const segIdx = videoSegments.findIndex((s) => time >= s.start && time < s.end);
      const activeSeg =
        segIdx >= 0
          ? videoSegments[segIdx]
          : videoSegments.length > 0 && time >= totalDuration
          ? videoSegments[videoSegments.length - 1]
          : null;

      if (activeSeg) {
        const vEl = videoElMapRef.current.get(activeSeg.clip.id);
        if (vEl) {
          const localTime = Math.min(
            activeSeg.clip.trimEnd,
            Math.max(activeSeg.clip.trimStart, activeSeg.clip.trimStart + (time - activeSeg.start) * activeSeg.clip.speed)
          );
          if (syncSeek && Math.abs(vEl.currentTime - localTime) > 0.12) {
            try {
              vEl.currentTime = localTime;
            } catch {
              // ignore unready seek
            }
          }
          if (vEl.readyState >= 2 && vEl.videoWidth > 0) {
            const elapsed = time - activeSeg.start;
            const trDur = Math.min(activeSeg.clip.transitionDuration, activeSeg.duration * 0.45);
            const inTransition = activeSeg.clip.transition !== "none" && elapsed < trDur;
            if (inTransition && trDur > 0.05) {
              const p = Math.max(0, Math.min(1, elapsed / trDur));
              if (activeSeg.clip.transition === "slide") {
                drawCoverVideo(ctx, vEl, (1 - p) * canvas.width, 0, canvas.width, canvas.height, getFilterCss(activeSeg.clip.filter), 1);
              } else {
                drawCoverVideo(
                  ctx,
                  vEl,
                  0,
                  0,
                  canvas.width,
                  canvas.height,
                  getFilterCss(activeSeg.clip.filter),
                  activeSeg.clip.transition === "dissolve" ? 0.35 + p * 0.65 : p
                );
              }
            } else {
              drawCoverVideo(ctx, vEl, 0, 0, canvas.width, canvas.height, getFilterCss(activeSeg.clip.filter), 1);
            }
          } else {
            ctx.fillStyle = "#e4e4e7";
            ctx.font = "600 14px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`Loading frame: ${activeSeg.clip.name}`, canvas.width / 2, canvas.height / 2);
          }
        }
      } else {
        ctx.fillStyle = "#a1a1aa";
        ctx.font = "500 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          project.audios.length > 0
            ? "Audio track ready · Add a video clip to see frames"
            : "Drop video into the Video Track below to start",
          canvas.width / 2,
          canvas.height / 2
        );
      }

      drawOverlays(ctx, project.overlays, time, canvas.width, canvas.height, imageElMapRef.current);
    },
    [project.aspect, project.audios.length, project.overlays, totalDuration, videoSegments]
  );

  useEffect(() => {
    if (!playing) {
      renderPreviewFrame(playhead, true);
    }
  }, [playhead, playing, frameTick, renderPreviewFrame]);

  useEffect(() => {
    if (!playing) {
      for (const el of videoElMapRef.current.values()) el.pause();
      for (const el of audioElMapRef.current.values()) el.pause();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    if (totalDuration <= 0) return;

    lastTickRef.current = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;

      setPlayhead((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setPlaying(false);
          return 0;
        }

        const activeSeg = videoSegments.find((s) => next >= s.start && next < s.end);
        for (const [id, el] of videoElMapRef.current.entries()) {
          if (activeSeg && id === activeSeg.clip.id) {
            el.muted = activeSeg.clip.volume <= 0.01;
            el.volume = Math.min(1, Math.max(0, activeSeg.clip.volume));
            el.playbackRate = activeSeg.clip.speed;
            const target = activeSeg.clip.trimStart + (next - activeSeg.start) * activeSeg.clip.speed;
            if (Math.abs(el.currentTime - target) > 0.35) {
              try {
                el.currentTime = target;
              } catch {
                // ignore
              }
            }
            if (el.paused) void el.play().catch(() => {});
          } else if (!el.paused) {
            el.pause();
          }
        }

        for (const a of project.audios) {
          const el = audioElMapRef.current.get(a.id);
          if (!el) continue;
          const dur = clipDuration(a);
          if (next >= a.start && next < a.start + dur) {
            el.volume = Math.min(1, Math.max(0, a.volume));
            const target = a.trimStart + (next - a.start);
            if (Math.abs(el.currentTime - target) > 0.35) {
              try {
                el.currentTime = target;
              } catch {
                // ignore
              }
            }
            if (el.paused) void el.play().catch(() => {});
          } else if (!el.paused) {
            el.pause();
          }
        }

        renderPreviewFrame(next, false);
        return next;
      });

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, project.audios, renderPreviewFrame, totalDuration, videoSegments]);

  useEffect(() => {
    return () => {
      if (exportedUrl) URL.revokeObjectURL(exportedUrl);
    };
  }, [exportedUrl]);

  const addAudioFromResult = (res: InspectedMediaResult) => {
    const clip: AudioClip = {
      id: makeId("aud"),
      name: res.name,
      url: res.url,
      sourceDuration: res.duration,
      start: 0,
      trimStart: 0,
      trimEnd: res.duration,
      volume: 0.85,
    };
    commit((prev) => ({ ...prev, audios: [...prev.audios, clip] }));
    setSelected({ track: "audio", id: clip.id });
    setNotice(null);
    onNotify(`Added "${res.name}" to Audio Track.`, "success");
  };

  // STRICT Track-Routed Imports via inspectMediaFile
  const handleImportVideos = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setNotice(null);
    setProbingLabel("Inspecting video track...");
    const added: VideoClip[] = [];

    for (const file of Array.from(fileList)) {
      const res = await inspectMediaFile(file);

      if (res.kind === "video") {
        added.push({
          id: makeId("vid"),
          name: res.name,
          url: res.url,
          width: res.width,
          height: res.height,
          sourceDuration: res.duration,
          trimStart: 0,
          trimEnd: res.duration,
          speed: 1,
          transition: added.length === 0 && project.videos.length === 0 ? "none" : "fade",
          transitionDuration: 0.6,
          volume: 1,
          filter: "none",
        });
      } else if (res.kind === "audio-only") {
        setNotice({
          kind: "audio-redirect",
          title: `Audio-only file blocked from Video Track: "${res.name}"`,
          message: "This file only contains audio. Send it to the Audio Track instead.",
          suggestion: res.suggestion,
          pendingAudio: res,
        });
      } else if (res.kind === "image") {
        if (res.url) URL.revokeObjectURL(res.url);
        setNotice({
          kind: "unsupported",
          title: `Image dropped in Video Track: "${res.name}"`,
          message: "Use the Image / Overlay Track dropzone to place photos, logos, or watermarks over your video.",
        });
      } else {
        setNotice({
          kind: "unsupported",
          title: `Cannot decode "${res.name}" as video`,
          message: res.reason || "Unsupported codec or container.",
          suggestion: res.suggestion,
        });
      }
    }

    setProbingLabel("");
    if (added.length > 0) {
      commit((prev) => ({ ...prev, videos: [...prev.videos, ...added] }));
      setSelected({ track: "video", id: added[0].id });
      onNotify(
        `Added ${added.length} verified video clip${added.length > 1 ? "s" : ""} (${added[0].width}×${added[0].height}).`,
        "success"
      );
    }
  };

  const handleImportAudio = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setNotice(null);
    setProbingLabel("Inspecting audio track...");
    const added: AudioClip[] = [];

    for (const file of Array.from(fileList)) {
      const res = await inspectMediaFile(file);
      if (res.kind === "audio-only" || (res.kind === "video" && res.duration > 0)) {
        added.push({
          id: makeId("aud"),
          name: res.name,
          url: res.url,
          sourceDuration: res.duration,
          start: 0,
          trimStart: 0,
          trimEnd: res.duration,
          volume: 0.85,
        });
      } else {
        if (res.url) URL.revokeObjectURL(res.url);
        setNotice({
          kind: "unsupported",
          title: `Not a playable audio file: "${res.name}"`,
          message: res.reason || "Use MP3, WAV, M4A (AAC), OGG, or audio-only WebM.",
          suggestion: res.suggestion,
        });
      }
    }

    setProbingLabel("");
    if (added.length > 0) {
      commit((prev) => ({ ...prev, audios: [...prev.audios, ...added] }));
      setSelected({ track: "audio", id: added[0].id });
      onNotify(`Added ${added.length} audio track${added.length > 1 ? "s" : ""}.`, "success");
    }
  };

  const handleImportImages = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setNotice(null);
    setProbingLabel("Inspecting image overlay...");
    const added: OverlayItem[] = [];

    for (const file of Array.from(fileList)) {
      const res = await inspectMediaFile(file);
      if (res.kind === "image") {
        added.push({
          id: makeId("img"),
          text: res.name,
          imageUrl: res.url,
          imageAspect: res.width / Math.max(1, res.height),
          start: Math.max(0, playhead),
          duration: 4,
          x: 0.5,
          y: 0.3,
          widthRatio: 0.32,
          color: "#ffffff",
          bgColor: "transparent",
          fontSize: 24,
          kind: "image",
        });
      } else {
        if (res.url) URL.revokeObjectURL(res.url);
        setNotice({
          kind: "unsupported",
          title: `Not an image file: "${res.name}"`,
          message: "Use PNG, JPG, WEBP, or GIF in the Image / Overlay Track.",
        });
      }
    }

    setProbingLabel("");
    if (added.length > 0) {
      commit((prev) => ({ ...prev, overlays: [...prev.overlays, ...added] }));
      setSelected({ track: "overlay", id: added[0].id });
      onNotify(`Added ${added.length} image overlay${added.length > 1 ? "s" : ""}.`, "success");
    }
  };

  const addTextOverlay = (kind: "caption" | "sticker", textOverride?: string) => {
    const text = (textOverride ?? newCaptionText).trim() || (kind === "sticker" ? "NEW" : "Caption");
    const ov: OverlayItem = {
      id: makeId("ov"),
      text,
      start: Math.max(0, playhead),
      duration: 3,
      x: 0.5,
      y: kind === "sticker" ? 0.22 : 0.82,
      widthRatio: 0.3,
      color: kind === "sticker" ? "#09090b" : "#ffffff",
      bgColor: kind === "sticker" ? "#facc15" : "rgba(9,9,11,0.72)",
      fontSize: kind === "sticker" ? 28 : 26,
      kind,
    };
    commit((prev) => ({ ...prev, overlays: [...prev.overlays, ov] }));
    setSelected({ track: "overlay", id: ov.id });
  };

  const handleSplitAtPlayhead = () => {
    const seg = videoSegments.find((s) => playhead > s.start + 0.15 && playhead < s.end - 0.15);
    if (!seg) {
      setNotice({
        kind: "error",
        title: "Cannot split at current position",
        message: "Move the playhead inside a video clip (away from its start and end edges) to split it.",
      });
      return;
    }
    setNotice(null);
    const splitSourceTime = seg.clip.trimStart + (playhead - seg.start) * seg.clip.speed;
    const first: VideoClip = { ...seg.clip, trimEnd: splitSourceTime };
    const second: VideoClip = { ...seg.clip, id: makeId("vid"), trimStart: splitSourceTime, transition: "none" };
    commit((prev) => {
      const idx = prev.videos.findIndex((v) => v.id === seg.clip.id);
      if (idx < 0) return prev;
      const nextVideos = [...prev.videos];
      nextVideos.splice(idx, 1, first, second);
      return { ...prev, videos: nextVideos };
    });
    setSelected({ track: "video", id: second.id });
  };

  const handleDuplicateSelected = () => {
    if (!selected) return;
    if (selected.track === "video") {
      commit((prev) => {
        const idx = prev.videos.findIndex((v) => v.id === selected.id);
        if (idx < 0) return prev;
        const copy: VideoClip = { ...prev.videos[idx], id: makeId("vid") };
        const nextVideos = [...prev.videos];
        nextVideos.splice(idx + 1, 0, copy);
        return { ...prev, videos: nextVideos };
      });
    } else if (selected.track === "overlay") {
      commit((prev) => {
        const item = prev.overlays.find((o) => o.id === selected.id);
        if (!item) return prev;
        return { ...prev, overlays: [...prev.overlays, { ...item, id: makeId("ov"), start: item.start + 0.5 }] };
      });
    } else if (selected.track === "audio") {
      commit((prev) => {
        const item = prev.audios.find((a) => a.id === selected.id);
        if (!item) return prev;
        return { ...prev, audios: [...prev.audios, { ...item, id: makeId("aud"), start: item.start + 1 }] };
      });
    }
  };

  const handleDeleteSelected = () => {
    if (!selected) return;
    if (selected.track === "video") {
      commit((prev) => ({ ...prev, videos: prev.videos.filter((v) => v.id !== selected.id) }));
    } else if (selected.track === "overlay") {
      commit((prev) => ({ ...prev, overlays: prev.overlays.filter((o) => o.id !== selected.id) }));
    } else if (selected.track === "audio") {
      commit((prev) => ({ ...prev, audios: prev.audios.filter((a) => a.id !== selected.id) }));
    }
    setSelected(null);
  };

  const moveVideoClip = (id: string, dir: -1 | 1) => {
    commit((prev) => {
      const idx = prev.videos.findIndex((v) => v.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.videos.length) return prev;
      const next = [...prev.videos];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, videos: next };
    });
  };

  const handleDropVideoClip = (targetId: string) => {
    if (!dragClipId || dragClipId === targetId) {
      setDragClipId(null);
      return;
    }
    commit((prev) => {
      const from = prev.videos.findIndex((v) => v.id === dragClipId);
      const to = prev.videos.findIndex((v) => v.id === targetId);
      if (from < 0 || to < 0) return prev;
      const next = [...prev.videos];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { ...prev, videos: next };
    });
    setDragClipId(null);
  };

  const updateSelectedVideo = (patch: Partial<VideoClip>) => {
    if (!selected || selected.track !== "video") return;
    commit((prev) => ({
      ...prev,
      videos: prev.videos.map((v) => (v.id === selected.id ? { ...v, ...patch } : v)),
    }));
  };

  const updateSelectedOverlay = (patch: Partial<OverlayItem>) => {
    if (!selected || selected.track !== "overlay") return;
    commit((prev) => ({
      ...prev,
      overlays: prev.overlays.map((o) => (o.id === selected.id ? { ...o, ...patch } : o)),
    }));
  };

  const updateSelectedAudio = (patch: Partial<AudioClip>) => {
    if (!selected || selected.track !== "audio") return;
    commit((prev) => ({
      ...prev,
      audios: prev.audios.map((a) => (a.id === selected.id ? { ...a, ...patch } : a)),
    }));
  };

  const handleExport = async () => {
    if (project.videos.length === 0) {
      setNotice({
        kind: "error",
        title: "No video clip on Video Track",
        message: "Import at least one verified video clip into the Video Track before exporting.",
      });
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setNotice({
        kind: "error",
        title: "Export unsupported",
        message: "Your browser does not support client-side MediaRecorder export. Try Chrome, Edge, or Firefox.",
      });
      return;
    }

    setPlaying(false);
    setNotice(null);
    setExporting(true);
    setExportProgress(0);
    setExportStatus("Preparing canvas encoder...");
    abortExportRef.current = false;

    const dims = getExportDimensions(project.aspect, effectiveProfile);
    const bitrate = effectiveProfile === "480p" ? 1_800_000 : effectiveProfile === "720p" ? 3_500_000 : 6_000_000;

    const offCanvas = document.createElement("canvas");
    offCanvas.width = dims.width;
    offCanvas.height = dims.height;
    const ctx = offCanvas.getContext("2d");
    if (!ctx) {
      setNotice({ kind: "error", title: "Canvas error", message: "Could not initialize 2D canvas context for export." });
      setExporting(false);
      return;
    }

    let audioCtx: AudioContext | null = null;
    try {
      const stream = offCanvas.captureStream(exportFps);
      audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();

      const exportAudioEls: Array<{ el: HTMLAudioElement; clip: AudioClip; started: boolean }> = [];
      for (const a of project.audios) {
        const el = document.createElement("audio");
        el.src = a.url;
        el.crossOrigin = "anonymous";
        const src = audioCtx.createMediaElementSource(el);
        const gain = audioCtx.createGain();
        gain.gain.value = a.volume;
        src.connect(gain);
        gain.connect(dest);
        exportAudioEls.push({ el, clip: a, started: false });
      }
      if (exportAudioEls.length > 0) {
        for (const track of dest.stream.getAudioTracks()) stream.addTrack(track);
      }

      const chunks: Blob[] = [];
      const mr = new MediaRecorder(stream, { mimeType: caps.preferredMime, videoBitsPerSecond: bitrate });
      mediaRecorderRef.current = mr;
      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const donePromise = new Promise<Blob>((resolve, reject) => {
        mr.onstop = () => {
          if (abortExportRef.current) reject(new Error("Export cancelled."));
          else resolve(new Blob(chunks, { type: caps.preferredMime }));
        };
        mr.onerror = () => reject(new Error("Browser video encoder reported an error."));
      });

      mr.start(250);
      if (audioCtx.state === "suspended") await audioCtx.resume();

      const total = Math.max(0.2, totalDuration);
      let elapsedTimeline = 0;

      for (let i = 0; i < videoSegments.length; i++) {
        if (abortExportRef.current) break;
        const seg = videoSegments[i];
        setExportStatus(`Encoding clip ${i + 1} of ${videoSegments.length} (${effectiveProfile})...`);

        const vEl = document.createElement("video");
        vEl.src = seg.clip.url;
        vEl.muted = true;
        vEl.playsInline = true;
        vEl.playbackRate = seg.clip.speed;
        vEl.currentTime = seg.clip.trimStart;

        await new Promise<void>((res, rej) => {
          const timer = window.setTimeout(() => rej(new Error(`Clip "${seg.clip.name}" failed to load for export.`)), 15000);
          vEl.oncanplay = () => {
            window.clearTimeout(timer);
            res();
          };
          vEl.onerror = () => {
            window.clearTimeout(timer);
            rej(new Error(`Could not decode "${seg.clip.name}".`));
          };
        });

        await vEl.play();
        const segStartWall = performance.now();

        await new Promise<void>((res) => {
          const step = () => {
            if (abortExportRef.current) {
              vEl.pause();
              res();
              return;
            }
            const segElapsed = (performance.now() - segStartWall) / 1000;
            const globalTime = elapsedTimeline + segElapsed;

            for (const ae of exportAudioEls) {
              const aDur = clipDuration(ae.clip);
              if (globalTime >= ae.clip.start && globalTime < ae.clip.start + aDur && !ae.started) {
                ae.started = true;
                ae.el.currentTime = ae.clip.trimStart;
                void ae.el.play().catch(() => {});
              } else if (ae.started && globalTime >= ae.clip.start + aDur) {
                ae.el.pause();
              }
            }

            ctx.fillStyle = "#09090b";
            ctx.fillRect(0, 0, offCanvas.width, offCanvas.height);

            const trDur = Math.min(seg.clip.transitionDuration, seg.duration * 0.45);
            if (seg.clip.transition !== "none" && segElapsed < trDur && trDur > 0.05) {
              const p = Math.max(0, Math.min(1, segElapsed / trDur));
              if (seg.clip.transition === "slide") {
                drawCoverVideo(ctx, vEl, (1 - p) * offCanvas.width, 0, offCanvas.width, offCanvas.height, getFilterCss(seg.clip.filter), 1);
              } else {
                drawCoverVideo(
                  ctx,
                  vEl,
                  0,
                  0,
                  offCanvas.width,
                  offCanvas.height,
                  getFilterCss(seg.clip.filter),
                  seg.clip.transition === "dissolve" ? 0.35 + p * 0.65 : p
                );
              }
            } else {
              drawCoverVideo(ctx, vEl, 0, 0, offCanvas.width, offCanvas.height, getFilterCss(seg.clip.filter), 1);
            }

            drawOverlays(ctx, project.overlays, globalTime, offCanvas.width, offCanvas.height, imageElMapRef.current);
            setExportProgress(Math.min(99, Math.round((globalTime / total) * 100)));

            if (segElapsed >= seg.duration) {
              vEl.pause();
              vEl.src = "";
              res();
              return;
            }
            window.setTimeout(step, Math.round(1000 / exportFps));
          };
          step();
        });

        elapsedTimeline += seg.duration;
      }

      for (const ae of exportAudioEls) {
        ae.el.pause();
        ae.el.src = "";
      }

      mr.stop();
      const blob = await donePromise;
      if (exportedUrl) URL.revokeObjectURL(exportedUrl);
      const outUrl = URL.createObjectURL(blob);
      const outName = `nagafile-${project.aspect.replace(":", "x")}-${effectiveProfile}.${caps.preferredExt}`;
      setExportedUrl(outUrl);
      setExportedName(outName);
      setExportedSize(blob.size);
      setExportProgress(100);
      setExportStatus("Export complete");
      onNotify(`Exported ${outName} (${(blob.size / 1024 / 1024).toFixed(2)} MB)`, "success");
    } catch (err) {
      if (!abortExportRef.current) {
        setNotice({
          kind: "error",
          title: "Export failed",
          message: err instanceof Error ? err.message : "Try lowering export resolution to 480p.",
        });
      }
      setExportStatus("");
    } finally {
      if (audioCtx) void audioCtx.close().catch(() => {});
      mediaRecorderRef.current = null;
      setExporting(false);
    }
  };

  const cancelExport = () => {
    abortExportRef.current = true;
    try {
      mediaRecorderRef.current?.stop();
    } catch {
      // ignore
    }
    setExporting(false);
    setExportStatus("Cancelled");
  };

  const selectedVideo =
    selected?.track === "video" ? project.videos.find((v) => v.id === selected.id) ?? null : null;
  const selectedOverlay =
    selected?.track === "overlay" ? project.overlays.find((o) => o.id === selected.id) ?? null : null;
  const selectedAudio =
    selected?.track === "audio" ? project.audios.find((a) => a.id === selected.id) ?? null : null;

  const timelineTotal = Math.max(totalDuration, 10);

  return (
    <div className="space-y-5">
      {/* 3-Step Flow Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--ink-secondary)]">
          <span><strong className="text-[var(--ink)]">1.</strong> Import to Track</span>
          <span className="text-[var(--ink-muted)]">·</span>
          <span><strong className="text-[var(--ink)]">2.</strong> Edit Timeline</span>
          <span className="text-[var(--ink-muted)]">·</span>
          <span><strong className="text-[var(--ink)]">3.</strong> Export Video</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)] tabular-nums">
          <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{caps.tierLabel} · Recommended {caps.recommended}</span>
        </div>
      </div>

      {/* Strict Routing / Codec / Error Banner */}
      {notice && (
        <div
          role="alert"
          className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            notice.kind === "audio-redirect"
              ? "border-amber-500/45 bg-amber-500/10 text-amber-900 dark:text-amber-200"
              : "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300"
          }`}
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="space-y-1 min-w-0">
              <p className="font-semibold">{notice.title}</p>
              <p>{notice.message}</p>
              {notice.suggestion && <p className="opacity-85">{notice.suggestion}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {notice.kind === "audio-redirect" && notice.pendingAudio && (
              <button
                type="button"
                onClick={() => addAudioFromResult(notice.pendingAudio!)}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--canvas)] whitespace-nowrap"
              >
                <Music className="h-3.5 w-3.5" /> Send to Audio Track
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (notice.pendingAudio?.url) URL.revokeObjectURL(notice.pendingAudio.url);
                setNotice(null);
              }}
              aria-label="Dismiss notice"
              className="p-1 opacity-75 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 1: Separate Routed Dropzones (Video / Audio / Image Overlay) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Video Dropzone */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragOverZone("video");
          }}
          onDragLeave={() => setDragOverZone(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOverZone(null);
            void handleImportVideos(e.dataTransfer.files);
          }}
          className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-3.5 transition ${
            dragOverZone === "video"
              ? "border-[var(--ink)] bg-[var(--surface-subtle)]"
              : "border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)]"
          }`}
        >
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--ink)] text-[var(--canvas)]">
            <Film className="h-4 w-4" />
          </span>
          <div className="min-w-0 text-xs">
            <p className="font-semibold text-[var(--ink)]">Video Track Dropzone</p>
            <p className="text-[11px] text-[var(--ink-muted)] truncate">MP4 (H.264), WebM, MOV · Verified frames</p>
          </div>
          <input
            type="file"
            accept="video/*,.mp4,.webm,.mov,.m4v,.mkv,.avi"
            multiple
            className="sr-only"
            onChange={(e) => {
              void handleImportVideos(e.target.files);
              e.target.value = "";
            }}
          />
        </label>

        {/* Audio Dropzone */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragOverZone("audio");
          }}
          onDragLeave={() => setDragOverZone(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOverZone(null);
            void handleImportAudio(e.dataTransfer.files);
          }}
          className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-3.5 transition ${
            dragOverZone === "audio"
              ? "border-[var(--ink)] bg-[var(--surface-subtle)]"
              : "border-[var(--border-hairline)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
          }`}
        >
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink)]">
            <Music className="h-4 w-4" />
          </span>
          <div className="min-w-0 text-xs">
            <p className="font-semibold text-[var(--ink)]">Audio Track Dropzone</p>
            <p className="text-[11px] text-[var(--ink-muted)] truncate">MP3, M4A, WAV, OGG · Music & voiceover</p>
          </div>
          <input
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,.weba"
            multiple
            className="sr-only"
            onChange={(e) => {
              void handleImportAudio(e.target.files);
              e.target.value = "";
            }}
          />
        </label>

        {/* Image / Overlay Dropzone */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragOverZone("image");
          }}
          onDragLeave={() => setDragOverZone(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOverZone(null);
            void handleImportImages(e.dataTransfer.files);
          }}
          className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-3.5 transition ${
            dragOverZone === "image"
              ? "border-[var(--ink)] bg-[var(--surface-subtle)]"
              : "border-[var(--border-hairline)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
          }`}
        >
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink)]">
            <ImagePlus className="h-4 w-4" />
          </span>
          <div className="min-w-0 text-xs">
            <p className="font-semibold text-[var(--ink)]">Image / Overlay Dropzone</p>
            <p className="text-[11px] text-[var(--ink-muted)] truncate">PNG, JPG, WEBP · Logos & stickers</p>
          </div>
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => {
              void handleImportImages(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {probingLabel && (
        <p className="text-xs font-medium text-[var(--ink-secondary)]">{probingLabel}</p>
      )}

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Preview & Timeline */}
        <div className="xl:col-span-8 space-y-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Aspect ratio"
                  value={project.aspect}
                  onChange={(e) => commit((prev) => ({ ...prev, aspect: e.target.value as AspectRatioKey }))}
                  className="min-h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)]"
                >
                  {(Object.keys(ASPECT_LABELS) as AspectRatioKey[]).map((key) => (
                    <option key={key} value={key}>
                      {ASPECT_LABELS[key].label}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {project.videos.length > 0 && selected?.track === "video"
                    ? (() => {
                        const v = project.videos.find((x) => x.id === selected.id);
                        return v ? `Source ${v.width}×${v.height}px` : "";
                      })()
                    : "Video tracks strictly verified"}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={handleUndo} disabled={undoStack.length === 0} aria-label="Undo" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] disabled:opacity-40 hover:border-[var(--border-strong)]">
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={handleRedo} disabled={redoStack.length === 0} aria-label="Redo" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] disabled:opacity-40 hover:border-[var(--border-strong)]">
                  <Redo2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center rounded-xl bg-zinc-950 p-3 min-h-[260px] max-h-[440px]">
              <canvas
                ref={previewCanvasRef}
                className="max-h-[400px] max-w-full rounded-lg border border-zinc-800 object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => (totalDuration > 0 ? !p : false))}
                  disabled={totalDuration <= 0}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3.5 text-xs font-semibold text-[var(--canvas)] disabled:opacity-40"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{playing ? "Pause" : "Play"}</span>
                </button>
                <span className="font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
                  {fmtTime(playhead)} / {fmtTime(totalDuration)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" onClick={handleSplitAtPlayhead} disabled={project.videos.length === 0} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium disabled:opacity-40 hover:border-[var(--border-strong)]">
                  <Scissors className="h-3.5 w-3.5" /> Split
                </button>
                <button type="button" onClick={handleDuplicateSelected} disabled={!selected} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium disabled:opacity-40 hover:border-[var(--border-strong)]">
                  <Copy className="h-3.5 w-3.5" /> Duplicate
                </button>
                <button type="button" onClick={handleDeleteSelected} disabled={!selected} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-red-500/30 px-2.5 text-xs font-medium text-red-600 dark:text-red-400 disabled:opacity-40">
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          </div>

          {/* Multi-Track Timeline */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[var(--ink)]">Multi-Track Timeline</h3>
              <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                {project.videos.length} video · {project.overlays.length} overlay · {project.audios.length} audio
              </span>
            </div>

            <div className="space-y-1">
              <input
                type="range"
                aria-label="Timeline playhead"
                min={0}
                max={timelineTotal}
                step={0.05}
                value={Math.min(playhead, timelineTotal)}
                onChange={(e) => {
                  setPlaying(false);
                  setPlayhead(Number(e.target.value));
                }}
                className="w-full accent-[var(--ink)]"
              />
              <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                <span>0:00.0</span>
                <span>{fmtTime(timelineTotal / 2)}</span>
                <span>{fmtTime(timelineTotal)}</span>
              </div>
            </div>

            {/* Track 1: Video */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-[var(--ink-muted)]">
                <span className="flex items-center gap-1.5"><Film className="h-3.5 w-3.5" /> Video Track (Drag clips to reorder)</span>
              </div>
              {videoSegments.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border-hairline)] px-3 py-4 text-center text-xs text-[var(--ink-muted)]">
                  No verified video clips yet. Drop MP4/WebM/MOV files into the <strong>Video Track Dropzone</strong> above.
                </div>
              ) : (
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {videoSegments.map(({ clip, duration }, idx) => {
                    const isSel = selected?.track === "video" && selected.id === clip.id;
                    return (
                      <div
                        key={clip.id}
                        draggable
                        onDragStart={() => setDragClipId(clip.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropVideoClip(clip.id)}
                        onClick={() => setSelected({ track: "video", id: clip.id })}
                        style={{ minWidth: `${Math.max(120, Math.round((duration / timelineTotal) * 480))}px` }}
                        className={`cursor-pointer rounded-lg border px-2.5 py-2 text-left transition ${
                          isSel
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[11px] font-semibold">{clip.name}</span>
                          <span className="font-mono text-[10px] opacity-80 tabular-nums shrink-0">{duration.toFixed(1)}s</span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[10px] opacity-75 tabular-nums">
                          <span>{clip.width}×{clip.height} · {clip.speed}x</span>
                          <span className="flex items-center gap-0.5">
                            <button type="button" aria-label="Move clip left" disabled={idx === 0} onClick={(e) => { e.stopPropagation(); moveVideoClip(clip.id, -1); }} className="p-0.5 disabled:opacity-30">
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            <button type="button" aria-label="Move clip right" disabled={idx === videoSegments.length - 1} onClick={(e) => { e.stopPropagation(); moveVideoClip(clip.id, 1); }} className="p-0.5 disabled:opacity-30">
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Track 2: Text, Stickers & Image Overlays */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                  <Type className="h-3.5 w-3.5" /> Text, Stickers & Image Overlays
                </span>
                <div className="flex items-center gap-1.5">
                  <input type="text" value={newCaptionText} onChange={(e) => setNewCaptionText(e.target.value)} placeholder="Caption text" className="h-7 w-36 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px]" />
                  <button type="button" onClick={() => addTextOverlay("caption")} className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-strong)] px-2 text-[11px] font-medium hover:bg-[var(--surface-subtle)]">
                    <Plus className="h-3 w-3" /> Caption
                  </button>
                </div>
              </div>
              {project.overlays.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {project.overlays.map((ov) => {
                    const isSel = selected?.track === "overlay" && selected.id === ov.id;
                    return (
                      <button
                        key={ov.id}
                        type="button"
                        onClick={() => setSelected({ track: "overlay", id: ov.id })}
                        className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium tabular-nums ${
                          isSel
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)]"
                        }`}
                      >
                        {ov.kind === "image" ? "Image" : ov.kind === "sticker" ? "Sticker" : "Text"}: {ov.text.slice(0, 16)} ({fmtTime(ov.start)})
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--ink-muted)] mr-1">
                  <Smile className="h-3 w-3" /> Stickers:
                </span>
                {STICKER_PRESETS.map((label) => (
                  <button key={label} type="button" onClick={() => addTextOverlay("sticker", label)} className="rounded border border-[var(--border-hairline)] px-2 py-0.5 text-[10px] font-bold hover:border-[var(--border-strong)]">
                    +{label}
                  </button>
                ))}
              </div>
            </div>

            {/* Track 3: Audio */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                <Music className="h-3.5 w-3.5" /> Audio Track
              </div>
              {project.audios.length === 0 ? (
                <p className="text-[11px] text-[var(--ink-muted)]">No background audio added (optional).</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {project.audios.map((a) => {
                    const isSel = selected?.track === "audio" && selected.id === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setSelected({ track: "audio", id: a.id })}
                        className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium tabular-nums ${
                          isSel
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)]"
                        }`}
                      >
                        {a.name.slice(0, 22)} · {clipDuration(a).toFixed(1)}s
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Inspector & Export */}
        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[var(--ink)]">
                {selectedVideo
                  ? "Selected Video Clip"
                  : selectedOverlay
                  ? selectedOverlay.kind === "image"
                    ? "Selected Image Overlay"
                    : "Selected Caption / Sticker"
                  : selectedAudio
                  ? "Selected Audio Track"
                  : "Clip Inspector"}
              </h3>
              <button
                type="button"
                onClick={() => setShowMore((m) => !m)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>More options</span>
                {showMore ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            </div>

            {!selected && (
              <p className="text-xs text-[var(--ink-muted)]">
                Select any clip, overlay, or audio track on the timeline to trim, adjust speed, or edit transitions.
              </p>
            )}

            {selectedVideo && (
              <div className="space-y-3 text-xs">
                <p className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {selectedVideo.width} × {selectedVideo.height} px · {selectedVideo.sourceDuration.toFixed(1)}s source
                </p>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[var(--ink-secondary)]">Trim Start</span>
                    <span className="font-mono tabular-nums">{selectedVideo.trimStart.toFixed(1)}s</span>
                  </div>
                  <input type="range" min={0} max={Math.max(0.1, selectedVideo.trimEnd - 0.2)} step={0.1} value={selectedVideo.trimStart} onChange={(e) => updateSelectedVideo({ trimStart: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[var(--ink-secondary)]">Trim End</span>
                    <span className="font-mono tabular-nums">{selectedVideo.trimEnd.toFixed(1)}s</span>
                  </div>
                  <input type="range" min={Math.min(selectedVideo.sourceDuration, selectedVideo.trimStart + 0.2)} max={selectedVideo.sourceDuration} step={0.1} value={selectedVideo.trimEnd} onChange={(e) => updateSelectedVideo({ trimEnd: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                </div>
                <div>
                  <span className="block mb-1 text-[var(--ink-secondary)]">Speed</span>
                  <div className="grid grid-cols-3 gap-1">
                    {SPEED_OPTIONS.map((sp) => (
                      <button key={sp} type="button" onClick={() => updateSelectedVideo({ speed: sp })} className={`min-h-8 rounded-md border text-[11px] font-medium tabular-nums ${selectedVideo.speed === sp ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"}`}>
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="block mb-1 text-[var(--ink-secondary)]">Transition In</span>
                  <div className="grid grid-cols-4 gap-1">
                    {TRANSITIONS.map((tr) => (
                      <button key={tr.id} type="button" onClick={() => updateSelectedVideo({ transition: tr.id })} className={`min-h-8 rounded-md border text-[11px] font-medium ${selectedVideo.transition === tr.id ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"}`}>
                        {tr.label}
                      </button>
                    ))}
                  </div>
                </div>
                {showMore && (
                  <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3">
                    <label className="block">
                      <span className="block mb-1 text-[var(--ink-secondary)]">Color Filter</span>
                      <select value={selectedVideo.filter} onChange={(e) => updateSelectedVideo({ filter: e.target.value as FilterKind })} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs">
                        {FILTERS.map((f) => (
                          <option key={f.id} value={f.id}>{f.label}</option>
                        ))}
                      </select>
                    </label>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-[var(--ink-secondary)]">Clip Preview Volume</span>
                        <span className="font-mono tabular-nums">{Math.round(selectedVideo.volume * 100)}%</span>
                      </div>
                      <input type="range" min={0} max={1} step={0.05} value={selectedVideo.volume} onChange={(e) => updateSelectedVideo({ volume: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedOverlay && (
              <div className="space-y-3 text-xs">
                {selectedOverlay.kind !== "image" ? (
                  <label className="block">
                    <span className="block mb-1 text-[var(--ink-secondary)]">Text</span>
                    <input type="text" value={selectedOverlay.text} onChange={(e) => updateSelectedOverlay({ text: e.target.value })} className="w-full min-h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs" />
                  </label>
                ) : (
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-[var(--ink-secondary)]">Overlay Size</span>
                      <span className="font-mono tabular-nums">{Math.round(selectedOverlay.widthRatio * 100)}%</span>
                    </div>
                    <input type="range" min={0.1} max={0.9} step={0.02} value={selectedOverlay.widthRatio} onChange={(e) => updateSelectedOverlay({ widthRatio: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span className="block mb-1 text-[var(--ink-secondary)]">Start (s)</span>
                    <input type="number" min={0} step={0.1} value={selectedOverlay.start} onChange={(e) => updateSelectedOverlay({ start: Math.max(0, Number(e.target.value)) })} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono text-xs" />
                  </label>
                  <label>
                    <span className="block mb-1 text-[var(--ink-secondary)]">Duration (s)</span>
                    <input type="number" min={0.2} step={0.1} value={selectedOverlay.duration} onChange={(e) => updateSelectedOverlay({ duration: Math.max(0.2, Number(e.target.value)) })} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono text-xs" />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span className="block mb-1 text-[var(--ink-secondary)]">X Position</span>
                    <input type="range" min={0.1} max={0.9} step={0.02} value={selectedOverlay.x} onChange={(e) => updateSelectedOverlay({ x: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                  </label>
                  <label>
                    <span className="block mb-1 text-[var(--ink-secondary)]">Y Position</span>
                    <input type="range" min={0.1} max={0.92} step={0.02} value={selectedOverlay.y} onChange={(e) => updateSelectedOverlay({ y: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                  </label>
                </div>
                {showMore && selectedOverlay.kind !== "image" && (
                  <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-3">
                    <label>
                      <span className="block mb-1 text-[var(--ink-secondary)]">Text Color</span>
                      <input type="color" value={selectedOverlay.color} onChange={(e) => updateSelectedOverlay({ color: e.target.value })} className="h-8 w-full rounded border border-[var(--border-hairline)]" />
                    </label>
                    <label>
                      <span className="block mb-1 text-[var(--ink-secondary)]">Font Size</span>
                      <input type="number" min={14} max={72} value={selectedOverlay.fontSize} onChange={(e) => updateSelectedOverlay({ fontSize: Number(e.target.value) })} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono text-xs" />
                    </label>
                  </div>
                )}
              </div>
            )}

            {selectedAudio && (
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[var(--ink-secondary)]">Timeline Offset</span>
                    <span className="font-mono tabular-nums">{selectedAudio.start.toFixed(1)}s</span>
                  </div>
                  <input type="range" min={0} max={Math.max(5, totalDuration)} step={0.2} value={selectedAudio.start} onChange={(e) => updateSelectedAudio({ start: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[var(--ink-secondary)]">Volume</span>
                    <span className="font-mono tabular-nums">{Math.round(selectedAudio.volume * 100)}%</span>
                  </div>
                  <input type="range" min={0} max={1} step={0.05} value={selectedAudio.volume} onChange={(e) => updateSelectedAudio({ volume: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Export */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="text-xs font-semibold text-[var(--ink)]">Export Video (100% On-Device)</h3>
            <p className="text-[11px] text-[var(--ink-muted)]">{caps.summary}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "auto", label: `Auto (${caps.recommended})` },
                  { id: "480p", label: "480p Safe" },
                  { id: "720p", label: "720p HD" },
                  { id: "1080p", label: "1080p Full HD" },
                ] as Array<{ id: ExportProfileKey; label: string }>
              ).map((p) => (
                <button key={p.id} type="button" onClick={() => setExportProfile(p.id)} className={`min-h-9 rounded-lg border px-2 text-xs font-medium tabular-nums ${exportProfile === p.id ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"}`}>
                  {p.label}
                </button>
              ))}
            </div>
            {showMore && (
              <div className="flex items-center justify-between gap-2 text-xs pt-1">
                <span className="text-[var(--ink-secondary)]">Frame rate</span>
                <div className="flex gap-1">
                  {[24, 30].map((fps) => (
                    <button key={fps} type="button" onClick={() => setExportFps(fps as 24 | 30)} className={`min-h-7 rounded border px-2.5 text-[11px] tabular-nums ${exportFps === fps ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)]"}`}>
                      {fps} fps
                    </button>
                  ))}
                </div>
              </div>
            )}
            {isAboveRecommended && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-800 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{effectiveProfile} is above your device&apos;s recommended {caps.recommended} profile and may run slowly.</span>
              </div>
            )}
            {exporting ? (
              <div className="space-y-2">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                  <div className="h-full bg-[var(--ink)] transition-all" style={{ width: `${exportProgress}%` }} />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--ink-secondary)] tabular-nums">
                  <span>{exportStatus}</span>
                  <span>{exportProgress}%</span>
                </div>
                <button type="button" onClick={cancelExport} className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-red-500/40 text-xs font-semibold text-red-600 dark:text-red-400">
                  <Square className="h-3.5 w-3.5" /> Cancel Export
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => void handleExport()} disabled={project.videos.length === 0} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)] disabled:opacity-40 hover:opacity-90">
                <Download className="h-4 w-4" />
                <span>Export {effectiveProfile} {caps.preferredExt.toUpperCase()}</span>
              </button>
            )}
            {exportedUrl && !exporting && (
              <div className="space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
                <p className="font-medium text-emerald-800 dark:text-emerald-300 tabular-nums">
                  Ready: {exportedName} ({(exportedSize / 1024 / 1024).toFixed(2)} MB)
                </p>
                <video src={exportedUrl} controls className="max-h-40 w-full rounded bg-black" />
                <a href={exportedUrl} download={exportedName} className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800">
                  <Upload className="h-3.5 w-3.5 rotate-180" /> Download Video
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
