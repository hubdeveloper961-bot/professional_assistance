/**
 * Expanded deterministic template library for NagaFile Creative Studio.
 * 22 Poster + 22 Logo + 22 Banner = 66 grid-locked, zero-overflow design templates.
 * Every template produces a valid DesignProject with explicit coordinates, safe margins,
 * clean typography, and balanced contrast. 100% client-side.
 */

import {
  DEFAULT_AUTO_LAYOUT,
  DEFAULT_TOKENS,
  createLayer,
  normalizeFrameLayers,
  type DesignFrame,
  type DesignLayer,
  type DesignProject,
  type DeviceShellId,
  type TemplatePresetId,
} from "@/src/lib/design/templateHydrator";

export type CreativeCategoryId = "poster" | "logo" | "banner";

export interface CreativeTemplateDef {
  id: string;
  name: string;
  category: CreativeCategoryId;
  subcategory: string;
  tags: string[];
  description: string;
  aspectLabel: string;
  width: number;
  height: number;
  bg: string;
  accent: string;
  ink: string;
  bgGradient?: { from: string; to: string; angle: number };
  previewTitle: string;
  previewSubtitle: string;
  build: () => DesignProject;
}

export interface CustomSavedTemplate {
  id: string;
  name: string;
  category: CreativeCategoryId;
  createdAt: string;
  project: DesignProject;
}

const FONT_DISPLAY = "'Plus Jakarta Sans', 'DM Sans', system-ui, sans-serif";
const FONT_BODY = "'DM Sans', 'Plus Jakarta Sans', system-ui, sans-serif";
const FONT_SERIF = "Georgia, 'Times New Roman', serif";
const FONT_MONO = "'JetBrains Mono', ui-monospace, monospace";

function makeProject(
  id: string,
  name: string,
  presetId: TemplatePresetId,
  width: number,
  height: number,
  safeMargin: number,
  deviceShell: DeviceShellId,
  background: string,
  layers: DesignLayer[],
  bgGradient?: { from: string; to: string; angle: number }
): DesignProject {
  const frameId = `frame-${id}`;
  const frame: DesignFrame = normalizeFrameLayers({
    id: frameId,
    name,
    category: presetId,
    deviceShell,
    width,
    height,
    safeMargin,
    background,
    bgGradient,
    autoLayout: { ...DEFAULT_AUTO_LAYOUT, padding: safeMargin },
    layers: layers.map((layer, idx) => ({ ...layer, id: `${frameId}-l${idx + 1}` })),
  });
  return {
    version: "1.0",
    name,
    presetId,
    activeFrameId: frameId,
    tokens: DEFAULT_TOKENS,
    frames: [frame],
  };
}

// ---------- Deterministic Poster Archetype Builders (22 Posters) ----------
interface PosterSpec {
  id: string;
  name: string;
  subcategory: string;
  tags: string[];
  description: string;
  variant: "editorial" | "split-band" | "minimal" | "dark-stage" | "framed" | "typographic";
  bg: string;
  panel: string;
  accent: string;
  ink: string;
  muted: string;
  kicker: string;
  headline: string;
  subline: string;
  metaLeftLabel: string;
  metaLeftVal: string;
  metaMidLabel: string;
  metaMidVal: string;
  metaRightLabel: string;
  metaRightVal: string;
  highlights: string;
  cta: string;
  footer: string;
  serif?: boolean;
  gradientTo?: string;
}

