export type ExamQuestionType =
  | "mcq"
  | "true-false"
  | "fill-blank"
  | "matching"
  | "short-answer"
  | "essay"
  | "practical"
  | "calculation";

export type ExamDifficulty = "easy" | "medium" | "hard";

export interface ExamQuestion {
  id: string;
  section: string;
  type: ExamQuestionType;
  difficulty: ExamDifficulty;
  prompt: string;
  marks: number;
  options?: string[]; // A-E for MCQ
  matchLeft?: string[];
  matchRight?: string[];
  scenario?: string; // Context box for Practical / Case Study
  diagramBox?: boolean;
  answerKey: string;
}

export interface ExamPaper {
  institution: string;
  examTitle: string;
  subject: string;
  courseCode: string;
  duration: string;
  termDate: string;
  examiner: string;
  instructions: string;
  /** Optional target percentage weight per section name (e.g. { "Section A — Objective": 30 }) */
  sectionWeights: Record<string, number>;
  questions: ExamQuestion[];
}

export interface ExamTemplateRecord {
  id: string;
  name: string;
  style: "quiz" | "midterm" | "final" | "past-paper" | "practical" | "custom";
  description: string;
  isBuiltIn: boolean;
  updatedAt: string;
  paper: ExamPaper;
}

export const QUESTION_TYPE_LABELS: Record<ExamQuestionType, string> = {
  mcq: "Multiple Choice",
  "true-false": "True / False",
  "fill-blank": "Fill in the Blank",
  "short-answer": "Short Answer",
  essay: "Essay / Structured",
  practical: "Practical / Case Study",
  matching: "Matching Pairs",
  calculation: "Calculation / Diagram",
};

export const PRIMARY_QUESTION_TYPES: ExamQuestionType[] = [
  "mcq",
  "true-false",
  "fill-blank",
  "short-answer",
  "essay",
  "practical",
  "matching",
  "calculation",
];

export const DIFFICULTY_LABELS: Record<ExamDifficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

export const QUESTION_COUNT_PRESETS = [5, 10, 20, 50] as const;

export function defaultMarksForType(type: ExamQuestionType): number {
  switch (type) {
    case "essay":
      return 15;
    case "practical":
      return 12;
    case "calculation":
      return 10;
    case "short-answer":
      return 5;
    case "matching":
      return 4;
    case "mcq":
    case "true-false":
    case "fill-blank":
    default:
      return 2;
  }
}

export function createQuestionTemplate(
  id: string,
  section: string,
  type: ExamQuestionType,
  difficulty: ExamDifficulty = "medium",
  indexHint?: number
): ExamQuestion {
  const numLabel = indexHint ? ` #${indexHint}` : "";
  return {
    id,
    section,
    type,
    difficulty,
    prompt: `Write ${QUESTION_TYPE_LABELS[type]} question${numLabel} here...`,
    marks: defaultMarksForType(type),
    options:
      type === "mcq"
        ? ["Option A", "Option B", "Option C", "Option D"]
        : undefined,
    matchLeft: type === "matching" ? ["Term 1", "Term 2", "Term 3"] : undefined,
    matchRight:
      type === "matching"
        ? ["Definition A", "Definition B", "Definition C"]
        : undefined,
    scenario:
      type === "practical"
        ? "Case / Lab Scenario: Describe the dataset, equipment, or real-world situation the candidate must analyze."
        : undefined,
    diagramBox: type === "calculation" || type === "practical",
    answerKey: "Model answer / marking rubric.",
  };
}

