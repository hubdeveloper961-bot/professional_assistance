/**
 * Pure client-side schema, stencil catalog, starter templates, structural analyzer,
 * SVG exporter, and bi-directional Mermaid codec for NagaDiagram (/studio/diagrams).
 * Zero AI, zero backend, 100% browser-local.
 */

export type DiagramTypeId =
  | "flowchart"
  | "erd"
  | "uml"
  | "usecase"
  | "dfd"
  | "ipo"
  | "swimlane";

export type DiagramNodeKind =
  | "terminator"
  | "process"
  | "decision"
  | "io"
  | "subprocess"
  | "connector"
  | "entity"
  | "uml-class"
  | "uml-component"
  | "uml-state"
  | "actor"
  | "usecase"
  | "boundary"
  | "dfd-entity"
  | "dfd-process"
  | "dfd-store"
  | "ipo-input"
  | "ipo-process"
  | "ipo-output"
  | "lane"
  | "net-node"
  | "lifeline";

export type EdgeRoutingMode = "orthogonal" | "curved" | "straight";

export type EdgeRelationStyle =
  | "arrow"
  | "dashed"
  | "one-to-one"
  | "one-to-many"
  | "many-to-many"
  | "include"
  | "extend";

export interface DiagramNode {
  id: string;
  kind: DiagramNodeKind;
  label: string;
  details?: string; // Attributes (PK/FK for ERD, fields/methods for UML Class, etc.)
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke: string;
}

export interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  style: EdgeRelationStyle;
  routing: EdgeRoutingMode;
}