const POSTER_SPECS: PosterSpec[] = [
  {
    id: "poster-tech-summit",
    name: "Innovation Summit",
    subcategory: "Events",
    tags: ["event", "conference", "tech", "modern"],
    description: "Editorial summit poster with clean 3-column date/venue grid and dark program block.",
    variant: "editorial",
    bg: "#f8fafc",
    panel: "#0f172a",
    accent: "#0f766e",
    ink: "#0f172a",
    muted: "#475569",
    kicker: "ANNUAL CONFERENCE · 2026",
    headline: "Future Ready\nSystems\nSummit",
    subline: "Keynotes, labs, and product clinics for builders and leaders.",
    metaLeftLabel: "DATE",
    metaLeftVal: "14–15 Oct\n2026",
    metaMidLabel: "VENUE",
    metaMidVal: "Civic Hall\nDar es Salaam",
    metaRightLabel: "DOORS",
    metaRightVal: "08:30 EAT\nOpen Pass",
    highlights: "01. Applied systems architecture\n02. Local-first tools & reliability\n03. Live design reviews & clinic",
    cta: "REGISTER NOW",
    footer: "example.org/summit  ·  events@example.org",
  },
  {
    id: "poster-flash-sale",
    name: "Weekend Promo Sale",
    subcategory: "Promo",
    tags: ["promo", "sale", "retail", "bold"],
    description: "High-impact discount promotion with crisp offer panel and bold CTA.",
    variant: "split-band",
    bg: "#09090b",
    panel: "#facc15",
    accent: "#dc2626",
    ink: "#fafafa",
    muted: "#a1a1aa",
    kicker: "LIMITED TIME OFFER",
    headline: "Save Up To\n40% Off\nSelected Stock",
    subline: "Valid in-store and online while supplies last.",
    metaLeftLabel: "STARTS",
    metaLeftVal: "Friday\n09:00 AM",
    metaMidLabel: "ENDS",
    metaMidVal: "Sunday\n08:00 PM",
    metaRightLabel: "CODE",
    metaRightVal: "SAVE40\nAt Checkout",
    highlights: "Electronics, office supplies, print packages, and studio accessories included.",
    cta: "SHOP NOW",
    footer: "Plot 24 Market St  ·  +255 700 000 100",
    gradientTo: "#18181b",
  },
  {
    id: "poster-university-open-day",
    name: "University Open Day",
    subcategory: "Education",
    tags: ["education", "campus", "academic", "clean"],
    description: "Structured academic campus poster suited for admissions and student outreach.",
    variant: "framed",
    bg: "#f8fafc",
    panel: "#1e3a8a",
    accent: "#b45309",
    ink: "#0f172a",
    muted: "#334155",
    kicker: "ACADEMIC ADMISSIONS",
    headline: "Campus\nOpen Day\n& Tours",
    subline: "Explore faculties, meet lecturers, and review scholarship pathways.",
    metaLeftLabel: "DATE",
    metaLeftVal: "22 August\n2026",
    metaMidLabel: "LOCATION",
    metaMidVal: "Main Quadrangle\nHall B",
    metaRightLabel: "ENTRY",
    metaRightVal: "Free Entry\nAll Students",
    highlights: "Lab demonstrations · Admissions desk · Career counseling · Parent briefing",
    cta: "BOOK A SEAT",
    footer: "admissions@university.edu  ·  +255 22 000 000",
    serif: true,
  },
  {
    id: "poster-corporate-townhall",
    name: "Corporate Town Hall",
    subcategory: "Corporate",
    tags: ["corporate", "business", "minimal", "internal"],
    description: "Executive internal briefing poster with refined neutral hierarchy.",
    variant: "minimal",
    bg: "#ffffff",
    panel: "#0f172a",
    accent: "#2563eb",
    ink: "#0f172a",
    muted: "#475569",
    kicker: "QUARTERLY BRIEFING · Q4",
    headline: "Strategy &\nOperations\nTown Hall",
    subline: "Annual results, roadmap priorities, and open Q&A with leadership.",
    metaLeftLabel: "WHEN",
    metaLeftVal: "Thu 19 Nov\n14:00 EAT",
    metaMidLabel: "ROOM",
    metaMidVal: "Boardroom A\nLevel 4",
    metaRightLabel: "REMOTE",
    metaRightVal: "Stream Link\nIn Calendar",
    highlights: "Please submit questions 24 hours in advance to internal-comms@company.org.",
    cta: "CONFIRM RSVP",
    footer: "Internal Communications  ·  Confidential",
  },
  {
    id: "poster-music-night",
    name: "Acoustic Live Night",
    subcategory: "Events",
    tags: ["event", "concert", "music", "dark"],
    description: "Atmospheric concert poster with stage headline and balanced set times.",
    variant: "dark-stage",
    bg: "#09090b",
    panel: "#18181b",
    accent: "#10b981",
    ink: "#f8fafc",
    muted: "#a1a1aa",
    kicker: "LIVE MUSIC SESSIONS",
    headline: "Acoustic\nSessions\nAfter Dark",
    subline: "Three live local ensembles performing stripped-back original sets.",
    metaLeftLabel: "DOORS",
    metaLeftVal: "18:30 EAT\nShow 19:30",
    metaMidLabel: "VENUE",
    metaMidVal: "Garden Stage\nMsasani",
    metaRightLabel: "TICKETS",
    metaRightVal: "TZS 20,000\nAt Gate",
    highlights: "19:30 Opening Duo  ·  20:30 Main Trio  ·  21:45 Guest Showcase",
    cta: "GET TICKETS",
    footer: "All ages welcome  ·  Refreshments available",
    gradientTo: "#064e3b",
  },
  {
    id: "poster-editorial-exhibition",
    name: "Gallery Exhibition",
    subcategory: "Bold Editorial",
    tags: ["editorial", "art", "minimal", "serif"],
    description: "Museum-grade exhibition poster featuring serif headline and framed border.",
    variant: "framed",
    bg: "#faf8f5",
    panel: "#1c1917",
    accent: "#9f1239",
    ink: "#1c1917",
    muted: "#57534e",
    kicker: "CONTEMPORARY ARCHIVE",
    headline: "Forms of\nEveryday\nCraft",
    subline: "A curated retrospective of printmaking, textiles, and civic graphics.",
    metaLeftLabel: "OPENING",
    metaLeftVal: "06 Nov\n17:00 EAT",
    metaMidLabel: "RUN DATES",
    metaMidVal: "Nov 06 –\nDec 20",
    metaRightLabel: "GALLERY",
    metaRightVal: "Annex II\nFree Entry",
    highlights: "Guided curator walks every Saturday at 11:00 AM. Catalog available at desk.",
    cta: "VIEW SCHEDULE",
    footer: "Civic Art Archive  ·  Tuesday–Sunday 10:00–18:00",
    serif: true,
  },
  {
    id: "poster-workshop-design",
    name: "Design Grid Workshop",
    subcategory: "Education",
    tags: ["workshop", "education", "design", "editorial"],
    description: "Typographic workshop poster built around strict Swiss columns.",
    variant: "typographic",
    bg: "#f4f4f5",
    panel: "#09090b",
    accent: "#ea580c",
    ink: "#09090b",
    muted: "#52525b",
    kicker: "HANDS-ON INTENSIVE",
    headline: "Grid,\nType &\nLayout",
    subline: "One-day practical lab covering posters, A4 reports, and print proofing.",
    metaLeftLabel: "COHORT",
    metaLeftVal: "24 Seats\nMax Capacity",
    metaMidLabel: "DATE",
    metaMidVal: "Saturday\n09:30–16:00",
    metaRightLabel: "FEE",
    metaRightVal: "Materials\nIncluded",
    highlights: "Bring a laptop. Walk away with 4 print-ready PDF templates and a grid guide.",
    cta: "ENROLL NOW",
    footer: "Studio Lab 3  ·  workshops@example.org",
  },
  {
    id: "poster-product-launch",
    name: "Product Launch Keynote",
    subcategory: "Corporate",
    tags: ["launch", "corporate", "minimal", "social"],
    description: "Clean modern launch announcement with crisp contrast and single focal CTA.",
    variant: "dark-stage",
    bg: "#0f172a",
    panel: "#1e293b",
    accent: "#38bdf8",
    ink: "#f8fafc",
    muted: "#cbd5e1",
    kicker: "RELEASE BRIEFING",
    headline: "Introducing\nWorkspace\nEdition 3",
    subline: "Faster local exports, expanded templates, and reliable offline tools.",
    metaLeftLabel: "LIVE DATE",
    metaLeftVal: "12 Jan\n2027",
    metaMidLabel: "FORMAT",
    metaMidVal: "Live Demo\n+ Q&A",
    metaRightLabel: "ACCESS",
    metaRightVal: "Open Stream\nFree RSVP",
    highlights: "See full walkthroughs of print templates, media tools, and batch workflows.",
    cta: "WATCH LIVE",
    footer: "example.org/launch  ·  Press kit available",
    gradientTo: "#1e3a8a",
  },
  {
    id: "poster-charity-run",
    name: "Community Charity Run",
    subcategory: "Events",
    tags: ["event", "community", "sports", "promo"],
    description: "Energetic 5K/10K run poster with clear route, time, and registration blocks.",
    variant: "split-band",
    bg: "#ecfdf5",
    panel: "#065f46",
    accent: "#059669",
    ink: "#064e3b",
    muted: "#047857",
    kicker: "COMMUNITY FUNDRAISER",
    headline: "Run For\nClean Water\n5K & 10K",
    subline: "Every entry supports neighborhood boreholes and school hygiene kits.",
    metaLeftLabel: "FLAG-OFF",
    metaLeftVal: "06:30 AM\nSharp",
    metaMidLabel: "START",
    metaMidVal: "Seafront\nPromenade",
    metaRightLabel: "KIT PICKUP",
    metaRightVal: "Friday\n10:00–17:00",
    highlights: "Water stations every 2 km · Finisher medals · Medical team on route",
    cta: "JOIN THE RUN",
    footer: "register@cleanwater-run.org  ·  #RunForWater",
  },
  {
    id: "poster-webinar-series",
    name: "Executive Webinar",
    subcategory: "Corporate",
    tags: ["webinar", "online", "corporate", "social"],
    description: "Crisp online seminar poster tailored for LinkedIn and email promos.",
    variant: "editorial",
    bg: "#ffffff",
    panel: "#1e293b",
    accent: "#0369a1",
    ink: "#0f172a",
    muted: "#475569",
    kicker: "FREE ONLINE WEBINAR",
    headline: "Scaling\nSmall Teams\nWith Process",
    subline: "Practical playbooks for documentation, budgets, and weekly cadence.",
    metaLeftLabel: "DATE",
    metaLeftVal: "28 Oct\n2026",
    metaMidLabel: "TIME",
    metaMidVal: "15:00 EAT\n60 Minutes",
    metaRightLabel: "HOST",
    metaRightVal: "Operations\nRoundtable",
    highlights: "01. Standard operating checklists\n02. Fast quarterly reviews\n03. Live Q&A",
    cta: "SAVE MY SPOT",
    footer: "Recording sent to all registrants  ·  example.org",
  },
  {
    id: "poster-cafe-menu",
    name: "Roastery Specials Menu",
    subcategory: "Promo",
    tags: ["promo", "food", "minimal", "editorial"],
    description: "Minimal cafe board poster with serif typography and airy spacing.",
    variant: "framed",
    bg: "#faf6f0",
    panel: "#292524",
    accent: "#b45309",
    ink: "#1c1917",
    muted: "#57534e",
    kicker: "MORNING ROASTERY",
    headline: "Seasonal\nPour-Over\n& Bakery",
    subline: "Single-origin beans roasted weekly and paired with fresh pastries.",
    metaLeftLabel: "ESPRESSO",
    metaLeftVal: "Flat White\nCortado",
    metaMidLabel: "FILTER",
    metaMidVal: "V60 Pour\nCold Brew",
    metaRightLabel: "HOURS",
    metaRightVal: "Daily\n07:00–19:00",
    highlights: "Ask at the counter for whole-bean bags, oat milk options, and morning combo pricing.",
    cta: "VISIT US TODAY",
    footer: "Harbor Lane 12  ·  Freshly roasted every Tuesday",
    serif: true,
  },
  {
    id: "poster-social-quote",
    name: "Minimal Quote Poster",
    subcategory: "Minimalist",
    tags: ["minimal", "social", "typography", "clean"],
    description: "Quiet, balanced typographic print poster for studios and classrooms.",
    variant: "minimal",
    bg: "#f4f4f5",
    panel: "#18181b",
    accent: "#52525b",
    ink: "#09090b",
    muted: "#52525b",
    kicker: "STUDIO PRINCIPLE NO. 04",
    headline: "Clarity is\nkindness\nin every\nlayout.",
    subline: "Leave room for the message to breathe before adding decoration.",
    metaLeftLabel: "SERIES",
    metaLeftVal: "Monograph\nEdition",
    metaMidLabel: "FORMAT",
    metaMidVal: "A3 / A4\nPrint Ready",
    metaRightLabel: "ARCHIVE",
    metaRightVal: "2026\nCollection",
    highlights: "Set in geometric sans with disciplined margins and high-contrast ink.",
    cta: "DOWNLOAD PRINT",
    footer: "Design Fundamentals  ·  Edition of 100",
  },
  {
    id: "poster-book-club",
    name: "Monthly Book Club",
    subcategory: "Education",
    tags: ["education", "community", "editorial", "serif"],
    description: "Warm literary gathering poster with clean schedule metadata.",
    variant: "framed",
    bg: "#f8f7f4",
    panel: "#312e81",
    accent: "#4338ca",
    ink: "#1e1b4b",
    muted: "#475569",
    kicker: "CITY READERS CIRCLE",
    headline: "October\nBook Club\nGathering",
    subline: "An open evening conversation on modern essays and short fiction.",
    metaLeftLabel: "DATE",
    metaLeftVal: "Last Thursday\n18:00 EAT",
    metaMidLabel: "VENUE",
    metaMidVal: "Central\nLibrary",
    metaRightLabel: "MEMBERS",
    metaRightVal: "New Readers\nWelcome",
    highlights: "No admission fee. Tea provided. Bring a favorite passage to share.",
    cta: "JOIN CIRCLE",
    footer: "readers@library-circle.org",
    serif: true,
  },
  {
    id: "poster-grand-opening",
    name: "Store Grand Opening",
    subcategory: "Promo",
    tags: ["promo", "opening", "retail", "event"],
    description: "Polished grand opening poster with launch date, perks, and address.",
    variant: "split-band",
    bg: "#0f172a",
    panel: "#14b8a6",
    accent: "#facc15",
    ink: "#f8fafc",
    muted: "#cbd5e1",
    kicker: "NOW OPENING",
    headline: "Grand\nOpening\nCelebration",
    subline: "Tour the new flagship studio, meet the team, and enjoy launch offers.",
    metaLeftLabel: "DATE",
    metaLeftVal: "Saturday\n07 Nov",
    metaMidLabel: "HOURS",
    metaMidVal: "10:00 AM\nTo 07:00 PM",
    metaRightLabel: "PERK",
    metaRightVal: "15% Off\nOpening Day",
    highlights: "First 50 visitors receive a complimentary printed starter notebook.",
    cta: "GET DIRECTIONS",
    footer: "Plot 9, Slipway Road  ·  Free parking available",
  },
  {
    id: "poster-job-fair",
    name: "Career & Hiring Fair",
    subcategory: "Corporate",
    tags: ["corporate", "career", "education", "event"],
    description: "Clear institutional career fair poster highlighting employers and CV clinic.",
    variant: "editorial",
    bg: "#ffffff",
    panel: "#0f766e",
    accent: "#0f172a",
    ink: "#0f172a",
    muted: "#475569",
    kicker: "ANNUAL TALENT FORUM",
    headline: "Careers &\nInternship\nFair 2026",
    subline: "Meet 35+ hiring teams, drop off your CV, and book mock interviews.",
    metaLeftLabel: "DATE",
    metaLeftVal: "04 Nov\n09:00–16:00",
    metaMidLabel: "VENUE",
    metaMidVal: "Expo Pavilion\nHall 2",
    metaRightLabel: "BRING",
    metaRightVal: "Printed CV\n& Student ID",
    highlights: "01. Employer booths\n02. On-site CV review desk\n03. Alumni panel sessions",
    cta: "PRE-REGISTER",
    footer: "careers@example.org  ·  Free student entry",
  },
  {
    id: "poster-social-announcement",
    name: "Bold Social Notice",
    subcategory: "Social",
    tags: ["social", "bold", "announcement", "editorial"],
    description: "High-visibility vertical poster built for stories, boards, and WhatsApp.",
    variant: "typographic",
    bg: "#111827",
    panel: "#2563eb",
    accent: "#facc15",
    ink: "#ffffff",
    muted: "#cbd5e1",
    kicker: "IMPORTANT UPDATE",
    headline: "New\nStudio\nHours",
    subline: "Extended evening slots now open Monday through Saturday.",
    metaLeftLabel: "MON–FRI",
    metaLeftVal: "08:00 AM\n08:00 PM",
    metaMidLabel: "SATURDAY",
    metaMidVal: "09:00 AM\n06:00 PM",
    metaRightLabel: "SUNDAY",
    metaRightVal: "Closed\nOnline Only",
    highlights: "Walk-ins welcome. Book print pickup times online to skip the queue.",
    cta: "BOOK A SLOT",
    footer: "support@example.org  ·  +255 700 111 222",
  },
  {
    id: "poster-health-camp",
    name: "Public Health Drive",
    subcategory: "Education",
    tags: ["education", "health", "community", "clean"],
    description: "Accessible, readable community clinic notice with high-contrast metadata.",
    variant: "minimal",
    bg: "#f0fdf4",
    panel: "#14532d",
    accent: "#16a34a",
    ink: "#14532d",
    muted: "#166534",
    kicker: "COMMUNITY OUTREACH",
    headline: "Free Health\nScreening\nWeekend",
    subline: "Blood pressure checks, vision screening, and wellness consultations.",
    metaLeftLabel: "DATES",
    metaLeftVal: "Sat & Sun\n14–15 Nov",
    metaMidLabel: "TIME",
    metaMidVal: "08:00 AM\n03:00 PM",
    metaRightLabel: "LOCATION",
    metaRightVal: "District\nCivic Center",
    highlights: "Open to all residents. No appointment needed. Bring any medication list.",
    cta: "SHARE NOTICE",
    footer: "Public Wellness Unit  ·  Infoline 0800 000 000",
  },
  {
    id: "poster-film-screening",
    name: "Documentary Screening",
    subcategory: "Bold Editorial",
    tags: ["editorial", "film", "event", "dark"],
    description: "Cinema-inspired screening poster with clean director talk schedule.",
    variant: "dark-stage",
    bg: "#09090b",
    panel: "#27272a",
    accent: "#e11d48",
    ink: "#fafafa",
    muted: "#a1a1aa",
    kicker: "INDIE FILM NIGHT",
    headline: "Coastal\nVoices\nPremiere",
    subline: "Feature documentary screening followed by live filmmaker Q&A.",
    metaLeftLabel: "RUNTIME",
    metaLeftVal: "84 Min\nSubtitled",
    metaMidLabel: "DATE",
    metaMidVal: "27 Nov\n19:00 EAT",
    metaRightLabel: "CINEMA",
    metaRightVal: "Studio Hall\nSeat 120",
    highlights: "Doors open 30 minutes prior. Seating is general admission.",
    cta: "RESERVE SEAT",
    footer: "Directed by Local Documentary Collective",
    serif: true,
    gradientTo: "#3f0d1b",
  },
  {
    id: "poster-training-bootcamp",
    name: "Skills Bootcamp Promo",
    subcategory: "Education",
    tags: ["education", "promo", "tech", "bold"],
    description: "Structured cohort poster detailing weeks, outcomes, and application deadline.",
    variant: "editorial",
    bg: "#f8fafc",
    panel: "#0f172a",
    accent: "#7c3aed",
    ink: "#0f172a",
    muted: "#475569",
    kicker: "6-WEEK COHORT",
    headline: "Practical\nData & Excel\nBootcamp",
    subline: "From raw spreadsheets to clean executive dashboards in six weekends.",
    metaLeftLabel: "START",
    metaLeftVal: "09 Jan\n2027",
    metaMidLabel: "SCHEDULE",
    metaMidVal: "Sat Mornings\n3 Hours",
    metaRightLabel: "LEVEL",
    metaRightVal: "Beginner To\nIntermediate",
    highlights: "01. Formulas & cleanup\n02. Pivot summaries & charts\n03. Automated monthly reports",
    cta: "APPLY TODAY",
    footer: "Limited to 20 learners  ·  hello@example.org",
  },
  {
    id: "poster-science-fair",
    name: "Youth Science Fair",
    subcategory: "Education",
    tags: ["education", "science", "school", "event"],
    description: "Organized school fair poster with submission deadlines and awards summary.",
    variant: "split-band",
    bg: "#eff6ff",
    panel: "#1d4ed8",
    accent: "#f59e0b",
    ink: "#1e3a8a",
    muted: "#1e40af",
    kicker: "INTER-SCHOOL EXPO",
    headline: "Young\nInnovators\nScience Fair",
    subline: "Showcasing student projects in energy, agriculture, and clean tech.",
    metaLeftLabel: "SUBMIT BY",
    metaLeftVal: "30 Oct\nAbstracts",
    metaMidLabel: "EXPO DAY",
    metaMidVal: "18 Nov\n09:00–15:00",
    metaRightLabel: "AWARDS",
    metaRightVal: "Top 3 Teams\n+ Mentorship",
    highlights: "Poster boards provided on arrival. Teachers register teams online.",
    cta: "REGISTER TEAM",
    footer: "Science Education Network  ·  example.org",
  },
  {
    id: "poster-editorial-report",
    name: "Annual Report Cover",
    subcategory: "Minimalist",
    tags: ["minimal", "corporate", "editorial", "print"],
    description: "Clean Swiss cover poster suitable for annual impact or board reports.",
    variant: "typographic",
    bg: "#ffffff",
    panel: "#09090b",
    accent: "#0f766e",
    ink: "#09090b",
    muted: "#52525b",
    kicker: "PUBLICATION · 2026 EDITION",
    headline: "Annual\nImpact\nReport",
    subline: "Financial stewardship, community programs, and strategic milestones.",
    metaLeftLabel: "PUBLISHED",
    metaLeftVal: "December\n2026",
    metaMidLabel: "SCOPE",
    metaMidVal: "12 Regions\n48 Projects",
    metaRightLabel: "VERSION",
    metaRightVal: "Print & PDF\nEdition",
    highlights: "Prepared independently with audited tables and verified program metrics.",
    cta: "READ REPORT",
    footer: "Organization Name  ·  ISSN 0000-0000",
  },
  {
    id: "poster-sports-fixture",
    name: "Championship Match Day",
    subcategory: "Social",
    tags: ["social", "sports", "event", "bold"],
    description: "Clean athletic match day poster with stadium, kickoff, and broadcast lines.",
    variant: "dark-stage",
    bg: "#09090b",
    panel: "#18181b",
    accent: "#facc15",
    ink: "#ffffff",
    muted: "#a1a1aa",
    kicker: "FINAL MATCHDAY",
    headline: "City Cup\nChampionship\nFinal",
    subline: "Northbridge United vs. Harbor FC — winner lifts the 2026 trophy.",
    metaLeftLabel: "KICKOFF",
    metaLeftVal: "16:00 EAT\nGates 13:30",
    metaMidLabel: "STADIUM",
    metaMidVal: "National\nArena Pitch",
    metaRightLabel: "TICKETS",
    metaRightVal: "Gate A–D\nOnline Pass",
    highlights: "Arrive early for pre-match warmups and fan zone activities.",
    cta: "BOOK TICKET",
    footer: "Official Matchday Programme  ·  2026",
    gradientTo: "#1f2937",
  },
];

