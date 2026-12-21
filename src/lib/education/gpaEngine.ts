/**
 * Configurable global GPA / CGPA & Classification Rule Engine.
 * Zero hardcoded single-institution assumptions: supports Tanzania, Africa,
 * and global university scales, weighted/unweighted units, rounding rules,
 * percentage-to-grade mapping, editable classification tiers, and custom profiles.
 */

export type GpaScaleMode = "points" | "percentage";
export type GpaRoundingMode = "round" | "truncate" | "ceil";
export type GpaRegion = "Tanzania" | "Africa" | "Global" | "Custom";

export interface GradeBand {
  id: string;
  label: string;
  minPercent: number;
  maxPercent: number;
  points: number;
  remark?: string;
}

export interface ClassificationTier {
  id: string;
  label: string;
  minValue: number;
}

export interface GpaInstitutionProfile {
  id: string;
  name: string;
  region: GpaRegion;
  scaleMode: GpaScaleMode;
  maxScale: number;
  unitLabel: string; // e.g. "Credits", "Units", "Credit Hours"
  defaultWeighted: boolean;
  defaultRounding: GpaRoundingMode;
  defaultDecimals: 0 | 1 | 2 | 3 | 4;
  isBuiltIn: boolean;
  gradeBands: GradeBand[];
  classifications: ClassificationTier[];
  note?: string;
}

export interface GpaCourseEntry {
  id: string;
  code?: string;
  name: string;
  credits: number;
  inputMode: "percent" | "letter";
  percentScore: number; // any non-negative numeric score
  letterLabel: string;
  excludeFromGpa?: boolean;
}

export interface GpaCalculationOptions {
  weighted: boolean;
  rounding: GpaRoundingMode;
  decimals: 0 | 1 | 2 | 3 | 4;
  priorCredits?: number;
  priorGpa?: number;
}

export interface GpaCourseResult {
  course: GpaCourseEntry;
  resolvedBand: GradeBand;
  effectiveValue: number; // points (for point scales) or percentage (for % scales)
  weightedContribution: number;
}

export interface GpaCalculationSummary {
  semesterGpa: number;
  formattedSemester: string;
  cumulativeGpa: number;
  formattedCumulative: string;
  totalCredits: number;
  gradedCourses: number;
  totalWeightedPoints: number;
  averagePercent: number | null;
  classification: string;
  cumulativeClassification: string;
  rows: GpaCourseResult[];
}