/** Safely migrates older v1 saved exams so new fields never cause undefined errors. */
export function normalizeExamPaper(raw: Partial<ExamPaper> | null | undefined): ExamPaper {
  const fallback = BUILT_IN_EXAM_TEMPLATES[1].paper;
  if (!raw || !Array.isArray(raw.questions)) {
    return clonePaper(fallback);
  }
  const questions: ExamQuestion[] = raw.questions.map((q, idx) => {
    const validTypes = new Set<string>(PRIMARY_QUESTION_TYPES);
    const type: ExamQuestionType =
      q && typeof q.type === "string" && validTypes.has(q.type)
        ? (q.type as ExamQuestionType)
        : "short-answer";
    const diff: ExamDifficulty =
      q && (q.difficulty === "easy" || q.difficulty === "medium" || q.difficulty === "hard")
        ? q.difficulty
        : type === "mcq" || type === "true-false" || type === "fill-blank"
        ? "easy"
        : type === "essay" || type === "practical" || type === "calculation"
        ? "hard"
        : "medium";
    return {
      id: typeof q?.id === "string" && q.id.trim() ? q.id : `q-${idx + 1}`,
      section:
        typeof q?.section === "string" && q.section.trim()
          ? q.section
          : "Section A — Questions",
      type,
      difficulty: diff,
      prompt: typeof q?.prompt === "string" ? q.prompt : "",
      marks: Math.max(1, Number(q?.marks) || defaultMarksForType(type)),
      options: Array.isArray(q?.options)
        ? q.options.map(String)
        : type === "mcq"
        ? ["Option A", "Option B", "Option C", "Option D"]
        : undefined,
      matchLeft: Array.isArray(q?.matchLeft) ? q.matchLeft.map(String) : undefined,
      matchRight: Array.isArray(q?.matchRight) ? q.matchRight.map(String) : undefined,
      scenario: typeof q?.scenario === "string" ? q.scenario : undefined,
      diagramBox: Boolean(q?.diagramBox),
      answerKey: typeof q?.answerKey === "string" ? q.answerKey : "",
    };
  });

  const sectionWeights: Record<string, number> = {};
  if (raw.sectionWeights && typeof raw.sectionWeights === "object") {
    for (const [k, v] of Object.entries(raw.sectionWeights)) {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0 && n <= 100) sectionWeights[k] = n;
    }
  }

  return {
    institution: typeof raw.institution === "string" ? raw.institution : fallback.institution,
    examTitle: typeof raw.examTitle === "string" ? raw.examTitle : fallback.examTitle,
    subject: typeof raw.subject === "string" ? raw.subject : fallback.subject,
    courseCode: typeof raw.courseCode === "string" ? raw.courseCode : fallback.courseCode,
    duration: typeof raw.duration === "string" ? raw.duration : fallback.duration,
    termDate: typeof raw.termDate === "string" ? raw.termDate : fallback.termDate,
    examiner: typeof raw.examiner === "string" ? raw.examiner : fallback.examiner,
    instructions: typeof raw.instructions === "string" ? raw.instructions : fallback.instructions,
    sectionWeights,
    questions,
  };
}

export function clonePaper(paper: ExamPaper): ExamPaper {
  return {
    ...paper,
    sectionWeights: { ...paper.sectionWeights },
    questions: paper.questions.map((q) => ({
      ...q,
      options: q.options ? [...q.options] : undefined,
      matchLeft: q.matchLeft ? [...q.matchLeft] : undefined,
      matchRight: q.matchRight ? [...q.matchRight] : undefined,
    })),
  };
}

/**
 * Resizes an exam paper to an exact question count (1..200).
 * Keeps existing authored questions intact when growing, and cycles cleanly
 * across question styles and difficulty tiers so new slots feel balanced.
 */
export function resizeExamToQuestionCount(
  paper: ExamPaper,
  targetCount: number,
  options?: {
    preferredTypes?: ExamQuestionType[];
    defaultSection?: string;
  }
): ExamPaper {
  const clamped = Math.max(1, Math.min(200, Math.round(targetCount)));
  if (clamped === paper.questions.length) return paper;

  if (clamped < paper.questions.length) {
    return {
      ...paper,
      questions: paper.questions.slice(0, clamped),
    };
  }

  const nextQuestions = paper.questions.map((q) => ({ ...q }));
  const existingSections = Array.from(new Set(nextQuestions.map((q) => q.section)));
  const poolTypes: ExamQuestionType[] =
    options?.preferredTypes && options.preferredTypes.length > 0
      ? options.preferredTypes
      : ["mcq", "true-false", "fill-blank", "short-answer", "essay", "practical"];
  const diffCycle: ExamDifficulty[] = ["easy", "medium", "hard"];
  const existingNums = nextQuestions
    .map((item) => Number(item.id.replace(/\D+/g, "")))
    .filter((n) => Number.isFinite(n));
  let nextNum = (existingNums.length > 0 ? Math.max(...existingNums) : nextQuestions.length) + 1;

  while (nextQuestions.length < clamped) {
    const idx = nextQuestions.length;
    const type = poolTypes[idx % poolTypes.length];
    const diff =
      type === "mcq" || type === "true-false" || type === "fill-blank"
        ? diffCycle[idx % 2]
        : type === "essay" || type === "practical" || type === "calculation"
        ? idx % 2 === 0
          ? "medium"
          : "hard"
        : diffCycle[idx % 3];

    let section = options?.defaultSection || existingSections[0] || "Section A — Objective Questions";
    if (existingSections.length >= 3) {
      if (type === "mcq" || type === "true-false" || type === "fill-blank" || type === "matching") {
        section = existingSections[0];
      } else if (type === "short-answer") {
        section = existingSections[1];
      } else {
        section = existingSections[2];
      }
    } else if (existingSections.length === 2) {
      section =
        type === "mcq" || type === "true-false" || type === "fill-blank" || type === "matching"
          ? existingSections[0]
          : existingSections[1];
    }

    nextQuestions.push(
      createQuestionTemplate(`q-${nextNum}`, section, type, diff, idx + 1)
    );
    nextNum += 1;
  }

  return {
    ...paper,
    questions: nextQuestions,
  };
}

