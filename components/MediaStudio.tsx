"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Download, Film, Music, Upload } from "lucide-react";
import {
  isLikelyLowRamMobile,
  processAudioFile,
  processVideoFile,
} from "@/lib/mediaStudio";
import type { Locale } from "@/lib/i18n";
import { formatBytes, sanitizeFileName, stripExtension, triggerDownload } from "@/lib/utils";
import { ProgressRing } from "./ProgressRing";

interface MediaStudioProps {
  locale: Locale;
  onNotify: (msg: string, kind?: "success" | "error" | "info") => void;
}

const MEDIA_COPY: Record<
  Locale,
  {
    tabVideo: string;
    tabAudio: string;
    lowRamWarn: string;
    uploadVideo: string;
    uploadAudio: string;
    trimStart: string;
    trimEnd: string;
    trimHint: string;
    resolution: string;
    origRes: string;
    bitrate: string;
    brightness: string;
    contrast: string;
    saturation: string;
    replaceAudio: string;
    muteVideo: string;
    normalize: string;
    exportVideo: string;
    exportAudio: string;
    working: string;
    doneVideo: (size: string) => string;
    doneAudio: (size: string) => string;
    noteRealtime: string;
  }
> = {
  sw: {
    tabVideo: "Video",
    tabAudio: "Sauti (Audio)",
    lowRamWarn: "Simu au kifaa chenye RAM ndogo: tumia klipu fupi au 640p ili kuepuka kukwama.",
    uploadVideo: "Pakia video (MP4 / WEBM / MOV)",
    uploadAudio: "Pakia sauti (MP3 / WAV / M4A / OGG)",
    trimStart: "Anza (sekunde)",
    trimEnd: "Mwisho (sekunde)",
    trimHint: "Weka 0 kwa mwisho ili kubaki na urefu wote.",
    resolution: "Ukubwa wa video",
    origRes: "Asili",
    bitrate: "Ubora (Mbps)",
    brightness: "Mwangaza",
    contrast: "Tofauti (Contrast)",
    saturation: "Rangi",
    replaceAudio: "Badilisha sauti kwenye video (hiari)",
    muteVideo: "Zima sauti ya asili ya video",
    normalize: "Sawazisha sauti (Normalize)",
    exportVideo: "Geuza na pakua video",
    exportAudio: "Geuza na pakua sauti (.WAV)",
    working: "Inachakata…",
    doneVideo: (size) => `Video imehamishwa (${size}).`,
    doneAudio: (size) => `Sauti imehamishwa (${size}).`,
    noteRealtime: "Video inachakatwa ndani ya kivinjari kwa usalama wako.",
  },
  en: {
    tabVideo: "Video",
    tabAudio: "Audio",
    lowRamWarn: "Mobile / low-RAM device detected: stick to shorter clips or 640p for smooth export.",
    uploadVideo: "Upload video (MP4 / WEBM / MOV)",
    uploadAudio: "Upload audio (MP3 / WAV / M4A / OGG)",
    trimStart: "Trim start (sec)",
    trimEnd: "Trim end (sec)",
    trimHint: "Leave end at 0 to keep the full duration.",
    resolution: "Resolution cap",
    origRes: "Original",
    bitrate: "Bitrate (Mbps)",
    brightness: "Brightness",
    contrast: "Contrast",
    saturation: "Saturation",
    replaceAudio: "Replace/merge audio track (optional)",
    muteVideo: "Mute original video audio",
    normalize: "Normalize loudness",
    exportVideo: "Export & download video",
    exportAudio: "Export & download audio (.WAV)",
    working: "Processing…",
    doneVideo: (size) => `Video exported (${size}).`,
    doneAudio: (size) => `Audio exported (${size}).`,
    noteRealtime: "Processed locally inside your browser — zero server uploads.",
  },
  fr: {
    tabVideo: "Vidéo",
    tabAudio: "Audio",
    lowRamWarn: "Appareil mobile / RAM limitée : préférez des clips courts ou 640p.",
    uploadVideo: "Importer une vidéo (MP4 / WEBM / MOV)",
    uploadAudio: "Importer un audio (MP3 / WAV / M4A / OGG)",
    trimStart: "Début (sec)",
    trimEnd: "Fin (sec)",
    trimHint: "Laissez la fin à 0 pour garder toute la durée.",
    resolution: "Résolution max",
    origRes: "Originale",
    bitrate: "Débit (Mbps)",
    brightness: "Luminosité",
    contrast: "Contraste",
    saturation: "Saturation",
    replaceAudio: "Remplacer / ajouter une piste audio (optionnel)",
    muteVideo: "Couper le son original",
    normalize: "Normaliser le volume",
    exportVideo: "Exporter et télécharger la vidéo",
    exportAudio: "Exporter et télécharger l'audio (.WAV)",
    working: "Traitement…",
    doneVideo: (size) => `Vidéo exportée (${size}).`,
    doneAudio: (size) => `Audio exporté (${size}).`,
    noteRealtime: "Traitement 100% local dans votre navigateur.",
  },
};