export const BUILT_IN_GPA_PROFILES: GpaInstitutionProfile[] = [
  {
    id: "tz-udsm-tcu-5",
    name: "Tanzania — UDSM / TCU (5.0 Scale)",
    region: "Tanzania",
    scaleMode: "points",
    maxScale: 5.0,
    unitLabel: "Units",
    defaultWeighted: true,
    defaultRounding: "truncate",
    defaultDecimals: 1,
    isBuiltIn: true,
    note: "Standard Tanzanian university undergraduate 5.0 grading with TCU degree classifications.",
    gradeBands: [
      { id: "b1", label: "A", minPercent: 70, maxPercent: 100, points: 5.0, remark: "Excellent" },
      { id: "b2", label: "B+", minPercent: 60, maxPercent: 69, points: 4.0, remark: "Very Good" },
      { id: "b3", label: "B", minPercent: 50, maxPercent: 59, points: 3.0, remark: "Good" },
      { id: "b4", label: "C", minPercent: 40, maxPercent: 49, points: 2.0, remark: "Satisfactory" },
      { id: "b5", label: "D", minPercent: 35, maxPercent: 39, points: 1.0, remark: "Marginal Fail" },
      { id: "b6", label: "E", minPercent: 0, maxPercent: 34, points: 0.0, remark: "Absolute Fail" },
    ],
    classifications: [
      { id: "c1", label: "First Class Honours", minValue: 4.4 },
      { id: "c2", label: "Upper Second Class", minValue: 3.5 },
      { id: "c3", label: "Lower Second Class", minValue: 2.7 },
      { id: "c4", label: "Pass", minValue: 2.0 },
      { id: "c5", label: "Below Pass / Fail", minValue: 0 },
    ],
  },
  {
    id: "tz-nacte-nta-5",
    name: "Tanzania — NACTVET / NTA (5.0 Scale)",
    region: "Tanzania",
    scaleMode: "points",
    maxScale: 5.0,
    unitLabel: "Credits",
    defaultWeighted: true,
    defaultRounding: "truncate",
    defaultDecimals: 1,
    isBuiltIn: true,
    note: "Common NTA Diploma / Higher Diploma grading scheme used across Tanzanian colleges.",
    gradeBands: [
      { id: "b1", label: "A", minPercent: 75, maxPercent: 100, points: 5.0, remark: "Excellent" },
      { id: "b2", label: "B+", minPercent: 65, maxPercent: 74, points: 4.0, remark: "Good" },
      { id: "b3", label: "B", minPercent: 55, maxPercent: 64, points: 3.0, remark: "Good" },
      { id: "b4", label: "C", minPercent: 45, maxPercent: 54, points: 2.0, remark: "Satisfactory" },
      { id: "b5", label: "D", minPercent: 35, maxPercent: 44, points: 1.0, remark: "Poor" },
      { id: "b6", label: "F", minPercent: 0, maxPercent: 34, points: 0.0, remark: "Fail" },
    ],
    classifications: [
      { id: "c1", label: "First Class", minValue: 4.4 },
      { id: "c2", label: "Upper Second", minValue: 3.5 },
      { id: "c3", label: "Lower Second", minValue: 2.7 },
      { id: "c4", label: "Pass", minValue: 2.0 },
      { id: "c5", label: "Fail", minValue: 0 },
    ],
  },
  {
    id: "ea-makerere-5",
    name: "East Africa — Uganda / Makerere (5.0)",
    region: "Africa",
    scaleMode: "points",
    maxScale: 5.0,
    unitLabel: "Credit Units",
    defaultWeighted: true,
    defaultRounding: "round",
    defaultDecimals: 2,
    isBuiltIn: true,
    note: "Half-point 5.0 scale widely used in Uganda and parts of East Africa.",
    gradeBands: [
      { id: "b1", label: "A", minPercent: 80, maxPercent: 100, points: 5.0, remark: "Exceptional" },
      { id: "b2", label: "B+", minPercent: 75, maxPercent: 79, points: 4.5, remark: "Very Good" },
      { id: "b3", label: "B", minPercent: 70, maxPercent: 74, points: 4.0, remark: "Good" },
      { id: "b4", label: "C+", minPercent: 65, maxPercent: 69, points: 3.5, remark: "Fairly Good" },
      { id: "b5", label: "C", minPercent: 60, maxPercent: 64, points: 3.0, remark: "Fair" },
      { id: "b6", label: "D+", minPercent: 55, maxPercent: 59, points: 2.5, remark: "Pass" },
      { id: "b7", label: "D", minPercent: 50, maxPercent: 54, points: 2.0, remark: "Marginal Pass" },
      { id: "b8", label: "E", minPercent: 45, maxPercent: 49, points: 1.5, remark: "Marginal Fail" },
      { id: "b9", label: "F", minPercent: 0, maxPercent: 44, points: 0.0, remark: "Fail" },
    ],
    classifications: [
      { id: "c1", label: "First Class Honours", minValue: 4.4 },
      { id: "c2", label: "Second Class (Upper)", minValue: 3.6 },
      { id: "c3", label: "Second Class (Lower)", minValue: 2.8 },
      { id: "c4", label: "Pass", minValue: 2.0 },
      { id: "c5", label: "Fail", minValue: 0 },
    ],
  },
  {
    id: "ng-nuc-5",
    name: "Nigeria — NUC (5.0 Scale)",
    region: "Africa",
    scaleMode: "points",
    maxScale: 5.0,
    unitLabel: "Units",
    defaultWeighted: true,
    defaultRounding: "round",
    defaultDecimals: 2,
    isBuiltIn: true,
    note: "Standard Nigerian Universities Commission 5.0 CGPA scale.",
    gradeBands: [
      { id: "b1", label: "A", minPercent: 70, maxPercent: 100, points: 5.0, remark: "Excellent" },
      { id: "b2", label: "B", minPercent: 60, maxPercent: 69, points: 4.0, remark: "Very Good" },
      { id: "b3", label: "C", minPercent: 50, maxPercent: 59, points: 3.0, remark: "Good" },
      { id: "b4", label: "D", minPercent: 45, maxPercent: 49, points: 2.0, remark: "Fair" },
      { id: "b5", label: "E", minPercent: 40, maxPercent: 44, points: 1.0, remark: "Pass" },
      { id: "b6", label: "F", minPercent: 0, maxPercent: 39, points: 0.0, remark: "Fail" },
    ],
    classifications: [
      { id: "c1", label: "First Class", minValue: 4.5 },
      { id: "c2", label: "Second Class Upper (2:1)", minValue: 3.5 },
      { id: "c3", label: "Second Class Lower (2:2)", minValue: 2.4 },
      { id: "c4", label: "Third Class", minValue: 1.5 },
      { id: "c5", label: "Pass", minValue: 1.0 },
      { id: "c6", label: "Fail", minValue: 0 },
    ],
  },
  {
    id: "gh-ug-4",
    name: "Ghana — University (4.0 Scale)",
    region: "Africa",
    scaleMode: "points",
    maxScale: 4.0,
    unitLabel: "Credits",
    defaultWeighted: true,
    defaultRounding: "round",
    defaultDecimals: 2,
    isBuiltIn: true,
    note: "4.0 scale patterned after Ghanaian public universities.",
    gradeBands: [
      { id: "b1", label: "A", minPercent: 80, maxPercent: 100, points: 4.0, remark: "Outstanding" },
      { id: "b2", label: "B+", minPercent: 75, maxPercent: 79, points: 3.5, remark: "Very Good" },
      { id: "b3", label: "B", minPercent: 70, maxPercent: 74, points: 3.0, remark: "Good" },
      { id: "b4", label: "C+", minPercent: 65, maxPercent: 69, points: 2.5, remark: "Fairly Good" },
      { id: "b5", label: "C", minPercent: 60, maxPercent: 64, points: 2.0, remark: "Average" },
      { id: "b6", label: "D+", minPercent: 55, maxPercent: 59, points: 1.5, remark: "Below Average" },
      { id: "b7", label: "D", minPercent: 50, maxPercent: 54, points: 1.0, remark: "Marginal Pass" },
      { id: "b8", label: "E", minPercent: 45, maxPercent: 49, points: 0.5, remark: "Unsatisfactory" },
      { id: "b9", label: "F", minPercent: 0, maxPercent: 44, points: 0.0, remark: "Fail" },
    ],
    classifications: [
      { id: "c1", label: "First Class", minValue: 3.6 },
      { id: "c2", label: "Second Class Upper", minValue: 3.0 },
      { id: "c3", label: "Second Class Lower", minValue: 2.0 },
      { id: "c4", label: "Third Class", minValue: 1.5 },
      { id: "c5", label: "Pass", minValue: 1.0 },
      { id: "c6", label: "Fail", minValue: 0 },
    ],
  },
  {
    id: "global-us-4",
    name: "US Standard (4.0 Scale)",
    region: "Global",
    scaleMode: "points",
    maxScale: 4.0,
    unitLabel: "Credit Hours",
    defaultWeighted: true,
    defaultRounding: "round",
    defaultDecimals: 2,
    isBuiltIn: true,
    note: "Classic US plus/minus 4.0 GPA with Latin Honours tiers.",
    gradeBands: [
      { id: "b1", label: "A", minPercent: 93, maxPercent: 100, points: 4.0 },
      { id: "b2", label: "A-", minPercent: 90, maxPercent: 92, points: 3.7 },
      { id: "b3", label: "B+", minPercent: 87, maxPercent: 89, points: 3.3 },
      { id: "b4", label: "B", minPercent: 83, maxPercent: 86, points: 3.0 },
      { id: "b5", label: "B-", minPercent: 80, maxPercent: 82, points: 2.7 },
      { id: "b6", label: "C+", minPercent: 77, maxPercent: 79, points: 2.3 },
      { id: "b7", label: "C", minPercent: 73, maxPercent: 76, points: 2.0 },
      { id: "b8", label: "C-", minPercent: 70, maxPercent: 72, points: 1.7 },
      { id: "b9", label: "D", minPercent: 60, maxPercent: 69, points: 1.0 },
      { id: "b10", label: "F", minPercent: 0, maxPercent: 59, points: 0.0 },
    ],
    classifications: [
      { id: "c1", label: "Summa Cum Laude", minValue: 3.9 },
      { id: "c2", label: "Magna Cum Laude", minValue: 3.7 },
      { id: "c3", label: "Cum Laude", minValue: 3.5 },
      { id: "c4", label: "Good Standing", minValue: 2.0 },
      { id: "c5", label: "Academic Probation", minValue: 0 },
    ],
  },
  {
    id: "global-ca-433",
    name: "Canada (4.33 Scale)",
    region: "Global",
    scaleMode: "points",
    maxScale: 4.33,
    unitLabel: "Credits",
    defaultWeighted: true,
    defaultRounding: "round",
    defaultDecimals: 2,
    isBuiltIn: true,
    note: "4.33 maximum scale with A+ distinction.",
    gradeBands: [
      { id: "b1", label: "A+", minPercent: 90, maxPercent: 100, points: 4.33 },
      { id: "b2", label: "A", minPercent: 85, maxPercent: 89, points: 4.0 },
      { id: "b3", label: "A-", minPercent: 80, maxPercent: 84, points: 3.67 },
      { id: "b4", label: "B+", minPercent: 77, maxPercent: 79, points: 3.33 },
      { id: "b5", label: "B", minPercent: 73, maxPercent: 76, points: 3.0 },
      { id: "b6", label: "B-", minPercent: 70, maxPercent: 72, points: 2.67 },
      { id: "b7", label: "C+", minPercent: 67, maxPercent: 69, points: 2.33 },
      { id: "b8", label: "C", minPercent: 63, maxPercent: 66, points: 2.0 },
      { id: "b9", label: "D", minPercent: 50, maxPercent: 62, points: 1.0 },
      { id: "b10", label: "F", minPercent: 0, maxPercent: 49, points: 0.0 },
    ],
    classifications: [
      { id: "c1", label: "First Class with Distinction", minValue: 3.9 },
      { id: "c2", label: "First Class", minValue: 3.5 },
      { id: "c3", label: "Second Class", minValue: 2.7 },
      { id: "c4", label: "Pass", minValue: 2.0 },
      { id: "c5", label: "Fail", minValue: 0 },
    ],
  },
  {
    id: "global-10",
    name: "India / Global (10.0 CGPA Scale)",
    region: "Global",
    scaleMode: "points",
    maxScale: 10.0,
    unitLabel: "Credits",
    defaultWeighted: true,
    defaultRounding: "round",
    defaultDecimals: 2,
    isBuiltIn: true,
    note: "10-point grading system common across South Asia and international programs.",
    gradeBands: [
      { id: "b1", label: "O", minPercent: 90, maxPercent: 100, points: 10.0, remark: "Outstanding" },
      { id: "b2", label: "A+", minPercent: 80, maxPercent: 89, points: 9.0, remark: "Excellent" },
      { id: "b3", label: "A", minPercent: 70, maxPercent: 79, points: 8.0, remark: "Very Good" },
      { id: "b4", label: "B+", minPercent: 60, maxPercent: 69, points: 7.0, remark: "Good" },
      { id: "b5", label: "B", minPercent: 50, maxPercent: 59, points: 6.0, remark: "Above Average" },
      { id: "b6", label: "C", minPercent: 40, maxPercent: 49, points: 5.0, remark: "Pass" },
      { id: "b7", label: "F", minPercent: 0, maxPercent: 39, points: 0.0, remark: "Fail" },
    ],
    classifications: [
      { id: "c1", label: "First Class with Distinction", minValue: 8.0 },
      { id: "c2", label: "First Class", minValue: 6.5 },
      { id: "c3", label: "Second Class", minValue: 5.5 },
      { id: "c4", label: "Pass", minValue: 4.0 },
      { id: "c5", label: "Fail", minValue: 0 },
    ],
  },
  {
    id: "global-uk-percent",
    name: "UK / Percentage Honours (100%)",
    region: "Global",
    scaleMode: "percentage",
    maxScale: 100,
    unitLabel: "Credits",
    defaultWeighted: true,
    defaultRounding: "round",
    defaultDecimals: 1,
    isBuiltIn: true,
    note: "Direct percentage average mapped to UK & Commonwealth Honours classifications.",
    gradeBands: [
      { id: "b1", label: "First (1st)", minPercent: 70, maxPercent: 100, points: 70 },
      { id: "b2", label: "Upper Second (2:1)", minPercent: 60, maxPercent: 69, points: 60 },
      { id: "b3", label: "Lower Second (2:2)", minPercent: 50, maxPercent: 59, points: 50 },
      { id: "b4", label: "Third (3rd)", minPercent: 40, maxPercent: 49, points: 40 },
      { id: "b5", label: "Fail", minPercent: 0, maxPercent: 39, points: 0 },
    ],
    classifications: [
      { id: "c1", label: "First Class Honours (1st)", minValue: 70 },
      { id: "c2", label: "Upper Second Class (2:1)", minValue: 60 },
      { id: "c3", label: "Lower Second Class (2:2)", minValue: 50 },
      { id: "c4", label: "Third Class Honours (3rd)", minValue: 40 },
      { id: "c5", label: "Fail", minValue: 0 },
    ],
  },
];

