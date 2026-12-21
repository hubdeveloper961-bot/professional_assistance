"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkPlus,
  Camera,
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  User,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  DOCUMENT_TEMPLATES,
  getTemplatesByCategory,
  type DocumentCategory,
  type DocumentTemplate,
} from "@/data/documentsTemplates";
import { LetterBuilder } from "@/components/LetterBuilder";
import { triggerDownload } from "@/lib/utils";

interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  details: string;
}

interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  period: string;
}

interface PhotoConfig {
  dataUrl: string | null;
  show: boolean;
  shape: "circle" | "rounded" | "square";
  zoom: number;
  offsetX: number;
  offsetY: number;
  bgTint: string;
  borderRing: boolean;
}

const ACCENT_SWATCHES = [
  "#0f172a",
  "#0f766e",
  "#0369a1",
  "#312e81",
  "#047857",
  "#9f1239",
  "#3f3f46",
];

const PHOTO_BG_SWATCHES = [
  "#f1f5f9",
  "#ffffff",
  "#dbeafe",
  "#d1fae5",
  "#fef3c7",
  "#e2e8f0",
];

async function rasterizeCroppedPhoto(photo: PhotoConfig, size = 320): Promise<string | null> {
  const dataUrl = photo.dataUrl;
  if (!dataUrl) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const ctx = c.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }

      // Frame clipping
      ctx.save();
      ctx.beginPath();
      if (photo.shape === "circle") {
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      } else if (photo.shape === "rounded") {
        const r = size * 0.14;
        ctx.roundRect(0, 0, size, size, r);
      } else {
        ctx.rect(0, 0, size, size);
      }
      ctx.closePath();
      ctx.clip();

      ctx.fillStyle = photo.bgTint || "#f1f5f9";
      ctx.fillRect(0, 0, size, size);

      const baseScale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
      const drawW = img.naturalWidth * baseScale * photo.zoom;
      const drawH = img.naturalHeight * baseScale * photo.zoom;
      const dx = (size - drawW) / 2 + (photo.offsetX / 100) * (size * 0.45);
      const dy = (size - drawH) / 2 + (photo.offsetY / 100) * (size * 0.45);
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();

      if (photo.borderRing) {
        ctx.save();
        ctx.strokeStyle = "rgba(15,23,42,0.22)";
        ctx.lineWidth = Math.max(3, size * 0.02);
        ctx.beginPath();
        if (photo.shape === "circle") {
          ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
        } else if (photo.shape === "rounded") {
          ctx.roundRect(2, 2, size - 4, size - 4, size * 0.14);
        } else {
          ctx.rect(2, 2, size - 4, size - 4);
        }
        ctx.stroke();
        ctx.restore();
      }

      resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function getPhotoShapeClass(shape: PhotoConfig["shape"]): string {
  if (shape === "circle") return "rounded-full";
  if (shape === "rounded") return "rounded-2xl";
  return "rounded-none";
}