function buildPosterProject(spec: PosterSpec): DesignProject {
  const fontH = spec.serif ? FONT_SERIF : FONT_DISPLAY;
  const grad = spec.gradientTo ? { from: spec.bg, to: spec.gradientTo, angle: 155 } : undefined;
  const isDarkPanel = spec.variant !== "split-band" || spec.panel !== "#facc15";
  const panelInk = spec.panel === "#facc15" ? "#09090b" : "#ffffff";
  const panelMuted = spec.panel === "#facc15" ? "#3f3f46" : "rgba(255,255,255,0.72)";
  const ctaInk = spec.accent === "#facc15" || spec.accent === "#38bdf8" ? "#09090b" : "#ffffff";

  const layers: DesignLayer[] = [];

  if (spec.variant === "framed") {
    layers.push(
      createLayer({ name: "Outer Frame", kind: "rect", x: 32, y: 32, w: 736, h: 1136, fill: "transparent", stroke: spec.ink, strokeWidth: 3, zIndex: 1 }),
      createLayer({ name: "Inner Frame", kind: "rect", x: 46, y: 46, w: 708, h: 1108, fill: "transparent", stroke: spec.accent, strokeWidth: 1.5, zIndex: 2 })
    );
  } else if (spec.variant === "split-band") {
    layers.push(
      createLayer({ name: "Top Accent Band", kind: "rect", x: 0, y: 0, w: 800, h: 24, fill: spec.accent, zIndex: 1 }),
      createLayer({ name: "Hero Stripe", kind: "rect", x: 0, y: 560, w: 800, h: 320, fill: spec.panel, zIndex: 2 })
    );
  } else if (spec.variant === "typographic") {
    layers.push(
      createLayer({ name: "Accent Block", kind: "rect", x: 56, y: 52, w: 120, h: 14, fill: spec.accent, zIndex: 1 }),
      createLayer({ name: "Vertical Guide", kind: "rect", x: 740, y: 0, w: 60, h: 1200, fill: spec.accent, opacity: 0.14, zIndex: 2 })
    );
  } else if (spec.variant === "dark-stage") {
    layers.push(
      createLayer({ name: "Top Hairline", kind: "rect", x: 0, y: 0, w: 800, h: 10, fill: spec.accent, zIndex: 1 }),
      createLayer({ name: "Glow Accent", kind: "circle", x: 480, y: -140, w: 460, h: 460, fill: spec.accent, opacity: 0.18, zIndex: 2 })
    );
  } else {
    layers.push(
      createLayer({ name: "Top Band", kind: "rect", x: 0, y: 0, w: 800, h: 16, fill: spec.accent, zIndex: 1 })
    );
  }

  layers.push(
    createLayer({ name: "Kicker", kind: "text", x: 64, y: 78, w: 672, h: 28, text: spec.kicker, fontSize: 16, fontWeight: "700", fill: spec.accent === spec.bg ? spec.ink : spec.muted, letterSpacing: 2, fontFamily: FONT_BODY, zIndex: 4 }),
    createLayer({ name: "Headline", kind: "text", x: 64, y: 124, w: 672, h: 290, text: spec.headline, fontSize: 74, fontWeight: "800", fill: spec.ink, lineHeight: 1.05, fontFamily: fontH, zIndex: 5 }),
    createLayer({ name: "Subline", kind: "text", x: 64, y: 422, w: 630, h: 68, text: spec.subline, fontSize: 22, fontWeight: "400", fill: spec.muted, lineHeight: 1.38, fontFamily: FONT_BODY, zIndex: 6 }),
    createLayer({ name: "Divider", kind: "line", x: 64, y: 506, w: 672, h: 2, fill: spec.variant === "dark-stage" ? "#3f3f46" : "#d4d4d8", zIndex: 7 })
  );

  // Meta grid
  const metaY = spec.variant === "split-band" ? 598 : 534;
  const metaInk = spec.variant === "split-band" ? panelInk : spec.ink;
  const metaLbl = spec.variant === "split-band" ? panelMuted : spec.muted;
  layers.push(
    createLayer({ name: "Meta 1 Label", kind: "text", x: 64, y: metaY, w: 210, h: 22, text: spec.metaLeftLabel, fontSize: 13, fontWeight: "700", fill: metaLbl, letterSpacing: 1.5, fontFamily: FONT_MONO, zIndex: 8 }),
    createLayer({ name: "Meta 1 Value", kind: "text", x: 64, y: metaY + 28, w: 210, h: 68, text: spec.metaLeftVal, fontSize: 22, fontWeight: "700", fill: metaInk, lineHeight: 1.25, fontFamily: FONT_BODY, zIndex: 9 }),
    createLayer({ name: "Meta 2 Label", kind: "text", x: 295, y: metaY, w: 210, h: 22, text: spec.metaMidLabel, fontSize: 13, fontWeight: "700", fill: metaLbl, letterSpacing: 1.5, fontFamily: FONT_MONO, zIndex: 10 }),
    createLayer({ name: "Meta 2 Value", kind: "text", x: 295, y: metaY + 28, w: 210, h: 68, text: spec.metaMidVal, fontSize: 22, fontWeight: "700", fill: metaInk, lineHeight: 1.25, fontFamily: FONT_BODY, zIndex: 11 }),
    createLayer({ name: "Meta 3 Label", kind: "text", x: 526, y: metaY, w: 210, h: 22, text: spec.metaRightLabel, fontSize: 13, fontWeight: "700", fill: metaLbl, letterSpacing: 1.5, fontFamily: FONT_MONO, zIndex: 12 }),
    createLayer({ name: "Meta 3 Value", kind: "text", x: 526, y: metaY + 28, w: 210, h: 68, text: spec.metaRightVal, fontSize: 22, fontWeight: "700", fill: metaInk, lineHeight: 1.25, fontFamily: FONT_BODY, zIndex: 13 })
  );

  // Feature highlights panel
  if (spec.variant === "split-band") {
    layers.push(
      createLayer({ name: "Highlight Copy", kind: "text", x: 64, y: 734, w: 672, h: 116, text: spec.highlights, fontSize: 24, fontWeight: "600", fill: panelInk, lineHeight: 1.4, fontFamily: FONT_BODY, zIndex: 14 })
    );
  } else {
    layers.push(
      createLayer({ name: "Highlight Box", kind: "rect", x: 64, y: 664, w: 672, h: 266, fill: spec.panel, radius: 16, zIndex: 14 }),
      createLayer({ name: "Highlight Kicker", kind: "text", x: 98, y: 700, w: 604, h: 24, text: "KEY DETAILS", fontSize: 13, fontWeight: "700", fill: isDarkPanel ? "#94a3b8" : "#3f3f46", letterSpacing: 2, fontFamily: FONT_MONO, zIndex: 15 }),
      createLayer({ name: "Highlight Copy", kind: "text", x: 98, y: 738, w: 604, h: 168, text: spec.highlights, fontSize: 24, fontWeight: "600", fill: panelInk, lineHeight: 1.5, fontFamily: FONT_BODY, zIndex: 16 })
    );
  }

  // Footer + CTA
  layers.push(
    createLayer({ name: "Footer Line", kind: "line", x: 64, y: 988, w: 672, h: 2, fill: spec.variant === "dark-stage" ? "#3f3f46" : "#d4d4d8", zIndex: 17 }),
    createLayer({ name: "Footer Copy", kind: "text", x: 64, y: 1024, w: 430, h: 64, text: spec.footer, fontSize: 18, fontWeight: "500", fill: spec.muted, lineHeight: 1.45, fontFamily: FONT_BODY, zIndex: 18 }),
    createLayer({ name: "CTA Box", kind: "rect", x: 516, y: 1018, w: 220, h: 64, fill: spec.accent, radius: 12, zIndex: 19 }),
    createLayer({ name: "CTA Text", kind: "text", x: 516, y: 1037, w: 220, h: 28, text: spec.cta, fontSize: 17, fontWeight: "800", fill: ctaInk, textAlign: "center", fontFamily: FONT_DISPLAY, zIndex: 20 })
  );

  return makeProject(spec.id, spec.name, "poster", 800, 1200, 56, "none", spec.bg, layers, grad);
}