export function cloneProfile(profile: GpaInstitutionProfile): GpaInstitutionProfile {
  return {
    ...profile,
    gradeBands: profile.gradeBands.map((b) => ({ ...b })),
    classifications: profile.classifications.map((c) => ({ ...c })),
  };
}

export function sanitizeNonNegative(value: unknown, fallback = 0): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

export function sanitizePositiveScale(value: unknown, fallback = 4): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return n;
}

export function rescaleProfileToMax(
  profile: GpaInstitutionProfile,
  newMaxRaw: number
): GpaInstitutionProfile {
  const oldMax = sanitizePositiveScale(profile.maxScale, 4);
  const newMax = sanitizePositiveScale(newMaxRaw, oldMax);
  const ratio = newMax / oldMax;
  const round2 = (n: number) => Math.round(n * 100) / 100;
  return {
    ...cloneProfile(profile),
    maxScale: newMax,
    gradeBands: profile.gradeBands.map((b) => ({
      ...b,
      points: round2(sanitizeNonNegative(b.points) * ratio),
    })),
    classifications: profile.classifications.map((c) => ({
      ...c,
      minValue: round2(sanitizeNonNegative(c.minValue) * ratio),
    })),
  };
}

export function applyRounding(
  value: number,
  mode: GpaRoundingMode,
  decimals: number
): number {
  const safeDecimals = Math.max(0, Math.min(6, Math.round(Number(decimals) || 0)));
  const factor = Math.pow(10, safeDecimals);
  const safe = Number.isFinite(value) ? value : 0;
  // Tiny epsilon prevents floating-point surprises like 3.4999999999999996
  if (mode === "truncate") return Math.floor(safe * factor + 1e-9) / factor;
  if (mode === "ceil") return Math.ceil(safe * factor - 1e-9) / factor;
  return Math.round((safe + 1e-9) * factor) / factor;
}

