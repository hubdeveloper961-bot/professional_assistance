"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Mic, Square } from "lucide-react";
import { CapCutVideoEditor } from "@/components/CapCutVideoEditor";
import { MediaStudio } from "@/components/MediaStudio";
import { MediaToolsWorkbench } from "@/src/components/media/MediaToolsWorkbench";
import type { Locale } from "@/lib/i18n";

export type MediaTab = "workbench" | "timeline" | "studio" | "subtitle-tools" | "audio-tools" | "frame-tools";

function srtToVtt(srt: string) {
  return "WEBVTT\n\n" + srt.replace(/\r/g, "").replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
}

function vttToSrt(vtt: string) {
  return vtt
    .replace(/\r/g, "")
    .replace(/^WEBVTT.*\n+/i, "")
    .replace(/(\d{2}:\d{2}:\d{2})\.(\d{3})/g, "$1,$2");
}

export function MediaEnhancedStudio({
  locale = "en",
  initialTab,
  onNotify = () => {},
}: {
  locale?: Locale;
  initialTab?: MediaTab;
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}) {
  const [tab, setTab] = useState<MediaTab>(initialTab ?? "workbench");
  const [subInput, setSubInput] = useState("1\n00:00:01,000 --> 00:00:04,000\nWelcome to NagaFile!\n");
  const [subOutput, setSubOutput] = useState("");

  // Voice Recorder
  const [recording, setRecording] = useState(false);
  const [recUrl, setRecUrl] = useState("");
  const [recError, setRecError] = useState("");
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Frame extractor
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [frameUrl, setFrameUrl] = useState("");

  useEffect(() => {
    if (initialTab) {
      const raf = window.requestAnimationFrame(() => setTab(initialTab));
      return () => window.cancelAnimationFrame(raf);
    }
    const h = window.location.hash.replace(/^#/, "");
    if (["workbench", "timeline", "studio", "subtitle-tools", "audio-tools", "frame-tools"].includes(h)) {
      const raf = window.requestAnimationFrame(() => setTab(h as MediaTab));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [initialTab]);

  const toggleRecording = async () => {
    setRecError("");
    if (recording) {
      mediaRecRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        setRecUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((tr) => tr.stop());
      };
      mr.start();
      mediaRecRef.current = mr;
      setRecording(true);
    } catch {
      setRecError("Microphone access denied or unavailable in this browser.");
    }
  };

  const captureFrame = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")?.drawImage(v, 0, 0);
    setFrameUrl(canvas.toDataURL("image/png"));
  };

  const tabs: Array<{ id: MediaTab; label: string }> = [
    { id: "workbench", label: "All 36 Editing Tools" },
    { id: "timeline", label: "Timeline Video Editor" },
    { id: "studio", label: "Quick Trim & Convert" },
    { id: "subtitle-tools", label: "SRT ↔ VTT Subtitles" },
    { id: "audio-tools", label: "Voice Recorder" },
    { id: "frame-tools", label: "Frame Extractor" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-hairline)] pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-9 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
              tab === item.id
                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "workbench" && <MediaToolsWorkbench onNotify={onNotify} />}

      {tab === "timeline" && <CapCutVideoEditor onNotify={onNotify} />}

      {tab === "studio" && <MediaStudio locale={locale} onNotify={onNotify} />}

      {tab === "subtitle-tools" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setSubOutput(srtToVtt(subInput))} className="min-h-9 rounded-lg bg-[var(--ink)] px-3.5 text-xs font-semibold text-[var(--canvas)]">SRT → VTT</button>
            <button type="button" onClick={() => setSubOutput(vttToSrt(subInput))} className="min-h-9 rounded-lg border border-[var(--border-strong)] px-3.5 text-xs font-semibold">VTT → SRT</button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <textarea dir="ltr" value={subInput} onChange={(e) => setSubInput(e.target.value)} rows={10} className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 font-mono text-xs" />
            <textarea dir="ltr" readOnly value={subOutput} rows={10} className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 font-mono text-xs" />
          </div>
        </div>
      )}

      {tab === "audio-tools" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 space-y-4">
          <p className="text-xs text-[var(--ink-secondary)]">Record voice directly in your browser using MediaRecorder. Nothing leaves your device.</p>
          <button
            type="button"
            onClick={() => void toggleRecording()}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]"
          >
            {recording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            {recording ? "Stop Recording" : "Start Recording"}
          </button>
          {recError && <p className="text-xs text-red-600">{recError}</p>}
          {recUrl && (
            <div className="space-y-2">
              <audio controls src={recUrl} className="w-full max-w-md" />
              <a href={recUrl} download="nagafile-voice.webm" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-medium">
                <Download className="h-3.5 w-3.5" /> Download Audio
              </a>
            </div>
          )}
        </div>
      )}

      {tab === "frame-tools" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 space-y-4">
          <input type="file" accept="video/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setVideoUrl(URL.createObjectURL(f)); }} className="text-xs" />
          {videoUrl && (
            <div className="space-y-3">
              <video ref={videoRef} src={videoUrl} controls className="max-h-72 w-full rounded-lg bg-black" />
              <button type="button" onClick={captureFrame} className="min-h-10 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]">
                Capture Current Frame (PNG)
              </button>
            </div>
          )}
          {frameUrl && (
            <div className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={frameUrl} alt="Captured video frame" className="max-h-60 rounded-lg border border-[var(--border-hairline)]" />
              <a href={frameUrl} download="nagafile-frame.png" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-medium">
                <Download className="h-3.5 w-3.5" /> Download Frame PNG
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