// ---------- Deterministic Logo Archetype Builders (22 Logos) ----------
interface LogoSpec {
  id: string;
  name: string;
  subcategory: string;
  tags: string[];
  description: string;
  shape: "monogram-square" | "emblem-circle" | "wordmark-bar" | "badge-pill" | "geo-diamond" | "stacked-minimal";
  bg: string;
  mark: string;
  accent: string;
  ink: string;
  glyph: string;
  brandName: string;
  tagline: string;
  serif?: boolean;
}

const LOGO_SPECS: LogoSpec[] = [
  { id: "logo-naga-monogram", name: "Studio Monogram", subcategory: "Monograms", tags: ["monogram", "minimal", "modern"], description: "Bold rounded-square monogram lockup with crisp subtitle.", shape: "monogram-square", bg: "#ffffff", mark: "#0f172a", accent: "#0f766e", ink: "#0f172a", glyph: "NS", brandName: "NORTH STUDIO", tagline: "DESIGN & PRINT" },
  { id: "logo-circle-crest", name: "Civic Seal Emblem", subcategory: "Emblems", tags: ["emblem", "seal", "official"], description: "Concentric circle emblem ideal for schools, NGOs, and clubs.", shape: "emblem-circle", bg: "#faf8f5", mark: "#1e3a8a", accent: "#b45309", ink: "#1e3a8a", glyph: "CE", brandName: "CIVIC ACADEMY", tagline: "EST. 2016", serif: true },
  { id: "logo-apex-wordmark", name: "Apex Editorial Wordmark", subcategory: "Wordmarks", tags: ["wordmark", "corporate", "minimal"], description: "Horizontal executive wordmark with hairline rule.", shape: "wordmark-bar", bg: "#ffffff", mark: "#09090b", accent: "#2563eb", ink: "#09090b", glyph: "A", brandName: "APEX GROUP", tagline: "STRATEGY & ADVISORY" },
  { id: "logo-craft-badge", name: "Roastery Stamp Badge", subcategory: "Badges", tags: ["badge", "cafe", "retail"], description: "Dark pill badge designed for packaging, stickers, and aprons.", shape: "badge-pill", bg: "#faf6f0", mark: "#1c1917", accent: "#b45309", ink: "#1c1917", glyph: "KR", brandName: "KILIMANJARO ROAST", tagline: "SINGLE ORIGIN", serif: true },
  { id: "logo-geo-nexus", name: "Nexus Geometric Mark", subcategory: "Geometric", tags: ["geometric", "tech", "modern"], description: "Rotated diamond mark paired with clean tech typography.", shape: "geo-diamond", bg: "#0f172a", mark: "#38bdf8", accent: "#ffffff", ink: "#f8fafc", glyph: "NX", brandName: "NEXUS LABS", tagline: "SOFTWARE SYSTEMS" },
  { id: "logo-stacked-aura", name: "Minimal Stacked Mark", subcategory: "Wordmarks", tags: ["wordmark", "minimal", "fashion"], description: "Airy high-fashion stacked serif wordmark.", shape: "stacked-minimal", bg: "#ffffff", mark: "#18181b", accent: "#71717a", ink: "#18181b", glyph: "A", brandName: "ATELIER", tagline: "DAR ES SALAAM", serif: true },
  { id: "logo-eco-leaf", name: "Verdant Eco Emblem", subcategory: "Emblems", tags: ["emblem", "eco", "green"], description: "Balanced botanical-inspired seal for sustainability brands.", shape: "emblem-circle", bg: "#ecfdf5", mark: "#065f46", accent: "#10b981", ink: "#064e3b", glyph: "VG", brandName: "VERDANT FARMS", tagline: "ORGANIC PRODUCE" },
  { id: "logo-pulse-tech", name: "GridCore Icon Mark", subcategory: "Icons", tags: ["icon", "tech", "startup"], description: "Crisp dark-mode app icon square with centered initials.", shape: "monogram-square", bg: "#09090b", mark: "#2563eb", accent: "#60a5fa", ink: "#fafafa", glyph: "GC", brandName: "GRIDCORE", tagline: "DATA PLATFORM" },
  { id: "logo-legal-crest", name: "Advocate Crest", subcategory: "Emblems", tags: ["emblem", "legal", "corporate"], description: "Classic institutional emblem for law firms and chambers.", shape: "emblem-circle", bg: "#ffffff", mark: "#0f172a", accent: "#b45309", ink: "#0f172a", glyph: "MC", brandName: "MKAPA CHAMBERS", tagline: "ADVOCATES & COUNSEL", serif: true },
  { id: "logo-metro-media", name: "Metro Broadcast Badge", subcategory: "Badges", tags: ["badge", "media", "podcast"], description: "High-contrast pill stamp suited for podcasts and channels.", shape: "badge-pill", bg: "#09090b", mark: "#dc2626", accent: "#facc15", ink: "#fafafa", glyph: "FM", brandName: "METRO WAVE", tagline: "LIVE BROADCAST" },
  { id: "logo-harbor-logistics", name: "Harbor Wordmark", subcategory: "Wordmarks", tags: ["wordmark", "logistics", "corporate"], description: "Strong maritime corporate wordmark with slate bar accent.", shape: "wordmark-bar", bg: "#f8fafc", mark: "#0369a1", accent: "#0f172a", ink: "#0f172a", glyph: "HL", brandName: "HARBOR FREIGHT", tagline: "EAST AFRICA LOGISTICS" },
  { id: "logo-diamond-studio", name: "Prism Creative Mark", subcategory: "Geometric", tags: ["geometric", "creative", "studio"], description: "Geometric diamond emblem for photography and agencies.", shape: "geo-diamond", bg: "#f4f4f5", mark: "#09090b", accent: "#ea580c", ink: "#09090b", glyph: "PR", brandName: "PRISM MEDIA", tagline: "CREATIVE HOUSE" },
  { id: "logo-health-cross", name: "CarePlus Medical Mark", subcategory: "Icons", tags: ["icon", "health", "clinic"], description: "Clean rounded clinical mark built for signage and badges.", shape: "monogram-square", bg: "#ffffff", mark: "#0f766e", accent: "#99f6e4", ink: "#0f172a", glyph: "C+", brandName: "CAREPLUS", tagline: "FAMILY CLINIC" },
  { id: "logo-arch-atelier", name: "Archform Stacked", subcategory: "Minimalist", tags: ["minimal", "architecture", "wordmark"], description: "Sharp architectural wordmark with precision tracking.", shape: "stacked-minimal", bg: "#0f172a", mark: "#f8fafc", accent: "#38bdf8", ink: "#f8fafc", glyph: "AF", brandName: "ARCHFORM", tagline: "SPATIAL STUDIO" },
  { id: "logo-bakery-seal", name: "Oven & Grain Stamp", subcategory: "Badges", tags: ["badge", "food", "artisan"], description: "Warm artisan badge tailored for bakery bags and labels.", shape: "emblem-circle", bg: "#fefce8", mark: "#78350f", accent: "#d97706", ink: "#451a03", glyph: "OG", brandName: "OVEN & GRAIN", tagline: "ARTISAN BAKERY", serif: true },
  { id: "logo-fin-trust", name: "Summit Finance Mark", subcategory: "Monograms", tags: ["monogram", "finance", "corporate"], description: "Structured banking monogram conveying trust and stability.", shape: "monogram-square", bg: "#f8fafc", mark: "#1e293b", accent: "#059669", ink: "#0f172a", glyph: "SF", brandName: "SUMMIT CAPITAL", tagline: "WEALTH & ADVISORY" },
  { id: "logo-edu-spark", name: "Scholars Badge", subcategory: "Badges", tags: ["badge", "education", "school"], description: "Clean education pill badge for tutoring centers and clubs.", shape: "badge-pill", bg: "#eff6ff", mark: "#1d4ed8", accent: "#facc15", ink: "#1e3a8a", glyph: "ED", brandName: "BRIGHT SCHOLARS", tagline: "LEARNING HUB" },
  { id: "logo-geo-vertex", name: "Vertex Engineering", subcategory: "Geometric", tags: ["geometric", "engineering", "modern"], description: "Bold geometric mark suited for construction and engineering.", shape: "geo-diamond", bg: "#ffffff", mark: "#0f172a", accent: "#0f766e", ink: "#0f172a", glyph: "VX", brandName: "VERTEX ENG", tagline: "CIVIL & STRUCTURAL" },
  { id: "logo-solar-wordmark", name: "Helios Solar Wordmark", subcategory: "Wordmarks", tags: ["wordmark", "energy", "clean"], description: "Clean energy wordmark with crisp amber bar divider.", shape: "wordmark-bar", bg: "#09090b", mark: "#facc15", accent: "#10b981", ink: "#fafafa", glyph: "HS", brandName: "HELIOS POWER", tagline: "RENEWABLE SYSTEMS" },
  { id: "logo-fit-club", name: "Iron Club Monogram", subcategory: "Icons", tags: ["icon", "fitness", "bold"], description: "Bold athletic monogram lockup for gyms and sports teams.", shape: "monogram-square", bg: "#18181b", mark: "#dc2626", accent: "#fafafa", ink: "#fafafa", glyph: "IC", brandName: "IRON CLUB", tagline: "STRENGTH & PACE" },
  { id: "logo-serif-hotel", name: "Palm Court Heritage", subcategory: "Wordmarks", tags: ["wordmark", "hospitality", "serif"], description: "Refined hospitality identity suited for hotels and venues.", shape: "stacked-minimal", bg: "#faf6f0", mark: "#1c1917", accent: "#b45309", ink: "#1c1917", glyph: "PC", brandName: "PALM COURT", tagline: "BOUTIQUE SUITES", serif: true },
  { id: "logo-press-emblem", name: "Print House Emblem", subcategory: "Icons", tags: ["icon", "print", "studio"], description: "Compact icon emblem for print shops and publishers.", shape: "badge-pill", bg: "#ffffff", mark: "#0f172a", accent: "#0f766e", ink: "#0f172a", glyph: "PH", brandName: "PRINT HOUSE", tagline: "PRESS & BINDERY" },
];