function makeQuickQuizPaper(): ExamPaper {
  return {
    institution: "Horizon Secondary & College",
    examTitle: "QUICK CLASS QUIZ",
    subject: "Information & Communication Technology",
    courseCode: "ICT 101",
    duration: "30 Minutes",
    termDate: "Week 4 · 2026",
    examiner: "Subject Instructor",
    instructions:
      "1. Attempt ALL five (5) questions.\n2. Circle the correct letter for multiple-choice items.\n3. Time allowed: 30 minutes.",
    sectionWeights: {
      "Section A — Rapid Recall": 100,
    },
    questions: [
      {
        id: "q-1",
        section: "Section A — Rapid Recall",
        type: "mcq",
        difficulty: "easy",
        prompt: "Which component stores data temporarily while the computer is powered on?",
        marks: 2,
        options: ["ROM", "RAM", "Solid-State Drive", "Optical Disc"],
        answerKey: "B — RAM (Random Access Memory)",
      },
      {
        id: "q-2",
        section: "Section A — Rapid Recall",
        type: "true-false",
        difficulty: "easy",
        prompt: "HTTPS encrypts data exchanged between a web browser and a web server.",
        marks: 2,
        answerKey: "True — HTTPS uses TLS/SSL encryption.",
      },
      {
        id: "q-3",
        section: "Section A — Rapid Recall",
        type: "fill-blank",
        difficulty: "easy",
        prompt: "The unique numerical address assigned to a device on a network is called an ________ address.",
        marks: 2,
        answerKey: "IP (Internet Protocol)",
      },
      {
        id: "q-4",
        section: "Section A — Rapid Recall",
        type: "mcq",
        difficulty: "medium",
        prompt: "Which shortcut copies selected text on Windows and Linux systems?",
        marks: 2,
        options: ["Ctrl + X", "Ctrl + V", "Ctrl + C", "Ctrl + Z"],
        answerKey: "C — Ctrl + C",
      },
      {
        id: "q-5",
        section: "Section A — Rapid Recall",
        type: "short-answer",
        difficulty: "medium",
        prompt: "Give one practical reason why regular offline backups are important for student projects.",
        marks: 4,
        answerKey: "Protects work against hardware failure, accidental deletion, ransomware, or loss of internet access.",
      },
    ],
  };
}