export interface DiagramDocument {
  format: "nagadiagram";
  version: "1.0";
  title: string;
  diagramType: DiagramTypeId;
  canvasW: number;
  canvasH: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

export interface StencilItem {
  kind: DiagramNodeKind;
  label: string;
  defaultText: string;
  defaultDetails?: string;
  w: number;
  h: number;
  fill: string;
  stroke: string;
}

export interface DiagramTypeMeta {
  id: DiagramTypeId;
  label: string;
  shortLabel: string;
  description: string;
  stencils: StencilItem[];
}

export const DIAGRAM_TYPES: DiagramTypeMeta[] = [
  {
    id: "flowchart",
    label: "Flowchart",
    shortLabel: "Flowchart",
    description: "Start/End, Process, Decision, I/O, Subprocess & Connectors.",
    stencils: [
      { kind: "terminator", label: "Start / End", defaultText: "Start", w: 140, h: 52, fill: "#dcfce7", stroke: "#15803d" },
      { kind: "process", label: "Process", defaultText: "Process Step", w: 164, h: 64, fill: "#dbeafe", stroke: "#1d4ed8" },
      { kind: "decision", label: "Decision", defaultText: "Valid?", w: 146, h: 92, fill: "#fef3c7", stroke: "#b45309" },
      { kind: "io", label: "Input / Output", defaultText: "Read Data", w: 164, h: 62, fill: "#ede9fe", stroke: "#6d28d9" },
      { kind: "subprocess", label: "Subprocess", defaultText: "Sub-routine", w: 164, h: 64, fill: "#e0f2fe", stroke: "#0369a1" },
      { kind: "connector", label: "Connector", defaultText: "A", w: 54, h: 54, fill: "#f4f4f5", stroke: "#3f3f46" },
    ],
  },
  {
    id: "erd",
    label: "ERD (Entity-Relationship)",
    shortLabel: "ERD",
    description: "Entities with PK/FK attributes and 1:1, 1:N, M:N Crow's Foot links.",
    stencils: [
      {
        kind: "entity",
        label: "Entity Table",
        defaultText: "Entity",
        defaultDetails: "PK id : INT\nname : VARCHAR\nFK ref_id : INT",
        w: 196,
        h: 118,
        fill: "#ffffff",
        stroke: "#0f766e",
      },
      {
        kind: "process",
        label: "Associative Table",
        defaultText: "JoinTable",
        defaultDetails: "PK,FK a_id : INT\nPK,FK b_id : INT",
        w: 184,
        h: 88,
        fill: "#f0fdfa",
        stroke: "#0d9488",
      },
    ],
  },
  {
    id: "uml",
    label: "UML (Class / Seq / State)",
    shortLabel: "UML",
    description: "Class, Sequence lifeline, Activity, State Machine, Component & Deployment.",
    stencils: [
      {
        kind: "uml-class",
        label: "Class",
        defaultText: "User",
        defaultDetails: "- id: string\n- email: string\n--\n+ login(): bool",
        w: 200,
        h: 132,
        fill: "#ffffff",
        stroke: "#1e40af",
      },
      { kind: "lifeline", label: "Seq Lifeline", defaultText: ":Controller", defaultDetails: "call() → response", w: 146, h: 170, fill: "#eff6ff", stroke: "#2563eb" },
      { kind: "uml-state", label: "State", defaultText: "Pending", w: 144, h: 58, fill: "#fef9c3", stroke: "#a16207" },
      { kind: "uml-component", label: "Component", defaultText: "AuthService", w: 170, h: 68, fill: "#f3e8ff", stroke: "#7e22ce" },
      { kind: "net-node", label: "Deploy Node", defaultText: "App Server", w: 164, h: 74, fill: "#e2e8f0", stroke: "#334155" },
    ],
  },
  {
    id: "usecase",
    label: "Use Case Diagram",
    shortLabel: "Use Case",
    description: "System boundary, Actors, Use Cases, <<include>> & <<extend>>.",
    stencils: [
      { kind: "boundary", label: "System Boundary", defaultText: "System Boundary", w: 380, h: 320, fill: "#f8fafc", stroke: "#334155" },
      { kind: "actor", label: "Actor", defaultText: "Student", w: 96, h: 112, fill: "#ffffff", stroke: "#0f172a" },
      { kind: "usecase", label: "Use Case", defaultText: "Register Course", w: 176, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
    ],
  },
  {
    id: "dfd",
    label: "DFD / Context / Identify",
    shortLabel: "DFD / Context",
    description: "External Entities, Processes, Data Stores & Context/Level-0/Level-1 maps.",
    stencils: [
      { kind: "dfd-entity", label: "External Entity", defaultText: "Customer", w: 158, h: 66, fill: "#fef3c7", stroke: "#d97706" },
      { kind: "dfd-process", label: "Process (1.0)", defaultText: "1.0 Process Order", w: 164, h: 86, fill: "#dbeafe", stroke: "#1d4ed8" },
      { kind: "dfd-store", label: "Data Store", defaultText: "D1 Orders DB", w: 178, h: 56, fill: "#dcfce7", stroke: "#15803d" },
    ],
  },
  {
    id: "ipo",
    label: "IPO Diagram",
    shortLabel: "IPO",
    description: "Structured Input → Process → Output cards & system pipelines.",
    stencils: [
      { kind: "ipo-input", label: "Input Card", defaultText: "INPUT", defaultDetails: "• Student ID\n• Course List", w: 200, h: 132, fill: "#eff6ff", stroke: "#2563eb" },
      { kind: "ipo-process", label: "Process Card", defaultText: "PROCESS", defaultDetails: "• Validate prereqs\n• Compute fees", w: 210, h: 132, fill: "#fefce8", stroke: "#ca8a04" },
      { kind: "ipo-output", label: "Output Card", defaultText: "OUTPUT", defaultDetails: "• Enrollment slip\n• Receipt PDF", w: 200, h: 132, fill: "#f0fdf4", stroke: "#16a34a" },
    ],
  },
  {
    id: "swimlane",
    label: "Swimlane & Architecture",
    shortLabel: "Swimlane",
    description: "Cross-functional roles/lanes, gateways, and network architecture nodes.",
    stencils: [
      { kind: "lane", label: "Swimlane Row", defaultText: "Role / Department", w: 720, h: 130, fill: "#f8fafc", stroke: "#64748b" },
      { kind: "process", label: "Action Task", defaultText: "Approve Request", w: 158, h: 60, fill: "#dbeafe", stroke: "#1d4ed8" },
      { kind: "net-node", label: "Gateway / Node", defaultText: "API Gateway", w: 156, h: 66, fill: "#f1f5f9", stroke: "#0f172a" },
    ],
  },
];

let dSeq = 0;
export function nextDiagramId(prefix: string): string {
  dSeq += 1;
  return `${prefix}-${dSeq}`;
}

export function createStarterDiagram(type: DiagramTypeId): DiagramDocument {
  if (type === "erd") {
    return {
      format: "nagadiagram",
      version: "1.0",
      title: "Student Enrollment ERD",
      diagramType: "erd",
      canvasW: 960,
      canvasH: 560,
      nodes: [
        { id: "n-student", kind: "entity", label: "STUDENT", details: "PK student_id : INT\nfull_name : VARCHAR\nemail : VARCHAR", x: 70, y: 120, w: 205, h: 126, fill: "#ffffff", stroke: "#0f766e" },
        { id: "n-enroll", kind: "entity", label: "ENROLLMENT", details: "PK enroll_id : INT\nFK student_id : INT\nFK course_id : INT\nterm : VARCHAR", x: 375, y: 120, w: 210, h: 142, fill: "#f0fdfa", stroke: "#0d9488" },
        { id: "n-course", kind: "entity", label: "COURSE", details: "PK course_id : INT\ntitle : VARCHAR\ncredits : INT", x: 685, y: 120, w: 200, h: 126, fill: "#ffffff", stroke: "#0f766e" },
      ],
      edges: [
        { id: "e-1", from: "n-student", to: "n-enroll", label: "1:N registers", style: "one-to-many", routing: "orthogonal" },
        { id: "e-2", from: "n-course", to: "n-enroll", label: "1:N includes", style: "one-to-many", routing: "orthogonal" },
      ],
    };
  }

  if (type === "uml") {
    return {
      format: "nagadiagram",
      version: "1.0",
      title: "Order Management UML Class",
      diagramType: "uml",
      canvasW: 960,
      canvasH: 560,
      nodes: [
        { id: "n-cust", kind: "uml-class", label: "Customer", details: "- id: UUID\n- name: string\n--\n+ placeOrder(): Order", x: 80, y: 120, w: 210, h: 138, fill: "#ffffff", stroke: "#1e40af" },
        { id: "n-ord", kind: "uml-class", label: "Order", details: "- orderId: UUID\n- status: State\n--\n+ total(): number", x: 380, y: 120, w: 210, h: 138, fill: "#ffffff", stroke: "#1e40af" },
        { id: "n-pay", kind: "uml-component", label: "PaymentService", details: "Local Validator", x: 675, y: 150, w: 185, h: 78, fill: "#f3e8ff", stroke: "#7e22ce" },
      ],
      edges: [
        { id: "e-1", from: "n-cust", to: "n-ord", label: "creates", style: "one-to-many", routing: "straight" },
        { id: "e-2", from: "n-ord", to: "n-pay", label: "validates", style: "dashed", routing: "curved" },
      ],
    };
  }

  if (type === "usecase") {
    return {
      format: "nagadiagram",
      version: "1.0",
      title: "Library Portal Use Cases",
      diagramType: "usecase",
      canvasW: 960,
      canvasH: 560,
      nodes: [
        { id: "n-bnd", kind: "boundary", label: "Library System", x: 240, y: 60, w: 470, h: 370, fill: "#f8fafc", stroke: "#334155" },
        { id: "n-act", kind: "actor", label: "Student", x: 76, y: 165, w: 96, h: 112, fill: "#ffffff", stroke: "#0f172a" },
        { id: "n-uc1", kind: "usecase", label: "Search Catalog", x: 295, y: 110, w: 176, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "n-uc2", kind: "usecase", label: "Borrow Book", x: 295, y: 215, w: 176, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "n-uc3", kind: "usecase", label: "Verify Member ID", x: 515, y: 215, w: 176, h: 64, fill: "#fef3c7", stroke: "#b45309" },
      ],
      edges: [
        { id: "e-1", from: "n-act", to: "n-uc1", label: "", style: "arrow", routing: "straight" },
        { id: "e-2", from: "n-act", to: "n-uc2", label: "", style: "arrow", routing: "straight" },
        { id: "e-3", from: "n-uc2", to: "n-uc3", label: "<<include>>", style: "include", routing: "orthogonal" },
      ],
    };
  }

  if (type === "dfd") {
    return {
      format: "nagadiagram",
      version: "1.0",
      title: "Level-0 Order DFD / Context",
      diagramType: "dfd",
      canvasW: 960,
      canvasH: 560,
      nodes: [
        { id: "n-ext", kind: "dfd-entity", label: "Customer", x: 70, y: 160, w: 160, h: 70, fill: "#fef3c7", stroke: "#d97706" },
        { id: "n-proc", kind: "dfd-process", label: "1.0 Order Processing", x: 350, y: 148, w: 185, h: 94, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "n-store", kind: "dfd-store", label: "D1 Orders Store", x: 650, y: 166, w: 190, h: 58, fill: "#dcfce7", stroke: "#15803d" },
      ],
      edges: [
        { id: "e-1", from: "n-ext", to: "n-proc", label: "Order Request", style: "arrow", routing: "straight" },
        { id: "e-2", from: "n-proc", to: "n-store", label: "Store Record", style: "arrow", routing: "straight" },
      ],
    };
  }

  if (type === "ipo") {
    return {
      format: "nagadiagram",
      version: "1.0",
      title: "Payroll IPO Diagram",
      diagramType: "ipo",
      canvasW: 960,
      canvasH: 500,
      nodes: [
        { id: "n-i", kind: "ipo-input", label: "INPUT", details: "• Employee ID\n• Hours Worked\n• Hourly Rate\n• Tax Band", x: 70, y: 120, w: 220, h: 158, fill: "#eff6ff", stroke: "#2563eb" },
        { id: "n-p", kind: "ipo-process", label: "PROCESS", details: "• Gross = Hours × Rate\n• Compute VAT/Tax\n• Deduct contributions\n• Format Payslip", x: 365, y: 120, w: 230, h: 158, fill: "#fefce8", stroke: "#ca8a04" },
        { id: "n-o", kind: "ipo-output", label: "OUTPUT", details: "• Net Pay Amount\n• Tax Summary\n• Printable PDF Slip", x: 670, y: 120, w: 220, h: 158, fill: "#f0fdf4", stroke: "#16a34a" },
      ],
      edges: [
        { id: "e-1", from: "n-i", to: "n-p", label: "raw inputs", style: "arrow", routing: "straight" },
        { id: "e-2", from: "n-p", to: "n-o", label: "verified output", style: "arrow", routing: "straight" },
      ],
    };
  }

  if (type === "swimlane") {
    return {
      format: "nagadiagram",
      version: "1.0",
      title: "Print-Shop Request Swimlane",
      diagramType: "swimlane",
      canvasW: 960,
      canvasH: 520,
      nodes: [
        { id: "lane-1", kind: "lane", label: "Customer", x: 50, y: 60, w: 840, h: 140, fill: "#f8fafc", stroke: "#64748b" },
        { id: "lane-2", kind: "lane", label: "Shop Operator", x: 50, y: 210, w: 840, h: 140, fill: "#f1f5f9", stroke: "#64748b" },
        { id: "n-t1", kind: "process", label: "Submit PDF / Photo", x: 185, y: 100, w: 168, h: 60, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "n-t2", kind: "process", label: "Print A4 Sheet", x: 430, y: 250, w: 168, h: 60, fill: "#dcfce7", stroke: "#15803d" },
        { id: "n-t3", kind: "net-node", label: "Pickup Desk", x: 675, y: 100, w: 158, h: 60, fill: "#fef3c7", stroke: "#b45309" },
      ],
      edges: [
        { id: "e-1", from: "n-t1", to: "n-t2", label: "queue", style: "arrow", routing: "orthogonal" },
        { id: "e-2", from: "n-t2", to: "n-t3", label: "ready", style: "arrow", routing: "orthogonal" },
      ],
    };
  }

  // Default: Flowchart
  return {
    format: "nagadiagram",
    version: "1.0",
    title: "User Login Flowchart",
    diagramType: "flowchart",
    canvasW: 960,
    canvasH: 560,
    nodes: [
      { id: "n-start", kind: "terminator", label: "Start", x: 380, y: 40, w: 150, h: 52, fill: "#dcfce7", stroke: "#15803d" },
      { id: "n-io", kind: "io", label: "Enter Credentials", x: 365, y: 132, w: 180, h: 60, fill: "#ede9fe", stroke: "#6d28d9" },
      { id: "n-dec", kind: "decision", label: "Valid?", x: 380, y: 236, w: 150, h: 94, fill: "#fef3c7", stroke: "#b45309" },
      { id: "n-ok", kind: "process", label: "Open Dashboard", x: 615, y: 252, w: 170, h: 62, fill: "#dbeafe", stroke: "#1d4ed8" },
      { id: "n-err", kind: "process", label: "Show Error", x: 115, y: 252, w: 164, h: 62, fill: "#fee2e2", stroke: "#b91c1c" },
      { id: "n-end", kind: "terminator", label: "End", x: 625, y: 376, w: 150, h: 52, fill: "#dcfce7", stroke: "#15803d" },
    ],
    edges: [
      { id: "e-1", from: "n-start", to: "n-io", label: "", style: "arrow", routing: "straight" },
      { id: "e-2", from: "n-io", to: "n-dec", label: "check", style: "arrow", routing: "straight" },
      { id: "e-3", from: "n-dec", to: "n-ok", label: "Yes", style: "arrow", routing: "orthogonal" },
      { id: "e-4", from: "n-dec", to: "n-err", label: "No", style: "arrow", routing: "orthogonal" },
      { id: "e-5", from: "n-ok", to: "n-end", label: "", style: "arrow", routing: "straight" },
    ],
  };
}

/** Structural rule checker tailored for Systems Analysis & Design students. */
export function analyzeDiagramHealth(doc: DiagramDocument): Array<{ id: string; message: string; fixKind?: "remove-edge" | "label-edge"; targetId?: string }> {
  const issues: Array<{ id: string; message: string; fixKind?: "remove-edge" | "label-edge"; targetId?: string }> = [];
  const connected = new Set<string>();
  const nodeIds = new Set(doc.nodes.map((n) => n.id));

  for (const e of doc.edges) {
    if (!nodeIds.has(e.from) || !nodeIds.has(e.to)) {
      issues.push({ id: `broken-${e.id}`, message: `Edge "${e.label || e.id}" points to a deleted node.`, fixKind: "remove-edge", targetId: e.id });
      continue;
    }
    connected.add(e.from);
    connected.add(e.to);
    if (!e.label.trim() && (doc.diagramType === "dfd" || doc.diagramType === "erd")) {
      issues.push({ id: `lbl-${e.id}`, message: `Unlabeled ${doc.diagramType.toUpperCase()} edge between nodes.`, fixKind: "label-edge", targetId: e.id });
    }
  }

  for (const n of doc.nodes) {
    if (n.kind === "boundary" || n.kind === "lane") continue;
    if (doc.nodes.length > 1 && !connected.has(n.id)) {
      issues.push({ id: `orphan-${n.id}`, message: `Orphan node: "${n.label}" has no connections.` });
    }
    if (doc.diagramType === "erd" && n.kind === "entity" && !(n.details ?? "").toUpperCase().includes("PK")) {
      issues.push({ id: `pk-${n.id}`, message: `ERD Entity "${n.label}" has no primary key (PK) listed.` });
    }
    if (doc.diagramType === "flowchart" && n.kind === "decision") {
      const outs = doc.edges.filter((e) => e.from === n.id);
      if (outs.length < 2) {
        issues.push({ id: `dec-${n.id}`, message: `Decision "${n.label}" usually has at least 2 branches (Yes/No).` });
      }
    }
  }

  return issues;
}

/** Exports diagram to clean Mermaid syntax. */
export function exportDiagramToMermaid(doc: DiagramDocument): string {
  const safeId = (s: string) => s.replace(/[^a-zA-Z0-9_]/g, "_");
  const esc = (s: string) => s.replace(/"/g, "'");

  if (doc.diagramType === "erd") {
    const lines = ["erDiagram"];
    for (const n of doc.nodes) {
      if (n.kind !== "entity" && n.kind !== "process") continue;
      lines.push(`  ${safeId(n.label)} {`);
      const attrs = (n.details || "int id PK").split(/\r?\n/).filter(Boolean);
      for (const a of attrs) lines.push(`    string ${a.replace(/[:|,]/g, " ").trim().replace(/\s+/g, "_")}`);
      lines.push("  }");
    }
    for (const e of doc.edges) {
      const fn = doc.nodes.find((x) => x.id === e.from);
      const tn = doc.nodes.find((x) => x.id === e.to);
      if (!fn || !tn) continue;
      const rel = e.style === "one-to-one" ? "||--||" : e.style === "many-to-many" ? "}o--o{" : "||--o{";
      lines.push(`  ${safeId(fn.label)} ${rel} ${safeId(tn.label)} : "${esc(e.label || "relates")}"`);
    }
    return lines.join("\n");
  }

  if (doc.diagramType === "uml") {
    const lines = ["classDiagram"];
    for (const n of doc.nodes) {
      lines.push(`  class ${safeId(n.label)} {`);
      for (const row of (n.details || "").split(/\r?\n/).filter((r) => r && r !== "--")) {
        lines.push(`    ${row.trim()}`);
      }
      lines.push("  }");
    }
    for (const e of doc.edges) {
      const fn = doc.nodes.find((x) => x.id === e.from);
      const tn = doc.nodes.find((x) => x.id === e.to);
      if (!fn || !tn) continue;
      lines.push(`  ${safeId(fn.label)} --> ${safeId(tn.label)} : ${esc(e.label || "uses")}`);
    }
    return lines.join("\n");
  }

  const lines = ["flowchart LR"];
  for (const n of doc.nodes) {
    if (n.kind === "boundary" || n.kind === "lane") continue;
    const lbl = esc(n.label);
    if (n.kind === "decision") lines.push(`  ${safeId(n.id)}{"${lbl}"}`);
    else if (n.kind === "terminator" || n.kind === "usecase") lines.push(`  ${safeId(n.id)}(["${lbl}"])`);
    else if (n.kind === "dfd-store") lines.push(`  ${safeId(n.id)}[("${lbl}")]`);
    else lines.push(`  ${safeId(n.id)}["${lbl}"]`);
  }
  for (const e of doc.edges) {
    const arrow = e.style === "dashed" || e.style === "include" || e.style === "extend" ? "-.->" : "-->";
    const lbl = e.label.trim() ? `|"${esc(e.label)}"|` : "";
    lines.push(`  ${safeId(e.from)} ${arrow}${lbl} ${safeId(e.to)}`);
  }
  return lines.join("\n");
}

/** Parses basic Mermaid flowchart / erDiagram / classDiagram text into a NagaDiagram document. */
export function importMermaidToDiagram(text: string, fallbackType: DiagramTypeId = "flowchart"): DiagramDocument {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const first = (lines[0] || "").toLowerCase();
  const type: DiagramTypeId = first.startsWith("erdiagram")
    ? "erd"
    : first.startsWith("classdiagram")
      ? "uml"
      : fallbackType;

  const nodesMap = new Map<string, DiagramNode>();
  const edges: DiagramEdge[] = [];

  const ensureNode = (id: string, label?: string, kind?: DiagramNodeKind) => {
    const clean = id.replace(/[^a-zA-Z0-9_-]/g, "");
    if (!clean) return null;
    if (!nodesMap.has(clean)) {
      const idx = nodesMap.size;
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      nodesMap.set(clean, {
        id: clean,
        kind: kind ?? (type === "erd" ? "entity" : type === "uml" ? "uml-class" : "process"),
        label: label || clean,
        x: 70 + col * 260,
        y: 80 + row * 165,
        w: 176,
        h: type === "erd" || type === "uml" ? 110 : 64,
        fill: type === "erd" ? "#ffffff" : "#dbeafe",
        stroke: type === "erd" ? "#0f766e" : "#1d4ed8",
      });
    } else if (label) {
      nodesMap.get(clean)!.label = label;
    }
    return nodesMap.get(clean)!;
  };

  for (const raw of lines.slice(1)) {
    const edgeMatch = raw.match(/^([a-zA-Z0-9_]+)(?:\["?([^"\]]+)"?\])?\s*(-->|-\.->|\|\|--o\{|\|\|--\|\||\}o--o\{)\s*(?:\|"?([^"|]+)"?\|)?\s*([a-zA-Z0-9_]+)(?:\["?([^"\]]+)"?\])?(?:\s*:\s*"?([^"]+)"?)?$/);
    if (edgeMatch) {
      const from = ensureNode(edgeMatch[1], edgeMatch[2]);
      const to = ensureNode(edgeMatch[5], edgeMatch[6]);
      if (from && to) {
        edges.push({
          id: nextDiagramId("e"),
          from: from.id,
          to: to.id,
          label: (edgeMatch[4] || edgeMatch[7] || "").trim(),
          style: edgeMatch[3] === "-.->" ? "dashed" : edgeMatch[3].includes("o{") ? "one-to-many" : "arrow",
          routing: "orthogonal",
        });
      }
      continue;
    }
    const nodeMatch = raw.match(/^([a-zA-Z0-9_]+)(\{|\[|\(\[)"?([^"\]})]+)"?(\}|\]|\]\))$/);
    if (nodeMatch) {
      const k: DiagramNodeKind = nodeMatch[2] === "{" ? "decision" : nodeMatch[2] === "([" ? "terminator" : "process";
      ensureNode(nodeMatch[1], nodeMatch[3], k);
    }
  }

  const nodes = Array.from(nodesMap.values());
  return {
    format: "nagadiagram",
    version: "1.0",
    title: "Imported Mermaid Diagram",
    diagramType: type,
    canvasW: 960,
    canvasH: Math.max(520, Math.ceil(nodes.length / 3) * 180 + 120),
    nodes: nodes.length > 0 ? nodes : createStarterDiagram(type).nodes,
    edges,
  };
}

/** Computes SVG path for orthogonal/curved/straight connectors between two nodes. */
export function buildEdgePath(from: DiagramNode, to: DiagramNode, routing: EdgeRoutingMode): { d: string; lx: number; ly: number } {
  const fx = from.x + from.w / 2;
  const fy = from.y + from.h / 2;
  const tx = to.x + to.w / 2;
  const ty = to.y + to.h / 2;

  const horizontal = Math.abs(tx - fx) >= Math.abs(ty - fy);
  const sx = horizontal ? (tx >= fx ? from.x + from.w : from.x) : fx;
  const sy = horizontal ? fy : ty >= fy ? from.y + from.h : from.y;
  const ex = horizontal ? (tx >= fx ? to.x : to.x + to.w) : tx;
  const ey = horizontal ? ty : ty >= fy ? to.y : to.y + to.h;

  if (routing === "straight") {
    return { d: `M ${sx} ${sy} L ${ex} ${ey}`, lx: (sx + ex) / 2, ly: (sy + ey) / 2 };
  }
  if (routing === "curved") {
    const c = Math.max(40, Math.hypot(ex - sx, ey - sy) * 0.35);
    const d = horizontal
      ? `M ${sx} ${sy} C ${sx + (tx >= fx ? c : -c)} ${sy}, ${ex + (tx >= fx ? -c : c)} ${ey}, ${ex} ${ey}`
      : `M ${sx} ${sy} C ${sx} ${sy + (ty >= fy ? c : -c)}, ${ex} ${ey + (ty >= fy ? -c : c)}, ${ex} ${ey}`;
    return { d, lx: (sx + ex) / 2, ly: (sy + ey) / 2 };
  }
  // Orthogonal elbow
  const mx = (sx + ex) / 2;
  const my = (sy + ey) / 2;
  const d = horizontal
    ? `M ${sx} ${sy} L ${mx} ${sy} L ${mx} ${ey} L ${ex} ${ey}`
    : `M ${sx} ${sy} L ${sx} ${my} L ${ex} ${my} L ${ex} ${ey}`;
  return { d, lx: mx, ly: my };
}

/** Generates standalone SVG markup for export / PNG / PDF rendering. */
export function exportDiagramToSvg(doc: DiagramDocument): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const bgNodes = doc.nodes.filter((n) => n.kind === "boundary" || n.kind === "lane");
  const fgNodes = doc.nodes.filter((n) => n.kind !== "boundary" && n.kind !== "lane");

  const renderNode = (n: DiagramNode) => {
    const cx = n.x + n.w / 2;
    const cy = n.y + n.h / 2;
    if (n.kind === "boundary" || n.kind === "lane") {
      return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="10" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2" stroke-dasharray="${n.kind === "boundary" ? "6 4" : "none"}"/><text x="${n.x + 14}" y="${n.y + 22}" font-size="13" font-weight="700" fill="${n.stroke}" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "decision") {
      return `<g><polygon points="${cx},${n.y} ${n.x + n.w},${cy} ${cx},${n.y + n.h} ${n.x},${cy}" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "usecase" || n.kind === "terminator" || n.kind === "connector") {
      return `<g><ellipse cx="${cx}" cy="${cy}" rx="${n.w / 2}" ry="${n.h / 2}" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "actor") {
      return `<g stroke="${n.stroke}" stroke-width="2.2" fill="none"><circle cx="${cx}" cy="${n.y + 18}" r="14" fill="#fff"/><line x1="${cx}" y1="${n.y + 32}" x2="${cx}" y2="${n.y + 70}"/><line x1="${cx - 22}" y1="${n.y + 44}" x2="${cx + 22}" y2="${n.y + 44}"/><line x1="${cx}" y1="${n.y + 70}" x2="${cx - 18}" y2="${n.y + 92}"/><line x1="${cx}" y1="${n.y + 70}" x2="${cx + 18}" y2="${n.y + 92}"/><text x="${cx}" y="${n.y + n.h - 2}" text-anchor="middle" stroke="none" fill="#0f172a" font-size="12" font-weight="700" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    const detailsLines = (n.details || "").split(/\r?\n/).filter(Boolean);
    const hasHeader = n.kind === "entity" || n.kind === "uml-class" || n.kind.startsWith("ipo-");
    if (hasHeader) {
      const rows = detailsLines
        .map((line, i) => `<text x="${n.x + 12}" y="${n.y + 52 + i * 16}" font-size="11" fill="#334155" font-family="monospace">${esc(line)}</text>`)
        .join("");
      return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><rect x="${n.x}" y="${n.y}" width="${n.w}" height="32" rx="8" fill="${n.stroke}"/><text x="${cx}" y="${n.y + 21}" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff" font-family="sans-serif">${esc(n.label)}</text>${rows}</g>`;
    }
    return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
  };

  const edgeSvg = doc.edges
    .map((e) => {
      const from = doc.nodes.find((n) => n.id === e.from);
      const to = doc.nodes.find((n) => n.id === e.to);
      if (!from || !to) return "";
      const { d, lx, ly } = buildEdgePath(from, to, e.routing);
      const dash = e.style === "dashed" || e.style === "include" || e.style === "extend" ? ` stroke-dasharray="6 4"` : "";
      const markerStart =
        e.style === "one-to-one" || e.style === "one-to-many"
          ? ` marker-start="url(#nd-one)"`
          : e.style === "many-to-many"
            ? ` marker-start="url(#nd-many)"`
            : "";
      const markerEnd =
        e.style === "one-to-one"
          ? ` marker-end="url(#nd-one)"`
          : e.style === "one-to-many" || e.style === "many-to-many"
            ? ` marker-end="url(#nd-many)"`
            : ` marker-end="url(#nd-arrow)"`;
      const lblW = Math.max(60, e.label.length * 6.5 + 16);
      const lbl = e.label
        ? `<rect x="${lx - lblW / 2}" y="${ly - 10}" width="${lblW}" height="18" rx="4" fill="#ffffff" stroke="#cbd5e1"/><text x="${lx}" y="${ly + 3}" text-anchor="middle" font-size="10" font-weight="600" fill="#0f172a" font-family="sans-serif">${esc(e.label)}</text>`
        : "";
      return `<g><path d="${d}" fill="none" stroke="#334155" stroke-width="2"${dash}${markerStart}${markerEnd}/>${lbl}</g>`;
    })
    .join("\n  ");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${doc.canvasW}" height="${doc.canvasH}" viewBox="0 0 ${doc.canvasW} ${doc.canvasH}">\n  <defs>\n    <marker id="nd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#334155"/></marker>\n    <marker id="nd-one" viewBox="0 0 12 12" refX="6" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><line x1="4" y1="2" x2="4" y2="10" stroke="#334155" stroke-width="1.8"/><line x1="8" y1="2" x2="8" y2="10" stroke="#334155" stroke-width="1.8"/></marker>\n    <marker id="nd-many" viewBox="0 0 14 12" refX="12" refY="6" markerWidth="10" markerHeight="9" orient="auto-start-reverse"><path d="M 1 6 L 12 1 M 1 6 L 12 6 M 1 6 L 12 11" fill="none" stroke="#334155" stroke-width="1.7"/></marker>\n  </defs>\n  <rect width="100%" height="100%" fill="#ffffff"/>\n  ${bgNodes.map(renderNode).join("\n  ")}\n  ${edgeSvg}\n  ${fgNodes.map(renderNode).join("\n  ")}\n</svg>`;
}