function buildLogoProject(spec: LogoSpec): DesignProject {
  const fontH = spec.serif ? FONT_SERIF : FONT_DISPLAY;
  const w = 600;
  const h = 600;
  const layers: DesignLayer[] = [];

  if (spec.shape === "monogram-square") {
    layers.push(
      createLayer({ name: "Mark Container", kind: "rect", x: 196, y: 120, w: 208, h: 208, fill: spec.mark, radius: 36, shadow: true, zIndex: 1 }),
      createLayer({ name: "Corner Accent", kind: "rect", x: 356, y: 120, w: 48, h: 48, fill: spec.accent, radius: 14, zIndex: 2 }),
      createLayer({ name: "Glyph", kind: "text", x: 196, y: 170, w: 208, h: 112, text: spec.glyph, fontSize: 82, fontWeight: "800", fill: "#ffffff", textAlign: "center", fontFamily: fontH, zIndex: 3 }),
      createLayer({ name: "Brand Name", kind: "text", x: 48, y: 368, w: 504, h: 52, text: spec.brandName, fontSize: 38, fontWeight: "800", fill: spec.ink, textAlign: "center", letterSpacing: 4, fontFamily: fontH, zIndex: 4 }),
      createLayer({ name: "Rule", kind: "line", x: 240, y: 428, w: 120, h: 3, fill: spec.accent, zIndex: 5 }),
      createLayer({ name: "Tagline", kind: "text", x: 64, y: 446, w: 472, h: 28, text: spec.tagline, fontSize: 15, fontWeight: "600", fill: spec.ink, opacity: 0.65, textAlign: "center", letterSpacing: 3, fontFamily: FONT_BODY, zIndex: 6 })
    );
  } else if (spec.shape === "emblem-circle") {
    layers.push(
      createLayer({ name: "Outer Seal", kind: "circle", x: 100, y: 76, w: 400, h: 400, fill: "transparent", stroke: spec.mark, strokeWidth: 8, zIndex: 1 }),
      createLayer({ name: "Inner Ring", kind: "circle", x: 122, y: 98, w: 356, h: 356, fill: "transparent", stroke: spec.accent, strokeWidth: 2, zIndex: 2 }),
      createLayer({ name: "Center Glyph", kind: "text", x: 140, y: 184, w: 320, h: 96, text: spec.glyph, fontSize: 78, fontWeight: "800", fill: spec.mark, textAlign: "center", fontFamily: fontH, zIndex: 3 }),
      createLayer({ name: "Center Rule", kind: "line", x: 210, y: 294, w: 180, h: 2, fill: spec.accent, zIndex: 4 }),
      createLayer({ name: "Seal Brand", kind: "text", x: 140, y: 314, w: 320, h: 42, text: spec.brandName, fontSize: 22, fontWeight: "800", fill: spec.ink, textAlign: "center", letterSpacing: 2, fontFamily: fontH, zIndex: 5 }),
      createLayer({ name: "Seal Tag", kind: "text", x: 140, y: 358, w: 320, h: 26, text: spec.tagline, fontSize: 13, fontWeight: "700", fill: spec.accent, textAlign: "center", letterSpacing: 2.5, fontFamily: FONT_MONO, zIndex: 6 })
    );
  } else if (spec.shape === "wordmark-bar") {
    layers.push(
      createLayer({ name: "Accent Bar", kind: "rect", x: 72, y: 216, w: 16, h: 168, fill: spec.mark, radius: 4, zIndex: 1 }),
      createLayer({ name: "Monogram Badge", kind: "rect", x: 108, y: 226, w: 68, h: 68, fill: spec.accent, radius: 14, zIndex: 2 }),
      createLayer({ name: "Glyph", kind: "text", x: 108, y: 242, w: 68, h: 40, text: spec.glyph, fontSize: 26, fontWeight: "800", fill: "#ffffff", textAlign: "center", fontFamily: fontH, zIndex: 3 }),
      createLayer({ name: "Brand Name", kind: "text", x: 108, y: 306, w: 428, h: 52, text: spec.brandName, fontSize: 40, fontWeight: "800", fill: spec.ink, letterSpacing: 2.5, fontFamily: fontH, zIndex: 4 }),
      createLayer({ name: "Tagline", kind: "text", x: 108, y: 358, w: 428, h: 28, text: spec.tagline, fontSize: 14, fontWeight: "600", fill: spec.ink, opacity: 0.65, letterSpacing: 3, fontFamily: FONT_BODY, zIndex: 5 })
    );
  } else if (spec.shape === "badge-pill") {
    layers.push(
      createLayer({ name: "Outer Pill", kind: "rect", x: 64, y: 176, w: 472, h: 248, fill: spec.mark, radius: 124, shadow: true, zIndex: 1 }),
      createLayer({ name: "Inner Border", kind: "rect", x: 80, y: 192, w: 440, h: 216, fill: "transparent", stroke: spec.accent, strokeWidth: 2, radius: 108, zIndex: 2 }),
      createLayer({ name: "Glyph", kind: "text", x: 104, y: 216, w: 392, h: 54, text: spec.glyph, fontSize: 44, fontWeight: "800", fill: spec.accent, textAlign: "center", fontFamily: fontH, zIndex: 3 }),
      createLayer({ name: "Brand Name", kind: "text", x: 104, y: 282, w: 392, h: 46, text: spec.brandName, fontSize: 28, fontWeight: "800", fill: "#ffffff", textAlign: "center", letterSpacing: 2.5, fontFamily: fontH, zIndex: 4 }),
      createLayer({ name: "Tagline", kind: "text", x: 104, y: 336, w: 392, h: 26, text: spec.tagline, fontSize: 13, fontWeight: "600", fill: "rgba(255,255,255,0.78)", textAlign: "center", letterSpacing: 3, fontFamily: FONT_MONO, zIndex: 5 })
    );
  } else if (spec.shape === "geo-diamond") {
    layers.push(
      createLayer({ name: "Diamond Base", kind: "rect", x: 210, y: 124, w: 180, h: 180, fill: spec.mark, radius: 22, rotation: 45, shadow: true, zIndex: 1 }),
      createLayer({ name: "Inner Outline", kind: "rect", x: 234, y: 148, w: 132, h: 132, fill: "transparent", stroke: spec.accent, strokeWidth: 2.5, radius: 12, rotation: 45, zIndex: 2 }),
      createLayer({ name: "Glyph", kind: "text", x: 200, y: 182, w: 200, h: 64, text: spec.glyph, fontSize: 48, fontWeight: "800", fill: spec.bg === "#0f172a" ? "#0f172a" : "#ffffff", textAlign: "center", fontFamily: fontH, zIndex: 3 }),
      createLayer({ name: "Brand Name", kind: "text", x: 48, y: 374, w: 504, h: 50, text: spec.brandName, fontSize: 38, fontWeight: "800", fill: spec.ink, textAlign: "center", letterSpacing: 4, fontFamily: fontH, zIndex: 4 }),
      createLayer({ name: "Tagline", kind: "text", x: 64, y: 432, w: 472, h: 28, text: spec.tagline, fontSize: 14, fontWeight: "600", fill: spec.ink, opacity: 0.65, textAlign: "center", letterSpacing: 3, fontFamily: FONT_BODY, zIndex: 5 })
    );
  } else {
    layers.push(
      createLayer({ name: "Top Rule", kind: "line", x: 180, y: 196, w: 240, h: 2, fill: spec.accent, zIndex: 1 }),
      createLayer({ name: "Brand Name", kind: "text", x: 48, y: 226, w: 504, h: 86, text: spec.brandName, fontSize: 64, fontWeight: "800", fill: spec.mark, textAlign: "center", letterSpacing: 8, fontFamily: fontH, zIndex: 2 }),
      createLayer({ name: "Tagline", kind: "text", x: 64, y: 326, w: 472, h: 32, text: spec.tagline, fontSize: 16, fontWeight: "600", fill: spec.ink, opacity: 0.72, textAlign: "center", letterSpacing: 5, fontFamily: FONT_BODY, zIndex: 3 }),
      createLayer({ name: "Bottom Rule", kind: "line", x: 180, y: 382, w: 240, h: 2, fill: spec.accent, zIndex: 4 })
    );
  }

  return makeProject(spec.id, spec.name, "logo", w, h, 48, "none", spec.bg, layers);
}