export function CareerDocsBuilder({
  initialCategory,
  onNotify = () => {},
}: {
  initialCategory?: DocumentCategory;
  onNotify?: (text: string, kind?: "info" | "success" | "error") => void;
}) {
  const [category, setCategory] = useState<DocumentCategory>(initialCategory ?? "cv");
  const [selectedId, setSelectedId] = useState<string>(() => {
    const startCat = initialCategory ?? "cv";
    const first = getTemplatesByCategory(startCat)[0];
    return first?.id ?? "cv-modern-corporate";
  });
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [docSearch, setDocSearch] = useState("");
  const [docTag, setDocTag] = useState("all");
  const [savedDocPresets, setSavedDocPresets] = useState<
    Array<{ id: string; name: string; category: DocumentCategory; templateId: string; accent: string; fontStyle: "sans" | "serif"; headline: string; summary: string }>
  >([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("nagafile-career-custom-presets-v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const raf = window.requestAnimationFrame(() => setSavedDocPresets(parsed));
          return () => window.cancelAnimationFrame(raf);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!initialCategory) return;
    const raf = window.requestAnimationFrame(() => {
      setCategory(initialCategory);
      const first = getTemplatesByCategory(initialCategory)[0];
      if (first) setSelectedId(first.id);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [initialCategory]);

  const template: DocumentTemplate = useMemo(
    () => DOCUMENT_TEMPLATES.find((t) => t.id === selectedId) ?? DOCUMENT_TEMPLATES[0],
    [selectedId]
  );

  const [accent, setAccent] = useState(template.accent);
  const [fontStyle, setFontStyle] = useState<"sans" | "serif">(template.defaultFont);
  const [paperSize, setPaperSize] = useState<"a4" | "letter">("a4");

  const [photo, setPhoto] = useState<PhotoConfig>({
    dataUrl: null,
    show: template.defaultShowPhoto,
    shape: "circle",
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    bgTint: "#f1f5f9",
    borderRing: true,
  });

  // Personal & header info
  const [fullName, setFullName] = useState("Amina Juma Hassan");
  const [headline, setHeadline] = useState(template.starterHeadline || "Operations & Project Manager");
  const [email, setEmail] = useState("amina.juma@example.com");
  const [phone, setPhone] = useState("+255 700 123 456");
  const [location, setLocation] = useState("Dar es Salaam, Tanzania");
  const [website, setWebsite] = useState("linkedin.com/in/aminajuma");
  const [summary, setSummary] = useState(
    template.starterSummary ||
      "Results-focused professional with experience leading teams, organizing documents, and delivering reliable outcomes."
  );

  // CV / Resume sections
  const [experience, setExperience] = useState<ExperienceItem[]>([
    {
      id: "exp-1",
      role: "Project Coordinator",
      company: "Harbor Print & Media Ltd.",
      period: "2023 – Present",
      details:
        "Managed 40+ client print orders per week, reduced turnaround time by 28%, and introduced standardized QA checklists.",
    },
    {
      id: "exp-2",
      role: "Administrative Assistant",
      company: "Coastal Civic Office",
      period: "2020 – 2023",
      details:
        "Maintained digital archives, drafted official correspondence, and coordinated community workshop logistics.",
    },
  ]);

  const [education, setEducation] = useState<EducationItem[]>([
    {
      id: "edu-1",
      degree: "B.A. Business Administration",
      institution: "University of Dar es Salaam",
      period: "2016 – 2019",
    },
  ]);

  const [skills, setSkills] = useState(
    "Project Coordination, Microsoft Excel & Word, Print Production, Client Communication, Budgeting, Reporting"
  );
  const [languages, setLanguages] = useState("English (Fluent), Kiswahili (Native)");
  const [references, setReferences] = useState("Available upon request.");

  // Letter fields (kept for fallback template typing; editing delegated to LetterBuilder)
  const [letterDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [recipientName] = useState("Hiring Manager");
  const [recipientOrg] = useState("Company / Institution Name");
  const [recipientAddress] = useState("P.O. Box 0000, Dar es Salaam");
  const [subject, setSubject] = useState(
    template.starterSubject || "Application for the Position of Project Coordinator"
  );
  const [letterBody, setLetterBody] = useState(
    template.starterBody ||
      "I am writing to express my strong interest in the advertised position. Please find my details and attached CV for your review."
  );
  const [closing, setClosing] = useState(template.starterClosing || "Yours sincerely,");

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const categoryTemplates = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return getTemplatesByCategory(category).filter((t) => {
      if (docTag !== "all" && !(t.tags ?? []).includes(docTag) && !t.name.toLowerCase().includes(docTag)) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        (t.tags ?? []).some((tg) => tg.includes(q))
      );
    });
  }, [category, docSearch, docTag]);

  const selectTemplate = (next: DocumentTemplate) => {
    setSelectedId(next.id);
    setAccent(next.accent);
    setFontStyle(next.defaultFont);
    setPhoto((prev) => ({ ...prev, show: next.defaultShowPhoto }));
    if (next.starterHeadline) setHeadline(next.starterHeadline);
    if (next.starterSummary) setSummary(next.starterSummary);
    if (next.starterSubject) setSubject(next.starterSubject);
    if (next.starterBody) setLetterBody(next.starterBody);
    if (next.starterClosing) setClosing(next.starterClosing);
  };

  const saveCurrentDocPreset = () => {
    const entry = {
      id: `dp-${Date.now()}`,
      name: `${fullName || "Custom"} · ${template.name}`,
      category,
      templateId: template.id,
      accent,
      fontStyle,
      headline,
      summary,
    };
    const next = [entry, ...savedDocPresets].slice(0, 16);
    setSavedDocPresets(next);
    try {
      window.localStorage.setItem("nagafile-career-custom-presets-v1", JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    onNotify(`Saved preset "${entry.name}".`, "success");
  };

  const deleteSavedDocPreset = (id: string) => {
    const next = savedDocPresets.filter((p) => p.id !== id);
    setSavedDocPresets(next);
    try {
      window.localStorage.setItem("nagafile-career-custom-presets-v1", JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleCategoryChange = (cat: DocumentCategory) => {
    setCategory(cat);
    const first = getTemplatesByCategory(cat)[0];
    if (first) selectTemplate(first);
  };

  const handlePhotoUpload = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please choose an image file (JPG, PNG, or WEBP) for your profile photo.");
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhoto((prev) => ({ ...prev, dataUrl: reader.result as string, show: true, zoom: 1, offsetX: 0, offsetY: 0 }));
      }
    };
    reader.onerror = () => setErrorMsg("Could not read the selected image file.");
    reader.readAsDataURL(file);
  };

  const exportPdf = async () => {
    setExporting(true);
    setErrorMsg(null);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "pt",
        format: paperSize,
        compress: true,
      });

      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 42;
      const contentW = pageW - margin * 2;
      const fontName = fontStyle === "serif" ? "times" : "helvetica";

      const hexToRgb = (hex: string): [number, number, number] => {
        const clean = hex.replace("#", "").padEnd(6, "0");
        return [
          parseInt(clean.slice(0, 2), 16) || 15,
          parseInt(clean.slice(2, 4), 16) || 23,
          parseInt(clean.slice(4, 6), 16) || 42,
        ];
      };
      const [ar, ag, ab] = hexToRgb(accent);
      const photoPng = photo.show && photo.dataUrl ? await rasterizeCroppedPhoto(photo, 320) : null;

      if (template.category === "letter") {
        // Header strip
        doc.setFillColor(ar, ag, ab);
        doc.rect(0, 0, pageW, 12, "F");

        let y = 56;
        doc.setFont(fontName, "bold");
        doc.setFontSize(18);
        doc.setTextColor(ar, ag, ab);
        doc.text(fullName || "Your Name", margin, y);

        doc.setFont(fontName, "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(82, 82, 91);
        y += 16;
        doc.text([email, phone, location].filter(Boolean).join("  ·  "), margin, y);

        if (photoPng) {
          doc.addImage(photoPng, "PNG", pageW - margin - 52, 34, 52, 52);
        }

        y += 22;
        doc.setDrawColor(212, 212, 216);
        doc.line(margin, y, pageW - margin, y);
        y += 24;

        doc.setFontSize(10);
        doc.setTextColor(39, 39, 42);
        doc.text(letterDate, margin, y);
        y += 22;

        doc.setFont(fontName, "bold");
        doc.text(recipientName || "Recipient", margin, y);
        y += 14;
        doc.setFont(fontName, "normal");
        if (recipientOrg) {
          doc.text(recipientOrg, margin, y);
          y += 14;
        }
        if (recipientAddress) {
          doc.text(recipientAddress, margin, y);
          y += 22;
        }

        doc.setFont(fontName, "bold");
        doc.setFontSize(11);
        doc.setTextColor(ar, ag, ab);
        const subjLines = doc.splitTextToSize(`Subject: ${subject}`, contentW);
        doc.text(subjLines, margin, y);
        y += subjLines.length * 15 + 14;

        doc.setFont(fontName, "normal");
        doc.setFontSize(10.5);
        doc.setTextColor(24, 24, 27);
        doc.text(`Dear ${recipientName || "Sir/Madam"},`, margin, y);
        y += 20;

        const paragraphs = letterBody.split(/\n{2,}/);
        for (const p of paragraphs) {
          const lines = doc.splitTextToSize(p.trim(), contentW);
          for (const ln of lines) {
            if (y > pageH - 90) {
              doc.addPage();
              y = margin;
            }
            doc.text(ln, margin, y);
            y += 15.5;
          }
          y += 10;
        }

        y += 12;
        if (y > pageH - 80) {
          doc.addPage();
          y = margin;
        }
        doc.text(closing, margin, y);
        y += 28;
        doc.setFont(fontName, "bold");
        doc.text(fullName || "Your Name", margin, y);
        if (headline) {
          y += 13;
          doc.setFont(fontName, "normal");
          doc.setFontSize(9.5);
          doc.setTextColor(82, 82, 91);
          doc.text(headline, margin, y);
        }
      } else {
        // CV / Resume Export
        const isSidebarLeft = template.layout === "sidebar-left";
        const isExecBand = template.layout === "executive-band";
        let mainX = margin;
        let mainW = contentW;
        let y = margin;

        if (isSidebarLeft) {
          const sbW = 165;
          doc.setFillColor(ar, ag, ab);
          doc.rect(0, 0, sbW, pageH, "F");

          let sy = 44;
          if (photoPng) {
            doc.addImage(photoPng, "PNG", (sbW - 76) / 2, sy, 76, 76);
            sy += 92;
          }
          doc.setTextColor(255, 255, 255);
          doc.setFont(fontName, "bold");
          doc.setFontSize(10);
          doc.text("CONTACT", 20, sy);
          sy += 14;
          doc.setFont(fontName, "normal");
          doc.setFontSize(8.5);
          for (const c of [email, phone, location, website].filter(Boolean)) {
            const lines = doc.splitTextToSize(c, sbW - 40);
            doc.text(lines, 20, sy);
            sy += lines.length * 12 + 4;
          }

          sy += 12;
          doc.setFont(fontName, "bold");
          doc.setFontSize(10);
          doc.text("SKILLS", 20, sy);
          sy += 14;
          doc.setFont(fontName, "normal");
          doc.setFontSize(8.5);
          skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .forEach((sk) => {
              const lines = doc.splitTextToSize(`• ${sk}`, sbW - 40);
              doc.text(lines, 20, sy);
              sy += lines.length * 12 + 2;
            });

          sy += 12;
          doc.setFont(fontName, "bold");
          doc.setFontSize(10);
          doc.text("LANGUAGES", 20, sy);
          sy += 14;
          doc.setFont(fontName, "normal");
          doc.setFontSize(8.5);
          const langLines = doc.splitTextToSize(languages, sbW - 40);
          doc.text(langLines, 20, sy);

          mainX = sbW + 28;
          mainW = pageW - mainX - margin;
          y = 48;
          doc.setTextColor(ar, ag, ab);
          doc.setFont(fontName, "bold");
          doc.setFontSize(20);
          doc.text(fullName || "Your Name", mainX, y);
          y += 18;
          doc.setTextColor(82, 82, 91);
          doc.setFont(fontName, "normal");
          doc.setFontSize(11);
          doc.text(headline, mainX, y);
          y += 22;
        } else {
          if (isExecBand) {
            doc.setFillColor(ar, ag, ab);
            doc.rect(0, 0, pageW, 118, "F");
            doc.setTextColor(255, 255, 255);
            y = 50;
          } else {
            doc.setTextColor(ar, ag, ab);
            y = 52;
          }

          if (photoPng) {
            doc.addImage(photoPng, "PNG", pageW - margin - 66, 26, 66, 66);
          }

          const headW = photoPng ? contentW - 82 : contentW;
          doc.setFont(fontName, "bold");
          doc.setFontSize(22);
          doc.text(doc.splitTextToSize(fullName || "Your Name", headW), margin, y);
          y += 19;
          doc.setFont(fontName, "normal");
          doc.setFontSize(11);
          if (!isExecBand) doc.setTextColor(82, 82, 91);
          doc.text(headline, margin, y);
          y += 15;
          doc.setFontSize(9);
          doc.text(
            [email, phone, location, website].filter(Boolean).join("  ·  "),
            margin,
            y
          );
          y = isExecBand ? 144 : y + 18;

          if (!isExecBand) {
            doc.setDrawColor(ar, ag, ab);
            doc.setLineWidth(1.2);
            doc.line(margin, y, pageW - margin, y);
            y += 20;
          }
        }

        const drawHeading = (label: string) => {
          if (y > pageH - 80) {
            doc.addPage();
            y = margin;
          }
          doc.setFont(fontName, "bold");
          doc.setFontSize(10.5);
          doc.setTextColor(ar, ag, ab);
          doc.text(label.toUpperCase(), mainX, y);
          y += 5;
          doc.setDrawColor(212, 212, 216);
          doc.setLineWidth(0.7);
          doc.line(mainX, y, mainX + mainW, y);
          y += 14;
        };

        if (summary.trim()) {
          drawHeading("Profile Summary");
          doc.setFont(fontName, "normal");
          doc.setFontSize(9.8);
          doc.setTextColor(39, 39, 42);
          const sLines = doc.splitTextToSize(summary.trim(), mainW);
          doc.text(sLines, mainX, y);
          y += sLines.length * 13.5 + 14;
        }

        if (experience.length > 0) {
          drawHeading("Experience");
          for (const exp of experience) {
            if (y > pageH - 80) {
              doc.addPage();
              y = margin;
            }
            doc.setFont(fontName, "bold");
            doc.setFontSize(10.2);
            doc.setTextColor(15, 23, 42);
            doc.text(exp.role || "Role", mainX, y);
            doc.setFont(fontName, "normal");
            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139);
            doc.text(exp.period, mainX + mainW, y, { align: "right" });
            y += 13;
            doc.setFont(fontName, "italic");
            doc.setFontSize(9.5);
            doc.setTextColor(63, 63, 70);
            doc.text(exp.company, mainX, y);
            y += 13;
            doc.setFont(fontName, "normal");
            doc.setFontSize(9.4);
            doc.setTextColor(39, 39, 42);
            const dLines = doc.splitTextToSize(exp.details, mainW);
            doc.text(dLines, mainX, y);
            y += dLines.length * 13 + 10;
          }
        }

        if (education.length > 0) {
          drawHeading("Education");
          for (const edu of education) {
            if (y > pageH - 60) {
              doc.addPage();
              y = margin;
            }
            doc.setFont(fontName, "bold");
            doc.setFontSize(10);
            doc.setTextColor(15, 23, 42);
            doc.text(edu.degree, mainX, y);
            doc.setFont(fontName, "normal");
            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139);
            doc.text(edu.period, mainX + mainW, y, { align: "right" });
            y += 13;
            doc.setFontSize(9.4);
            doc.setTextColor(63, 63, 70);
            doc.text(edu.institution, mainX, y);
            y += 16;
          }
        }

        if (!isSidebarLeft) {
          drawHeading("Skills & Languages");
          doc.setFont(fontName, "normal");
          doc.setFontSize(9.4);
          doc.setTextColor(39, 39, 42);
          const skLines = doc.splitTextToSize(`Skills: ${skills}`, mainW);
          doc.text(skLines, mainX, y);
          y += skLines.length * 13 + 4;
          const lgLines = doc.splitTextToSize(`Languages: ${languages}`, mainW);
          doc.text(lgLines, mainX, y);
          y += lgLines.length * 13 + 12;
        }

        if (references.trim()) {
          drawHeading("References");
          doc.setFont(fontName, "normal");
          doc.setFontSize(9.4);
          doc.setTextColor(39, 39, 42);
          doc.text(doc.splitTextToSize(references, mainW), mainX, y);
        }
      }

      const blob = doc.output("blob");
      const url = URL.createObjectURL(blob);
      const safeName = (fullName || "nagafile-doc").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      triggerDownload(url, `${safeName}-${template.id}.pdf`);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      onNotify(`Exported ${template.name} PDF cleanly.`, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not export PDF.";
      setErrorMsg(msg);
      onNotify(msg, "error");
    } finally {
      setExporting(false);
    }
  };

  const photoPreviewStyle: React.CSSProperties = {
    backgroundColor: photo.bgTint,
    transform: `scale(${photo.zoom}) translate(${photo.offsetX * 0.45}%, ${photo.offsetY * 0.45}%)`,
  };

  const renderPhotoBlock = (sizePx = 76) => {
    if (!photo.show) return null;
    const shapeCls = getPhotoShapeClass(photo.shape);
    return (
      <div
        className={`relative shrink-0 overflow-hidden ${shapeCls} ${
          photo.borderRing ? "ring-2 ring-slate-900/20" : ""
        }`}
        style={{ width: sizePx, height: sizePx, backgroundColor: photo.bgTint }}
      >
        {photo.dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.dataUrl}
            alt={fullName || "Profile photo"}
            className="h-full w-full object-cover"
            style={photoPreviewStyle}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <User className="h-7 w-7" aria-hidden="true" />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* 3-Step Flow Strip */}
      <ol
        aria-label="Document Builder steps"
        className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-xs"
      >
        <li className="flex items-center gap-2 rounded-lg bg-[var(--surface-subtle)] px-2.5 py-2 text-[var(--ink)]">
          <span className="font-mono font-semibold tabular-nums">1.</span>
          <span className="truncate font-medium">Pick Template & Photo</span>
        </li>
        <li className="flex items-center gap-2 rounded-lg bg-[var(--surface-subtle)] px-2.5 py-2 text-[var(--ink)]">
          <span className="font-mono font-semibold tabular-nums">2.</span>
          <span className="truncate font-medium">Edit Details</span>
        </li>
        <li className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-2.5 py-2 text-emerald-800 dark:text-emerald-300">
          <span className="font-mono font-semibold tabular-nums">3.</span>
          <span className="truncate font-medium">Preview & Export PDF</span>
        </li>
      </ol>

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Category Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid w-full grid-cols-3 gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1 sm:w-auto sm:inline-flex">
          {(["cv", "resume", "letter"] as DocumentCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`min-h-9 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                category === cat
                  ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-xs"
                  : "border border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
          {DOCUMENT_TEMPLATES.length} templates · Zero AI · 100% Free
        </span>
      </div>

      {category === "letter" ? (
        <LetterBuilder onNotify={onNotify} />
      ) : (
        <>
          {/* Search, Tag Filters & Custom Preset Bar */}
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {["all", "modern", "ats", "academic", "executive", "creative"].map((tg) => (
                <button
                  key={tg}
                  type="button"
                  onClick={() => setDocTag(tg)}
                  className={`min-h-7 rounded-md border px-2.5 text-[11px] font-medium capitalize whitespace-nowrap ${
                    docTag === tg
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {tg === "all" ? "All styles" : tg}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                <input
                  type="search"
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  placeholder="Search templates..."
                  className="min-h-8 w-44 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] pl-8 pr-2.5 text-xs outline-none focus:border-[var(--ink)]"
                />
              </label>
              <button
                type="button"
                onClick={saveCurrentDocPreset}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 text-[11px] font-semibold whitespace-nowrap hover:border-[var(--ink)]"
              >
                <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" /> Save Preset
              </button>
              <button
                type="button"
                onClick={() => selectTemplate(template)}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium whitespace-nowrap hover:border-[var(--border-strong)]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
              </button>
            </div>
          </div>

          {savedDocPresets.filter((p) => p.category === category).length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs">
              <span className="font-semibold text-[var(--ink)]">Saved:</span>
              {savedDocPresets
                .filter((p) => p.category === category)
                .map((p) => (
                  <span key={p.id} className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        const base = DOCUMENT_TEMPLATES.find((t) => t.id === p.templateId);
                        if (base) setSelectedId(base.id);
                        setAccent(p.accent);
                        setFontStyle(p.fontStyle);
                        setHeadline(p.headline);
                        setSummary(p.summary);
                        onNotify(`Applied preset "${p.name}".`, "success");
                      }}
                      className="font-medium hover:underline"
                    >
                      {p.name}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete preset ${p.name}`}
                      onClick={() => deleteSavedDocPreset(p.id)}
                      className="text-[var(--ink-muted)] hover:text-red-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
            </div>
          )}

          {/* Template Gallery */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {categoryTemplates.map((tpl) => {
          const active = tpl.id === template.id;
          return (
            <div
              key={tpl.id}
              className={`flex flex-col justify-between gap-2 rounded-xl border p-3 transition-colors ${
                active
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--border-strong)]"
              }`}
            >
              <button
                type="button"
                onClick={() => selectTemplate(tpl)}
                className="flex flex-col items-start gap-1.5 text-start"
              >
                {/* Mini A4 Layout Wireframe Thumbnail */}
                <div className="flex h-12 w-full overflow-hidden rounded-md border border-black/10 bg-white">
                  {tpl.layout === "sidebar-left" && <div className="w-4 shrink-0" style={{ backgroundColor: tpl.accent }} />}
                  <div className="flex flex-1 flex-col gap-1 p-1.5">
                    {tpl.layout === "executive-band" && <div className="h-2.5 w-full rounded-[2px]" style={{ backgroundColor: tpl.accent }} />}
                    <div className="h-1.5 w-3/5 rounded-[1px]" style={{ backgroundColor: tpl.accent }} />
                    <div className="h-1 w-4/5 rounded-[1px] bg-zinc-200" />
                    <div className="h-1 w-2/3 rounded-[1px] bg-zinc-200" />
                    <div className="h-1 w-1/2 rounded-[1px] bg-zinc-100" />
                  </div>
                  {tpl.layout === "sidebar-right" && <div className="w-4 shrink-0" style={{ backgroundColor: tpl.accent }} />}
                </div>
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  <span
                    className="inline-block h-2 w-2 rounded-sm shrink-0"
                    style={{ backgroundColor: active ? "#34d399" : tpl.accent }}
                  />
                  <span className="truncate">{tpl.name}</span>
                </span>
                <span className={`text-[11px] line-clamp-2 leading-snug ${active ? "text-[var(--canvas)]/75" : "text-[var(--ink-muted)]"}`}>
                  {tpl.subtitle}
                </span>
              </button>
              <div className="flex items-center justify-between gap-2 pt-1 text-[10px]">
                <span className={active ? "text-[var(--canvas)]/70" : "text-[var(--ink-muted)]"}>
                  {tpl.defaultFont === "serif" ? "Serif" : "Sans"} · {tpl.layout.replace("-", " ")}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    selectTemplate(tpl);
                    onNotify(`Cloned "${tpl.name}" for editing.`, "info");
                  }}
                  className={`inline-flex items-center gap-1 font-semibold hover:underline ${active ? "text-[var(--canvas)]" : "text-[var(--ink)]"}`}
                >
                  <Copy className="h-2.5 w-2.5" aria-hidden="true" /> Clone
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split Workspace: Left Controls / Right Live Paper Preview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        {/* Form Panel */}
        <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 sm:p-5 xl:col-span-5 print:hidden">
          {/* Profile Photo Controls */}
          <div className="space-y-3 border-b border-[var(--border-hairline)] pb-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Profile Photo</span>
              </span>
              <button
                type="button"
                onClick={() => setPhoto((p) => ({ ...p, show: !p.show }))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                {photo.show ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                <span>{photo.show ? "Shown" : "Hidden"}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {renderPhotoBlock(56)}
              <div className="flex flex-wrap gap-2">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    handlePhotoUpload(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3 text-xs font-medium text-[var(--canvas)]"
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{photo.dataUrl ? "Change Photo" : "Upload Photo"}</span>
                </button>
                {photo.dataUrl && (
                  <button
                    type="button"
                    onClick={() => setPhoto((p) => ({ ...p, dataUrl: null }))}
                    className="inline-flex min-h-9 items-center rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs text-[var(--ink-secondary)] hover:text-red-600"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            {photo.show && (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                  {(["circle", "rounded", "square"] as const).map((shape) => (
                    <button
                      key={shape}
                      type="button"
                      onClick={() => setPhoto((p) => ({ ...p, shape }))}
                      className={`h-8 rounded-md text-xs font-medium capitalize ${
                        photo.shape === shape
                          ? "bg-[var(--surface)] text-[var(--ink)] shadow-xs"
                          : "text-[var(--ink-secondary)]"
                      }`}
                    >
                      {shape}
                    </button>
                  ))}
                </div>

                {photo.dataUrl && (
                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <label className="space-y-1">
                      <span className="text-[var(--ink-muted)]">Zoom {photo.zoom.toFixed(1)}×</span>
                      <input
                        type="range"
                        min={1}
                        max={2.4}
                        step={0.05}
                        value={photo.zoom}
                        onChange={(e) => setPhoto((p) => ({ ...p, zoom: Number(e.target.value) }))}
                        className="range-luxury"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[var(--ink-muted)]">Pan X</span>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        value={photo.offsetX}
                        onChange={(e) => setPhoto((p) => ({ ...p, offsetX: Number(e.target.value) }))}
                        className="range-luxury"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[var(--ink-muted)]">Pan Y</span>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        value={photo.offsetY}
                        onChange={(e) => setPhoto((p) => ({ ...p, offsetY: Number(e.target.value) }))}
                        className="range-luxury"
                      />
                    </label>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[var(--ink-muted)]">BG:</span>
                    {PHOTO_BG_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Background tint ${hex}`}
                        onClick={() => setPhoto((p) => ({ ...p, bgTint: hex }))}
                        className={`h-5 w-5 rounded-full border ${
                          photo.bgTint === hex ? "ring-2 ring-[var(--ink)] ring-offset-1" : "border-[var(--border-strong)]"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--ink-secondary)]">
                    <input
                      type="checkbox"
                      checked={photo.borderRing}
                      onChange={(e) => setPhoto((p) => ({ ...p, borderRing: e.target.checked }))}
                    />
                    <span>Frame ring</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Personal Info */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="text-[var(--ink-secondary)]">Full Name</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--ink-secondary)]">Title / Role</span>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--ink-secondary)]">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--ink-secondary)]">Phone</span>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--ink-secondary)]">Location</span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--ink-secondary)]">LinkedIn / Portfolio</span>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
              />
            </label>
          </div>

          {/* CV / Resume Fields */}
            <div className="space-y-4 border-t border-[var(--border-hairline)] pt-4">
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-secondary)]">Profile Summary</span>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] p-2.5 text-xs leading-relaxed text-[var(--ink)]"
                />
              </label>

              {/* Experience */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--ink)]">Experience</span>
                  <button
                    type="button"
                    onClick={() =>
                      setExperience((prev) => [
                        ...prev,
                        { id: `exp-${Date.now()}`, role: "Role Title", company: "Company Name", period: "2024 – 2026", details: "Key achievements and duties." },
                      ])
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium"
                  >
                    <Plus className="h-3 w-3" /> Add
                  </button>
                </div>
                {experience.map((item) => (
                  <div key={item.id} className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={item.role}
                        onChange={(e) => setExperience((p) => p.map((x) => (x.id === item.id ? { ...x, role: e.target.value } : x)))}
                        placeholder="Role title"
                        className="h-8 flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 text-xs font-medium"
                      />
                      <button
                        type="button"
                        aria-label="Remove experience"
                        onClick={() => setExperience((p) => p.filter((x) => x.id !== item.id))}
                        className="p-1.5 text-[var(--ink-muted)] hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={item.company}
                        onChange={(e) => setExperience((p) => p.map((x) => (x.id === item.id ? { ...x, company: e.target.value } : x)))}
                        placeholder="Company"
                        className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 text-xs"
                      />
                      <input
                        type="text"
                        value={item.period}
                        onChange={(e) => setExperience((p) => p.map((x) => (x.id === item.id ? { ...x, period: e.target.value } : x)))}
                        placeholder="2022 – Present"
                        className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={item.details}
                      onChange={(e) => setExperience((p) => p.map((x) => (x.id === item.id ? { ...x, details: e.target.value } : x)))}
                      placeholder="Achievements & responsibilities"
                      className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] p-2 text-xs"
                    />
                  </div>
                ))}
              </div>

              {/* Education */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--ink)]">Education</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEducation((prev) => [
                        ...prev,
                        { id: `edu-${Date.now()}`, degree: "Degree / Certificate", institution: "Institution", period: "2020 – 2023" },
                      ])
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium"
                  >
                    <Plus className="h-3 w-3" /> Add
                  </button>
                </div>
                {education.map((item) => (
                  <div key={item.id} className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 p-3 sm:grid-cols-[1fr_auto]">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={item.degree}
                        onChange={(e) => setEducation((p) => p.map((x) => (x.id === item.id ? { ...x, degree: e.target.value } : x)))}
                        placeholder="Degree / Diploma"
                        className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 text-xs sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={item.institution}
                        onChange={(e) => setEducation((p) => p.map((x) => (x.id === item.id ? { ...x, institution: e.target.value } : x)))}
                        placeholder="Institution"
                        className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 text-xs"
                      />
                      <input
                        type="text"
                        value={item.period}
                        onChange={(e) => setEducation((p) => p.map((x) => (x.id === item.id ? { ...x, period: e.target.value } : x)))}
                        placeholder="Years"
                        className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      aria-label="Remove education"
                      onClick={() => setEducation((p) => p.filter((x) => x.id !== item.id))}
                      className="self-start p-1.5 text-[var(--ink-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-secondary)]">Skills (comma separated)</span>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-secondary)]">Languages</span>
                <input
                  type="text"
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-secondary)]">References</span>
                <input
                  type="text"
                  value={references}
                  onChange={(e) => setReferences(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
                />
              </label>
            </div>

          {/* Collapsible More Options */}
          <div className="border-t border-[var(--border-hairline)] pt-3 space-y-3">
            <button
              type="button"
              onClick={() => setShowMoreOptions((v) => !v)}
              aria-expanded={showMoreOptions}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            >
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showMoreOptions ? "rotate-180" : ""}`} aria-hidden="true" />
              <span>More options (colors, font, paper size)</span>
            </button>

            {showMoreOptions && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[var(--ink-secondary)]">Accent:</span>
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Accent ${hex}`}
                      onClick={() => setAccent(hex)}
                      className={`h-6 w-6 rounded-full border ${
                        accent === hex ? "ring-2 ring-[var(--ink)] ring-offset-2" : "border-[var(--border-strong)]"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-[var(--ink-secondary)]">Typography</span>
                    <select
                      value={fontStyle}
                      onChange={(e) => setFontStyle(e.target.value as "sans" | "serif")}
                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs"
                    >
                      <option value="sans">Modern Sans</option>
                      <option value="serif">Classic Serif</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--ink-secondary)]">Paper Size</span>
                    <select
                      value={paperSize}
                      onChange={(e) => setPaperSize(e.target.value as "a4" | "letter")}
                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs"
                    >
                      <option value="a4">A4 (210 × 297 mm)</option>
                      <option value="letter">US Letter (8.5 × 11 in)</option>
                    </select>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Export Buttons */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => void exportPdf()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)] hover:opacity-90 disabled:opacity-40"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{exporting ? "Building PDF..." : "Export PDF"}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print Sheet</span>
            </button>
          </div>
        </div>

        {/* Live Paper Preview */}
        <div className="xl:col-span-7">
          <div className="mb-2 flex items-center justify-between text-xs text-[var(--ink-muted)] print:hidden">
            <span className="inline-flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Live Preview · {template.name} · {paperSize.toUpperCase()}</span>
            </span>
          </div>

          <article
            className={`nagafile-print-page mx-auto w-full rounded-2xl border border-[var(--border-strong)] bg-white text-slate-900 shadow-md overflow-hidden ${
              fontStyle === "serif" ? "font-serif" : "font-sans"
            }`}
          >
            {template.layout === "sidebar-left" ? (
              <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] min-h-[680px]">
                <aside className="p-6 text-white space-y-5" style={{ backgroundColor: accent }}>
                  <div className="flex justify-center">{renderPhotoBlock(92)}</div>
                  <div className="space-y-1.5 text-[11px]">
                    <h3 className="text-[11px] font-semibold tracking-wider text-white/75">CONTACT</h3>
                    <p className="break-words">{email}</p>
                    <p>{phone}</p>
                    <p>{location}</p>
                    <p className="break-words">{website}</p>
                  </div>
                  <div className="space-y-1.5 text-[11px]">
                    <h3 className="text-[11px] font-semibold tracking-wider text-white/75">SKILLS</h3>
                    <ul className="space-y-1">
                      {skills.split(",").map((s) => s.trim()).filter(Boolean).map((sk, i) => (
                        <li key={i}>• {sk}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-1 text-[11px]">
                    <h3 className="text-[11px] font-semibold tracking-wider text-white/75">LANGUAGES</h3>
                    <p>{languages}</p>
                  </div>
                </aside>
                <div className="p-6 sm:p-8 space-y-5 text-[12.5px]">
                  <header className="space-y-1 border-b border-slate-200 pb-4">
                    <h2 className="text-2xl font-bold tracking-tight" style={{ color: accent }}>
                      {fullName}
                    </h2>
                    <p className="text-sm text-slate-600">{headline}</p>
                  </header>
                  <section className="space-y-1.5">
                    <h3 className="text-xs font-bold tracking-wide" style={{ color: accent }}>PROFILE SUMMARY</h3>
                    <p className="text-slate-700 leading-relaxed">{summary}</p>
                  </section>
                  <section className="space-y-3">
                    <h3 className="text-xs font-bold tracking-wide" style={{ color: accent }}>EXPERIENCE</h3>
                    {experience.map((exp) => (
                      <div key={exp.id} className="space-y-0.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-semibold text-slate-900">{exp.role}</p>
                          <span className="text-[11px] text-slate-500 tabular-nums shrink-0">{exp.period}</span>
                        </div>
                        <p className="text-xs italic text-slate-600">{exp.company}</p>
                        <p className="text-xs text-slate-700 leading-relaxed">{exp.details}</p>
                      </div>
                    ))}
                  </section>
                  <section className="space-y-2">
                    <h3 className="text-xs font-bold tracking-wide" style={{ color: accent }}>EDUCATION</h3>
                    {education.map((edu) => (
                      <div key={edu.id} className="flex items-baseline justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">{edu.degree}</p>
                          <p className="text-xs text-slate-600">{edu.institution}</p>
                        </div>
                        <span className="text-[11px] text-slate-500 tabular-nums shrink-0">{edu.period}</span>
                      </div>
                    ))}
                  </section>
                  <section className="space-y-1">
                    <h3 className="text-xs font-bold tracking-wide" style={{ color: accent }}>REFERENCES</h3>
                    <p className="text-xs text-slate-700">{references}</p>
                  </section>
                </div>
              </div>
            ) : (
              <div>
                <header
                  className={`flex items-center justify-between gap-4 p-6 sm:p-8 ${
                    template.layout === "executive-band" ? "text-white" : "border-b-2 text-slate-900"
                  }`}
                  style={
                    template.layout === "executive-band"
                      ? { backgroundColor: accent }
                      : { borderColor: accent }
                  }
                >
                  <div className="min-w-0 space-y-1">
                    <h2
                      className="text-2xl font-bold tracking-tight"
                      style={{ color: template.layout === "executive-band" ? "#ffffff" : accent }}
                    >
                      {fullName}
                    </h2>
                    <p
                      className={`text-sm ${
                        template.layout === "executive-band" ? "text-white/85" : "text-slate-600"
                      }`}
                    >
                      {headline}
                    </p>
                    <p
                      className={`text-[11px] pt-1 ${
                        template.layout === "executive-band" ? "text-white/75" : "text-slate-500"
                      }`}
                    >
                      {[email, phone, location, website].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {renderPhotoBlock(80)}
                </header>

                <div className="p-6 sm:p-8 space-y-5 text-[12.5px]">
                  <section className="space-y-1.5">
                    <h3 className="border-b border-slate-200 pb-1 text-xs font-bold tracking-wide" style={{ color: accent }}>
                      PROFILE SUMMARY
                    </h3>
                    <p className="text-slate-700 leading-relaxed">{summary}</p>
                  </section>

                  <section className="space-y-3">
                    <h3 className="border-b border-slate-200 pb-1 text-xs font-bold tracking-wide" style={{ color: accent }}>
                      EXPERIENCE
                    </h3>
                    {experience.map((exp) => (
                      <div key={exp.id} className="space-y-0.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-semibold text-slate-900">{exp.role}</p>
                          <span className="text-[11px] text-slate-500 tabular-nums shrink-0">{exp.period}</span>
                        </div>
                        <p className="text-xs italic text-slate-600">{exp.company}</p>
                        <p className="text-xs text-slate-700 leading-relaxed">{exp.details}</p>
                      </div>
                    ))}
                  </section>

                  <section className="space-y-2">
                    <h3 className="border-b border-slate-200 pb-1 text-xs font-bold tracking-wide" style={{ color: accent }}>
                      EDUCATION
                    </h3>
                    {education.map((edu) => (
                      <div key={edu.id} className="flex items-baseline justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">{edu.degree}</p>
                          <p className="text-xs text-slate-600">{edu.institution}</p>
                        </div>
                        <span className="text-[11px] text-slate-500 tabular-nums shrink-0">{edu.period}</span>
                      </div>
                    ))}
                  </section>

                  <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
                    <div className="space-y-1">
                      <h3 className="border-b border-slate-200 pb-1 text-xs font-bold tracking-wide" style={{ color: accent }}>
                        SKILLS
                      </h3>
                      <p className="text-xs text-slate-700 leading-relaxed">{skills}</p>
                    </div>
                    <div className="space-y-1">
                      <h3 className="border-b border-slate-200 pb-1 text-xs font-bold tracking-wide" style={{ color: accent }}>
                        LANGUAGES
                      </h3>
                      <p className="text-xs text-slate-700 leading-relaxed">{languages}</p>
                    </div>
                  </section>

                  <section className="space-y-1">
                    <h3 className="border-b border-slate-200 pb-1 text-xs font-bold tracking-wide" style={{ color: accent }}>
                      REFERENCES
                    </h3>
                    <p className="text-xs text-slate-700">{references}</p>
                  </section>
                </div>
              </div>
            )}
          </article>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
