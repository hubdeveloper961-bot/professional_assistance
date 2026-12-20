/**
 * Rule-based layout and formatting engine for authentic professional & official letters.
 * Pure client-side rules for Block, Modified Block, and Semi-Block correspondence.
 */

export type LetterLayoutMode = "block" | "modified-block" | "semi-block";
export type AddressAlignment = "left" | "right" | "split-letterhead";
export type SubjectStyle = "bold-underline" | "bold-upper" | "bold";
export type SubjectPrefix = "RE:" | "YAH:" | "SUBJECT:";
export type LetterFont = "serif" | "sans";

export type LetterPresetId =
  | "job-application"
  | "internship"
  | "scholarship"
  | "resignation"
  | "offer-acceptance"
  | "promotion-salary"
  | "recommendation"
  | "official-business"
  | "bank-embassy-visa"
  | "complaint-service"
  | "landlord-notice"
  | "formal-thank-you";

export interface LetterFormatRules {
  layout: LetterLayoutMode;
  senderAlignment: AddressAlignment;
  dateAlignment: "left" | "right";
  indentParagraphs: boolean;
  showDualAddress: boolean;
  showOurRef: boolean;
  showYourRef: boolean;
  showVia: boolean;
  showCc: boolean;
  subjectStyle: SubjectStyle;
  subjectPrefix: SubjectPrefix;
  font: LetterFont;
  recommendedStamp: boolean;
}

export interface LetterPreset {
  id: LetterPresetId;
  label: string;
  shortDesc: string;
  accent: string;
  rules: LetterFormatRules;
  starter: {
    ourRef: string;
    yourRef: string;
    senderName: string;
    senderTitle: string;
    senderOrg: string;
    senderPrimaryAddress: string;
    senderSecondaryAddress: string;
    senderContact: string;
    viaText: string;
    recipientName: string;
    recipientTitle: string;
    recipientOrg: string;
    recipientAddress: string;
    salutation: string;
    subject: string;
    body: string;
    closing: string;
    ccList: string[];
  };
}

export const LAYOUT_MODE_LABELS: Record<LetterLayoutMode, { label: string; desc: string }> = {
  block: {
    label: "Block (Left-Aligned Official)",
    desc: "All blocks—sender, date, recipient, subject, body, and sign-off—aligned flush left.",
  },
  "modified-block": {
    label: "Modified Block (Right Sender)",
    desc: "Sender address and date aligned right (classic formal & institutional correspondence), recipient left.",
  },
  "semi-block": {
    label: "Semi-Block (Indented Body)",
    desc: "Structured address blocks with classic first-line indents on every body paragraph.",
  },
};

