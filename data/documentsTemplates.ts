/**
 * NagaFile — Complete Template Registry for CV, Resume & Formal Letters
 * 8 CV Templates + 5 Resume Templates + 12 Letter Templates = 25 Ready-to-Use Templates
 * 100% client-side, zero AI, zero paywalls.
 */

export type DocumentCategory = "cv" | "resume" | "letter";

export type LayoutVariant =
  | "sidebar-left"
  | "sidebar-right"
  | "executive-band"
  | "ats-clean"
  | "academic-serif"
  | "modern-split"
  | "minimalist"
  | "letter-formal"
  | "letter-modern";

export interface DocumentTemplate {
  id: string;
  category: DocumentCategory;
  name: string;
  subtitle: string;
  layout: LayoutVariant;
  accent: string;
  defaultShowPhoto: boolean;
  defaultFont: "sans" | "serif";
  starterHeadline?: string;
  starterSummary?: string;
  starterSubject?: string;
  starterBody?: string;
  starterClosing?: string;
  tags?: string[];
}

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  // ======================== 8 CV TEMPLATES ========================
  {
    id: "cv-modern-corporate",
    category: "cv",
    name: "Modern Corporate",
    subtitle: "Clean two-column balance for business, finance & management roles.",
    layout: "modern-split",
    accent: "#0f172a",
    defaultShowPhoto: true,
    defaultFont: "sans",
    starterHeadline: "Operations & Project Manager",
    starterSummary:
      "Results-focused professional with 6+ years leading cross-functional teams, streamlining workflows, and delivering measurable growth across East Africa.",
  },
  {
    id: "cv-executive",
    category: "cv",
    name: "Executive",
    subtitle: "Bold top band with leadership achievements & boardroom clarity.",
    layout: "executive-band",
    accent: "#1e293b",
    defaultShowPhoto: true,
    defaultFont: "serif",
    starterHeadline: "Director of Strategy & Operations",
    starterSummary:
      "Senior executive specializing in multi-branch expansion, P&L stewardship, governance, and sustainable digital transformation.",
  },
  {
    id: "cv-ats-clean",
    category: "cv",
    name: "ATS-Clean",
    subtitle: "Single-column scannable structure built for applicant tracking systems.",
    layout: "ats-clean",
    accent: "#111827",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterHeadline: "Administrative & Data Coordinator",
    starterSummary:
      "Detail-oriented coordinator experienced in record management, compliance reporting, Microsoft Office, and stakeholder communication.",
  },
  {
    id: "cv-academic-research",
    category: "cv",
    name: "Academic / Research",
    subtitle: "Scholarly serif layout ideal for lecturers, fellowships & publications.",
    layout: "academic-serif",
    accent: "#312e81",
    defaultShowPhoto: true,
    defaultFont: "serif",
    starterHeadline: "Research Fellow & Assistant Lecturer",
    starterSummary:
      "Dedicated researcher focusing on applied sciences, peer-reviewed publication, curriculum development, and student mentorship.",
  },
  {
    id: "cv-creative-designer",
    category: "cv",
    name: "Creative Designer",
    subtitle: "Tinted left sidebar with visual rhythm for designers & media pros.",
    layout: "sidebar-left",
    accent: "#0f766e",
    defaultShowPhoto: true,
    defaultFont: "sans",
    starterHeadline: "Graphic & Brand Designer",
    starterSummary:
      "Visual storyteller crafting print campaigns, brand identities, packaging, and digital interfaces with clarity and precision.",
  },
  {
    id: "cv-fresh-graduate",
    category: "cv",
    name: "Fresh Graduate / Internship",
    subtitle: "Highlights education, coursework, projects & campus leadership first.",
    layout: "modern-split",
    accent: "#0369a1",
    defaultShowPhoto: true,
    defaultFont: "sans",
    starterHeadline: "B.Sc. Graduate · Seeking Entry-Level Role",
    starterSummary:
      "Motivated graduate eager to contribute strong analytical training, fast learning, and practical internship experience to a growing team.",
  },
  {
    id: "cv-technical-developer",
    category: "cv",
    name: "Technical / Developer",
    subtitle: "Sharp engineering hierarchy for software, IT & systems specialists.",
    layout: "sidebar-right",
    accent: "#09090b",
    defaultShowPhoto: true,
    defaultFont: "sans",
    starterHeadline: "Full-Stack Software Engineer",
    starterSummary:
      "Engineer building reliable web applications, APIs, and offline-first tools using TypeScript, React, Next.js, SQL, and modern cloud infrastructure.",
  },
  {
    id: "cv-minimalist",
    category: "cv",
    name: "Minimalist",
    subtitle: "Airy whitespace and crisp typography that lets experience speak.",
    layout: "minimalist",
    accent: "#3f3f46",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterHeadline: "Communications Specialist",
    starterSummary:
      "Clear, concise communicator experienced in public relations, digital content strategy, editorial writing, and event coordination.",
    tags: ["minimal", "modern", "clean"],
  },
  {
    id: "cv-healthcare-clinical",
    category: "cv",
    name: "Healthcare & Clinical",
    subtitle: "Structured credentials, rotations & certifications for medical staff.",
    layout: "academic-serif",
    accent: "#0f766e",
    defaultShowPhoto: true,
    defaultFont: "sans",
    starterHeadline: "Registered Nurse · Clinical Coordinator",
    starterSummary:
      "Compassionate healthcare practitioner with strong experience in patient triage, ward coordination, infection control, and electronic health records.",
    tags: ["healthcare", "academic", "ats"],
  },
  {
    id: "cv-international-eu",
    category: "cv",
    name: "International / Europass Style",
    subtitle: "Clean standardized layout for NGOs, embassies & global roles.",
    layout: "ats-clean",
    accent: "#1e3a8a",
    defaultShowPhoto: true,
    defaultFont: "sans",
    starterHeadline: "International Program Officer",
    starterSummary:
      "Multilingual development specialist experienced in donor compliance, cross-border logistics, monitoring & evaluation, and stakeholder reporting.",
    tags: ["international", "ats", "corporate"],
  },
  {
    id: "cv-finance-audit",
    category: "cv",
    name: "Finance & Audit",
    subtitle: "Executive numerical clarity built for banking, tax & compliance.",
    layout: "executive-band",
    accent: "#0f172a",
    defaultShowPhoto: false,
    defaultFont: "serif",
    starterHeadline: "Senior Financial Analyst & Auditor",
    starterSummary:
      "Qualified finance professional managing statutory audits, budgeting forecasts, IFRS reporting, and internal control frameworks.",
    tags: ["executive", "finance", "corporate"],
  },
  {
    id: "cv-educator-lecturer",
    category: "cv",
    name: "Educator & School Lead",
    subtitle: "Highlights teaching qualifications, curriculum design & student impact.",
    layout: "sidebar-left",
    accent: "#0369a1",
    defaultShowPhoto: true,
    defaultFont: "serif",
    starterHeadline: "Secondary Educator & Department Head",
    starterSummary:
      "Committed educator designing student-centered lesson plans, assessment blueprints, and inclusive classroom programs.",
    tags: ["academic", "education", "modern"],
  },

  // ======================== 5 RESUME TEMPLATES ========================
  {
    id: "resume-chronological",
    category: "resume",
    name: "Chronological",
    subtitle: "Classic reverse-chronological work history preferred by most employers.",
    layout: "ats-clean",
    accent: "#0f172a",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterHeadline: "Accountant & Financial Analyst",
    starterSummary:
      "Certified accountant with 5 years of progressive responsibility in financial reporting, tax compliance, and audit preparation.",
  },
  {
    id: "resume-functional",
    category: "resume",
    name: "Functional / Skills-Based",
    subtitle: "Leads with core competencies for career changers & broad skill sets.",
    layout: "sidebar-left",
    accent: "#047857",
    defaultShowPhoto: true,
    defaultFont: "sans",
    starterHeadline: "Customer Success & Training Specialist",
    starterSummary:
      "Adaptable communicator bringing transferable strengths in client onboarding, facilitation, problem solving, and team coordination.",
  },
  {
    id: "resume-combination",
    category: "resume",
    name: "Combination / Hybrid",
    subtitle: "Balances standout skills upfront with a clear career timeline.",
    layout: "modern-split",
    accent: "#1d4ed8",
    defaultShowPhoto: true,
    defaultFont: "sans",
    starterHeadline: "Sales & Business Development Lead",
    starterSummary:
      "High-performing specialist combining strategic account management with a proven history of exceeding quarterly revenue targets.",
  },
  {
    id: "resume-federal",
    category: "resume",
    name: "Federal / Public Service",
    subtitle: "Structured, thorough format suited for ministries, NGOs & agencies.",
    layout: "academic-serif",
    accent: "#1e3a5f",
    defaultShowPhoto: false,
    defaultFont: "serif",
    starterHeadline: "Public Administration & Policy Officer",
    starterSummary:
      "Public sector professional dedicated to transparent governance, grant administration, program evaluation, and community outreach.",
  },
  {
    id: "resume-freelance",
    category: "resume",
    name: "Freelance / Portfolio",
    subtitle: "Compact profile highlighting specialties, deliverables & client value.",
    layout: "sidebar-right",
    accent: "#9f1239",
    defaultShowPhoto: true,
    defaultFont: "sans",
    starterHeadline: "Independent Consultant & Designer",
    starterSummary:
      "Independent specialist partnering with startups, SMEs, and print shops to deliver turnkey branding, documents, and web solutions.",
    tags: ["creative", "modern", "portfolio"],
  },
  {
    id: "resume-product-startup",
    category: "resume",
    name: "Startup & Product",
    subtitle: "Impact-first single page built for fast-moving product teams.",
    layout: "modern-split",
    accent: "#0f172a",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterHeadline: "Product Manager · Growth & Systems",
    starterSummary:
      "Hands-on product builder translating user interviews into measurable launches, crisp roadmaps, and reliable customer workflows.",
    tags: ["modern", "startup", "ats"],
  },
  {
    id: "resume-sales-growth",
    category: "resume",
    name: "Sales & Growth",
    subtitle: "Sharp quota, pipeline & client retention emphasis.",
    layout: "executive-band",
    accent: "#065f46",
    defaultShowPhoto: true,
    defaultFont: "sans",
    starterHeadline: "Regional Sales Manager",
    starterSummary:
      "Revenue-focused account leader expanding B2B partnerships, negotiating enterprise renewals, and coaching high-performing field reps.",
    tags: ["corporate", "executive", "modern"],
  },
  {
    id: "resume-engineering-ats",
    category: "resume",
    name: "Engineering ATS Pro",
    subtitle: "Dense, scannable layout tailored for software & civil engineers.",
    layout: "ats-clean",
    accent: "#1e293b",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterHeadline: "Systems & Infrastructure Engineer",
    starterSummary:
      "Pragmatic engineer focused on dependable architectures, clean documentation, automated QA, and measurable performance improvements.",
    tags: ["ats", "technical", "clean"],
  },
  {
    id: "resume-hospitality-retail",
    category: "resume",
    name: "Operations & Hospitality",
    subtitle: "Approachable format spotlighting guest experience & team shifts.",
    layout: "sidebar-left",
    accent: "#b45309",
    defaultShowPhoto: true,
    defaultFont: "sans",
    starterHeadline: "Guest Operations Supervisor",
    starterSummary:
      "Service-driven supervisor coordinating front-desk teams, inventory schedules, supplier quality, and high-volume event hospitality.",
    tags: ["modern", "service", "creative"],
  },
  {
    id: "resume-minimal-onepage",
    category: "resume",
    name: "Swiss Minimalist One-Page",
    subtitle: "Ultra-clean single page for executive and creative applications.",
    layout: "minimalist",
    accent: "#18181b",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterHeadline: "Operations Lead & Strategist",
    starterSummary:
      "Concise executive summary focused on operational reliability, stakeholder alignment, and measurable project execution.",
    tags: ["minimal", "ats", "executive"],
  },

  // ======================== 12 LETTER TEMPLATES ========================
  {
    id: "letter-job-application",
    category: "letter",
    name: "Job Application / Cover Letter",
    subtitle: "Persuasive application introducing your qualifications and fit.",
    layout: "letter-modern",
    accent: "#0f172a",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterSubject: "Application for the Position of [Job Title]",
    starterBody:
      "I am writing to express my strong interest in the [Job Title] position advertised by [Company Name]. With my background in [Your Field] and hands-on experience delivering [Key Achievement], I am confident in my ability to add immediate value to your team.\n\nIn my previous role at [Previous Organization], I successfully [Describe Measurable Result], sharpened my skills in [Core Skill 1] and [Core Skill 2], and consistently collaborated across departments to meet tight deadlines.\n\nPlease find my CV attached for your review. I welcome the opportunity to discuss how my skills align with your goals in an interview.",
    starterClosing: "Yours sincerely,",
  },
  {
    id: "letter-internship",
    category: "letter",
    name: "Internship Request",
    subtitle: "Polite academic request for industrial training or placement.",
    layout: "letter-formal",
    accent: "#0369a1",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterSubject: "Request for Internship / Field Attachment Placement",
    starterBody:
      "I am currently pursuing a [Degree / Diploma] in [Program Name] at [Institution Name]. As part of my academic requirements, I am seeking a practical internship placement from [Start Date] to [End Date].\n\nI admire the work [Organization Name] does in [Industry/Area] and would be grateful for the chance to learn under your team's supervision while contributing my strong work ethic, research ability, and digital skills.\n\nI have attached my CV and academic introduction letter for your consideration.",
    starterClosing: "Yours faithfully,",
  },
  {
    id: "letter-scholarship",
    category: "letter",
    name: "Scholarship / Admission Motivation",
    subtitle: "Clear statement of purpose for university or funding committees.",
    layout: "letter-formal",
    accent: "#312e81",
    defaultShowPhoto: false,
    defaultFont: "serif",
    starterSubject: "Statement of Motivation for [Program / Scholarship Name]",
    starterBody:
      "I am honored to submit my application for [Program / Scholarship Name] at [University / Foundation]. Throughout my academic journey in [Field of Study], I have maintained strong academic performance while engaging in community initiatives focused on [Cause / Theme].\n\nCompleting this program will equip me with specialized knowledge in [Target Area], enabling me to return and contribute practical solutions to [Community / Sector Impact].\n\nThank you sincerely for considering my application and supporting emerging leaders.",
    starterClosing: "Respectfully submitted,",
  },
  {
    id: "letter-resignation",
    category: "letter",
    name: "Resignation Letter",
    subtitle: "Courteous, professional notice ensuring a smooth handover.",
    layout: "letter-formal",
    accent: "#1e293b",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterSubject: "Formal Notice of Resignation — [Your Role]",
    starterBody:
      "Please accept this letter as formal notice of my resignation from my position as [Job Title] with [Company Name], effective [Last Working Day], in accordance with my [Notice Period] notice period.\n\nI am grateful for the opportunities for growth, mentorship, and collaboration I have enjoyed during my time here. Over the coming weeks, I am committed to documenting my responsibilities and ensuring a smooth transition for the team.\n\nI wish you and the entire organization continued success.",
    starterClosing: "Sincerely,",
  },
  {
    id: "letter-offer-acceptance",
    category: "letter",
    name: "Offer Acceptance",
    subtitle: "Confirms start date, title, and agreed compensation terms.",
    layout: "letter-modern",
    accent: "#047857",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterSubject: "Acceptance of Employment Offer — [Job Title]",
    starterBody:
      "Thank you for extending the offer to join [Company Name] as [Job Title]. I am delighted to formally accept the position under the terms discussed, including the agreed starting salary of [Amount] and the start date of [Start Date].\n\nPlease let me know if there is any onboarding documentation or preparation I should complete before my first day. I look forward to contributing to the team.",
    starterClosing: "Warm regards,",
  },
  {
    id: "letter-promotion-salary",
    category: "letter",
    name: "Promotion / Salary Review",
    subtitle: "Evidence-based request outlining recent impact and scope growth.",
    layout: "letter-modern",
    accent: "#0f172a",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterSubject: "Request for Compensation & Role Review",
    starterBody:
      "Thank you for your ongoing leadership and support over the past [Duration]. As we approach our performance review cycle, I would like to respectfully request a meeting to discuss a role and compensation adjustment reflecting my expanded responsibilities.\n\nOver the past year, I have [Achievement 1], [Achievement 2], and taken ownership of [New Responsibility]. I remain deeply committed to the success of [Company Name] and appreciate your time in considering this request.",
    starterClosing: "Best regards,",
  },
  {
    id: "letter-recommendation",
    category: "letter",
    name: "Recommendation / Reference",
    subtitle: "Credible endorsement from a manager, lecturer, or mentor.",
    layout: "letter-formal",
    accent: "#1e3a5f",
    defaultShowPhoto: false,
    defaultFont: "serif",
    starterSubject: "Letter of Recommendation for [Candidate Name]",
    starterBody:
      "I am pleased to strongly recommend [Candidate Name], whom I had the privilege of supervising as [Relationship] at [Organization] from [Start Year] to [End Year].\n\nThroughout our time working together, [Candidate Name] consistently demonstrated exceptional integrity, technical competence, and collaborative spirit. Notably, they [Specific Example of Excellence].\n\nI recommend [Candidate Name] without reservation and am happy to provide further details upon request.",
    starterClosing: "Yours sincerely,",
  },
  {
    id: "letter-complaint",
    category: "letter",
    name: "Complaint / Customer Service",
    subtitle: "Firm, polite record requesting resolution, refund, or repair.",
    layout: "letter-formal",
    accent: "#9f1239",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterSubject: "Formal Complaint — Account / Order #[Reference]",
    starterBody:
      "I am writing to formally raise an issue regarding [Product / Service] purchased on [Date] under reference number [Reference].\n\nOn [Incident Date], I experienced [Clear Description of Problem]. I have attached supporting records (receipt/photos) for your review. To resolve this fairly, I kindly request [Refund / Replacement / Corrective Action] within [Number] business days.\n\nI appreciate your prompt attention and look forward to your response.",
    starterClosing: "Yours faithfully,",
  },
  {
    id: "letter-bank-embassy-visa",
    category: "letter",
    name: "Bank / Embassy / Visa Support",
    subtitle: "Formal institutional letter for travel, accounts, or verification.",
    layout: "letter-formal",
    accent: "#0f172a",
    defaultShowPhoto: false,
    defaultFont: "serif",
    starterSubject: "Official Confirmation & Support Letter for [Purpose]",
    starterBody:
      "To Whom It May Concern,\n\nThis letter serves to formally confirm the details of [Full Name], holder of Passport / ID No. [ID Number], who is currently [Position / Status] with [Organization / Institution].\n\n[Full Name] is traveling to / applying for [Destination / Purpose] from [Start Date] to [End Date] and intends to resume regular duties upon completion. All supporting documentation is verified and enclosed.\n\nPlease contact our office directly should you require any further verification.",
    starterClosing: "Yours faithfully,",
  },
  {
    id: "letter-official-business",
    category: "letter",
    name: "Official Business Letter",
    subtitle: "Versatile letterhead template for proposals, notices & partnerships.",
    layout: "letter-modern",
    accent: "#0f766e",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterSubject: "Official Correspondence — [Topic]",
    starterBody:
      "We are writing to share an important update regarding [Project / Partnership / Agreement] between our organizations.\n\nFollowing our recent discussions on [Date], we confirm that [Key Terms / Action Items]. Our team remains available to coordinate next steps and ensure smooth execution within the agreed timeline.\n\nThank you for your continued cooperation and partnership.",
    starterClosing: "Kind regards,",
  },
  {
    id: "letter-landlord-lease",
    category: "letter",
    name: "Landlord / Lease Notice",
    subtitle: "Clear written notice for renewals, repairs, or move-out dates.",
    layout: "letter-formal",
    accent: "#3f3f46",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterSubject: "Written Notice Regarding Tenancy at [Property Address]",
    starterBody:
      "Please accept this letter as formal written notice regarding the lease agreement for [Property Address / Unit].\n\nIn accordance with our rental agreement dated [Lease Date], I am writing to notify you that [I intend to vacate on Date / Request repair of Issue / Request lease renewal]. Please advise on the inspection schedule and return of the security deposit as appropriate.\n\nThank you for your understanding and prompt confirmation.",
    starterClosing: "Sincerely,",
  },
  {
    id: "letter-thank-you",
    category: "letter",
    name: "Thank-You / Follow-Up",
    subtitle: "Warm post-interview or post-meeting note that leaves an impression.",
    layout: "letter-modern",
    accent: "#047857",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterSubject: "Thank You — [Interview / Meeting Topic]",
    starterBody:
      "Thank you sincerely for taking the time to meet with me on [Date] to discuss [Role / Project]. I truly enjoyed learning more about your team's priorities and how [Company Name] approaches [Key Initiative].\n\nOur conversation reinforced my enthusiasm for contributing my skills in [Strength 1] and [Strength 2]. Please feel free to reach out if there is any additional information I can provide.",
    starterClosing: "With appreciation,",
    tags: ["cover-letter", "modern"],
  },
  {
    id: "letter-career-change",
    category: "letter",
    name: "Career Change Cover Letter",
    subtitle: "Frames transferable strengths confidently when pivoting industries.",
    layout: "letter-modern",
    accent: "#0f766e",
    defaultShowPhoto: false,
    defaultFont: "sans",
    starterSubject: "Application for [Target Role] — Bringing Cross-Industry Strengths",
    starterBody:
      "I am excited to apply for the [Target Role] position at [Company Name]. While my earlier career centered on [Previous Field], the core discipline of [Transferable Skill 1] and [Transferable Skill 2] directly prepares me to contribute to your team.\n\nRecently, I completed [Course / Project] to strengthen my hands-on foundation in [New Field]. I bring fresh perspective, rapid learning, and a track record of delivering under pressure.",
    starterClosing: "Sincerely,",
    tags: ["cover-letter", "modern", "creative"],
  },
  {
    id: "letter-grant-proposal",
    category: "letter",
    name: "Grant / Partnership Proposal",
    subtitle: "Formal institutional letter requesting sponsorship or funding.",
    layout: "letter-formal",
    accent: "#1e3a8a",
    defaultShowPhoto: false,
    defaultFont: "serif",
    starterSubject: "Proposal for Partnership & Support — [Initiative Name]",
    starterBody:
      "On behalf of [Organization Name], I am honored to present [Initiative Name] for your consideration. Our program addresses [Core Need] across [Target Community], reaching [Number] beneficiaries over [Duration].\n\nWe invite [Sponsor / Partner Name] to collaborate through [Funding / In-Kind Support]. Detailed budgets, timelines, and impact indicators are enclosed for your review.",
    starterClosing: "Yours faithfully,",
    tags: ["corporate", "academic", "formal"],
  },
];

export const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  cv: `CV Templates (${DOCUMENT_TEMPLATES.filter((t) => t.category === "cv").length})`,
  resume: `Resume Templates (${DOCUMENT_TEMPLATES.filter((t) => t.category === "resume").length})`,
  letter: `Letter Templates (${DOCUMENT_TEMPLATES.filter((t) => t.category === "letter").length})`,
};

export function getTemplatesByCategory(cat: DocumentCategory): DocumentTemplate[] {
  return DOCUMENT_TEMPLATES.filter((t) => t.category === cat);
}

export function getTemplateById(id: string): DocumentTemplate {
  return DOCUMENT_TEMPLATES.find((t) => t.id === id) ?? DOCUMENT_TEMPLATES[0];
}