// ---------- Deterministic Banner Archetype Builders (22 Banners) ----------
interface BannerSpec {
  id: string;
  name: string;
  subcategory: string;
  tags: string[];
  description: string;
  width: number;
  height: number;
  aspectLabel: string;
  bg: string;
  gradientTo?: string;
  accent: string;
  ink: string;
  muted: string;
  kicker: string;
  headline: string;
  subline: string;
  cta: string;
  variant: "hero-left" | "centered" | "split-card" | "promo-strip";
  serif?: boolean;
}

const BANNER_SPECS: BannerSpec[] = [
  { id: "banner-hero-slate", name: "SaaS Hero Header", subcategory: "Hero Banners", tags: ["hero", "web", "saas", "modern"], description: "Crisp dark hero banner built for landing pages and product tops.", width: 1200, height: 420, aspectLabel: "3:1", bg: "#0f172a", gradientTo: "#1e3a8a", accent: "#38bdf8", ink: "#ffffff", muted: "#cbd5e1", kicker: "LOCAL-FIRST WORKSPACE", headline: "Build & Export Documents Fast", subline: "Grid-locked templates, crisp PDFs, and zero cloud lock-in.", cta: "GET STARTED", variant: "hero-left" },
  { id: "banner-editorial-light", name: "Minimal Editorial Header", subcategory: "Web Headers", tags: ["web", "minimal", "editorial"], description: "Airy white web header with subtle accent underline and crisp button.", width: 1200, height: 400, aspectLabel: "3:1", bg: "#ffffff", accent: "#0f172a", ink: "#09090b", muted: "#52525b", kicker: "STUDIO ARCHIVE · 2026", headline: "Thoughtful Craft & Clear Design", subline: "Posters, brand marks, letters, and print-ready tools in one place.", cta: "EXPLORE WORK", variant: "centered", serif: true },
  { id: "banner-youtube-channel", name: "YouTube Channel Cover", subcategory: "Social Covers", tags: ["social", "youtube", "creator"], description: "Wide creator cover framed safely for desktop and mobile cropping.", width: 1280, height: 360, aspectLabel: "16:4.5", bg: "#09090b", gradientTo: "#18181b", accent: "#dc2626", ink: "#fafafa", muted: "#a1a1aa", kicker: "NEW VIDEOS EVERY TUESDAY", headline: "DESIGN & BUILD WEEKLY", subline: "Practical tutorials, typography clinics, and workflow breakdowns.", cta: "SUBSCRIBE", variant: "centered" },
  { id: "banner-linkedin-exec", name: "LinkedIn Profile Banner", subcategory: "Social Covers", tags: ["social", "linkedin", "corporate"], description: "Professional personal-brand cover sized for LinkedIn headers.", width: 1200, height: 320, aspectLabel: "3.75:1", bg: "#0f172a", gradientTo: "#0f766e", accent: "#facc15", ink: "#ffffff", muted: "#e2e8f0", kicker: "PRODUCT · OPERATIONS · SYSTEMS", headline: "Helping Teams Ship Reliable Work", subline: "Strategy, documentation standards, and practical digital tooling.", cta: "CONNECT", variant: "hero-left" },
  { id: "banner-x-twitter", name: "X / Social Header", subcategory: "Social Covers", tags: ["social", "minimal", "clean"], description: "Minimal clean cover for X, Facebook pages, and community groups.", width: 1200, height: 400, aspectLabel: "3:1", bg: "#18181b", accent: "#10b981", ink: "#f8fafc", muted: "#a1a1aa", kicker: "OPEN COMMUNITY", headline: "Create Together, Publish Faster", subline: "Templates, design feedback, and weekly challenges.", cta: "JOIN NOW", variant: "hero-left" },
  { id: "banner-flash-ad", name: "Seasonal Sale Ad", subcategory: "Ads", tags: ["ad", "promo", "sale", "bold"], description: "High-contrast promotional banner designed for web store fronts.", width: 1200, height: 380, aspectLabel: "3:1", bg: "#dc2626", gradientTo: "#991b1b", accent: "#facc15", ink: "#ffffff", muted: "#fee2e2", kicker: "LIMITED TIME PROMOTION", headline: "Up To 35% Off Studio Packs", subline: "Includes print templates, cards, and business stationery bundles.", cta: "CLAIM OFFER", variant: "split-card" },
  { id: "banner-print-strip", name: "Event Print Strip", subcategory: "Print Strips", tags: ["print", "event", "wide"], description: "Extra-wide vinyl/web strip for conferences and reception desks.", width: 1400, height: 320, aspectLabel: "4.4:1", bg: "#0f172a", accent: "#14b8a6", ink: "#ffffff", muted: "#cbd5e1", kicker: "REGISTRATION DESK · HALL A", headline: "Annual Innovation Summit 2026", subline: "14–15 October · Civic Hall Dar es Salaam · Welcome Delegates", cta: "CHECK IN", variant: "promo-strip" },
  { id: "banner-newsletter-top", name: "Newsletter Masthead", subcategory: "Web Headers", tags: ["web", "newsletter", "editorial"], description: "Crisp email/newsletter masthead with issue metadata.", width: 1200, height: 340, aspectLabel: "3.5:1", bg: "#fafaf9", accent: "#0f766e", ink: "#09090b", muted: "#52525b", kicker: "ISSUE 12 · MONTHLY BRIEF", headline: "The Studio Digest", subline: "Curated notes on print craft, productivity, and practical templates.", cta: "READ ISSUE", variant: "centered", serif: true },
  { id: "banner-webinar-header", name: "Webinar Promo Banner", subcategory: "Ads", tags: ["ad", "webinar", "corporate"], description: "Clean webinar banner with date callout and right-side visual card.", width: 1200, height: 420, aspectLabel: "3:1", bg: "#1e3a8a", gradientTo: "#0f172a", accent: "#facc15", ink: "#ffffff", muted: "#dbeafe", kicker: "LIVE ONLINE · 28 OCT · 15:00 EAT", headline: "Mastering Print-Ready Layouts", subline: "Free 60-minute practical workshop with live template walkthroughs.", cta: "SAVE SEAT", variant: "split-card" },
  { id: "banner-eco-hero", name: "Sustainability Hero", subcategory: "Hero Banners", tags: ["hero", "eco", "clean"], description: "Calm green hero header for NGOs, agriculture, and clean-energy sites.", width: 1200, height: 420, aspectLabel: "3:1", bg: "#064e3b", gradientTo: "#065f46", accent: "#a7f3d0", ink: "#ffffff", muted: "#d1fae5", kicker: "CLEAN FUTURE INITIATIVE", headline: "Growing Sustainable Communities", subline: "Practical field programs across East Africa since 2018.", cta: "LEARN MORE", variant: "hero-left" },
  { id: "banner-announcement-bar", name: "Top Announcement Strip", subcategory: "Print Strips", tags: ["strip", "promo", "web"], description: "Slim web or print announcement bar for launches and notices.", width: 1200, height: 220, aspectLabel: "5.4:1", bg: "#09090b", accent: "#facc15", ink: "#ffffff", muted: "#a1a1aa", kicker: "NEW RELEASE", headline: "66+ Design Templates Now Available", subline: "Posters, logos, banners, and print-ready documents.", cta: "BROWSE ALL", variant: "promo-strip" },
  { id: "banner-portfolio-cover", name: "Portfolio Header", subcategory: "Web Headers", tags: ["web", "portfolio", "minimal"], description: "Quiet editorial cover for personal portfolios and case-study sites.", width: 1200, height: 400, aspectLabel: "3:1", bg: "#f4f4f5", accent: "#09090b", ink: "#09090b", muted: "#52525b", kicker: "SELECTED WORKS · 2022–2026", headline: "Visual Identity & Systems", subline: "Branding, editorial layouts, and browser-native creative tools.", cta: "VIEW CASES", variant: "hero-left" },
  { id: "banner-course-promo", name: "Course Enrollment Banner", subcategory: "Ads", tags: ["ad", "education", "promo"], description: "Clear course advertisement header for training centers and cohorts.", width: 1200, height: 400, aspectLabel: "3:1", bg: "#312e81", gradientTo: "#1e1b4b", accent: "#38bdf8", ink: "#ffffff", muted: "#e0e7ff", kicker: "JANUARY COHORT OPEN", headline: "Learn Data & Spreadsheet Design", subline: "6 weeks · Hands-on exercises · Certificate of completion.", cta: "ENROLL NOW", variant: "split-card" },
  { id: "banner-podcast-banner", name: "Podcast Cover Strip", subcategory: "Social Covers", tags: ["social", "podcast", "media"], description: "Bold audio show banner suitable for YouTube and web headers.", width: 1280, height: 380, aspectLabel: "3.4:1", bg: "#18181b", gradientTo: "#3f0d1b", accent: "#fb7185", ink: "#fafafa", muted: "#d4d4d8", kicker: "WEEKLY CONVERSATIONS", headline: "Makers & Systems Podcast", subline: "Candid stories from founders, educators, and independent creators.", cta: "LISTEN NOW", variant: "hero-left" },
  { id: "banner-store-launch", name: "Store Opening Banner", subcategory: "Ads", tags: ["ad", "retail", "event"], description: "Warm storefront launch header for retail and studio openings.", width: 1200, height: 380, aspectLabel: "3.1:1", bg: "#78350f", gradientTo: "#451a03", accent: "#facc15", ink: "#fefce8", muted: "#fde68a", kicker: "OPENING THIS SATURDAY", headline: "Visit Our New Flagship Studio", subline: "Complimentary coffee & 15% off all print packages all weekend.", cta: "GET MAP", variant: "centered", serif: true },
  { id: "banner-corporate-annual", name: "Corporate Report Header", subcategory: "Web Headers", tags: ["web", "corporate", "minimal"], description: "Refined annual report banner for investor and public pages.", width: 1200, height: 380, aspectLabel: "3.1:1", bg: "#ffffff", accent: "#0369a1", ink: "#0f172a", muted: "#475569", kicker: "ANNUAL IMPACT · 2026", headline: "Transparent Results & Growth", subline: "Download the audited summary and regional project highlights.", cta: "DOWNLOAD PDF", variant: "split-card" },
  { id: "banner-clinic-header", name: "Clinic & Wellness Banner", subcategory: "Web Headers", tags: ["web", "health", "clean"], description: "Reassuring light-mode banner for clinics and wellness practices.", width: 1200, height: 380, aspectLabel: "3.1:1", bg: "#f0fdfa", accent: "#0f766e", ink: "#134e4a", muted: "#115e59", kicker: "OPEN MON–SAT · 08:00–18:00", headline: "Trusted Family Healthcare", subline: "Modern diagnostics, preventive checks, and caring specialists.", cta: "BOOK VISIT", variant: "hero-left" },
  { id: "banner-sports-cup", name: "Tournament Hero Banner", subcategory: "Social Covers", tags: ["social", "sports", "bold"], description: "High-energy tournament header for league sites and event pages.", width: 1280, height: 400, aspectLabel: "3.2:1", bg: "#09090b", gradientTo: "#1f2937", accent: "#facc15", ink: "#ffffff", muted: "#cbd5e1", kicker: "FINALS WEEKEND · 2026", headline: "City Cup Championship", subline: "Live kickoff Saturday 16:00 EAT at National Arena.", cta: "MATCH INFO", variant: "centered" },
  { id: "banner-fb-community", name: "Facebook Page Cover", subcategory: "Social Covers", tags: ["social", "community", "clean"], description: "Balanced page cover for civic groups, schools, and associations.", width: 1200, height: 440, aspectLabel: "2.7:1", bg: "#0369a1", gradientTo: "#0f172a", accent: "#f8fafc", ink: "#ffffff", muted: "#bae6fd", kicker: "COMMUNITY HUB", headline: "Connecting Local Builders", subline: "Share resources, announce events, and collaborate weekly.", cta: "JOIN GROUP", variant: "hero-left" },
  { id: "banner-email-footer", name: "Signature Print Strip", subcategory: "Print Strips", tags: ["strip", "corporate", "email"], description: "Compact email signature or footer promo strip.", width: 1200, height: 220, aspectLabel: "5.4:1", bg: "#f8fafc", accent: "#0f172a", ink: "#0f172a", muted: "#475569", kicker: "DIRECT CONTACT", headline: "Schedule a 20-Minute Consultation", subline: "hello@example.org  ·  +255 700 000 000  ·  example.org", cta: "BOOK TIME", variant: "promo-strip" },
  { id: "banner-exhibit-strip", name: "Museum Exhibition Banner", subcategory: "Print Strips", tags: ["print", "editorial", "art"], description: "Sophisticated horizontal strip for gallery signage and banners.", width: 1400, height: 340, aspectLabel: "4.1:1", bg: "#faf8f5", accent: "#9f1239", ink: "#1c1917", muted: "#57534e", kicker: "ON VIEW · NOV–DEC 2026", headline: "Forms of Everyday Craft", subline: "Annex Gallery II · Open Tuesday–Sunday 10:00–18:00", cta: "VISIT", variant: "promo-strip", serif: true },
  { id: "banner-hiring-ad", name: "We Are Hiring Banner", subcategory: "Ads", tags: ["ad", "corporate", "careers"], description: "Clear recruitment banner for job boards and company headers.", width: 1200, height: 380, aspectLabel: "3.1:1", bg: "#0f172a", gradientTo: "#134e4a", accent: "#10b981", ink: "#ffffff", muted: "#cbd5e1", kicker: "OPEN ROLES · 2026", headline: "Join Our Growing Team", subline: "Hiring designers, operations leads, and full-stack engineers.", cta: "VIEW ROLES", variant: "split-card" },
];