export const LETTER_PRESETS: LetterPreset[] = [
  {
    id: "job-application",
    label: "Job Application / Cover Letter",
    shortDesc: "Formal application addressing hiring manager with optional dual contact address.",
    accent: "#0f172a",
    rules: {
      layout: "modified-block",
      senderAlignment: "right",
      dateAlignment: "right",
      indentParagraphs: false,
      showDualAddress: false,
      showOurRef: false,
      showYourRef: true,
      showVia: false,
      showCc: false,
      subjectStyle: "bold-underline",
      subjectPrefix: "RE:",
      font: "sans",
      recommendedStamp: false,
    },
    starter: {
      ourRef: "",
      yourRef: "HR/REC/2026/014",
      senderName: "Amina Juma Hassan",
      senderTitle: "Operations & Project Coordinator",
      senderOrg: "",
      senderPrimaryAddress: "P.O. Box 45120\nKinondoni, Dar es Salaam",
      senderSecondaryAddress: "Plot 18, Mwai Kibaki Road\nDar es Salaam, Tanzania",
      senderContact: "+255 700 123 456  ·  amina.juma@example.com",
      viaText: "",
      recipientName: "The Human Resources Manager",
      recipientTitle: "Talent Acquisition Office",
      recipientOrg: "Harbor Logistics Group Ltd.",
      recipientAddress: "P.O. Box 90210\nPosta, Dar es Salaam",
      salutation: "Dear Sir/Madam,",
      subject: "APPLICATION FOR THE POSITION OF OPERATIONS COORDINATOR",
      body: `I am writing to formally apply for the Operations Coordinator position advertised by your organization. With over four years of hands-on experience coordinating schedules, managing vendor records, and streamlining documentation workflows, I am confident in my ability to support your operations immediately.\n\nIn my previous role at Harbor Print & Media Ltd., I managed more than 40 weekly client orders, introduced structured quality checklists that reduced turnaround time by 28%, and maintained accurate digital archives for audit readiness. I am comfortable working under tight deadlines and communicating clearly across technical and customer-facing teams.\n\nEnclosed please find my Curriculum Vitae and supporting academic documents for your consideration. I would welcome the opportunity to discuss how my practical experience aligns with your team's goals.`,
      closing: "Yours faithfully,",
      ccList: [],
    },
  },
  {
    id: "internship",
    label: "Internship Request",
    shortDesc: "Student field-training or internship request with institutional routing (Via).",
    accent: "#1d4ed8",
    rules: {
      layout: "modified-block",
      senderAlignment: "right",
      dateAlignment: "right",
      indentParagraphs: false,
      showDualAddress: false,
      showOurRef: false,
      showYourRef: false,
      showVia: true,
      showCc: true,
      subjectStyle: "bold-underline",
      subjectPrefix: "RE:",
      font: "serif",
      recommendedStamp: false,
    },
    starter: {
      ourRef: "",
      yourRef: "",
      senderName: "Daniel Peter Mwamba",
      senderTitle: "Final-Year Student (B.Sc. Computer Science)",
      senderOrg: "Department of Computing",
      senderPrimaryAddress: "P.O. Box 35065\nUniversity Campus, Dar es Salaam",
      senderSecondaryAddress: "Hostel Block C, Room 214",
      senderContact: "+255 712 555 204  ·  daniel.mwamba@example.edu",
      viaText: "The Head of Department\nDepartment of Computing & IT",
      recipientName: "The Training & HR Director",
      recipientTitle: "Field Attachment Unit",
      recipientOrg: "East Africa Digital Systems",
      recipientAddress: "P.O. Box 11402\nDar es Salaam",
      salutation: "Dear Sir/Madam,",
      subject: "REQUEST FOR INDUSTRIAL TRAINING / INTERNSHIP PLACEMENT",
      body: `I am a third-year Bachelor of Science in Computer Science student writing to respectfully request an eight-week industrial training placement in your IT department from July to September 2026.\n\nDuring my coursework, I have built strong foundations in web development, database design, networking fundamentals, and technical documentation. A placement with your organization will allow me to apply classroom theory to real operational challenges under experienced supervision.\n\nAttached are my institutional introduction letter, academic transcript, and concise CV. Thank you for your time and consideration.`,
      closing: "Yours faithfully,",
      ccList: ["Field Training Coordinator, Department of Computing"],
    },
  },
  {
    id: "scholarship",
    label: "Scholarship / Admission Motivation",
    shortDesc: "Semi-block academic motivation letter for university admission or funding.",
    accent: "#0f766e",
    rules: {
      layout: "semi-block",
      senderAlignment: "left",
      dateAlignment: "left",
      indentParagraphs: true,
      showDualAddress: false,
      showOurRef: false,
      showYourRef: true,
      showVia: false,
      showCc: false,
      subjectStyle: "bold-upper",
      subjectPrefix: "SUBJECT:",
      font: "serif",
      recommendedStamp: false,
    },
    starter: {
      ourRef: "",
      yourRef: "SCHOLARSHIP/2026/A4",
      senderName: "Fatuma Said Bakari",
      senderTitle: "Prospective Graduate Candidate",
      senderOrg: "",
      senderPrimaryAddress: "P.O. Box 2045\nArusha, Tanzania",
      senderSecondaryAddress: "",
      senderContact: "+255 754 333 980  ·  fatuma.bakari@example.com",
      viaText: "",
      recipientName: "The Scholarship & Admissions Committee",
      recipientTitle: "Graduate Studies Office",
      recipientOrg: "Regional Institute of Public Policy",
      recipientAddress: "P.O. Box 8801\nNairobi, Kenya",
      salutation: "Dear Committee Members,",
      subject: "STATEMENT OF MOTIVATION FOR GRADUATE SCHOLARSHIP",
      body: `I am honored to submit my application for the 2026 Graduate Merit Scholarship in Public Policy and Data Management. Growing up in an agricultural community with limited access to reliable records, I witnessed firsthand how organized civic data strengthens schools, clinics, and local enterprises.\n\nAfter completing my undergraduate degree with First-Class Honors, I served for two years coordinating community education surveys across three districts. These experiences deepened my commitment to evidence-based administration and motivated me to pursue specialized graduate training.\n\nWith your scholarship support, I aim to complete rigorous research in digital service delivery and return to strengthen municipal planning systems across the region. Thank you sincerely for considering my application.`,
      closing: "Sincerely,",
      ccList: [],
    },
  },
  {
    id: "resignation",
    label: "Resignation Letter",
    shortDesc: "Clean block-format resignation notice with handover commitment.",
    accent: "#334155",
    rules: {
      layout: "block",
      senderAlignment: "left",
      dateAlignment: "left",
      indentParagraphs: false,
      showDualAddress: false,
      showOurRef: false,
      showYourRef: false,
      showVia: true,
      showCc: true,
      subjectStyle: "bold",
      subjectPrefix: "RE:",
      font: "sans",
      recommendedStamp: false,
    },
    starter: {
      ourRef: "",
      yourRef: "",
      senderName: "Joseph K. Mollel",
      senderTitle: "Senior Accounts Officer",
      senderOrg: "Finance Department",
      senderPrimaryAddress: "P.O. Box 7710\nMwanza, Tanzania",
      senderSecondaryAddress: "",
      senderContact: "+255 768 110 220  ·  j.mollel@example.com",
      viaText: "The Head of Finance",
      recipientName: "The Human Resources Manager",
      recipientTitle: "People & Administration",
      recipientOrg: "Lakeview Trading Company Ltd.",
      recipientAddress: "P.O. Box 1420\nMwanza",
      salutation: "Dear Manager,",
      subject: "Notice of Resignation",
      body: `Please accept this letter as formal notice of my resignation from the position of Senior Accounts Officer at Lakeview Trading Company Ltd., effective thirty (30) days from the date of this letter.\n\nI am sincerely grateful for the guidance, collaboration, and growth opportunities I have experienced during my time with the organization. Over the coming weeks, I am fully committed to completing all open reconciliations, documenting active workflows, and supporting a smooth handover to my successor.\n\nPlease advise on the final clearance schedule and any exit documentation required. I wish the team continued success.`,
      closing: "Yours sincerely,",
      ccList: ["Managing Director", "Personal Employee File"],
    },
  },
  {
    id: "offer-acceptance",
    label: "Offer Acceptance",
    shortDesc: "Professional acceptance confirming start date and terms.",
    accent: "#065f46",
    rules: {
      layout: "block",
      senderAlignment: "left",
      dateAlignment: "left",
      indentParagraphs: false,
      showDualAddress: false,
      showOurRef: false,
      showYourRef: true,
      showVia: false,
      showCc: false,
      subjectStyle: "bold",
      subjectPrefix: "RE:",
      font: "sans",
      recommendedStamp: false,
    },
    starter: {
      ourRef: "",
      yourRef: "OFFER/2026/089",
      senderName: "Grace E. Nyerere",
      senderTitle: "Incoming Systems Analyst",
      senderOrg: "",
      senderPrimaryAddress: "P.O. Box 15290\nDodoma, Tanzania",
      senderSecondaryAddress: "",
      senderContact: "+255 742 889 102  ·  grace.nyerere@example.com",
      viaText: "",
      recipientName: "The Recruitment Director",
      recipientTitle: "Human Capital Division",
      recipientOrg: "Savannah Technology Partners",
      recipientAddress: "P.O. Box 6030\nDodoma",
      salutation: "Dear Hiring Team,",
      subject: "Formal Acceptance of Employment Offer",
      body: `Thank you for extending the offer to join Savannah Technology Partners as a Systems Analyst. I am pleased to formally accept the position under the terms and conditions outlined in your offer letter dated above.\n\nI confirm my availability to commence duties on the agreed start date and will bring the required signed onboarding documents on my first morning. I look forward to contributing positively to your team.`,
      closing: "Warm regards,",
      ccList: [],
    },
  },
  {
    id: "promotion-salary",
    label: "Promotion / Salary Review",
    shortDesc: "Evidence-backed compensation or role progression request routed via supervisor.",
    accent: "#4338ca",
    rules: {
      layout: "block",
      senderAlignment: "left",
      dateAlignment: "left",
      indentParagraphs: false,
      showDualAddress: false,
      showOurRef: true,
      showYourRef: false,
      showVia: true,
      showCc: true,
      subjectStyle: "bold-underline",
      subjectPrefix: "RE:",
      font: "sans",
      recommendedStamp: false,
    },
    starter: {
      ourRef: "STAFF/REV/2026/03",
      yourRef: "",
      senderName: "Samuel T. Otieno",
      senderTitle: "IT Support Specialist",
      senderOrg: "Operations Division",
      senderPrimaryAddress: "Staff ID: ST-0412\nP.O. Box 5100, Nairobi",
      senderSecondaryAddress: "",
      senderContact: "+254 712 400 818  ·  s.otieno@example.com",
      viaText: "The Line Manager, Operations Division",
      recipientName: "The Director of Human Resources",
      recipientTitle: "Compensation & Career Growth",
      recipientOrg: "Horizon Civic Services",
      recipientAddress: "P.O. Box 5100\nNairobi",
      salutation: "Dear Director,",
      subject: "REQUEST FOR ROLE REVIEW AND SALARY ADJUSTMENT",
      body: `I write respectfully to request a formal review of my current role classification and compensation package following three years of service and expanded responsibilities in the Operations Division.\n\nOver the past twelve months, I have led our office migration to centralized document backups, cut helpdesk ticket resolution time by 35%, and trained six new staff members on daily systems compliance.\n\nI would greatly appreciate a brief meeting to review these milestones and discuss an appropriate adjustment reflecting my current scope of work.`,
      closing: "Yours sincerely,",
      ccList: ["Head of Operations"],
    },
  },
  {
    id: "recommendation",
    label: "Recommendation / Reference",
    shortDesc: "Institutional letterhead reference letter with stamp/seal option and dual addresses.",
    accent: "#1e3a8a",
    rules: {
      layout: "block",
      senderAlignment: "split-letterhead",
      dateAlignment: "right",
      indentParagraphs: false,
      showDualAddress: true,
      showOurRef: true,
      showYourRef: false,
      showVia: false,
      showCc: true,
      subjectStyle: "bold-upper",
      subjectPrefix: "RE:",
      font: "serif",
      recommendedStamp: true,
    },
    starter: {
      ourRef: "REF/ACAD/2026/118",
      yourRef: "",
      senderName: "Dr. Miriam A. Kileo",
      senderTitle: "Senior Lecturer & Academic Advisor",
      senderOrg: "ST. JOSEPH COLLEGE OF BUSINESS & TECHNOLOGY",
      senderPrimaryAddress: "Head Office: P.O. Box 11044\nPlot 42, University Avenue, Dar es Salaam",
      senderSecondaryAddress: "Branch Campus: P.O. Box 3209\nKijenge Road, Arusha, Tanzania",
      senderContact: "Tel: +255 22 240 0192  ·  registrar@college.example.edu",
      viaText: "",
      recipientName: "TO WHOM IT MAY CONCERN",
      recipientTitle: "",
      recipientOrg: "",
      recipientAddress: "",
      salutation: "Dear Sir/Madam,",
      subject: "LETTER OF RECOMMENDATION FOR AMINA JUMA HASSAN",
      body: `I am pleased to write this letter in strong support of Amina Juma Hassan, whom I taught and supervised during her undergraduate studies between 2016 and 2019.\n\nThroughout her academic tenure, Amina consistently demonstrated strong analytical discipline, clear written communication, and commendable integrity. She led a five-member student team in her final-year research project, delivering an accurate operational review ahead of deadline.\n\nI recommend her without reservation for employment, graduate study, or leadership opportunities. Please feel free to contact this office directly should you require additional verification.`,
      closing: "Yours faithfully,",
      ccList: ["Academic Registrar File"],
    },
  },
  {
    id: "official-business",
    label: "Official Business Letter",
    shortDesc: "Split-letterhead corporate correspondence with dual branch addresses, REF, and CC.",
    accent: "#0f172a",
    rules: {
      layout: "block",
      senderAlignment: "split-letterhead",
      dateAlignment: "right",
      indentParagraphs: false,
      showDualAddress: true,
      showOurRef: true,
      showYourRef: true,
      showVia: false,
      showCc: true,
      subjectStyle: "bold-underline",
      subjectPrefix: "RE:",
      font: "sans",
      recommendedStamp: true,
    },
    starter: {
      ourRef: "NFP/ADM/2026/042",
      yourRef: "CL/SUP/2026/019",
      senderName: "Kelvin M. Lyimo",
      senderTitle: "Managing Director",
      senderOrg: "APEX STATIONERY & PRINT ENTERPRISES",
      senderPrimaryAddress: "Head Office: P.O. Box 72114\nSamora Avenue, Dar es Salaam",
      senderSecondaryAddress: "Branch Office: Shop 14, Kariakoo Plaza\nDar es Salaam, Tanzania",
      senderContact: "Tel: +255 700 444 900  ·  info@apexprint.example.com",
      viaText: "",
      recipientName: "The Procurement Officer",
      recipientTitle: "Supply Chain Department",
      recipientOrg: "Metro Education Trust",
      recipientAddress: "P.O. Box 29010\nDar es Salaam",
      salutation: "Dear Procurement Officer,",
      subject: "CONFIRMATION OF BULK PRINTING & STATIONERY SUPPLY SCHEDULE",
      body: `Further to your purchase inquiry referenced above, we formally confirm our readiness to supply and deliver the requested examination booklets, laminated certificates, and office stationery under the agreed specifications.\n\nProduction will commence within twenty-four (24) hours of purchase order confirmation, with staged delivery scheduled across your three regional offices within five (5) business days.\n\nPlease find attached our itemized specification sheet and signed quotation. We value our continued partnership.`,
      closing: "Yours faithfully,",
      ccList: ["Finance Manager, Apex Enterprises", "Warehouse Dispatch Office"],
    },
  },
  {
    id: "bank-embassy-visa",
    label: "Bank / Embassy / Visa Support",
    shortDesc: "Formal institutional verification letter for embassy, visa, or banking desk.",
    accent: "#1e40af",
    rules: {
      layout: "block",
      senderAlignment: "split-letterhead",
      dateAlignment: "right",
      indentParagraphs: false,
      showDualAddress: true,
      showOurRef: true,
      showYourRef: false,
      showVia: false,
      showCc: false,
      subjectStyle: "bold-upper",
      subjectPrefix: "RE:",
      font: "serif",
      recommendedStamp: true,
    },
    starter: {
      ourRef: "VER/EMB/2026/077",
      yourRef: "",
      senderName: "Beatrice O. Kimaro",
      senderTitle: "Branch Operations Manager",
      senderOrg: "NATIONAL TRUST COMMERCIAL BANK",
      senderPrimaryAddress: "Headquarters: P.O. Box 1002\nOhio Street, Dar es Salaam",
      senderSecondaryAddress: "Branch: Posta Corporate Center\nGround Floor, Dar es Salaam",
      senderContact: "Tel: +255 22 211 9080  ·  desk@ntbank.example.com",
      viaText: "",
      recipientName: "The Consular / Visa Officer",
      recipientTitle: "Visa Section",
      recipientOrg: "Embassy / High Commission",
      recipientAddress: "Diplomatic Enclave\nDar es Salaam",
      salutation: "Dear Consular Officer,",
      subject: "CONFIRMATION OF EMPLOYMENT & ACTIVE ACCOUNT STANDING",
      body: `This letter serves to formally confirm that the named applicant is currently employed in good standing and maintains active accounts at our branch office.\n\nThe applicant has been authorized approved leave for the intended travel period and is expected to resume full duties upon return. All supporting bank statements issued alongside this letter bear our branch authentication.\n\nShould your office require further verification, kindly reference the number above and contact our operations desk during official business hours.`,
      closing: "Yours faithfully,",
      ccList: [],
    },
  },
  {
    id: "complaint-service",
    label: "Complaint / Customer Service",
    shortDesc: "Structured formal complaint requesting resolution within a clear timeline.",
    accent: "#991b1b",
    rules: {
      layout: "block",
      senderAlignment: "left",
      dateAlignment: "left",
      indentParagraphs: false,
      showDualAddress: false,
      showOurRef: true,
      showYourRef: true,
      showVia: false,
      showCc: true,
      subjectStyle: "bold-underline",
      subjectPrefix: "RE:",
      font: "sans",
      recommendedStamp: false,
    },
    starter: {
      ourRef: "CMP/2026/011",
      yourRef: "INV-2026-4482",
      senderName: "Hassan M. Rashid",
      senderTitle: "Account Holder / Customer",
      senderOrg: "",
      senderPrimaryAddress: "P.O. Box 8840\nZanzibar, Tanzania",
      senderSecondaryAddress: "",
      senderContact: "+255 777 123 890  ·  h.rashid@example.com",
      viaText: "",
      recipientName: "The Customer Care Manager",
      recipientTitle: "Billing & Quality Assurance",
      recipientOrg: "Service Provider Ltd.",
      recipientAddress: "P.O. Box 3102\nZanzibar",
      salutation: "Dear Manager,",
      subject: "FORMAL COMPLAINT REGARDING INCORRECT BILLING / INCOMPLETE SERVICE",
      body: `I am writing to formally report a discrepancy concerning the invoice referenced above. Despite prompt payment completed on the due date, the delivered service did not match the agreed scope and an extra charge remains posted to my account.\n\nI kindly request a prompt review of the transaction record, correction of the billing statement, and written confirmation of the resolution within seven (7) business days.\n\nCopies of the payment receipt and order summary are attached for quick verification.`,
      closing: "Yours sincerely,",
      ccList: ["Consumer Affairs Record Copy"],
    },
  },
  {
    id: "landlord-notice",
    label: "Landlord / Lease Notice",
    shortDesc: "Official tenancy notice or renewal request with dual copy record.",
    accent: "#78350f",
    rules: {
      layout: "modified-block",
      senderAlignment: "right",
      dateAlignment: "right",
      indentParagraphs: false,
      showDualAddress: false,
      showOurRef: false,
      showYourRef: false,
      showVia: false,
      showCc: true,
      subjectStyle: "bold-underline",
      subjectPrefix: "RE:",
      font: "serif",
      recommendedStamp: false,
    },
    starter: {
      ourRef: "",
      yourRef: "",
      senderName: "Esther P. Massawe",
      senderTitle: "Tenant — Apartment Unit 3B",
      senderOrg: "",
      senderPrimaryAddress: "Sunrise Apartments, Unit 3B\nP.O. Box 12055, Arusha",
      senderSecondaryAddress: "",
      senderContact: "+255 756 221 900  ·  esther.m@example.com",
      viaText: "",
      recipientName: "The Property Owner / Agent",
      recipientTitle: "Property Management Office",
      recipientOrg: "Sunrise Residences Ltd.",
      recipientAddress: "P.O. Box 4010\nArusha",
      salutation: "Dear Landlord / Property Manager,",
      subject: "FORMAL NOTICE OF INTENT TO VACATE / LEASE RENEWAL REQUEST",
      body: `In accordance with the notice clause in our residential tenancy agreement, I am writing to provide thirty (30) days' written notice of my intent to conclude my lease for Apartment Unit 3B effective the end of next month.\n\nPlease advise a convenient date and time for the joint handover inspection so we can confirm the property condition, settle any final utility readings, and arrange the return of my refundable security deposit.\n\nThank you for your cooperation throughout my tenancy.`,
      closing: "Yours sincerely,",
      ccList: ["Personal Lease File"],
    },
  },
  {
    id: "formal-thank-you",
    label: "Formal Personal / Thank-You",
    shortDesc: "Warm yet formal semi-block appreciation or follow-up letter.",
    accent: "#0f766e",
    rules: {
      layout: "semi-block",
      senderAlignment: "right",
      dateAlignment: "right",
      indentParagraphs: true,
      showDualAddress: false,
      showOurRef: false,
      showYourRef: false,
      showVia: false,
      showCc: false,
      subjectStyle: "bold",
      subjectPrefix: "RE:",
      font: "serif",
      recommendedStamp: false,
    },
    starter: {
      ourRef: "",
      yourRef: "",
      senderName: "Neema C. Mrema",
      senderTitle: "",
      senderOrg: "",
      senderPrimaryAddress: "P.O. Box 6410\nMorogoro, Tanzania",
      senderSecondaryAddress: "",
      senderContact: "+255 713 908 112  ·  neema.mrema@example.com",
      viaText: "",
      recipientName: "Ms. Rose Mwita",
      recipientTitle: "Director of Operations",
      recipientOrg: "Umoja Community Foundation",
      recipientAddress: "P.O. Box 1220\nMorogoro",
      salutation: "Dear Ms. Mwita,",
      subject: "Thank You for Your Time and Interview",
      body: `Thank you sincerely for taking the time to meet with me earlier this week regarding the program coordination opportunity at Umoja Community Foundation.\n\nI deeply appreciated learning more about your upcoming community initiatives and the collaborative culture of your team. Our conversation reinforced my enthusiasm for contributing my organizational skills and local project experience to your mission.\n\nPlease do not hesitate to reach out if any additional details or references would be helpful. I look forward to hearing from you.`,
      closing: "With sincere appreciation,",
      ccList: [],
    },
  },
];

export function getLetterPresetById(id: string): LetterPreset {
  return LETTER_PRESETS.find((p) => p.id === id) ?? LETTER_PRESETS[0];
}
