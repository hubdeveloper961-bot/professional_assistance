"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Copy,
  FileJson,
  FolderOpen,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import {
  BUILT_IN_GPA_PROFILES,
  calculateGpa,
  cloneProfile,
  defaultStarterCourses,
  rescaleProfileToMax,
  sanitizeNonNegative,
  validateProfileRules,
  type GpaCourseEntry,
  type GpaInstitutionProfile,
  type GpaRoundingMode,
} from "@/src/lib/education/gpaEngine";

const STATE_STORAGE_KEY = "nagafile-gpa-state-v1";
const PROFILES_STORAGE_KEY = "nagafile-gpa-profiles-v1";
const QUICK_SCALES = [4, 5, 7, 10, 20, 100];

interface PersistedGpaState {
  activeProfileId: string;
  workingProfile: GpaInstitutionProfile;
  courses: GpaCourseEntry[];
  weighted: boolean;
  rounding: GpaRoundingMode;
  decimals: 0 | 1 | 2 | 3 | 4;
  priorCredits: number;
  priorGpa: number;
}

export function GpaCalculator({
  onNotify = () => {},
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}) {
  const defaultProfile = BUILT_IN_GPA_PROFILES[0];
  const [customProfiles, setCustomProfiles] = useState<GpaInstitutionProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>(defaultProfile.id);
  const [profile, setProfile] = useState<GpaInstitutionProfile>(() =>
    cloneProfile(defaultProfile)
  );
  const [courses, setCourses] = useState<GpaCourseEntry[]>(() =>
    defaultStarterCourses(defaultProfile)
  );
  const [weighted, setWeighted] = useState<boolean>(defaultProfile.defaultWeighted);
  const [rounding, setRounding] = useState<GpaRoundingMode>(
    defaultProfile.defaultRounding
  );
  const [decimals, setDecimals] = useState<0 | 1 | 2 | 3 | 4>(
    defaultProfile.defaultDecimals
  );
  const [priorCredits, setPriorCredits] = useState<number>(0);
  const [priorGpa, setPriorGpa] = useState<number>(0);
  const [showRulesEditor, setShowRulesEditor] = useState<boolean>(false);
  const [customProfileName, setCustomProfileName] = useState<string>("");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const rawProfiles = localStorage.getItem(PROFILES_STORAGE_KEY);
        if (rawProfiles) {
          const parsed = JSON.parse(rawProfiles) as GpaInstitutionProfile[];
          if (Array.isArray(parsed)) {
            setCustomProfiles(
              parsed
                .filter((p) => p && typeof p.id === "string" && Array.isArray(p.gradeBands))
                .map((p) => ({ ...cloneProfile(p), isBuiltIn: false }))
            );
          }
        }
      } catch {
        // ignore corrupt custom profiles
      }
      try {
        const rawState = localStorage.getItem(STATE_STORAGE_KEY);
        if (rawState) {
          const parsed = JSON.parse(rawState) as Partial<PersistedGpaState>;
          if (parsed.workingProfile && Array.isArray(parsed.workingProfile.gradeBands)) {
            setProfile(cloneProfile(parsed.workingProfile));
          }
          if (typeof parsed.activeProfileId === "string") {
            setActiveProfileId(parsed.activeProfileId);
          }
          if (Array.isArray(parsed.courses) && parsed.courses.length > 0) {
            setCourses(parsed.courses);
          }
          if (typeof parsed.weighted === "boolean") setWeighted(parsed.weighted);
          if (
            parsed.rounding === "round" ||
            parsed.rounding === "truncate" ||
            parsed.rounding === "ceil"
          ) {
            setRounding(parsed.rounding);
          }
          if (
            parsed.decimals === 0 ||
            parsed.decimals === 1 ||
            parsed.decimals === 2 ||
            parsed.decimals === 3 ||
            parsed.decimals === 4
          ) {
            setDecimals(parsed.decimals);
          }
          if (typeof parsed.priorCredits === "number") {
            setPriorCredits(Math.max(0, parsed.priorCredits));
          }
          if (typeof parsed.priorGpa === "number") {
            setPriorGpa(Math.max(0, parsed.priorGpa));
          }
        }
      } catch {
        // fallback cleanly to default profile
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Persist working state safely
  useEffect(() => {
    try {
      const payload: PersistedGpaState = {
        activeProfileId,
        workingProfile: profile,
        courses,
        weighted,
        rounding,
        decimals,
        priorCredits,
        priorGpa,
      };
      localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [activeProfileId, profile, courses, weighted, rounding, decimals, priorCredits, priorGpa]);

  const persistCustomProfiles = (next: GpaInstitutionProfile[]) => {
    setCustomProfiles(next);
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const allProfiles = useMemo(
    () => [...BUILT_IN_GPA_PROFILES, ...customProfiles],
    [customProfiles]
  );

  const groupedProfiles = useMemo(() => {
    const regions: Array<GpaInstitutionProfile["region"]> = [
      "Tanzania",
      "Africa",
      "Global",
      "Custom",
    ];
    return regions
      .map((region) => ({
        region,
        items: allProfiles.filter((p) => p.region === region),
      }))
      .filter((g) => g.items.length > 0);
  }, [allProfiles]);

  const summary = useMemo(
    () =>
      calculateGpa(courses, profile, {
        weighted,
        rounding,
        decimals,
        priorCredits,
        priorGpa,
      }),
    [courses, profile, weighted, rounding, decimals, priorCredits, priorGpa]
  );

  const warnings = useMemo(() => validateProfileRules(profile), [profile]);

  const selectPresetProfile = (id: string) => {
    const found = allProfiles.find((p) => p.id === id);
    if (!found) return;
    const cloned = cloneProfile(found);
    setActiveProfileId(found.id);
    setProfile(cloned);
    setWeighted(cloned.defaultWeighted);
    setRounding(cloned.defaultRounding);
    setDecimals(cloned.defaultDecimals);
    setCourses((prev) =>
      prev.map((c) => {
        const hasLabel = cloned.gradeBands.some((b) => b.label === c.letterLabel);
        return hasLabel
          ? c
          : { ...c, letterLabel: cloned.gradeBands[0]?.label ?? "A" };
      })
    );
    onNotify(`Switched grading system to ${found.name}.`, "info");
  };

  const saveCustomProfile = () => {
    const name = customProfileName.trim() || `${profile.name} (Custom)`;
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const saved: GpaInstitutionProfile = {
      ...cloneProfile(profile),
      id,
      name,
      region: "Custom",
      defaultWeighted: weighted,
      defaultRounding: rounding,
      defaultDecimals: decimals,
      isBuiltIn: false,
    };
    persistCustomProfiles([saved, ...customProfiles]);
    setActiveProfileId(id);
    setProfile(saved);
    setCustomProfileName("");
    onNotify(`Saved custom profile "${name}".`, "success");
  };

  const updateSavedCustomProfile = () => {
    if (profile.isBuiltIn) {
      saveCustomProfile();
      return;
    }
    const updated: GpaInstitutionProfile = {
      ...cloneProfile(profile),
      defaultWeighted: weighted,
      defaultRounding: rounding,
      defaultDecimals: decimals,
    };
    persistCustomProfiles(
      customProfiles.map((p) => (p.id === updated.id ? updated : p))
    );
    setProfile(updated);
    onNotify(`Updated "${updated.name}".`, "success");
  };

  const deleteCustomProfile = (id: string) => {
    const next = customProfiles.filter((p) => p.id !== id);
    persistCustomProfiles(next);
    if (activeProfileId === id) {
      selectPresetProfile(BUILT_IN_GPA_PROFILES[0].id);
    }
    onNotify("Deleted custom institution profile.", "info");
  };

  const exportProfileJson = () => {
    const payload = {
      ...profile,
      defaultWeighted: weighted,
      defaultRounding: rounding,
      defaultDecimals: decimals,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${profile.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "gpa-profile"}.nagagpa.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importProfileJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as GpaInstitutionProfile;
        if (!Array.isArray(parsed.gradeBands) || parsed.gradeBands.length === 0) {
          throw new Error("Invalid profile JSON.");
        }
        const imported: GpaInstitutionProfile = {
          ...cloneProfile(parsed),
          id: `custom-${Date.now()}`,
          region: "Custom",
          isBuiltIn: false,
        };
        persistCustomProfiles([imported, ...customProfiles]);
        setActiveProfileId(imported.id);
        setProfile(imported);
        setWeighted(imported.defaultWeighted ?? true);
        setRounding(imported.defaultRounding ?? "round");
        setDecimals(imported.defaultDecimals ?? 2);
        onNotify(`Imported profile "${imported.name}".`, "success");
      } catch {
        onNotify("Could not read institution profile JSON.", "error");
      }
    };
    reader.readAsText(file);
  };

  const addCourse = () => {
    const defaultLabel = profile.gradeBands[1]?.label ?? profile.gradeBands[0]?.label ?? "A";
    setCourses((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}-${prev.length + 1}`,
        code: "",
        name: `Course ${prev.length + 1}`,
        credits: 3,
        inputMode: "percent",
        percentScore: 70,
        letterLabel: defaultLabel,
      },
    ]);
  };

  const updateCourse = (id: string, patch: Partial<GpaCourseEntry>) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  };

  const removeCourse = (id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id));
  };

  const formatScale = (val: number) =>
    Number.isFinite(val) ? (val % 1 === 0 ? val.toFixed(1) : String(val)) : "—";
  const scaleSuffix =
    profile.scaleMode === "percentage" ? "%" : ` / ${formatScale(profile.maxScale)}`;
  const scaleTopBand = useMemo(
    () =>
      profile.gradeBands.reduce(
        (max, b) => Math.max(max, Number.isFinite(b.points) ? b.points : 0),
        0
      ),
    [profile.gradeBands]
  );

  const handleApplyMaxScale = (nextMax: number, rescale: boolean) => {
    if (!Number.isFinite(nextMax) || nextMax <= 0) {
      onNotify("Max scale must be a positive number greater than 0.", "error");
      return;
    }
    if (rescale) {
      setProfile((prev) => rescaleProfileToMax(prev, nextMax));
      onNotify(`Rescaled grade points & honours tiers to ${formatScale(nextMax)}.`, "success");
    } else {
      setProfile((prev) => ({ ...prev, maxScale: nextMax }));
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Preset & Calculation Bar */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4 space-y-3">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end text-xs">
          <label className="lg:col-span-5 space-y-1">
            <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
              Institution / Grading System Preset
            </span>
            <select
              value={activeProfileId}
              onChange={(e) => selectPresetProfile(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)]"
            >
              {groupedProfiles.map((group) => (
                <optgroup key={group.region} label={group.region}>
                  {group.items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <label className="lg:col-span-2 space-y-1">
            <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
              Rounding Rule
            </span>
            <select
              value={rounding}
              onChange={(e) => setRounding(e.target.value as GpaRoundingMode)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
            >
              <option value="round">Standard Round</option>
              <option value="truncate">Truncate (Floor)</option>
              <option value="ceil">Round Up (Ceil)</option>
            </select>
          </label>

          <label className="lg:col-span-2 space-y-1">
            <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
              Decimals
            </span>
            <select
              value={decimals}
              onChange={(e) => setDecimals(Number(e.target.value) as 0 | 1 | 2 | 3 | 4)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono text-xs tabular-nums"
            >
              <option value={0}>0 decimals (whole number)</option>
              <option value={1}>1 decimal (e.g. 4.3)</option>
              <option value={2}>2 decimals (e.g. 3.75)</option>
              <option value={3}>3 decimals (e.g. 3.754)</option>
              <option value={4}>4 decimals (e.g. 3.7542)</option>
            </select>
          </label>

          <div className="lg:col-span-3 flex flex-wrap items-center gap-1.5 justify-start lg:justify-end">
            <button
              type="button"
              onClick={() => setWeighted((w) => !w)}
              className={`min-h-9 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap ${
                weighted
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)]"
              }`}
            >
              {weighted ? `Weighted (${profile.unitLabel})` : "Unweighted"}
            </button>
            <button
              type="button"
              onClick={() => setShowRulesEditor((v) => !v)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap ${
                showRulesEditor
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Rules & Profiles
            </button>
          </div>
        </div>

        {profile.note && (
          <p className="text-[11px] text-[var(--ink-muted)] nf-wrap-anywhere">
            {profile.note} · Scale: {profile.scaleMode === "percentage" ? `0–${formatScale(Math.max(100, profile.maxScale))}%` : `0.0–${formatScale(profile.maxScale)} (uncapped custom max)`} · Mode: {weighted ? `Credit-weighted (${profile.unitLabel})` : "Equal weight per course"}
          </p>
        )}
      </div>

      {/* Live Result Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
          <p className="text-[11px] text-[var(--ink-muted)]">
            {profile.scaleMode === "percentage" ? "Semester Average" : "Semester GPA"}
          </p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {summary.formattedSemester}
            <span className="text-xs font-normal text-[var(--ink-muted)] ms-1">
              {scaleSuffix}
            </span>
          </p>
          <p className="mt-0.5 text-xs font-medium text-[var(--ink-secondary)]">
            {summary.classification}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
          <p className="text-[11px] text-[var(--ink-muted)]">Cumulative CGPA</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {summary.formattedCumulative}
            <span className="text-xs font-normal text-[var(--ink-muted)] ms-1">
              {scaleSuffix}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            {priorCredits > 0 && weighted
              ? summary.cumulativeClassification
              : "Matches semester (no prior credits)"}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
          <p className="text-[11px] text-[var(--ink-muted)]">
            Total {weighted ? profile.unitLabel : "Courses"}
          </p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {summary.totalCredits}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)] font-mono tabular-nums">
            {summary.gradedCourses} active course{summary.gradedCourses === 1 ? "" : "s"}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
          <p className="text-[11px] text-[var(--ink-muted)]">
            Prior Cumulative (Optional)
          </p>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-xs">
            <label className="space-y-0.5">
              <span className="text-[10px] text-[var(--ink-muted)]">Prior {profile.unitLabel}</span>
              <input
                type="number"
                min={0}
                value={priorCredits}
                onChange={(e) => setPriorCredits(Math.max(0, Number(e.target.value) || 0))}
                className="h-7 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 font-mono tabular-nums"
              />
            </label>
            <label className="space-y-0.5">
              <span className="text-[10px] text-[var(--ink-muted)]">Prior CGPA</span>
              <input
                type="number"
                min={0}
                step="any"
                value={priorGpa}
                onChange={(e) => setPriorGpa(sanitizeNonNegative(e.target.value, 0))}
                className="h-7 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 font-mono tabular-nums"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Editable Institution Rules & Custom Profile Builder */}
      {showRulesEditor && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-5 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[var(--ink)]">
                Custom Institution Profile & Grading Rules
              </h3>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Adjust scale type, grade boundaries, points, and honours tiers for any university worldwide.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={exportProfileJson}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium"
              >
                <FileJson className="h-3.5 w-3.5" /> Export
              </button>
              <label className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium">
                <FolderOpen className="h-3.5 w-3.5" /> Import
                <input
                  type="file"
                  accept=".json"
                  className="sr-only"
                  onChange={(e) => {
                    importProfileJson(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => selectPresetProfile(BUILT_IN_GPA_PROFILES[0].id)}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Preset
              </button>
            </div>
          </div>

          {warnings.length > 0 && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                {warnings.map((w, i) => (
                  <p key={i}>{w}</p>
                ))}
              </div>
            </div>
          )}

          {/* Profile Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[11px] text-[var(--ink-muted)]">Institution / Profile Name</span>
              <input
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 font-medium"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">Scale Mode</span>
              <select
                value={profile.scaleMode}
                onChange={(e) => {
                  const mode = e.target.value as GpaInstitutionProfile["scaleMode"];
                  setProfile({
                    ...profile,
                    scaleMode: mode,
                  });
                }}
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2"
              >
                <option value="points">Grade Points (4.0 / 5.0 / 7.0 / 10.0 / 20.0 / Any)</option>
                <option value="percentage">Direct Numeric / Percentage</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">Max Scale (Any &gt; 0)</span>
                <input
                  type="number"
                  min={0.01}
                  step="any"
                  value={profile.maxScale}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === "") return;
                    const parsed = Number(raw);
                    if (Number.isFinite(parsed) && parsed > 0) {
                      setProfile({ ...profile, maxScale: parsed });
                    }
                  }}
                  className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 font-mono tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">Unit Label</span>
                <input
                  value={profile.unitLabel}
                  onChange={(e) => setProfile({ ...profile, unitLabel: e.target.value })}
                  className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2"
                />
              </label>
            </div>
          </div>

          {/* Quick Scale Presets & Proportional Rescaler */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[var(--ink-muted)] me-1">Quick Max Scale:</span>
              {QUICK_SCALES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleApplyMaxScale(s, false)}
                  className={`min-h-7 rounded border px-2 font-mono text-[11px] tabular-nums ${
                    profile.maxScale === s
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {s.toFixed(s < 100 ? 1 : 0)}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                if (scaleTopBand > 0 && Math.abs(scaleTopBand - profile.maxScale) > 0.001) {
                  const ratio = profile.maxScale / scaleTopBand;
                  const round2 = (n: number) => Math.round(n * 100) / 100;
                  setProfile((prev) => ({
                    ...prev,
                    gradeBands: prev.gradeBands.map((b) => ({
                      ...b,
                      points: round2(sanitizeNonNegative(b.points) * ratio),
                    })),
                    classifications: prev.classifications.map((c) => ({
                      ...c,
                      minValue: round2(sanitizeNonNegative(c.minValue) * ratio),
                    })),
                  }));
                  onNotify(
                    `Proportionally scaled grade points & honours tiers to match ${formatScale(profile.maxScale)}.`,
                    "success"
                  );
                } else {
                  onNotify("Top grade band already matches max scale.", "info");
                }
              }}
              className="min-h-7 rounded border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] font-medium hover:bg-[var(--canvas)]"
            >
              Auto-Scale Bands to {formatScale(profile.maxScale)}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Grade Boundaries Table */}
            <div className="lg:col-span-7 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-[var(--ink)]">
                  Grade Boundaries & Points
                </h4>
                <button
                  type="button"
                  onClick={() =>
                    setProfile({
                      ...profile,
                      gradeBands: [
                        ...profile.gradeBands,
                        {
                          id: `b-${Date.now()}`,
                          label: "G",
                          minPercent: 0,
                          maxPercent: 0,
                          points: 0,
                        },
                      ],
                    })
                  }
                  className="inline-flex min-h-7 items-center gap-1 rounded border border-[var(--border-strong)] px-2 text-[11px] font-medium"
                >
                  <Plus className="h-3 w-3" /> Add Grade
                </button>
              </div>
              <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
                <table className="w-full text-[11px]">
                  <thead className="bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
                    <tr>
                      <th className="px-2 py-1.5 text-start font-medium">Grade</th>
                      <th className="px-2 py-1.5 text-start font-medium">Min %</th>
                      <th className="px-2 py-1.5 text-start font-medium">Max %</th>
                      <th className="px-2 py-1.5 text-start font-medium">Points</th>
                      <th className="px-2 py-1.5 w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {profile.gradeBands.map((band) => (
                      <tr key={band.id}>
                        <td className="p-1.5">
                          <input
                            value={band.label}
                            onChange={(e) =>
                              setProfile({
                                ...profile,
                                gradeBands: profile.gradeBands.map((b) =>
                                  b.id === band.id ? { ...b, label: e.target.value } : b
                                ),
                              })
                            }
                            className="h-7 w-full min-w-[60px] rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-semibold"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={band.minPercent}
                            onChange={(e) =>
                              setProfile({
                                ...profile,
                                gradeBands: profile.gradeBands.map((b) =>
                                  b.id === band.id
                                    ? { ...b, minPercent: sanitizeNonNegative(e.target.value, 0) }
                                    : b
                                ),
                              })
                            }
                            className="h-7 w-16 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono tabular-nums"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={band.maxPercent}
                            onChange={(e) =>
                              setProfile({
                                ...profile,
                                gradeBands: profile.gradeBands.map((b) =>
                                  b.id === band.id
                                    ? { ...b, maxPercent: sanitizeNonNegative(e.target.value, 0) }
                                    : b
                                ),
                              })
                            }
                            className="h-7 w-16 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono tabular-nums"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={band.points}
                            onChange={(e) =>
                              setProfile({
                                ...profile,
                                gradeBands: profile.gradeBands.map((b) =>
                                  b.id === band.id
                                    ? { ...b, points: sanitizeNonNegative(e.target.value, 0) }
                                    : b
                                ),
                              })
                            }
                            className="h-7 w-16 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono tabular-nums"
                          />
                        </td>
                        <td className="p-1.5 text-center">
                          <button
                            type="button"
                            aria-label={`Remove grade ${band.label}`}
                            onClick={() =>
                              setProfile({
                                ...profile,
                                gradeBands: profile.gradeBands.filter((b) => b.id !== band.id),
                              })
                            }
                            className="text-[var(--ink-muted)] hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Classification / Honours Tiers */}
            <div className="lg:col-span-5 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-[var(--ink)]">
                  Classification / Honours Tiers
                </h4>
                <button
                  type="button"
                  onClick={() =>
                    setProfile({
                      ...profile,
                      classifications: [
                        ...profile.classifications,
                        { id: `c-${Date.now()}`, label: "New Tier", minValue: 0 },
                      ],
                    })
                  }
                  className="inline-flex min-h-7 items-center gap-1 rounded border border-[var(--border-strong)] px-2 text-[11px] font-medium"
                >
                  <Plus className="h-3 w-3" /> Add Tier
                </button>
              </div>
              <div className="space-y-1.5 rounded-lg border border-[var(--border-hairline)] p-2">
                {profile.classifications.map((tier) => (
                  <div key={tier.id} className="flex items-center gap-1.5">
                    <input
                      value={tier.label}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          classifications: profile.classifications.map((t) =>
                            t.id === tier.id ? { ...t, label: e.target.value } : t
                          ),
                        })
                      }
                      className="h-7 flex-1 min-w-0 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px]"
                    />
                    <span className="text-[10px] text-[var(--ink-muted)]">≥</span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={tier.minValue}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          classifications: profile.classifications.map((t) =>
                            t.id === tier.id
                              ? { ...t, minValue: sanitizeNonNegative(e.target.value, 0) }
                              : t
                          ),
                        })
                      }
                      className="h-7 w-16 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono text-[11px] tabular-nums"
                    />
                    <button
                      type="button"
                      aria-label={`Remove tier ${tier.label}`}
                      onClick={() =>
                        setProfile({
                          ...profile,
                          classifications: profile.classifications.filter((t) => t.id !== tier.id),
                        })
                      }
                      className="text-[var(--ink-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Save Custom Institution Profile */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                value={customProfileName}
                onChange={(e) => setCustomProfileName(e.target.value)}
                placeholder="New custom profile name..."
                className="h-8 w-56 max-w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-xs"
              />
              <button
                type="button"
                onClick={saveCustomProfile}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--canvas)] whitespace-nowrap"
              >
                <Copy className="h-3.5 w-3.5" /> Save as Custom Profile
              </button>
              {!profile.isBuiltIn && (
                <>
                  <button
                    type="button"
                    onClick={updateSavedCustomProfile}
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-medium whitespace-nowrap"
                  >
                    <Save className="h-3.5 w-3.5" /> Update Current
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCustomProfile(profile.id)}
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-red-500/40 px-2.5 text-xs font-medium text-red-600 dark:text-red-400 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Course List */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-[var(--ink)]">
            Courses & Grades
          </h3>
          <button
            type="button"
            onClick={addCourse}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--canvas)]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Course
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-[11px] text-[var(--ink-muted)]">
                <th className="pb-2 text-start font-medium">Course Name</th>
                {weighted && (
                  <th className="pb-2 text-start font-medium w-24">
                    {profile.unitLabel}
                  </th>
                )}
                <th className="pb-2 text-start font-medium w-28">Input Type</th>
                <th className="pb-2 text-start font-medium w-36">Score / Grade</th>
                <th className="pb-2 text-end font-medium w-24">Mapped</th>
                <th className="pb-2 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {courses.map((c) => {
                const rowRes = summary.rows.find((r) => r.course.id === c.id);
                const band = rowRes?.resolvedBand;
                return (
                  <tr key={c.id}>
                    <td className="py-2 pe-2">
                      <input
                        value={c.name}
                        onChange={(e) => updateCourse(c.id, { name: e.target.value })}
                        placeholder="Course name"
                        className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5"
                      />
                    </td>
                    {weighted && (
                      <td className="py-2 pe-2">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={c.credits}
                          onChange={(e) =>
                            updateCourse(c.id, { credits: sanitizeNonNegative(e.target.value, 0) })
                          }
                          className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono tabular-nums"
                        />
                      </td>
                    )}
                    <td className="py-2 pe-2">
                      <select
                        value={c.inputMode}
                        onChange={(e) =>
                          updateCourse(c.id, {
                            inputMode: e.target.value as "percent" | "letter",
                          })
                        }
                        className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2"
                      >
                        <option value="percent">Numeric / % Score</option>
                        <option value="letter">Letter Grade</option>
                      </select>
                    </td>
                    <td className="py-2 pe-2">
                      {c.inputMode === "percent" ? (
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={c.percentScore}
                          onChange={(e) =>
                            updateCourse(c.id, {
                              percentScore: sanitizeNonNegative(e.target.value, 0),
                            })
                          }
                          className="h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 font-mono tabular-nums"
                        />
                      ) : (
                        <select
                          value={c.letterLabel}
                          onChange={(e) => updateCourse(c.id, { letterLabel: e.target.value })}
                          className="h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2"
                        >
                          {profile.gradeBands.map((b) => (
                            <option key={b.id} value={b.label}>
                              {b.label} ({b.minPercent}–{b.maxPercent}% · {b.points})
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="py-2 pe-2 text-end font-mono tabular-nums text-[var(--ink-secondary)]">
                      {band ? (
                        <span>
                          <strong className="text-[var(--ink)]">{band.label}</strong> ·{" "}
                          {profile.scaleMode === "percentage"
                            ? `${rowRes?.effectiveValue ?? 0}%`
                            : band.points}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-2 text-end">
                      <button
                        type="button"
                        onClick={() => removeCourse(c.id)}
                        aria-label="Remove course"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {courses.length === 0 && (
          <p className="py-6 text-center text-xs text-[var(--ink-muted)]">
            No courses added yet. Click “Add Course” to start calculating.
          </p>
        )}
      </div>
    </div>
  );
}