function buildBannerProject(spec: BannerSpec): DesignProject {
  const fontH = spec.serif ? FONT_SERIF : FONT_DISPLAY;
  const grad = spec.gradientTo ? { from: spec.bg, to: spec.gradientTo, angle: 130 } : undefined;
  const ctaInk =
    spec.accent === "#facc15" || spec.accent === "#38bdf8" || spec.accent === "#a7f3d0" || spec.accent === "#f8fafc"
      ? "#09090b"
      : "#ffffff";
  const padX = Math.round(spec.width * 0.055);
  const w = spec.width;
  const h = spec.height;
  const layers: DesignLayer[] = [];

  if (spec.variant === "promo-strip") {
    const isShort = h <= 240;
    layers.push(
      createLayer({ name: "Left Accent", kind: "rect", x: 0, y: 0, w: 14, h, fill: spec.accent, zIndex: 1 }),
      createLayer({ name: "Kicker", kind: "text", x: padX, y: isShort ? 36 : 64, w: w - 340, h: 24, text: spec.kicker, fontSize: isShort ? 13 : 15, fontWeight: "700", fill: spec.accent === spec.bg ? spec.ink : spec.muted, letterSpacing: 2, fontFamily: FONT_MONO, zIndex: 2 }),
      createLayer({ name: "Headline", kind: "text", x: padX, y: isShort ? 66 : 98, w: w - 360, h: isShort ? 58 : 74, text: spec.headline, fontSize: isShort ? 36 : 50, fontWeight: "800", fill: spec.ink, lineHeight: 1.08, fontFamily: fontH, zIndex: 3 }),
      createLayer({ name: "Subline", kind: "text", x: padX, y: isShort ? 132 : 186, w: w - 360, h: 38, text: spec.subline, fontSize: isShort ? 18 : 22, fontWeight: "400", fill: spec.muted, fontFamily: FONT_BODY, zIndex: 4 }),
      createLayer({ name: "CTA Box", kind: "rect", x: w - padX - 220, y: Math.round(h / 2 - 30), w: 220, h: 60, fill: spec.accent, radius: 12, zIndex: 5 }),
      createLayer({ name: "CTA Label", kind: "text", x: w - padX - 220, y: Math.round(h / 2 - 14), w: 220, h: 28, text: spec.cta, fontSize: 17, fontWeight: "800", fill: ctaInk, textAlign: "center", fontFamily: FONT_DISPLAY, zIndex: 6 })
    );
  } else if (spec.variant === "centered") {
    layers.push(
      createLayer({ name: "Top Accent", kind: "rect", x: 0, y: 0, w, h: 8, fill: spec.accent, zIndex: 1 }),
      createLayer({ name: "Kicker", kind: "text", x: padX, y: Math.round(h * 0.14), w: w - padX * 2, h: 24, text: spec.kicker, fontSize: 15, fontWeight: "700", fill: spec.muted, textAlign: "center", letterSpacing: 2.5, fontFamily: FONT_MONO, zIndex: 2 }),
      createLayer({ name: "Headline", kind: "text", x: padX, y: Math.round(h * 0.25), w: w - padX * 2, h: Math.round(h * 0.24), text: spec.headline, fontSize: Math.min(62, Math.round(h * 0.15)), fontWeight: "800", fill: spec.ink, textAlign: "center", lineHeight: 1.08, fontFamily: fontH, zIndex: 3 }),
      createLayer({ name: "Subline", kind: "text", x: padX + 80, y: Math.round(h * 0.51), w: w - (padX + 80) * 2, h: 48, text: spec.subline, fontSize: 21, fontWeight: "400", fill: spec.muted, textAlign: "center", fontFamily: FONT_BODY, zIndex: 4 }),
      createLayer({ name: "CTA Box", kind: "rect", x: Math.round(w / 2 - 115), y: Math.round(h * 0.72), w: 230, h: 56, fill: spec.accent, radius: 12, zIndex: 5 }),
      createLayer({ name: "CTA Label", kind: "text", x: Math.round(w / 2 - 115), y: Math.round(h * 0.72 + 16), w: 230, h: 26, text: spec.cta, fontSize: 17, fontWeight: "800", fill: ctaInk, textAlign: "center", fontFamily: FONT_DISPLAY, zIndex: 6 })
    );
  } else if (spec.variant === "split-card") {
    const cardW = 280;
    const cardX = w - padX - cardW;
    layers.push(
      createLayer({ name: "Side Card", kind: "rect", x: cardX, y: 48, w: cardW, h: h - 96, fill: spec.accent, radius: 20, opacity: 0.96, zIndex: 1 }),
      createLayer({ name: "Card Label", kind: "text", x: cardX + 24, y: Math.round(h / 2 - 36), w: cardW - 48, h: 72, text: spec.cta, fontSize: 26, fontWeight: "800", fill: ctaInk, textAlign: "center", lineHeight: 1.2, fontFamily: FONT_DISPLAY, zIndex: 2 }),
      createLayer({ name: "Kicker", kind: "text", x: padX, y: Math.round(h * 0.16), w: cardX - padX - 48, h: 24, text: spec.kicker, fontSize: 15, fontWeight: "700", fill: spec.muted, letterSpacing: 2, fontFamily: FONT_MONO, zIndex: 3 }),
      createLayer({ name: "Headline", kind: "text", x: padX, y: Math.round(h * 0.27), w: cardX - padX - 48, h: Math.round(h * 0.28), text: spec.headline, fontSize: 52, fontWeight: "800", fill: spec.ink, lineHeight: 1.08, fontFamily: fontH, zIndex: 4 }),
      createLayer({ name: "Subline", kind: "text", x: padX, y: Math.round(h * 0.62), w: cardX - padX - 48, h: 64, text: spec.subline, fontSize: 22, fontWeight: "400", fill: spec.muted, lineHeight: 1.38, fontFamily: FONT_BODY, zIndex: 5 })
    );
  } else {
    layers.push(
      createLayer({ name: "Ambient Orb", kind: "circle", x: w - 300, y: -90, w: 380, h: 380, fill: spec.accent, opacity: 0.16, zIndex: 1 }),
      createLayer({ name: "Kicker", kind: "text", x: padX, y: Math.round(h * 0.14), w: w - padX * 2 - 140, h: 24, text: spec.kicker, fontSize: 15, fontWeight: "700", fill: spec.accent === spec.bg ? spec.ink : spec.muted, letterSpacing: 2, fontFamily: FONT_MONO, zIndex: 2 }),
      createLayer({ name: "Headline", kind: "text", x: padX, y: Math.round(h * 0.25), w: Math.round(w * 0.72), h: Math.round(h * 0.24), text: spec.headline, fontSize: Math.min(58, Math.round(h * 0.14)), fontWeight: "800", fill: spec.ink, lineHeight: 1.08, fontFamily: fontH, zIndex: 3 }),
      createLayer({ name: "Subline", kind: "text", x: padX, y: Math.round(h * 0.51), w: Math.round(w * 0.64), h: 48, text: spec.subline, fontSize: 22, fontWeight: "400", fill: spec.muted, lineHeight: 1.35, fontFamily: FONT_BODY, zIndex: 4 }),
      createLayer({ name: "CTA Box", kind: "rect", x: padX, y: Math.round(h * 0.71), w: 224, h: 56, fill: spec.accent, radius: 12, zIndex: 5 }),
      createLayer({ name: "CTA Label", kind: "text", x: padX, y: Math.round(h * 0.71 + 15), w: 224, h: 28, text: spec.cta, fontSize: 17, fontWeight: "800", fill: ctaInk, textAlign: "center", fontFamily: FONT_DISPLAY, zIndex: 6 })
    );
  }

  return makeProject(spec.id, spec.name, "banner", w, h, Math.round(w * 0.045), "none", spec.bg, layers, grad);
}

