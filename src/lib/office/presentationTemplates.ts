/**
 * 108 distinct, publication-grade Presentation / PowerPoint templates across 11 categories,
 * paired with 8 switchable theme palettes and 11 deterministic master slide layouts.
 */

export type DeckCategoryId =
  | "pitch-deck"
  | "startup-saas"
  | "academic"
  | "executive"
  | "portfolio"
  | "marketing"
  | "case-study"
  | "timeline"
  | "roadmap"
  | "data-chart"
  | "editorial";

export type MasterLayoutId =
  | "title-hero"
  | "split-media"
  | "three-pillar"
  | "kpi-grid"
  | "timeline-horiz"
  | "comparison"
  | "quote-feature"
  | "chart-bar"
  | "roadmap-lanes"
  | "agenda-numbered"
  | "team-grid";

export type TransitionPreset = "none" | "fade" | "slide-left" | "zoom" | "push-up";

export interface PresentationTheme {
  id: string;
  name: string;
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  border: string;
}

export interface DeckSlide {
  id: string;
  layout: MasterLayoutId;
  kicker: string;
  title: string;
  subtitle: string;
  bullets: string[];
  metrics?: Array<{ label: string; value: string }>;
  speakerNotes: string;
  transition: TransitionPreset;
  mediaDataUrl?: string;
}

export interface PresentationTemplate {
  id: string;
  title: string;
  category: DeckCategoryId;
  defaultThemeId: string;
  summary: string;
  slides: DeckSlide[];
}

export const DECK_CATEGORIES: Array<{ id: DeckCategoryId; label: string }> = [
  { id: "pitch-deck", label: "Pitch Decks" },
  { id: "startup-saas", label: "Startup & SaaS" },
  { id: "academic", label: "Academic Defense" },
  { id: "executive", label: "Executive Reports" },
  { id: "portfolio", label: "Portfolios" },
  { id: "marketing", label: "Marketing" },
  { id: "case-study", label: "Case Studies" },
  { id: "timeline", label: "Timelines" },
  { id: "roadmap", label: "Roadmaps" },
  { id: "data-chart", label: "Data & Charts" },
  { id: "editorial", label: "Minimal Editorial" },
];

export const PRESENTATION_THEMES: PresentationTheme[] = [
  { id: "obsidian-gold", name: "Obsidian Gold", bg: "#0f172a", surface: "#1e293b", ink: "#f8fafc", muted: "#94a3b8", accent: "#f59e0b", accentInk: "#0f172a", border: "#334155" },
  { id: "swiss-editorial", name: "Swiss Editorial", bg: "#faf8f4", surface: "#ffffff", ink: "#111827", muted: "#64748b", accent: "#dc2626", accentInk: "#ffffff", border: "#e2e8f0" },
  { id: "ocean-corp", name: "Ocean Corporate", bg: "#ffffff", surface: "#f0f9ff", ink: "#0f172a", muted: "#475569", accent: "#0284c7", accentInk: "#ffffff", border: "#bae6fd" },
  { id: "emerald-civic", name: "Emerald Civic", bg: "#f7fbf9", surface: "#ffffff", ink: "#064e3b", muted: "#4b6b61", accent: "#059669", accentInk: "#ffffff", border: "#a7f3d0" },
  { id: "indigo-saas", name: "Indigo SaaS", bg: "#111827", surface: "#1f2937", ink: "#f9fafb", muted: "#9ca3af", accent: "#6366f1", accentInk: "#ffffff", border: "#374151" },
  { id: "warm-atelier", name: "Warm Atelier", bg: "#f7f3ed", surface: "#fffdf9", ink: "#292524", muted: "#78716c", accent: "#b45309", accentInk: "#ffffff", border: "#e7e5e4" },
  { id: "slate-minimal", name: "Slate Minimal", bg: "#ffffff", surface: "#f8fafc", ink: "#0f172a", muted: "#64748b", accent: "#0f172a", accentInk: "#ffffff", border: "#e2e8f0" },
  { id: "ruby-keynote", name: "Ruby Keynote", bg: "#1c1917", surface: "#292524", ink: "#fafaf9", muted: "#a8a29e", accent: "#e11d48", accentInk: "#ffffff", border: "#44403c" },
];

