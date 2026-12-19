"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Download,
  Film,
  Music,
  Play,
  ShieldCheck,
  Upload,
} from "lucide-react";
import {
  SAFE_VOICE_PRESETS,
  isLikelyLowRamMobile,
  processAudioFile,
  processVideoFile,
  type SafeVoicePresetId,
} from "@/lib/mediaStudio";
import type { Locale } from "@/lib/i18n";
import { formatBytes, sanitizeFileName, stripExtension, triggerDownload } from "@/lib/utils";
import { ProgressRing } from "./ProgressRing";
import type { ScanGatePhase } from "./HolographicScanGate";

interface MediaStudioProps {
  locale: Locale;
  onNotify: (msg: string, kind?: "success" | "error" | "info") => void;
  onRunScan?: (phase: ScanGatePhase, action: () => void, label?: string) => void;
}

const PRESET_ORDER: SafeVoicePresetId[] = [
  "natural",
  "chipmunk",
  "announcer",
  "robot",
  "helium",
  "podcast",
  "reverb",
];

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
    fadeIn: string;
    fadeOut: string;
    resolution: string;
    origRes: string;
    bitrate: string;
    brightness: string;
    contrast: string;
    saturation: string;
    replaceAudio: string;
    muteVideo: string;
    normalize: string;
    noiseSection: string;
    noiseReduction: string;
    silenceGate: string;
    clarity: string;
    warmth: string;
    highPass: string;
    humNotch: string;
    humOff: string;
    voiceSection: string;
    ethicsNote: string;
    pitch: string;
    formant: string;
    robotMix: string;
    reverbMix: string;
    presetLabels: Record<SafeVoicePresetId, string>;
    previewProcessed: string;
    previewLabelOriginal: string;
    previewLabelProcessed: string;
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
    tabAudio: "Sauti & Voice Studio",
    lowRamWarn: "Simu au kifaa chenye RAM ndogo: tumia klipu fupi au 640p ili kuepuka kukwama.",
    uploadVideo: "Pakia video (MP4 / WEBM / MOV)",
    uploadAudio: "Pakia sauti (MP3 / WAV / M4A / OGG)",
    trimStart: "Anza (sekunde)",
    trimEnd: "Mwisho (sekunde)",
    trimHint: "Weka 0 kwa mwisho ili kubaki na urefu wote.",
    fadeIn: "Fade In (s)",
    fadeOut: "Fade Out (s)",
    resolution: "Ukubwa wa video",
    origRes: "Asili",
    bitrate: "Ubora (Mbps)",
    brightness: "Mwangaza",
    contrast: "Tofauti (Contrast)",
    saturation: "Rangi",
    replaceAudio: "Badilisha sauti kwenye video (hiari)",
    muteVideo: "Zima sauti ya asili ya video",
    normalize: "Sawazisha sauti (Normalize)",
    noiseSection: "Ondoa Kelele & Studio Polish",
    noiseReduction: "Ondoa kelele / hiss",
    silenceGate: "Funga ukimya (Gate)",
    clarity: "Uwazi wa sauti (EQ)",
    warmth: "Joto la sauti (Warmth)",
    highPass: "Kata kelele za chini (90Hz)",
    humNotch: "Kata hum ya umeme",
    humOff: "Hapana",
    voiceSection: "Sauti Bunifu Salama (Stylized)",
    ethicsNote:
      "Presets za ubunifu na burudani pekee — haziigi sauti za watu halisi au viongozi.",
    pitch: "Pitch (semitones)",
    formant: "Formant / timbre",
    robotMix: "Robot mod",
    reverbMix: "Studio reverb",
    presetLabels: {
      natural: "Safi / Asili",
      chipmunk: "Chipmunk",
      announcer: "Mtangazaji Mzito",
      robot: "Roboti",
      helium: "Helium / Arcade",
      podcast: "Podcast Joto",
      reverb: "Studio Reverb",
    },
    previewProcessed: "Sikiliza hakikisho",
    previewLabelOriginal: "Asili",
    previewLabelProcessed: "Iliyoboreshwa",
    exportVideo: "Geuza na pakua video",
    exportAudio: "Hamisha na pakua (.WAV)",
    working: "Inachakata…",
    doneVideo: (size) => `Video imehamishwa (${size}).`,
    doneAudio: (size) => `Sauti imehamishwa (${size}).`,
    noteRealtime: "Inachakatwa ndani ya kivinjari kwa usalama wako.",
  },
  en: {
    tabVideo: "Video",
    tabAudio: "Safe Voice & Audio",
    lowRamWarn: "Mobile / low-RAM device detected: stick to shorter clips or 640p for smooth export.",
    uploadVideo: "Upload video (MP4 / WEBM / MOV)",
    uploadAudio: "Upload audio (MP3 / WAV / M4A / OGG)",
    trimStart: "Trim start (sec)",
    trimEnd: "Trim end (sec)",
    trimHint: "Leave end at 0 to keep the full duration.",
    fadeIn: "Fade in (sec)",
    fadeOut: "Fade out (sec)",
    resolution: "Resolution cap",
    origRes: "Original",
    bitrate: "Bitrate (Mbps)",
    brightness: "Brightness",
    contrast: "Contrast",
    saturation: "Saturation",
    replaceAudio: "Replace/merge audio track (optional)",
    muteVideo: "Mute original video audio",
    normalize: "Normalize loudness (-1 dBFS)",
    noiseSection: "Noise Reduction & Studio Polish",
    noiseReduction: "Hiss / noise reduction",
    silenceGate: "Silence gate",
    clarity: "Vocal clarity EQ",
    warmth: "Warmth / body",
    highPass: "High-pass rumble filter (90Hz)",
    humNotch: "Mains hum notch",
    humOff: "Off",
    voiceSection: "Safe Creative Voice Characters",
    ethicsNote:
      "Stylized & fun DSP presets only — celebrity, leader, or real-person voice cloning is strictly excluded.",
    pitch: "Pitch shift",
    formant: "Formant / timbre",
    robotMix: "Robot modulation",
    reverbMix: "Studio reverb",
    presetLabels: {
      natural: "Clean Studio",
      chipmunk: "Funny / Chipmunk",
      announcer: "Deep Announcer",
      robot: "Robot",
      helium: "Helium / Arcade",
      podcast: "Warm Podcast",
      reverb: "Studio Reverb",
    },
    previewProcessed: "Render preview",
    previewLabelOriginal: "Original audio",
    previewLabelProcessed: "Processed audio",
    exportVideo: "Export & download video",
    exportAudio: "Export & download (.WAV)",
    working: "Processing…",
    doneVideo: (size) => `Video exported (${size}).`,
    doneAudio: (size) => `Audio exported (${size}).`,
    noteRealtime: "Processed locally inside your browser — zero server uploads.",
  },
  fr: {
    tabVideo: "Vidéo",
    tabAudio: "Voix & Audio",
    lowRamWarn: "Appareil mobile / RAM limitée : préférez des clips courts ou 640p.",
    uploadVideo: "Importer une vidéo (MP4 / WEBM / MOV)",
    uploadAudio: "Importer un audio (MP3 / WAV / M4A / OGG)",
    trimStart: "Début (sec)",
    trimEnd: "Fin (sec)",
    trimHint: "Laissez la fin à 0 pour garder toute la durée.",
    fadeIn: "Fondu entrée (s)",
    fadeOut: "Fondu sortie (s)",
    resolution: "Résolution max",
    origRes: "Originale",
    bitrate: "Débit (Mbps)",
    brightness: "Luminosité",
    contrast: "Contraste",
    saturation: "Saturation",
    replaceAudio: "Remplacer / ajouter une piste audio (optionnel)",
    muteVideo: "Couper le son original",
    normalize: "Normaliser le volume",
    noiseSection: "Réduction du bruit & Polish",
    noiseReduction: "Réduction souffle / bruit",
    silenceGate: "Porte de silence (Gate)",
    clarity: "Clarté vocale (EQ)",
    warmth: "Chaleur",
    highPass: "Filtre passe-haut (90Hz)",
    humNotch: "Coupe-ronflette secteur",
    humOff: "Désactivé",
    voiceSection: "Voix Créatives & Sûres",
    ethicsNote:
      "Effets stylisés et ludiques uniquement — aucun clonage de célébrités ou de personnes réelles.",
    pitch: "Hauteur (pitch)",
    formant: "Formant / timbre",
    robotMix: "Modulation robot",
    reverbMix: "Réverb studio",
    presetLabels: {
      natural: "Studio Propre",
      chipmunk: "Chipmunk",
      announcer: "Annonceur Grave",
      robot: "Robot",
      helium: "Hélium / Arcade",
      podcast: "Podcast Chaud",
      reverb: "Réverb Studio",
    },
    previewProcessed: "Écouter l'aperçu",
    previewLabelOriginal: "Audio original",
    previewLabelProcessed: "Audio traité",
    exportVideo: "Exporter et télécharger la vidéo",
    exportAudio: "Exporter et télécharger (.WAV)",
    working: "Traitement…",
    doneVideo: (size) => `Vidéo exportée (${size}).`,
    doneAudio: (size) => `Audio exporté (${size}).`,
    noteRealtime: "Traitement 100% local dans votre navigateur.",
  },
};