export function resolveGradeBand(
  course: GpaCourseEntry,
  bands: GradeBand[]
): GradeBand {
  const sorted = [...bands].sort((a, b) => b.minPercent - a.minPercent);
  const fallback = sorted[sorted.length - 1] ?? {
    id: "fallback",
    label: "F",
    minPercent: 0,
    maxPercent: 100,
    points: 0,
  };
  if (course.inputMode === "letter") {
    const exact = bands.find(
      (b) => b.label.trim().toLowerCase() === course.letterLabel.trim().toLowerCase()
    );
    if (exact) return exact;
  }
  const score = sanitizeNonNegative(course.percentScore, 0);
  return (
    sorted.find((b) => score >= b.minPercent && score <= b.maxPercent) ??
    sorted.find((b) => score >= b.minPercent) ??
    fallback
  );
}

export function resolveClassification(
  value: number,
  tiers: ClassificationTier[]
): string {
  const sorted = [...tiers].sort((a, b) => b.minValue - a.minValue);
  return sorted.find((t) => value >= t.minValue)?.label ?? "Unclassified";
}

export function calculateGpa(
  courses: GpaCourseEntry[],
  profile: GpaInstitutionProfile,
  options: GpaCalculationOptions
): GpaCalculationSummary {
  const rows: GpaCourseResult[] = [];
  let weightSum = 0;
  let weightedPointsSum = 0;
  let percentSum = 0;
  let percentCount = 0;

  for (const course of courses) {
    if (course.excludeFromGpa) continue;
    const band = resolveGradeBand(course, profile.gradeBands);
    const weight = options.weighted ? sanitizeNonNegative(course.credits, 0) : 1;
    const rawScore = sanitizeNonNegative(course.percentScore, 0);
    const effectiveValue =
      profile.scaleMode === "percentage"
        ? course.inputMode === "percent"
          ? rawScore
          : (sanitizeNonNegative(band.minPercent) + sanitizeNonNegative(band.maxPercent)) / 2
        : sanitizeNonNegative(band.points, 0);

    const weightedContribution = weight * effectiveValue;
    weightSum += weight;
    weightedPointsSum += weightedContribution;

    if (course.inputMode === "percent") {
      percentSum += rawScore;
      percentCount += 1;
    }

    rows.push({
      course,
      resolvedBand: band,
      effectiveValue,
      weightedContribution,
    });
  }

  const rawSemester = weightSum > 0 ? weightedPointsSum / weightSum : 0;
  const semesterGpa = applyRounding(rawSemester, options.rounding, options.decimals);

  const priorCredits = sanitizeNonNegative(options.priorCredits, 0);
  const priorGpa = sanitizeNonNegative(options.priorGpa, 0);
  const combinedWeight = weightSum + (options.weighted ? priorCredits : 0);
  const rawCumulative =
    options.weighted && priorCredits > 0 && combinedWeight > 0
      ? (weightedPointsSum + priorCredits * priorGpa) / combinedWeight
      : rawSemester;
  const cumulativeGpa = applyRounding(rawCumulative, options.rounding, options.decimals);

  return {
    semesterGpa,
    formattedSemester: semesterGpa.toFixed(options.decimals),
    cumulativeGpa,
    formattedCumulative: cumulativeGpa.toFixed(options.decimals),
    totalCredits: weightSum,
    gradedCourses: rows.length,
    totalWeightedPoints: weightedPointsSum,
    averagePercent: percentCount > 0 ? percentSum / percentCount : null,
    classification: resolveClassification(semesterGpa, profile.classifications),
    cumulativeClassification: resolveClassification(cumulativeGpa, profile.classifications),
    rows,
  };
}