export const POSTER_TEMPLATES: CreativeTemplateDef[] = POSTER_SPECS.map((spec) => ({
  id: spec.id,
  name: spec.name,
  category: "poster",
  subcategory: spec.subcategory,
  tags: spec.tags,
  description: spec.description,
  aspectLabel: "2:3",
  width: 800,
  height: 1200,
  bg: spec.bg,
  accent: spec.accent,
  ink: spec.ink,
  bgGradient: spec.gradientTo ? { from: spec.bg, to: spec.gradientTo, angle: 155 } : undefined,
  previewTitle: spec.headline.replace(/\n/g, " "),
  previewSubtitle: spec.kicker,
  build: () => buildPosterProject(spec),
}));

export const LOGO_TEMPLATES: CreativeTemplateDef[] = LOGO_SPECS.map((spec) => ({
  id: spec.id,
  name: spec.name,
  category: "logo",
  subcategory: spec.subcategory,
  tags: spec.tags,
  description: spec.description,
  aspectLabel: "1:1",
  width: 600,
  height: 600,
  bg: spec.bg,
  accent: spec.accent,
  ink: spec.ink,
  previewTitle: spec.brandName,
  previewSubtitle: spec.glyph,
  build: () => buildLogoProject(spec),
}));

export const BANNER_TEMPLATES: CreativeTemplateDef[] = BANNER_SPECS.map((spec) => ({
  id: spec.id,
  name: spec.name,
  category: "banner",
  subcategory: spec.subcategory,
  tags: spec.tags,
  description: spec.description,
  aspectLabel: spec.aspectLabel,
  width: spec.width,
  height: spec.height,
  bg: spec.bg,
  accent: spec.accent,
  ink: spec.ink,
  bgGradient: spec.gradientTo ? { from: spec.bg, to: spec.gradientTo, angle: 130 } : undefined,
  previewTitle: spec.headline,
  previewSubtitle: spec.kicker,
  build: () => buildBannerProject(spec),
}));

export const ALL_CREATIVE_TEMPLATES: CreativeTemplateDef[] = [
  ...POSTER_TEMPLATES,
  ...LOGO_TEMPLATES,
  ...BANNER_TEMPLATES,
];

export const CREATIVE_CATEGORY_COUNTS: Record<CreativeCategoryId, number> = {
  poster: POSTER_TEMPLATES.length,
  logo: LOGO_TEMPLATES.length,
  banner: BANNER_TEMPLATES.length,
};

export const CUSTOM_TEMPLATES_STORAGE_KEY = "nagafile-custom-design-templates-v1";

export function loadCustomSavedTemplates(): CustomSavedTemplate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomSavedTemplate =>
        Boolean(item && typeof item.id === "string" && typeof item.name === "string" && item.project?.frames?.length)
    );
  } catch {
    return [];
  }
}

export function persistCustomSavedTemplates(items: CustomSavedTemplate[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_TEMPLATES_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}