export const MASTER_LAYOUTS: Array<{ id: MasterLayoutId; label: string }> = [
  { id: "title-hero", label: "Title Hero" },
  { id: "split-media", label: "Split Text & Media" },
  { id: "three-pillar", label: "3-Pillar Grid" },
  { id: "kpi-grid", label: "KPI Metric Cards" },
  { id: "timeline-horiz", label: "Horizontal Timeline" },
  { id: "comparison", label: "2-Column Comparison" },
  { id: "quote-feature", label: "Featured Quote" },
  { id: "chart-bar", label: "Data Bar Chart" },
  { id: "roadmap-lanes", label: "Roadmap Lanes" },
  { id: "agenda-numbered", label: "Numbered Agenda" },
  { id: "team-grid", label: "Team / Credits" },
];

interface SeedSpec {
  cat: DeckCategoryId;
  prefix: string;
  theme: string;
  titles: string[];
  focus: string;
  kpi: [string, string, string];
  layout: MasterLayoutId;
}

const SEEDS: SeedSpec[] = [
  {
    cat: "pitch-deck",
    prefix: "pitch",
    theme: "obsidian-gold",
    layout: "title-hero",
    focus: "Investor narrative & traction",
    kpi: ["$2.4M ARR", "142% NRR", "18 mo Runway"],
    titles: [
      "Seed Round Investor Deck",
      "Series A Growth Narrative",
      "Hardware & Robotics Pitch",
      "Fintech Lending Platform Deck",
      "Climate Tech Fundraise",
      "Healthtech Diagnostic Pitch",
      "EdTech Campus Expansion",
      "Logistics Marketplace Deck",
      "B2B Payments Pre-Seed",
      "Angel Syndicate One-Pager Deck",
    ],
  },
  {
    cat: "startup-saas",
    prefix: "saas",
    theme: "indigo-saas",
    layout: "kpi-grid",
    focus: "Recurring revenue & product velocity",
    kpi: ["48k MAU", "3.8% Churn", "4.9/5 CSAT"],
    titles: [
      "SaaS Product Launch Deck",
      "Self-Serve PLG Funnel Review",
      "Enterprise Security Brief",
      "Developer API Platform Intro",
      "Freemium to Paid Conversion",
      "Customer Onboarding Playbook",
      "Pricing Tier Architecture",
      "Net Retention Deep Dive",
      "Integration Partner Pitch",
      "Annual Platform Keynote",
    ],
  },
  {
    cat: "academic",
    prefix: "acad",
    theme: "ocean-corp",
    layout: "agenda-numbered",
    focus: "Methodology, findings & citations",
    kpi: ["n = 420", "p < 0.01", "R² = 0.87"],
    titles: [
      "PhD Dissertation Defense",
      "Masters Thesis Proposal",
      "Undergraduate Capstone Review",
      "Peer-Reviewed Paper Seminar",
      "Clinical Trial Readout",
      "Field Survey Findings Deck",
      "Laboratory Equipment Briefing",
      "University Grant Proposal",
      "Curriculum Accreditation Deck",
      "Faculty Colloquium Keynote",
    ],
  },
  {
    cat: "executive",
    prefix: "exec",
    theme: "slate-minimal",
    layout: "three-pillar",
    focus: "Governance, margin & strategic bets",
    kpi: ["+18.4% YoY", "27% EBITDA", "99.4% SLA"],
    titles: [
      "Quarterly Board Meeting Pack",
      "Annual Shareholder Briefing",
      "Operating Plan FY2027",
      "Cost Optimization Program",
      "Regional Expansion Strategy",
      "M&A Integration Readiness",
      "Enterprise Risk Committee",
      "Supply Chain Resilience Brief",
      "Leadership Town Hall Deck",
      "ESG Compliance Summary",
    ],
  },
  {
    cat: "portfolio",
    prefix: "port",
    theme: "warm-atelier",
    layout: "split-media",
    focus: "Craft process, visuals & outcomes",
    kpi: ["24 Shipped", "6 Awards", "11 yrs Exp"],
    titles: [
      "Product Designer Monograph",
      "Architecture Studio Showcase",
      "Brand Identity Portfolio",
      "Editorial Photography Deck",
      "Creative Director Reel Deck",
      "Industrial Design Archive",
      "Frontend Engineer Casebook",
      "Packaging Craft Lookbook",
      "Exhibition Curatorial Deck",
      "Independent Consultancy Intro",
    ],
  },
  {
    cat: "marketing",
    prefix: "mkt",
    theme: "ruby-keynote",
    layout: "comparison",
    focus: "Positioning, funnel & campaign ROI",
    kpi: ["4.2× ROAS", "12.6% CTR", "-34% CAC"],
    titles: [
      "Q4 Campaign Strategy Deck",
      "Brand Refresh Launch Plan",
      "Social Content Calendar Pitch",
      "Influencer Partnership Brief",
      "Event Sponsorship Prospectus",
      "SEO Organic Growth Forecast",
      "Lifecycle Email Architecture",
      "Retail Pop-Up Activation",
      "Go-To-Market Playbook",
      "Media Buying Allocation Deck",
    ],
  },
  {
    cat: "case-study",
    prefix: "case",
    theme: "emerald-civic",
    layout: "quote-feature",
    focus: "Challenge, intervention & measured lift",
    kpi: ["-42% Latency", "+61% Output", "90 Days"],
    titles: [
      "Enterprise Migration Case Study",
      "Civic Services Digitization",
      "Hospital Workflow Turnaround",
      "Retail Checkout Redesign",
      "Manufacturing QA Automation",
      "University LMS Rollout Study",
      "Renewable Grid Pilot Report",
      "Telecom Support Transformation",
      "Public Transit App Case Study",
      "Nonprofit Donor Growth Story",
    ],
  },
  {
    cat: "timeline",
    prefix: "time",
    theme: "swiss-editorial",
    layout: "timeline-horiz",
    focus: "Chronological milestones & ownership",
    kpi: ["Phase 1–4", "16 Weeks", "100% On-Track"],
    titles: [
      "Company History Retrospective",
      "90-Day Launch Countdown",
      "Project Implementation Timeline",
      "Regulatory Compliance Milestones",
      "Multi-Year Transformation Arc",
      "Conference Production Schedule",
      "Product Evolution Chronicle",
      "Onboarding First 100 Days",
      "Construction Phase Tracker",
      "Release Sprint Calendar",
    ],
  },
  {
    cat: "roadmap",
    prefix: "road",
    theme: "indigo-saas",
    layout: "roadmap-lanes",
    focus: "Now, Next & Later engineering lanes",
    kpi: ["12 Epics", "3 Squads", "Q1–Q4"],
    titles: [
      "Annual Product Roadmap",
      "Mobile App Feature Horizon",
      "Platform Reliability Roadmap",
      "Data Infrastructure Evolution",
      "Design System Rollout Plan",
      "International Localization Plan",
      "Enterprise Identity Roadmap",
      "Marketplace Liquidity Plan",
      "Customer Success Automation",
      "Open API Ecosystem Roadmap",
    ],
  },
  {
    cat: "data-chart",
    prefix: "data",
    theme: "ocean-corp",
    layout: "chart-bar",
    focus: "Benchmarks, trends & variance analysis",
    kpi: ["94.2% Acc", "+28% YoY", "12 Markets"],
    titles: [
      "Revenue Cohort Analytics",
      "Market Share Benchmark Deck",
      "Survey Sentiment Breakdown",
      "Regional Sales Performance",
      "Unit Economics Variance Deck",
      "Energy Consumption Telemetry",
      "Web Traffic Acquisition Mix",
      "Support SLA Trend Review",
      "Inventory Turnover Dashboard",
      "Annual Impact Metrics Report",
    ],
  },
  {
    cat: "editorial",
    prefix: "edit",
    theme: "swiss-editorial",
    layout: "team-grid",
    focus: "Quiet hierarchy & generous whitespace",
    kpi: ["Issue 14", "8 Chapters", "Print Ready"],
    titles: [
      "Minimal Manifesto Deck",
      "Architectural Monograph Slides",
      "Museum Exhibition Guide",
      "Design Principles Handbook",
      "Annual Studio Letter",
      "Editorial Essay Companion",
      "Cultural Summit Program",
      "Clean Keynote Starter",
    ],
  },
];