function makeMidtermPaper(): ExamPaper {
  return {
    institution: "St. Joseph College of Science & Technology",
    examTitle: "MID-SEMESTER EXAMINATION",
    subject: "Systems Analysis & Design",
    courseCode: "CS 204",
    duration: "2 Hours",
    termDate: "Semester I · 2026",
    examiner: "Department of Computing",
    instructions:
      "1. Answer ALL questions in Sections A and B, and ONE question in Section C.\n2. Write clearly and show all working for calculations.\n3. Mobile phones and unauthorized materials are prohibited.",
    sectionWeights: {
      "Section A — Objective Questions": 20,
      "Section B — Structured & Written": 40,
      "Section C — Practical & Calculations": 40,
    },
    questions: [
      {
        id: "q-1",
        section: "Section A — Objective Questions",
        type: "mcq",
        difficulty: "easy",
        prompt: "Which diagram models static database tables, primary keys, and foreign keys of a system?",
        marks: 2,
        options: [
          "Sequence Diagram",
          "Entity-Relationship Diagram (ERD)",
          "Use Case Diagram",
          "Gantt Chart",
        ],
        answerKey: "B — Entity-Relationship Diagram (ERD)",
      },
      {
        id: "q-2",
        section: "Section A — Objective Questions",
        type: "true-false",
        difficulty: "easy",
        prompt: "In a Level-0 DFD (Context Diagram), internal data stores must always be drawn.",
        marks: 2,
        answerKey: "False — A Context Diagram shows only one system process and external entities.",
      },
      {
        id: "q-3",
        section: "Section A — Objective Questions",
        type: "fill-blank",
        difficulty: "easy",
        prompt: "The relationship notation showing mandatory-one to many in Crow's Foot is written as ________.",
        marks: 2,
        answerKey: "1:N (One-to-Many)",
      },
      {
        id: "q-4",
        section: "Section A — Objective Questions",
        type: "matching",
        difficulty: "medium",
        prompt: "Match each UML relationship with its meaning:",
        marks: 4,
        matchLeft: ["<<include>>", "<<extend>>", "Inheritance", "Composition"],
        matchRight: ["Optional behavior", "Mandatory shared step", "Whole-part lifecycle", "Is-a generalization"],
        answerKey: "1→B, 2→A, 3→D, 4→C",
      },
      {
        id: "q-5",
        section: "Section B — Structured & Written",
        type: "short-answer",
        difficulty: "medium",
        prompt: "State two key differences between functional and non-functional requirements.",
        marks: 5,
        answerKey: "Functional specifies what the system does (features/behaviors); non-functional defines quality attributes (security, performance, usability).",
      },
      {
        id: "q-6",
        section: "Section B — Structured & Written",
        type: "short-answer",
        difficulty: "medium",
        prompt: "Explain why prototyping helps reduce late-stage software rework.",
        marks: 5,
        answerKey: "Early visual feedback validates workflows with stakeholders before costly implementation begins.",
      },
      {
        id: "q-7",
        section: "Section B — Structured & Written",
        type: "essay",
        difficulty: "hard",
        prompt: "Compare Waterfall and Agile methodologies for a university student registration portal. Recommend one with justification.",
        marks: 10,
        answerKey: "Evaluates fixed vs. iterative scope, stakeholder feedback, risk control, and clear recommendation justified by changing academic rules.",
      },
      {
        id: "q-8",
        section: "Section C — Practical & Calculations",
        type: "calculation",
        difficulty: "hard",
        prompt: "Compute the total float (slack) if ES = 4, Duration = 5, and LF = 12. Sketch the PERT node below.",
        marks: 10,
        diagramBox: true,
        answerKey: "EF = 4 + 5 = 9; LS = 12 - 5 = 7; Slack = LS - ES = 3 days.",
      },
      {
        id: "q-9",
        section: "Section C — Practical & Calculations",
        type: "practical",
        difficulty: "hard",
        scenario: "A district clinic tracks patient visits using paper registers, causing duplicate records and delayed lab reports.",
        prompt: "Identify three core entities, list key attributes for each, and propose one normalization improvement.",
        marks: 10,
        diagramBox: true,
        answerKey: "Entities: Patient, Visit, LabTest/Result; primary/foreign keys cleanly linked; separates repeating lab tests into 3NF table.",
      },
    ],
  };
}

function makeFinalExamPaper(): ExamPaper {
  const base = makeMidtermPaper();
  const resized = resizeExamToQuestionCount(
    {
      ...base,
      examTitle: "FINAL SEMESTER EXAMINATION",
      duration: "3 Hours",
      termDate: "Final Assessment · 2026",
      instructions:
        "1. This paper contains Sections A, B, and C.\n2. Answer ALL questions in Section A and B, and ANY TWO in Section C.\n3. Marks for each question are shown in brackets.\n4. Manage your time carefully across weighted sections.",
      sectionWeights: {
        "Section A — Objective Questions": 25,
        "Section B — Structured & Written": 35,
        "Section C — Practical & Calculations": 40,
      },
    },
    16,
    { preferredTypes: ["mcq", "true-false", "fill-blank", "short-answer", "essay", "practical"] }
  );
  return resized;
}