export function MediaStudio({ locale, onNotify, onRunScan }: MediaStudioProps) {
  const c = MEDIA_COPY[locale];
  const [tab, setTab] = useState<"video" | "audio">("audio");
  const [lowRam, setLowRam] = useState(false);

  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioTrackRef = useRef<HTMLInputElement | null>(null);
  const audioOnlyRef = useRef<HTMLInputElement | null>(null);

  // Video state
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

  // Safe Creative Voice & Audio Studio state
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [processedPreviewUrl, setProcessedPreviewUrl] = useState<string | null>(null);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);
  const [aTrimStart, setATrimStart] = useState(0);
  const [aTrimEnd, setATrimEnd] = useState(0);
  const [fadeInSec, setFadeInSec] = useState(0);
  const [fadeOutSec, setFadeOutSec] = useState(0);
  const [normalize, setNormalize] = useState(true);
  const [highPassHum, setHighPassHum] = useState(true);
  const [notchFreq, setNotchFreq] = useState<0 | 50 | 60>(0);
  const [noiseReduction, setNoiseReduction] = useState(24);
  const [silenceGate, setSilenceGate] = useState(12);
  const [clarity, setClarity] = useState(28);
  const [warmth, setWarmth] = useState(12);
  const [voicePreset, setVoicePreset] = useState<SafeVoicePresetId>("natural");
  const [pitchSemitones, setPitchSemitones] = useState(0);
  const [formantShift, setFormantShift] = useState(0);
  const [robotMix, setRobotMix] = useState(0);
  const [reverbMix, setReverbMix] = useState(0);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setLowRam(isLikelyLowRamMobile()));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      if (processedPreviewUrl) URL.revokeObjectURL(processedPreviewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleVideoPick = (f: File) => {
    const apply = () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      setVideoFile(f);
      setVideoPreviewUrl(URL.createObjectURL(f));
      setVTrimStart(0);
      setVTrimEnd(0);
    };
    if (onRunScan) onRunScan("video", apply, f.name);
    else apply();
  };

  const handleAudioPick = (f: File) => {
    const apply = () => {
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      if (processedPreviewUrl) URL.revokeObjectURL(processedPreviewUrl);
      setAudioFile(f);
      setAudioPreviewUrl(URL.createObjectURL(f));
      setProcessedPreviewUrl(null);
      setWaveformPeaks([]);
      setATrimStart(0);
      setATrimEnd(0);
    };
    if (onRunScan) onRunScan("audio", apply, f.name);
    else apply();
  };

  const selectVoicePreset = (id: SafeVoicePresetId) => {
    const spec = SAFE_VOICE_PRESETS[id];
    setVoicePreset(id);
    setPitchSemitones(spec.pitchSemitones);
    setFormantShift(spec.formantShift);
    setRobotMix(spec.robotMix);
    setReverbMix(spec.reverbMix);
    setClarity(spec.clarity);
    setWarmth(spec.warmth);
    setNormalize(spec.normalize);
  };

  const buildAudioOpts = () => ({
    trimStartSec: aTrimStart,
    trimEndSec: aTrimEnd,
    fadeInSec,
    fadeOutSec,
    normalize,
    bitrateKbps: 192 as const,
    highPassHum,
    notchFreq,
    noiseReduction,
    silenceGate,
    clarity,
    warmth,
    voicePreset,
    pitchSemitones,
    formantShift,
    robotMix,
    reverbMix,
  });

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
      const fileName = `${sanitizeFileName(stripExtension(videoFile.name))}-nagafile.${ext}`;
      const exec = () => {
        const url = URL.createObjectURL(blob);
        triggerDownload(url, fileName);
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        onNotify(c.doneVideo(formatBytes(blob.size)), "success");
      };
      if (onRunScan) onRunScan("video", exec, fileName);
      else exec();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Video export failed.", "error");
    } finally {
      setBusy(false);
      setProgress(0);
    }
  };

  const runAudioRender = async (downloadAfter: boolean) => {
    if (!audioFile || busy) return;
    setBusy(true);
    setProgress(40);
    try {
      const { blob, ext, peaks } = await processAudioFile(audioFile, buildAudioOpts());
      setProgress(100);
      const url = URL.createObjectURL(blob);
      if (processedPreviewUrl) URL.revokeObjectURL(processedPreviewUrl);
      setProcessedPreviewUrl(url);
      setWaveformPeaks(peaks);

      if (downloadAfter) {
        const fileName = `${sanitizeFileName(stripExtension(audioFile.name))}-${voicePreset}.${ext}`;
        const exec = () => {
          triggerDownload(url, fileName);
          onNotify(c.doneAudio(formatBytes(blob.size)), "success");
        };
        if (onRunScan) onRunScan("audio", exec, fileName);
        else exec();
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Audio processing failed.", "error");
    } finally {
      setBusy(false);
      setProgress(0);
    }
  };

  const tabBtn = (active: boolean) =>
    `inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  const chipBtn = (active: boolean) =>
    `inline-flex h-8 items-center justify-center rounded-lg border px-2 text-xs font-medium whitespace-nowrap transition-colors ${
      active
        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
        : "border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
    }`;

  return (
    <div className="space-y-5">
      {lowRam && tab === "video" && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-4 py-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{c.lowRamWarn}</p>
        </div>
      )}

      <div className="inline-flex w-full max-w-sm items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
        <button type="button" onClick={() => setTab("audio")} className={tabBtn(tab === "audio")}>
          <Music className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{c.tabAudio}</span>
        </button>
        <button type="button" onClick={() => setTab("video")} className={tabBtn(tab === "video")}>
          <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{c.tabVideo}</span>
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

          <aside className="surface-luxury space-y-4 rounded-2xl p-5 lg:col-span-5 lg:sticky lg:top-20">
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
                  onChange={(e) =>
                    setBitrateMbps(Math.max(0.5, Math.min(8, Number(e.target.value) || 2)))
                  }
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-3">
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.brightness}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {Math.round(brightness * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.5}
                  step={0.05}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="range-luxury"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.contrast}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {Math.round(contrast * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.5}
                  step={0.05}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="range-luxury"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.saturation}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {Math.round(saturation * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={saturation}
                  onChange={(e) => setSaturation(Number(e.target.value))}
                  className="range-luxury"
                />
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
                  if (f) {
                    if (onRunScan) onRunScan("audio", () => setReplaceAudioFile(f), f.name);
                    else setReplaceAudioFile(f);
                  }
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => audioTrackRef.current?.click()}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--border-strong)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <Music className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="truncate">
                  {replaceAudioFile ? replaceAudioFile.name : c.replaceAudio}
                </span>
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
                  <span>
                    {c.working} {progress}%
                  </span>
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
          {/* Left: Audio Input, Waveform Preview & Safe Character Presets */}
          <div className="space-y-5 lg:col-span-7">
            <div className="surface-luxury space-y-4 rounded-2xl p-5">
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
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-[var(--ink)]">{audioFile?.name}</span>
                    <button
                      type="button"
                      onClick={() => audioOnlyRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{c.uploadAudio}</span>
                    </button>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                      {c.previewLabelOriginal}
                    </p>
                    <audio src={audioPreviewUrl} controls className="w-full" />
                  </div>

                  {waveformPeaks.length > 0 && (
                    <div
                      aria-hidden="true"
                      className="flex h-16 items-center gap-[3px] rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3"
                    >
                      {waveformPeaks.map((amp, i) => (
                        <div
                          key={i}
                          className="flex-1 rounded-full bg-[var(--ink)]/75 transition-all"
                          style={{ height: `${Math.max(10, Math.round(amp * 88))}%` }}
                        />
                      ))}
                    </div>
                  )}

                  {processedPreviewUrl && (
                    <div className="border-t border-[var(--border-hairline)] pt-3">
                      <p className="mb-1.5 text-[11px] font-medium text-[var(--ink)]">
                        {c.previewLabelProcessed} · {c.presetLabels[voicePreset]}
                      </p>
                      <audio src={processedPreviewUrl} controls className="w-full" />
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => audioOnlyRef.current?.click()}
                  className="flex min-h-[200px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 px-6 py-10 text-center hover:border-[var(--ink)]"
                >
                  <Music className="mb-3 h-6 w-6 text-[var(--ink-secondary)]" aria-hidden="true" />
                  <span className="text-sm font-medium text-[var(--ink)]">{c.uploadAudio}</span>
                  <span className="mt-1.5 text-xs text-[var(--ink-muted)]">{c.noteRealtime}</span>
                </button>
              )}
            </div>

            {/* Safe Creative Voice Characters */}
            <div className="surface-luxury space-y-3 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[var(--ink)]">{c.voiceSection}</p>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Ethical DSP only</span>
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                {c.ethicsNote}
              </p>

              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4">
                {PRESET_ORDER.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectVoicePreset(id)}
                    className={chipBtn(voicePreset === id)}
                  >
                    <span className="truncate">{c.presetLabels[id]}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-[var(--ink-secondary)]">{c.pitch}</span>
                    <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                      {pitchSemitones > 0 ? "+" : ""}
                      {pitchSemitones.toFixed(1)} st
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={pitchSemitones}
                    onChange={(e) => setPitchSemitones(Number(e.target.value))}
                    className="range-luxury"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-[var(--ink-secondary)]">{c.formant}</span>
                    <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                      {formantShift > 0 ? "+" : ""}
                      {formantShift}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    step={2}
                    value={formantShift}
                    onChange={(e) => setFormantShift(Number(e.target.value))}
                    className="range-luxury"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-[var(--ink-secondary)]">{c.robotMix}</span>
                    <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                      {robotMix}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={2}
                    value={robotMix}
                    onChange={(e) => setRobotMix(Number(e.target.value))}
                    className="range-luxury"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-[var(--ink-secondary)]">{c.reverbMix}</span>
                    <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                      {reverbMix}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    step={2}
                    value={reverbMix}
                    onChange={(e) => setReverbMix(Number(e.target.value))}
                    className="range-luxury"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Noise Reduction, Studio Polish, Trim/Fade & Export */}
          <aside className="surface-luxury space-y-5 rounded-2xl p-5 lg:col-span-5 lg:sticky lg:top-20">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[var(--ink)]">{c.noiseSection}</p>

              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.noiseReduction}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {noiseReduction}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={2}
                  value={noiseReduction}
                  onChange={(e) => setNoiseReduction(Number(e.target.value))}
                  className="range-luxury"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.silenceGate}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {silenceGate}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={2}
                  value={silenceGate}
                  onChange={(e) => setSilenceGate(Number(e.target.value))}
                  className="range-luxury"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-[var(--ink-secondary)]">{c.clarity}</span>
                    <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                      {clarity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={2}
                    value={clarity}
                    onChange={(e) => setClarity(Number(e.target.value))}
                    className="range-luxury"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-[var(--ink-secondary)]">{c.warmth}</span>
                    <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                      {warmth}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={2}
                    value={warmth}
                    onChange={(e) => setWarmth(Number(e.target.value))}
                    className="range-luxury"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ink-secondary)]">
                  <input
                    type="checkbox"
                    checked={highPassHum}
                    onChange={(e) => setHighPassHum(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                  />
                  <span>{c.highPass}</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ink-secondary)]">
                  <input
                    type="checkbox"
                    checked={normalize}
                    onChange={(e) => setNormalize(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                  />
                  <span>{c.normalize}</span>
                </label>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {c.humNotch}
                </label>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                  {([0, 50, 60] as const).map((hz) => (
                    <button
                      key={hz}
                      type="button"
                      onClick={() => setNotchFreq(hz)}
                      className={tabBtn(notchFreq === hz)}
                    >
                      {hz === 0 ? c.humOff : `${hz} Hz`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Trim & Fades */}
            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-[var(--ink-secondary)]">{c.fadeIn}</span>
                    <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                      {fadeInSec.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={0.2}
                    value={fadeInSec}
                    onChange={(e) => setFadeInSec(Number(e.target.value))}
                    className="range-luxury"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-[var(--ink-secondary)]">{c.fadeOut}</span>
                    <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                      {fadeOutSec.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={0.2}
                    value={fadeOutSec}
                    onChange={(e) => setFadeOutSec(Number(e.target.value))}
                    className="range-luxury"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                disabled={!audioFile || busy}
                onClick={() => runAudioRender(false)}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] disabled:opacity-35"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{c.previewProcessed}</span>
              </button>

              <button
                type="button"
                disabled={!audioFile || busy}
                onClick={() => runAudioRender(true)}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 text-sm font-medium text-[var(--canvas)] hover:opacity-92 disabled:opacity-35"
              >
                {busy ? (
                  <>
                    <ProgressRing percent={progress || 65} size={18} strokeWidth={2} />
                    <span>{c.working}</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>{c.exportAudio}</span>
                  </>
                )}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