function buildSlidesForTemplate(spec: SeedSpec, title: string, idx: number): DeckSlide[] {
  const s = (n: number) => `${spec.prefix}-${idx + 1}-s${n}`;
  const transitions: TransitionPreset[] = ["fade", "slide-left", "push-up", "zoom"];
  const tr = transitions[idx % transitions.length];

  return [
    {
      id: s(1),
      layout: "title-hero",
      kicker: `${DECK_CATEGORIES.find((c) => c.id === spec.cat)?.label ?? "Deck"} · 2026`,
      title,
      subtitle: `${spec.focus} — structured master slides ready for instant editing and export.`,
      bullets: ["Prepared by Team Lead", "Confidential Review Copy", "Print & Widescreen 16:9"],
      speakerNotes: `Welcome stakeholders and frame the core objective for "${title}".`,
      transition: "fade",
    },
    {
      id: s(2),
      layout: spec.layout === "title-hero" ? "agenda-numbered" : spec.layout,
      kicker: "01 · Core Narrative",
      title: `Key Focus & Evidence`,
      subtitle: `Structured view for ${title.toLowerCase()}.`,
      bullets: [
        "Clear context defining current baseline and constraints",
        "Primary strategic lever backed by verified metrics",
        "Owner assignments and target completion horizon",
      ],
      metrics: [
        { label: "Primary Metric", value: spec.kpi[0] },
        { label: "Trend Indicator", value: spec.kpi[1] },
        { label: "Horizon / Scope", value: spec.kpi[2] },
      ],
      speakerNotes: "Walk through the evidence calmly and connect each bullet to measurable impact.",
      transition: tr,
    },
    {
      id: s(3),
      layout: idx % 2 === 0 ? "chart-bar" : "kpi-grid",
      kicker: "02 · Quantitative Summary",
      title: "Performance Indicators",
      subtitle: "Live editable values — adjust labels and figures directly in the slide editor.",
      bullets: [
        "Baseline Q1: 42",
        "Midpoint Q2: 68",
        "Current Q3: 84",
        "Target Q4: 96",
      ],
      metrics: [
        { label: "Headline", value: spec.kpi[0] },
        { label: "Efficiency", value: spec.kpi[1] },
        { label: "Readiness", value: spec.kpi[2] },
      ],
      speakerNotes: "Highlight the trajectory from baseline to target and flag dependencies.",
      transition: tr,
    },
    {
      id: s(4),
      layout: "timeline-horiz",
      kicker: "03 · Execution Sequence",
      title: "Next Steps & Ownership",
      subtitle: "Deterministic sequence ensuring accountable delivery.",
      bullets: [
        "Phase 1: Alignment & Scope Sign-Off",
        "Phase 2: Build, Review & Pilot Validation",
        "Phase 3: Rollout, Training & Measurement",
        "Phase 4: Retrospective & Next Cycle",
      ],
      speakerNotes: "Confirm decisions required today and assign concrete follow-up dates.",
      transition: "slide-left",
    },
  ];
}

export const PRESENTATION_TEMPLATES: PresentationTemplate[] = SEEDS.flatMap((spec) =>
  spec.titles.map((title, idx) => ({
    id: `${spec.prefix}-${String(idx + 1).padStart(2, "0")}`,
    title,
    category: spec.cat,
    defaultThemeId: spec.theme,
    summary: spec.focus,
    slides: buildSlidesForTemplate(spec, title, idx),
  }))
);

export const PRESENTATION_TEMPLATE_COUNT = PRESENTATION_TEMPLATES.length;

export function getThemeById(id: string): PresentationTheme {
  return PRESENTATION_THEMES.find((t) => t.id === id) ?? PRESENTATION_THEMES[0];
}