export function validateProfileRules(profile: GpaInstitutionProfile): string[] {
  const warnings: string[] = [];
  if (!Number.isFinite(profile.maxScale) || profile.maxScale <= 0) {
    warnings.push("Max scale must be a positive number greater than 0.");
  }
  if (profile.gradeBands.length === 0) {
    warnings.push("Add at least one grade band.");
    return warnings;
  }
  for (const band of profile.gradeBands) {
    if (!Number.isFinite(band.points) || band.points < 0) {
      warnings.push(`Grade "${band.label}" points must be a valid non-negative number.`);
    }
    if (!Number.isFinite(band.minPercent) || band.minPercent < 0) {
      warnings.push(`Grade "${band.label}" min score must be non-negative.`);
    }
    if (!Number.isFinite(band.maxPercent) || band.maxPercent < 0) {
      warnings.push(`Grade "${band.label}" max score must be non-negative.`);
    }
  }
  for (const tier of profile.classifications) {
    if (!Number.isFinite(tier.minValue) || tier.minValue < 0) {
      warnings.push(`Classification "${tier.label}" threshold must be a non-negative number.`);
    }
  }
  const sorted = [...profile.gradeBands].sort((a, b) => b.minPercent - a.minPercent);
  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    if (cur.minPercent > cur.maxPercent) {
      warnings.push(`Grade "${cur.label}" has min score above max score.`);
    }
    if (i > 0) {
      const prev = sorted[i - 1];
      if (cur.maxPercent >= prev.minPercent) {
        warnings.push(`Overlap between "${prev.label}" and "${cur.label}".`);
      } else if (cur.maxPercent + 1 < prev.minPercent) {
        warnings.push(`Gap between ${cur.maxPercent} and ${prev.minPercent}.`);
      }
    }
  }
  return warnings;
}

export function defaultStarterCourses(profile: GpaInstitutionProfile): GpaCourseEntry[] {
  const firstLabel = profile.gradeBands[0]?.label ?? "A";
  const secondLabel = profile.gradeBands[1]?.label ?? firstLabel;
  const thirdLabel = profile.gradeBands[2]?.label ?? secondLabel;
  return [
    {
      id: "c-1",
      code: "CS 101",
      name: "Mathematics & Logic",
      credits: 4,
      inputMode: "percent",
      percentScore: 78,
      letterLabel: firstLabel,
    },
    {
      id: "c-2",
      code: "CS 102",
      name: "Computer Systems",
      credits: 3,
      inputMode: "percent",
      percentScore: 67,
      letterLabel: secondLabel,
    },
    {
      id: "c-3",
      code: "PH 105",
      name: "Applied Physics",
      credits: 3,
      inputMode: "letter",
      percentScore: 60,
      letterLabel: thirdLabel,
    },
  ];
}