export function MediaStudio({ locale, onNotify }: MediaStudioProps) {
  const c = MEDIA_COPY[locale];
  const [tab, setTab] = useState<"video" | "audio">("video");
  const [lowRam, setLowRam] = useState(false);

  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioTrackRef = useRef<HTMLInputElement | null>(null);
  const audioOnlyRef = useRef<HTMLInputElement | null>(null);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [replaceAudioFile, setReplaceAudioFile] = useState<File | null>(null);
  const [muteOriginal, setMuteOriginal] = useState(false);
  const [vTrimStart, setVTrimStart] = useState(0);
  const [vTrimEnd, setVTrimEnd] = useState(0);
  const [maxWidth, setMaxWidth] = useState(1280);
  const [bitrateMbps, setBitrateMbps] = useState(2.2);
  const [brightness, setBrightness] = useState(1);
  const [contrast, setContrast] = useState(1);
  const [saturation, setSaturation] = useState(1);

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [aTrimStart, setATrimStart] = useState(0);
  const [aTrimEnd, setATrimEnd] = useState(0);
  const [normalize, setNormalize] = useState(true);
  const [bitrateKbps, setBitrateKbps] = useState<128 | 192 | 256>(192);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setLowRam(isLikelyLowRamMobile()));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const handleVideoPick = (f: File) => {
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(f);
    setVideoPreviewUrl(URL.createObjectURL(f));
    setVTrimStart(0);
    setVTrimEnd(0);
  };

  const handleAudioPick = (f: File) => {
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioFile(f);
    setAudioPreviewUrl(URL.createObjectURL(f));
    setATrimStart(0);
    setATrimEnd(0);
  };

  const runVideoExport = async () => {
    if (!videoFile || busy) return;
    setBusy(true);
    setProgress(2);
    try {
      const { blob, ext } = await processVideoFile(
        videoFile,
        {
          trimStartSec: vTrimStart,
          trimEndSec: vTrimEnd,
          maxWidth,
          videoBitrateMbps: bitrateMbps,
          brightness,
          contrast,
          saturation,
          replaceAudioFile,
          muteOriginal,
        },
        (pct) => setProgress(pct)
      );
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `${sanitizeFileName(stripExtension(videoFile.name))}-nagafile.${ext}`);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      onNotify(c.doneVideo(formatBytes(blob.size)), "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Video export failed.", "error");
    } finally {
      setBusy(false);
      setProgress(0);
    }
  };

  const runAudioExport = async () => {
    if (!audioFile || busy) return;
    setBusy(true);
    setProgress(35);
    try {
      const { blob, ext } = await processAudioFile(audioFile, {
        trimStartSec: aTrimStart,
        trimEndSec: aTrimEnd,
        normalize,
        bitrateKbps,
      });
      setProgress(100);
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `${sanitizeFileName(stripExtension(audioFile.name))}-nagafile.${ext}`);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      onNotify(c.doneAudio(formatBytes(blob.size)), "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Audio export failed.", "error");
    } finally {
      setBusy(false);
      setProgress(0);
    }
  };

  const tabBtn = (active: boolean) =>
    `inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  return (
    <div className="space-y-5">
      {lowRam && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-4 py-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{c.lowRamWarn}</p>
        </div>
      )}

      <div className="inline-flex w-full max-w-xs items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
        <button type="button" onClick={() => setTab("video")} className={tabBtn(tab === "video")}>
          <Film className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{c.tabVideo}</span>
        </button>
        <button type="button" onClick={() => setTab("audio")} className={tabBtn(tab === "audio")}>
          <Music className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{c.tabAudio}</span>
        </button>
      </div>

      {tab === "video" ? (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="surface-luxury rounded-2xl p-5 lg:col-span-7">
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*,.mp4,.webm,.mov"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleVideoPick(f);
                e.target.value = "";
              }}
            />
            {videoPreviewUrl ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[var(--ink)]">{videoFile?.name}</span>
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{c.uploadVideo}</span>
                  </button>
                </div>
                <video
                  src={videoPreviewUrl}
                  controls
                  playsInline
                  className="max-h-[360px] w-full rounded-xl bg-black"
                  style={{
                    filter: `brightness(${brightness}) contrast(${contrast}) saturate(${saturation})`,
                  }}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="flex min-h-[240px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 px-6 py-10 text-center hover:border-[var(--ink)]"
              >
                <Film className="mb-3 h-6 w-6 text-[var(--ink-secondary)]" aria-hidden="true" />
                <span className="text-sm font-medium text-[var(--ink)]">{c.uploadVideo}</span>
                <span className="mt-1.5 text-xs text-[var(--ink-muted)]">{c.noteRealtime}</span>
              </button>
            )}
          </div>

          <aside className="surface-luxury space-y-4 rounded-2xl p-5 lg:col-span-5 lg:sticky lg:top-24">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {c.trimStart}
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={vTrimStart}
                  onChange={(e) => setVTrimStart(Math.max(0, Number(e.target.value) || 0))}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {c.trimEnd}
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={vTrimEnd}
                  onChange={(e) => setVTrimEnd(Math.max(0, Number(e.target.value) || 0))}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                />
              </div>
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">{c.trimHint}</p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {c.resolution}
                </label>
                <select
                  value={maxWidth}
                  onChange={(e) => setMaxWidth(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
                >
                  <option value={0}>{c.origRes}</option>
                  <option value={1280}>720p (1280w)</option>
                  <option value={854}>480p (854w)</option>
                  <option value={640}>360p (640w)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {c.bitrate}
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={8}
                  step={0.2}
                  value={bitrateMbps}
                  onChange={(e) => setBitrateMbps(Math.max(0.5, Math.min(8, Number(e.target.value) || 2)))}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-3">
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.brightness}</span>
                  <span className="font-mono text-[var(--ink-muted)]">{Math.round(brightness * 100)}%</span>
                </div>
                <input type="range" min={0.6} max={1.5} step={0.05} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="range-luxury" />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.contrast}</span>
                  <span className="font-mono text-[var(--ink-muted)]">{Math.round(contrast * 100)}%</span>
                </div>
                <input type="range" min={0.6} max={1.5} step={0.05} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="range-luxury" />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.saturation}</span>
                  <span className="font-mono text-[var(--ink-muted)]">{Math.round(saturation * 100)}%</span>
                </div>
                <input type="range" min={0} max={2} step={0.05} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="range-luxury" />
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3 text-xs">
              <input
                ref={audioTrackRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.ogg"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setReplaceAudioFile(f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => audioTrackRef.current?.click()}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--border-strong)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <Music className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="truncate">{replaceAudioFile ? replaceAudioFile.name : c.replaceAudio}</span>
              </button>
              <label className="flex cursor-pointer items-center gap-2 text-[var(--ink-secondary)]">
                <input
                  type="checkbox"
                  checked={muteOriginal}
                  onChange={(e) => setMuteOriginal(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                />
                <span>{c.muteVideo}</span>
              </label>
            </div>

            <button
              type="button"
              disabled={!videoFile || busy}
              onClick={runVideoExport}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 text-sm font-medium text-[var(--canvas)] hover:opacity-92 disabled:opacity-35"
            >
              {busy ? (
                <>
                  <ProgressRing percent={progress} size={18} strokeWidth={2} />
                  <span>{c.working} {progress}%</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{c.exportVideo}</span>
                </>
              )}
            </button>
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="surface-luxury rounded-2xl p-5 lg:col-span-7">
            <input
              ref={audioOnlyRef}
              type="file"
              accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleAudioPick(f);
                e.target.value = "";
              }}
            />
            {audioPreviewUrl ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[var(--ink)]">{audioFile?.name}</span>
                  <button
                    type="button"
                    onClick={() => audioOnlyRef.current?.click()}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{c.uploadAudio}</span>
                  </button>
                </div>
                <audio src={audioPreviewUrl} controls className="w-full" />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => audioOnlyRef.current?.click()}
                className="flex min-h-[200px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 px-6 py-10 text-center hover:border-[var(--ink)]"
              >
                <Music className="mb-3 h-6 w-6 text-[var(--ink-secondary)]" aria-hidden="true" />
                <span className="text-sm font-medium text-[var(--ink)]">{c.uploadAudio}</span>
              </button>
            )}
          </div>

          <aside className="surface-luxury space-y-4 rounded-2xl p-5 lg:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {c.trimStart}
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={aTrimStart}
                  onChange={(e) => setATrimStart(Math.max(0, Number(e.target.value) || 0))}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {c.trimEnd}
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={aTrimEnd}
                  onChange={(e) => setATrimEnd(Math.max(0, Number(e.target.value) || 0))}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                Bitrate (kbps)
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                {([128, 192, 256] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBitrateKbps(b)}
                    className={tabBtn(bitrateKbps === b)}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={normalize}
                onChange={(e) => setNormalize(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
              />
              <span>{c.normalize}</span>
            </label>

            <button
              type="button"
              disabled={!audioFile || busy}
              onClick={runAudioExport}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 text-sm font-medium text-[var(--canvas)] hover:opacity-92 disabled:opacity-35"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{c.exportAudio}</span>
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