function makePastPaperStyle(): ExamPaper {
  return {
    institution: "National Examination Board Style · Practice Paper",
    examTitle: "MOCK PAST PAPER EXAMINATION",
    subject: "General Studies & Quantitative Reasoning",
    courseCode: "GS 301",
    duration: "2 Hours 30 Minutes",
    termDate: "Annual Series · 2026",
    examiner: "Examination Committee",
    instructions:
      "1. This paper consists of sections A, B and C with a total of ten (10) questions.\n2. Answer ALL questions in Sections A and B, and TWO (2) questions from Section C.\n3. All writing must be in blue or black ink except diagrams which must be in pencil.\n4. Non-programmable calculators may be used.",
    sectionWeights: {
      "Section A — Multiple Choice & Objective": 20,
      "Section B — Short Answer & Definitions": 40,
      "Section C — Essays & Case Analysis": 40,
    },
    questions: [
      {
        id: "q-1",
        section: "Section A — Multiple Choice & Objective",
        type: "mcq",
        difficulty: "easy",
        prompt: "Which of the following measures of central tendency is least affected by extreme outliers?",
        marks: 2,
        options: ["Arithmetic Mean", "Median", "Range", "Variance"],
        answerKey: "B — Median",
      },
      {
        id: "q-2",
        section: "Section A — Multiple Choice & Objective",
        type: "mcq",
        difficulty: "medium",
        prompt: "If a sample increases every value by 10, how does the standard deviation change?",
        marks: 2,
        options: ["Increases by 10", "Multiplied by 10", "Remains unchanged", "Decreases by 10"],
        answerKey: "C — Remains unchanged",
      },
      {
        id: "q-3",
        section: "Section A — Multiple Choice & Objective",
        type: "true-false",
        difficulty: "easy",
        prompt: "Correlation between two variables automatically proves direct causation.",
        marks: 2,
        answerKey: "False — Correlation does not imply causation.",
      },
      {
        id: "q-4",
        section: "Section A — Multiple Choice & Objective",
        type: "fill-blank",
        difficulty: "medium",
        prompt: "The ratio of favourable outcomes to total equally likely outcomes defines ________ probability.",
        marks: 2,
        answerKey: "Classical (theoretical)",
      },
      {
        id: "q-5",
        section: "Section A — Multiple Choice & Objective",
        type: "matching",
        difficulty: "medium",
        prompt: "Match each research sampling method with its description:",
        marks: 4,
        matchLeft: ["Simple Random", "Stratified", "Systematic", "Cluster"],
        matchRight: ["Select every k-th element", "Group into subgroups, sample each", "Every member equal chance", "Sample entire natural groups"],
        answerKey: "1→C, 2→B, 3→A, 4→D",
      },
      {
        id: "q-6",
        section: "Section B — Short Answer & Definitions",
        type: "short-answer",
        difficulty: "medium",
        prompt: "Differentiate between primary data and secondary data with one example of each.",
        marks: 8,
        answerKey: "Primary is collected firsthand (e.g., survey); secondary is already published (e.g., national census report).",
      },
      {
        id: "q-7",
        section: "Section B — Short Answer & Definitions",
        type: "calculation",
        difficulty: "medium",
        prompt: "Calculate the mean, median, and range for the scores: 54, 62, 70, 70, 74, 90.",
        marks: 8,
        diagramBox: true,
        answerKey: "Mean = 420/6 = 70; Median = (70+70)/2 = 70; Range = 90 - 54 = 36.",
      },
      {
        id: "q-8",
        section: "Section B — Short Answer & Definitions",
        type: "short-answer",
        difficulty: "hard",
        prompt: "Outline three ethical safeguards required when conducting interviews with human participants.",
        marks: 8,
        answerKey: "Informed consent, confidentiality/anonymity, and right to withdraw without penalty.",
      },
      {
        id: "q-9",
        section: "Section C — Essays & Case Analysis",
        type: "essay",
        difficulty: "hard",
        prompt: "Discuss how reliable local data infrastructure strengthens public health and education planning.",
        marks: 15,
        answerKey: "Well-structured argument with thesis, resource allocation, monitoring outcomes, challenges, and conclusion.",
      },
      {
        id: "q-10",
        section: "Section C — Essays & Case Analysis",
        type: "practical",
        difficulty: "hard",
        scenario: "A municipality observed a 28% drop in library borrowing after shifting notices solely to online email.",
        prompt: "Diagnose two probable causes of the decline and design a simple 3-step evaluation plan to test solutions.",
        marks: 15,
        diagramBox: true,
        answerKey: "Causes: digital divide, notice fatigue. Plan: baseline audit, hybrid SMS/print outreach pilot, 60-day usage comparison.",
      },
    ],
  };
}

function makePracticalPaper(): ExamPaper {
  return {
    institution: "Applied Sciences & Engineering Faculty",
    examTitle: "PRACTICAL / CASE STUDY ASSESSMENT",
    subject: "Applied Project & Lab Evaluation",
    courseCode: "ENG 310",
    duration: "2 Hours",
    termDate: "Practical Block · 2026",
    examiner: "Lab Assessment Panel",
    instructions:
      "1. Read each scenario carefully before beginning.\n2. Document assumptions, intermediate steps, and final verification.\n3. Show safety checks where applicable.",
    sectionWeights: {
      "Section A — Lab Case Scenarios": 60,
      "Section B — Analysis & Reflection": 40,
    },
    questions: [
      {
        id: "q-1",
        section: "Section A — Lab Case Scenarios",
        type: "practical",
        difficulty: "medium",
        scenario: "Solar microgrid output fell from 4.8 kWh/day to 2.9 kWh/day over two consecutive dry weeks.",
        prompt: "Draft a structured diagnostic checklist covering panels, charge controller, battery bank, and load profile.",
        marks: 15,
        diagramBox: true,
        answerKey: "Checks dust/shading, MPPT voltage/current, cell degradation/SOC imbalance, and unexpected peak loads.",
      },
      {
        id: "q-2",
        section: "Section A — Lab Case Scenarios",
        type: "practical",
        difficulty: "hard",
        scenario: "A cold-chain vaccine storage unit shows intermittent +9°C spikes every evening between 18:00 and 20:00.",
        prompt: "Propose root-cause hypotheses and an immediate mitigation protocol protecting current stock.",
        marks: 15,
        diagramBox: true,
        answerKey: "Hypotheses: grid brownouts, door openings during shift change, seal leak. Protocol: backup battery check, temp logging, contingency cooler.",
      },
      {
        id: "q-3",
        section: "Section B — Analysis & Reflection",
        type: "short-answer",
        difficulty: "medium",
        prompt: "List three measurable KPIs that confirm the intervention resolved the recurring failure.",
        marks: 10,
        answerKey: "Temperature compliance %, daily downtime minutes, energy recovery ratio.",
      },
      {
        id: "q-4",
        section: "Section B — Analysis & Reflection",
        type: "essay",
        difficulty: "hard",
        prompt: "Write a concise executive memo summarizing technical risk, budget priority, and maintenance schedule.",
        marks: 10,
        answerKey: "Clear executive framing, risk matrix, phased budget, and preventative schedule.",
      },
    ],
  };
}

export const BUILT_IN_EXAM_TEMPLATES: ExamTemplateRecord[] = [
  {
    id: "tpl-quick-quiz",
    name: "Quick Quiz",
    style: "quiz",
    description: "5 fast questions · 30 min · objective & recall focus.",
    isBuiltIn: true,
    updatedAt: "2026-01-01T00:00:00.000Z",
    paper: makeQuickQuizPaper(),
  },
  {
    id: "tpl-midterm",
    name: "Midterm Exam",
    style: "midterm",
    description: "9 balanced questions · 2 hr · Sections A/B/C with weights.",
    isBuiltIn: true,
    updatedAt: "2026-01-01T00:00:00.000Z",
    paper: makeMidtermPaper(),
  },
  {
    id: "tpl-final",
    name: "Final Exam",
    style: "final",
    description: "16 comprehensive questions · 3 hr · full weighted paper.",
    isBuiltIn: true,
    updatedAt: "2026-01-01T00:00:00.000Z",
    paper: makeFinalExamPaper(),
  },
  {
    id: "tpl-past-paper",
    name: "Past Paper Style",
    style: "past-paper",
    description: "10 board-style items · Sections A/B/C · classic instructions.",
    isBuiltIn: true,
    updatedAt: "2026-01-01T00:00:00.000Z",
    paper: makePastPaperStyle(),
  },
  {
    id: "tpl-practical",
    name: "Practical / Case Study",
    style: "practical",
    description: "Scenario-driven lab & case assessments with rubric boxes.",
    isBuiltIn: true,
    updatedAt: "2026-01-01T00:00:00.000Z",
    paper: makePracticalPaper(),
  },
];
