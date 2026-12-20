/**
 * Complete System Analysis & Engineering Diagram Schema, Stencil Metadata,
 * Starter Templates, Structural Rule Checker, and Bi-Directional Mermaid Codec.
 * 100% client-side, zero AI, zero backend.
 */

export type DiagramTypeId =
  | "flowchart"
  | "erd"
  | "uml"
  | "usecase"
  | "dfd"
  | "ipo"
  | "swimlane"
  | "engineering";

export type DiagramNodeKind =
  // Flowchart & Process
  | "terminator"
  | "process"
  | "decision"
  | "io"
  | "subprocess"
  | "document"
  | "database"
  | "delay"
  | "connector"
  // ERD
  | "entity"
  | "weak-entity"
  | "relationship"
  // UML Suite
  | "uml-class"
  | "uml-component"
  | "uml-state"
  | "uml-deployment"
  | "uml-activity-start"
  | "uml-activity-end"
  | "uml-fork"
  | "uml-activation"
  | "lifeline"
  // Use Case
  | "actor"
  | "usecase"
  | "boundary"
  // DFD / Context / System Identification
  | "dfd-entity"
  | "dfd-process"
  | "dfd-store"
  | "system-scope"
  // IPO
  | "ipo-input"
  | "ipo-process"
  | "ipo-output"
  // Swimlane & BPMN
  | "lane"
  | "lane-vertical"
  | "bpmn-event"
  | "bpmn-gateway"
  // Engineering & Architecture
  | "net-node"
  | "svc-api"
  | "svc-lb"
  | "svc-cdn"
  | "svc-queue"
  | "svc-cache"
  | "net-router"
  | "net-firewall"
  | "net-subnet"
  | "net-client"
  // Logic Gates (IEEE)
  | "gate-and"
  | "gate-or"
  | "gate-not"
  | "gate-nand"
  | "gate-nor"
  | "gate-xor"
  // Project Planning (Gantt / PERT)
  | "gantt-bar"
  | "gantt-milestone"
  | "pert-node"
  // CAD Dimensioning & Engineering Title Block
  | "cad-rect"
  | "dim-linear"
  | "dim-radius"
  | "dim-angle"
  | "cad-title-block";

export type CadUnit = "mm" | "cm" | "m" | "in" | "px";

export interface CadMeta {
  scale: string;
  unit: CadUnit;
  tolerance: string;
}

export type EdgeRoutingMode = "orthogonal" | "curved" | "straight";

export type EdgeRelationStyle =
  | "arrow"
  | "association"
  | "dashed"
  | "one-to-one"
  | "one-to-many"
  | "many-to-many"
  | "include"
  | "extend"
  | "inheritance"
  | "composition"
  | "aggregation"
  | "dependency"
  | "sync"
  | "async"
  | "return";

export interface DiagramNode {
  id: string;
  kind: DiagramNodeKind;
  label: string;
  details?: string;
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
  version: "2.0";
  title: string;
  diagramType: DiagramTypeId;
  canvasW: number;
  canvasH: number;
  cadMeta?: CadMeta;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

export interface StencilItem {
  kind: DiagramNodeKind;
  label: string;
  group?: string;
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
    label: "Flowchart & Process",
    shortLabel: "Flowchart",
    description: "Terminator, Process, Decision, I/O Parallelogram, Subprocess, Document, Database, Delay & Connectors.",
    stencils: [
      { kind: "terminator", label: "Start / End", defaultText: "Start", w: 146, h: 52, fill: "#dcfce7", stroke: "#15803d" },
      { kind: "process", label: "Process", defaultText: "Process Step", w: 164, h: 64, fill: "#dbeafe", stroke: "#1d4ed8" },
      { kind: "decision", label: "Decision", defaultText: "Valid?", w: 148, h: 94, fill: "#fef3c7", stroke: "#b45309" },
      { kind: "io", label: "I/O Parallelogram", defaultText: "Read Input", w: 170, h: 62, fill: "#ede9fe", stroke: "#6d28d9" },
      { kind: "subprocess", label: "Subprocess", defaultText: "Sub-routine", w: 168, h: 64, fill: "#e0f2fe", stroke: "#0369a1" },
      { kind: "document", label: "Document", defaultText: "Report PDF", w: 158, h: 72, fill: "#fff7ed", stroke: "#c2410c" },
      { kind: "database", label: "Database Cylinder", defaultText: "Records DB", w: 132, h: 86, fill: "#ecfdf5", stroke: "#047857" },
      { kind: "delay", label: "Delay (Wait)", defaultText: "Wait 5s", w: 144, h: 58, fill: "#f4f4f5", stroke: "#52525b" },
      { kind: "connector", label: "Connector", defaultText: "A", w: 54, h: 54, fill: "#f4f4f5", stroke: "#3f3f46" },
    ],
  },
  {
    id: "erd",
    label: "ERD (Entity-Relationship)",
    shortLabel: "ERD",
    description: "Entity tables (PK/FK), Weak Entities, Relationship Diamonds & Crow's Foot 1:1 / 1:N / M:N links.",
    stencils: [
      { kind: "entity", label: "Entity Table", defaultText: "ENTITY", defaultDetails: "PK id : INT\nname : VARCHAR\nFK ref_id : INT", w: 204, h: 122, fill: "#ffffff", stroke: "#0f766e" },
      { kind: "weak-entity", label: "Weak Entity", defaultText: "ORDER_ITEM", defaultDetails: "PK,FK order_id : INT\nline_no : INT\nqty : INT", w: 204, h: 118, fill: "#f0fdfa", stroke: "#0d9488" },
      { kind: "relationship", label: "Relationship Diamond", defaultText: "places", w: 146, h: 84, fill: "#fef3c7", stroke: "#b45309" },
      { kind: "process", label: "Associative Table", defaultText: "JOIN_TABLE", defaultDetails: "PK,FK a_id : INT\nPK,FK b_id : INT", w: 184, h: 92, fill: "#ecfdf5", stroke: "#047857" },
    ],
  },
  {
    id: "uml",
    label: "UML Suite (Class / Seq / Activity / State)",
    shortLabel: "UML Suite",
    description: "3-compartment Class, Sequence lifelines & activations, Activity start/end/fork, State, Component & Deployment.",
    stencils: [
      { kind: "uml-class", group: "Class", label: "Class (3-Part)", defaultText: "User", defaultDetails: "- id: string\n- email: string\n--\n+ login(): bool\n+ logout(): void", w: 206, h: 142, fill: "#ffffff", stroke: "#1e40af" },
      { kind: "lifeline", group: "Sequence", label: "Sequence Lifeline", defaultText: ":Controller", defaultDetails: "POST /login", w: 146, h: 186, fill: "#eff6ff", stroke: "#2563eb" },
      { kind: "uml-activation", group: "Sequence", label: "Activation Bar", defaultText: "exec", w: 22, h: 72, fill: "#bfdbfe", stroke: "#1d4ed8" },
      { kind: "uml-activity-start", group: "Activity", label: "Initial Node", defaultText: "Start", w: 42, h: 42, fill: "#0f172a", stroke: "#0f172a" },
      { kind: "uml-activity-end", group: "Activity", label: "Final Node", defaultText: "End", w: 46, h: 46, fill: "#ffffff", stroke: "#0f172a" },
      { kind: "uml-fork", group: "Activity", label: "Fork / Join Bar", defaultText: "Fork", w: 168, h: 16, fill: "#0f172a", stroke: "#0f172a" },
      { kind: "uml-state", group: "State", label: "State Node", defaultText: "Active", w: 148, h: 58, fill: "#fef9c3", stroke: "#a16207" },
      { kind: "uml-component", group: "Arch", label: "Component", defaultText: "AuthService", w: 178, h: 74, fill: "#f3e8ff", stroke: "#7e22ce" },
      { kind: "uml-deployment", group: "Arch", label: "Deployment Node", defaultText: "App Server", defaultDetails: "web.bundle", w: 178, h: 86, fill: "#e2e8f0", stroke: "#334155" },
    ],
  },
  {
    id: "usecase",
    label: "Use Case Diagram",
    shortLabel: "Use Case",
    description: "System Boundary, Stick-Figure Actors, Use Case Ovals, <<include>>, <<extend>> & Association links.",
    stencils: [
      { kind: "boundary", label: "System Boundary", defaultText: "System Boundary", w: 420, h: 340, fill: "#f8fafc", stroke: "#334155" },
      { kind: "actor", label: "Actor", defaultText: "Student", w: 96, h: 112, fill: "#ffffff", stroke: "#0f172a" },
      { kind: "usecase", label: "Use Case Oval", defaultText: "Register Course", w: 180, h: 66, fill: "#e0f2fe", stroke: "#0284c7" },
    ],
  },
  {
    id: "dfd",
    label: "DFD, Context & System Identification",
    shortLabel: "DFD / Context",
    description: "External Entity, Process Circle/Box, open-ended Data Store, Context/Level-0 & System Identification Scope.",
    stencils: [
      { kind: "system-scope", label: "System Scope / Identify", defaultText: "System Scope (Level-0)", w: 460, h: 300, fill: "#f0f9ff", stroke: "#0369a1" },
      { kind: "dfd-entity", label: "External Entity", defaultText: "Customer", w: 158, h: 66, fill: "#fef3c7", stroke: "#d97706" },
      { kind: "dfd-process", label: "Process (1.0)", defaultText: "1.0 Process Order", w: 172, h: 86, fill: "#dbeafe", stroke: "#1d4ed8" },
      { kind: "dfd-store", label: "Data Store (Open)", defaultText: "D1 Orders Store", w: 188, h: 56, fill: "#dcfce7", stroke: "#15803d" },
    ],
  },
  {
    id: "ipo",
    label: "IPO Diagram",
    shortLabel: "IPO",
    description: "Structured Input → Process → Output cards & system data-flow pipelines.",
    stencils: [
      { kind: "ipo-input", label: "Input Column", defaultText: "INPUT", defaultDetails: "• Student ID\n• Course List\n• Term Code", w: 210, h: 148, fill: "#eff6ff", stroke: "#2563eb" },
      { kind: "ipo-process", label: "Process Column", defaultText: "PROCESS", defaultDetails: "• Validate prereqs\n• Compute credits\n• Save record", w: 220, h: 148, fill: "#fefce8", stroke: "#ca8a04" },
      { kind: "ipo-output", label: "Output Column", defaultText: "OUTPUT", defaultDetails: "• Enrollment slip\n• Fee schedule\n• PDF receipt", w: 210, h: 148, fill: "#f0fdf4", stroke: "#16a34a" },
    ],
  },
  {
    id: "swimlane",
    label: "Swimlane & BPMN",
    shortLabel: "Swimlane / BPMN",
    description: "Horizontal & vertical role lanes, Start/End BPMN events, Gateways & cross-functional Tasks.",
    stencils: [
      { kind: "lane", label: "Horizontal Lane", defaultText: "Department / Role", w: 760, h: 132, fill: "#f8fafc", stroke: "#64748b" },
      { kind: "lane-vertical", label: "Vertical Lane", defaultText: "Role Column", w: 230, h: 420, fill: "#f8fafc", stroke: "#64748b" },
      { kind: "bpmn-event", label: "Start / End Event", defaultText: "Event", w: 58, h: 58, fill: "#dcfce7", stroke: "#15803d" },
      { kind: "bpmn-gateway", label: "BPMN Gateway", defaultText: "Split?", w: 84, h: 84, fill: "#fef3c7", stroke: "#b45309" },
      { kind: "process", label: "Task Node", defaultText: "Approve Request", w: 162, h: 62, fill: "#dbeafe", stroke: "#1d4ed8" },
    ],
  },
  {
    id: "engineering",
    label: "Engineering, Network, Logic Gates & Gantt/PERT",
    shortLabel: "Engineering",
    description: "Microservices, LB/CDN/Queue/Cache/DB, Network Topology, IEEE Logic Gates (AND/OR/NOT/NAND/NOR/XOR), Gantt & PERT.",
    stencils: [
      // Architecture
      { kind: "svc-api", group: "Arch", label: "Microservice / API", defaultText: "Orders API", defaultDetails: "REST / JSON", w: 158, h: 68, fill: "#dbeafe", stroke: "#1d4ed8" },
      { kind: "svc-lb", group: "Arch", label: "Load Balancer", defaultText: "Load Balancer", w: 154, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
      { kind: "svc-cdn", group: "Arch", label: "CDN Edge", defaultText: "CDN Edge", w: 144, h: 60, fill: "#f0f9ff", stroke: "#0369a1" },
      { kind: "svc-queue", group: "Arch", label: "Message Queue", defaultText: "Job Queue", w: 156, h: 56, fill: "#fef3c7", stroke: "#b45309" },
      { kind: "svc-cache", group: "Arch", label: "Cache (Redis)", defaultText: "Cache", w: 132, h: 60, fill: "#fee2e2", stroke: "#b91c1c" },
      { kind: "database", group: "Arch", label: "Database", defaultText: "Primary DB", w: 128, h: 82, fill: "#ecfdf5", stroke: "#047857" },
      // Network
      { kind: "net-client", group: "Net", label: "Client Device", defaultText: "Browser / App", w: 138, h: 62, fill: "#f1f5f9", stroke: "#334155" },
      { kind: "net-firewall", group: "Net", label: "Firewall", defaultText: "Firewall", w: 142, h: 62, fill: "#fee2e2", stroke: "#dc2626" },
      { kind: "net-router", group: "Net", label: "Router", defaultText: "Core Router", w: 136, h: 62, fill: "#ede9fe", stroke: "#6d28d9" },
      { kind: "net-subnet", group: "Net", label: "Subnet Zone", defaultText: "Private Subnet 10.0.1.0/24", w: 340, h: 200, fill: "#f8fafc", stroke: "#475569" },
      // Logic Gates
      { kind: "gate-and", group: "Logic", label: "AND Gate", defaultText: "AND", w: 108, h: 64, fill: "#ffffff", stroke: "#0f172a" },
      { kind: "gate-or", group: "Logic", label: "OR Gate", defaultText: "OR", w: 108, h: 64, fill: "#ffffff", stroke: "#0f172a" },
      { kind: "gate-not", group: "Logic", label: "NOT Gate", defaultText: "NOT", w: 108, h: 64, fill: "#ffffff", stroke: "#0f172a" },
      { kind: "gate-nand", group: "Logic", label: "NAND Gate", defaultText: "NAND", w: 112, h: 64, fill: "#ffffff", stroke: "#0f172a" },
      { kind: "gate-nor", group: "Logic", label: "NOR Gate", defaultText: "NOR", w: 112, h: 64, fill: "#ffffff", stroke: "#0f172a" },
      { kind: "gate-xor", group: "Logic", label: "XOR Gate", defaultText: "XOR", w: 112, h: 64, fill: "#ffffff", stroke: "#0f172a" },
      // Gantt & PERT
      { kind: "gantt-bar", group: "Plan", label: "Gantt Task Bar", defaultText: "Sprint 1: Design (5d)", w: 220, h: 38, fill: "#bfdbfe", stroke: "#1d4ed8" },
      { kind: "gantt-milestone", group: "Plan", label: "Milestone", defaultText: "Release", w: 88, h: 64, fill: "#fef3c7", stroke: "#b45309" },
      { kind: "pert-node", group: "Plan", label: "PERT Activity", defaultText: "Task A", defaultDetails: "ES: 0 | EF: 4\nDur: 4d | Slack: 0", w: 168, h: 86, fill: "#f0fdf4", stroke: "#15803d" },
      // CAD Dimensioning & Title Block
      { kind: "cad-rect", group: "CAD", label: "Drafting Plate", defaultText: "BRACKET PLATE", defaultDetails: "MAT: AL-6061", w: 240, h: 120, fill: "#f8fafc", stroke: "#0f172a" },
      { kind: "dim-linear", group: "CAD", label: "Linear Dimension", defaultText: "120.0", defaultDetails: "±0.5", w: 240, h: 40, fill: "transparent", stroke: "#0369a1" },
      { kind: "dim-radius", group: "CAD", label: "Radius / Diameter", defaultText: "Ø 24.0", defaultDetails: "R12.0 THRU", w: 150, h: 90, fill: "#ffffff", stroke: "#0f172a" },
      { kind: "dim-angle", group: "CAD", label: "Angular Marker", defaultText: "45°", defaultDetails: "±0.5°", w: 112, h: 78, fill: "transparent", stroke: "#b45309" },
      { kind: "cad-title-block", group: "CAD", label: "Title Block (ISO)", defaultText: "DWG-101 · MOUNTING PLATE", defaultDetails: "Scale: 1:2 | Unit: mm\nTol: ±0.5mm | Rev: A", w: 280, h: 96, fill: "#ffffff", stroke: "#0f172a" },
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
      version: "2.0",
      title: "Student Enrollment ERD",
      diagramType: "erd",
      canvasW: 980,
      canvasH: 560,
      nodes: [
        { id: "n-student", kind: "entity", label: "STUDENT", details: "PK student_id : INT\nfull_name : VARCHAR\nemail : VARCHAR", x: 50, y: 120, w: 205, h: 126, fill: "#ffffff", stroke: "#0f766e" },
        { id: "n-rel", kind: "relationship", label: "enrolls", x: 295, y: 141, w: 132, h: 84, fill: "#fef3c7", stroke: "#b45309" },
        { id: "n-enroll", kind: "weak-entity", label: "ENROLLMENT", details: "PK,FK student_id : INT\nPK,FK course_id : INT\nterm : VARCHAR", x: 468, y: 120, w: 215, h: 132, fill: "#f0fdfa", stroke: "#0d9488" },
        { id: "n-course", kind: "entity", label: "COURSE", details: "PK course_id : INT\ntitle : VARCHAR\ncredits : INT", x: 730, y: 120, w: 200, h: 126, fill: "#ffffff", stroke: "#0f766e" },
      ],
      edges: [
        { id: "e-1", from: "n-student", to: "n-rel", label: "1", style: "one-to-one", routing: "straight" },
        { id: "e-2", from: "n-rel", to: "n-enroll", label: "1:N", style: "one-to-many", routing: "straight" },
        { id: "e-3", from: "n-course", to: "n-enroll", label: "1:N includes", style: "one-to-many", routing: "straight" },
      ],
    };
  }

  if (type === "uml") {
    return {
      format: "nagadiagram",
      version: "2.0",
      title: "Order Management UML Suite",
      diagramType: "uml",
      canvasW: 980,
      canvasH: 560,
      nodes: [
        { id: "n-base", kind: "uml-class", label: "Entity", details: "# id: UUID\n# createdAt: Date\n--\n+ validate(): bool", x: 265, y: 40, w: 210, h: 132, fill: "#f8fafc", stroke: "#334155" },
        { id: "n-cust", kind: "uml-class", label: "Customer", details: "- name: string\n- email: string\n--\n+ placeOrder(): Order", x: 65, y: 240, w: 210, h: 138, fill: "#ffffff", stroke: "#1e40af" },
        { id: "n-ord", kind: "uml-class", label: "Order", details: "- status: State\n- items: LineItem[]\n--\n+ total(): number", x: 380, y: 240, w: 210, h: 138, fill: "#ffffff", stroke: "#1e40af" },
        { id: "n-pay", kind: "uml-component", label: "PaymentService", details: "Gateway Adapter", x: 685, y: 120, w: 195, h: 80, fill: "#f3e8ff", stroke: "#7e22ce" },
        { id: "n-node", kind: "uml-deployment", label: "App Node", details: "Browser Runtime", x: 685, y: 270, w: 195, h: 90, fill: "#e2e8f0", stroke: "#334155" },
      ],
      edges: [
        { id: "e-1", from: "n-cust", to: "n-base", label: "extends", style: "inheritance", routing: "orthogonal" },
        { id: "e-2", from: "n-ord", to: "n-base", label: "extends", style: "inheritance", routing: "orthogonal" },
        { id: "e-3", from: "n-cust", to: "n-ord", label: "owns", style: "composition", routing: "straight" },
        { id: "e-4", from: "n-ord", to: "n-pay", label: "<<uses>>", style: "dependency", routing: "curved" },
        { id: "e-5", from: "n-pay", to: "n-node", label: "deploys to", style: "dashed", routing: "straight" },
      ],
    };
  }

  if (type === "usecase") {
    return {
      format: "nagadiagram",
      version: "2.0",
      title: "Library Portal Use Cases",
      diagramType: "usecase",
      canvasW: 960,
      canvasH: 560,
      nodes: [
        { id: "n-bnd", kind: "boundary", label: "Library System", x: 240, y: 60, w: 480, h: 375, fill: "#f8fafc", stroke: "#334155" },
        { id: "n-act", kind: "actor", label: "Student", x: 74, y: 165, w: 96, h: 112, fill: "#ffffff", stroke: "#0f172a" },
        { id: "n-uc1", kind: "usecase", label: "Search Catalog", x: 295, y: 110, w: 176, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "n-uc2", kind: "usecase", label: "Borrow Book", x: 295, y: 215, w: 176, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "n-uc3", kind: "usecase", label: "Verify Member ID", x: 520, y: 215, w: 176, h: 64, fill: "#fef3c7", stroke: "#b45309" },
        { id: "n-uc4", kind: "usecase", label: "Pay Late Fine", x: 520, y: 330, w: 176, h: 64, fill: "#ede9fe", stroke: "#6d28d9" },
      ],
      edges: [
        { id: "e-1", from: "n-act", to: "n-uc1", label: "", style: "association", routing: "straight" },
        { id: "e-2", from: "n-act", to: "n-uc2", label: "", style: "association", routing: "straight" },
        { id: "e-3", from: "n-uc2", to: "n-uc3", label: "<<include>>", style: "include", routing: "orthogonal" },
        { id: "e-4", from: "n-uc4", to: "n-uc2", label: "<<extend>>", style: "extend", routing: "orthogonal" },
      ],
    };
  }

  if (type === "dfd") {
    return {
      format: "nagadiagram",
      version: "2.0",
      title: "Level-0 Order DFD / Context",
      diagramType: "dfd",
      canvasW: 960,
      canvasH: 560,
      nodes: [
        { id: "n-scope", kind: "system-scope", label: "System Identification Scope: Order System", x: 290, y: 65, w: 590, h: 320, fill: "#f0f9ff", stroke: "#0369a1" },
        { id: "n-ext", kind: "dfd-entity", label: "Customer", x: 60, y: 180, w: 162, h: 68, fill: "#fef3c7", stroke: "#d97706" },
        { id: "n-proc", kind: "dfd-process", label: "1.0 Order Processing", x: 345, y: 165, w: 186, h: 94, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "n-store", kind: "dfd-store", label: "D1 Orders Store", x: 635, y: 184, w: 196, h: 58, fill: "#dcfce7", stroke: "#15803d" },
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
      version: "2.0",
      title: "Payroll IPO Diagram",
      diagramType: "ipo",
      canvasW: 960,
      canvasH: 500,
      nodes: [
        { id: "n-i", kind: "ipo-input", label: "INPUT", details: "• Employee ID\n• Hours Worked\n• Hourly Rate\n• Tax Band", x: 70, y: 120, w: 220, h: 162, fill: "#eff6ff", stroke: "#2563eb" },
        { id: "n-p", kind: "ipo-process", label: "PROCESS", details: "• Gross = Hours × Rate\n• Compute VAT/Tax\n• Deduct contributions\n• Format Payslip", x: 365, y: 120, w: 230, h: 162, fill: "#fefce8", stroke: "#ca8a04" },
        { id: "n-o", kind: "ipo-output", label: "OUTPUT", details: "• Net Pay Amount\n• Tax Summary\n• Printable PDF Slip", x: 670, y: 120, w: 220, h: 162, fill: "#f0fdf4", stroke: "#16a34a" },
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
      version: "2.0",
      title: "Print-Shop Request BPMN Swimlane",
      diagramType: "swimlane",
      canvasW: 960,
      canvasH: 520,
      nodes: [
        { id: "lane-1", kind: "lane", label: "Customer", x: 50, y: 60, w: 860, h: 145, fill: "#f8fafc", stroke: "#64748b" },
        { id: "lane-2", kind: "lane", label: "Shop Operator", x: 50, y: 215, w: 860, h: 145, fill: "#f1f5f9", stroke: "#64748b" },
        { id: "n-ev", kind: "bpmn-event", label: "Start", x: 100, y: 105, w: 56, h: 56, fill: "#dcfce7", stroke: "#15803d" },
        { id: "n-t1", kind: "process", label: "Submit PDF / Photo", x: 205, y: 102, w: 168, h: 60, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "n-gw", kind: "bpmn-gateway", label: "Print OK?", x: 430, y: 246, w: 84, h: 84, fill: "#fef3c7", stroke: "#b45309" },
        { id: "n-t2", kind: "process", label: "Print A4 Sheet", x: 565, y: 258, w: 168, h: 60, fill: "#dcfce7", stroke: "#15803d" },
        { id: "n-end", kind: "bpmn-event", label: "Ready", x: 785, y: 105, w: 56, h: 56, fill: "#fee2e2", stroke: "#dc2626" },
      ],
      edges: [
        { id: "e-1", from: "n-ev", to: "n-t1", label: "", style: "arrow", routing: "straight" },
        { id: "e-2", from: "n-t1", to: "n-gw", label: "queue", style: "arrow", routing: "orthogonal" },
        { id: "e-3", from: "n-gw", to: "n-t2", label: "Yes", style: "arrow", routing: "straight" },
        { id: "e-4", from: "n-t2", to: "n-end", label: "pickup", style: "arrow", routing: "orthogonal" },
      ],
    };
  }

  if (type === "engineering") {
    return {
      format: "nagadiagram",
      version: "2.0",
      title: "System Architecture & Logic Blueprint",
      diagramType: "engineering",
      canvasW: 980,
      canvasH: 580,
      nodes: [
        { id: "n-sub", kind: "net-subnet", label: "Private App Subnet (10.0.1.0/24)", x: 350, y: 60, w: 560, h: 250, fill: "#f8fafc", stroke: "#475569" },
        { id: "n-cli", kind: "net-client", label: "Web / Mobile", x: 40, y: 145, w: 130, h: 64, fill: "#f1f5f9", stroke: "#334155" },
        { id: "n-fw", kind: "net-firewall", label: "WAF / Firewall", x: 198, y: 145, w: 126, h: 64, fill: "#fee2e2", stroke: "#dc2626" },
        { id: "n-lb", kind: "svc-lb", label: "Load Balancer", x: 378, y: 145, w: 148, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "n-api", kind: "svc-api", label: "Core API", details: "REST / Auth", x: 562, y: 96, w: 152, h: 68, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "n-q", kind: "svc-queue", label: "Job Queue", x: 562, y: 205, w: 152, h: 56, fill: "#fef3c7", stroke: "#b45309" },
        { id: "n-db", kind: "database", label: "Primary DB", x: 758, y: 126, w: 124, h: 86, fill: "#ecfdf5", stroke: "#047857" },
        { id: "n-and", kind: "gate-and", label: "AND", x: 90, y: 390, w: 112, h: 64, fill: "#ffffff", stroke: "#0f172a" },
        { id: "n-xor", kind: "gate-xor", label: "XOR", x: 260, y: 390, w: 112, h: 64, fill: "#ffffff", stroke: "#0f172a" },
        { id: "n-gantt", kind: "gantt-bar", label: "Sprint 1: API & Tests (5d)", x: 460, y: 395, w: 230, h: 42, fill: "#bfdbfe", stroke: "#1d4ed8" },
        { id: "n-pert", kind: "pert-node", label: "Milestone A", details: "ES: 0 | EF: 5\nDur: 5d | Slack: 0", x: 730, y: 378, w: 170, h: 86, fill: "#f0fdf4", stroke: "#15803d" },
      ],
      edges: [
        { id: "e-1", from: "n-cli", to: "n-fw", label: "HTTPS", style: "arrow", routing: "straight" },
        { id: "e-2", from: "n-fw", to: "n-lb", label: "allow", style: "arrow", routing: "straight" },
        { id: "e-3", from: "n-lb", to: "n-api", label: "", style: "sync", routing: "orthogonal" },
        { id: "e-4", from: "n-api", to: "n-db", label: "SQL", style: "sync", routing: "orthogonal" },
        { id: "e-5", from: "n-api", to: "n-q", label: "emit", style: "async", routing: "straight" },
        { id: "e-6", from: "n-and", to: "n-xor", label: "sig", style: "arrow", routing: "straight" },
        { id: "e-7", from: "n-gantt", to: "n-pert", label: "dep", style: "dependency", routing: "straight" },
      ],
    };
  }

  // Default: Flowchart & Process
  return {
    format: "nagadiagram",
    version: "2.0",
    title: "User Login Flowchart",
    diagramType: "flowchart",
    canvasW: 960,
    canvasH: 560,
    nodes: [
      { id: "n-start", kind: "terminator", label: "Start", x: 380, y: 38, w: 150, h: 52, fill: "#dcfce7", stroke: "#15803d" },
      { id: "n-io", kind: "io", label: "Enter Credentials", x: 360, y: 128, w: 190, h: 60, fill: "#ede9fe", stroke: "#6d28d9" },
      { id: "n-dec", kind: "decision", label: "Valid?", x: 380, y: 230, w: 150, h: 94, fill: "#fef3c7", stroke: "#b45309" },
      { id: "n-ok", kind: "process", label: "Open Dashboard", x: 615, y: 246, w: 170, h: 62, fill: "#dbeafe", stroke: "#1d4ed8" },
      { id: "n-db", kind: "database", label: "Users DB", x: 125, y: 234, w: 132, h: 86, fill: "#ecfdf5", stroke: "#047857" },
      { id: "n-doc", kind: "document", label: "Audit Log", x: 625, y: 368, w: 154, h: 72, fill: "#fff7ed", stroke: "#c2410c" },
    ],
    edges: [
      { id: "e-1", from: "n-start", to: "n-io", label: "", style: "arrow", routing: "straight" },
      { id: "e-2", from: "n-io", to: "n-dec", label: "check", style: "arrow", routing: "straight" },
      { id: "e-3", from: "n-dec", to: "n-ok", label: "Yes", style: "arrow", routing: "orthogonal" },
      { id: "e-4", from: "n-dec", to: "n-db", label: "No / lookup", style: "dashed", routing: "orthogonal" },
      { id: "e-5", from: "n-ok", to: "n-doc", label: "write", style: "arrow", routing: "straight" },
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
    if (
      n.kind === "boundary" ||
      n.kind === "system-scope" ||
      n.kind === "lane" ||
      n.kind === "lane-vertical" ||
      n.kind === "net-subnet" ||
      n.kind === "dim-linear" ||
      n.kind === "dim-radius" ||
      n.kind === "dim-angle" ||
      n.kind === "cad-rect" ||
      n.kind === "cad-title-block"
    ) continue;
    if (doc.nodes.length > 1 && !connected.has(n.id)) {
      issues.push({ id: `orphan-${n.id}`, message: `Orphan node: "${n.label}" has no connections.` });
    }
    if (doc.diagramType === "erd" && (n.kind === "entity" || n.kind === "weak-entity") && !(n.details ?? "").toUpperCase().includes("PK")) {
      issues.push({ id: `pk-${n.id}`, message: `ERD Entity "${n.label}" has no primary key (PK) listed.` });
    }
    if ((doc.diagramType === "flowchart" || doc.diagramType === "swimlane") && (n.kind === "decision" || n.kind === "bpmn-gateway")) {
      const outs = doc.edges.filter((e) => e.from === n.id);
      if (outs.length < 2) {
        issues.push({ id: `dec-${n.id}`, message: `"${n.label}" usually has at least 2 branches (Yes/No).` });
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
      if (n.kind !== "entity" && n.kind !== "weak-entity" && n.kind !== "process") continue;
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
      const arrow =
        e.style === "inheritance"
          ? "--|>"
          : e.style === "composition"
            ? "*--"
            : e.style === "aggregation"
              ? "o--"
              : e.style === "dependency" || e.style === "return"
                ? "..>"
                : "-->";
      lines.push(`  ${safeId(fn.label)} ${arrow} ${safeId(tn.label)} : ${esc(e.label || "uses")}`);
    }
    return lines.join("\n");
  }

  const lines = ["flowchart LR"];
  for (const n of doc.nodes) {
    if (
      n.kind === "boundary" ||
      n.kind === "system-scope" ||
      n.kind === "lane" ||
      n.kind === "lane-vertical" ||
      n.kind === "net-subnet" ||
      n.kind === "dim-linear" ||
      n.kind === "dim-radius" ||
      n.kind === "dim-angle" ||
      n.kind === "cad-rect" ||
      n.kind === "cad-title-block"
    ) continue;
    const lbl = esc(n.label);
    if (n.kind === "decision" || n.kind === "bpmn-gateway" || n.kind === "relationship") lines.push(`  ${safeId(n.id)}{"${lbl}"}`);
    else if (n.kind === "terminator" || n.kind === "usecase" || n.kind === "bpmn-event") lines.push(`  ${safeId(n.id)}(["${lbl}"])`);
    else if (n.kind === "dfd-store" || n.kind === "database") lines.push(`  ${safeId(n.id)}[("${lbl}")]`);
    else lines.push(`  ${safeId(n.id)}["${lbl}"]`);
  }
  for (const e of doc.edges) {
    const arrow =
      e.style === "dashed" || e.style === "include" || e.style === "extend" || e.style === "dependency" || e.style === "return"
        ? "-.->"
        : e.style === "association"
          ? "---"
          : "-->";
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
    const edgeMatch = raw.match(/^([a-zA-Z0-9_]+)(?:\["?([^"\]]+)"?\])?\s*(-->|-\.->|--\|>|\*--|o--|\.\.>|\|\|--o\{|\|\|--\|\||\}o--o\{|---)\s*(?:\|"?([^"|]+)"?\|)?\s*([a-zA-Z0-9_]+)(?:\["?([^"\]]+)"?\])?(?:\s*:\s*"?([^"]+)"?)?$/);
    if (edgeMatch) {
      const from = ensureNode(edgeMatch[1], edgeMatch[2]);
      const to = ensureNode(edgeMatch[5], edgeMatch[6]);
      if (from && to) {
        const op = edgeMatch[3];
        const style: EdgeRelationStyle =
          op === "-.->" || op === "..>" ? "dashed"
            : op === "--|>" ? "inheritance"
              : op === "*--" ? "composition"
                : op === "o--" ? "aggregation"
                  : op === "---" ? "association"
                    : op.includes("o{") ? "one-to-many"
                      : "arrow";
        edges.push({
          id: nextDiagramId("e"),
          from: from.id,
          to: to.id,
          label: (edgeMatch[4] || edgeMatch[7] || "").trim(),
          style,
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
    version: "2.0",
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
  const mx = (sx + ex) / 2;
  const my = (sy + ey) / 2;
  const d = horizontal
    ? `M ${sx} ${sy} L ${mx} ${sy} L ${mx} ${ey} L ${ex} ${ey}`
    : `M ${sx} ${sy} L ${sx} ${my} L ${ex} ${my} L ${ex} ${ey}`;
  return { d, lx: mx, ly: my };
}

export const EDGE_STYLE_OPTIONS: Array<{ value: EdgeRelationStyle; label: string }> = [
  { value: "arrow", label: "Standard Arrow" },
  { value: "association", label: "Association (Plain Line)" },
  { value: "dashed", label: "Dashed Flow" },
  { value: "one-to-one", label: "ERD 1:1 (One-to-One)" },
  { value: "one-to-many", label: "ERD 1:N (Crow's Foot)" },
  { value: "many-to-many", label: "ERD M:N (Crow's Foot)" },
  { value: "include", label: "Use Case <<include>>" },
  { value: "extend", label: "Use Case <<extend>>" },
  { value: "inheritance", label: "UML Inheritance (▷)" },
  { value: "composition", label: "UML Composition (◆)" },
  { value: "aggregation", label: "UML Aggregation (◇)" },
  { value: "dependency", label: "UML Dependency (- ->)" },
  { value: "sync", label: "Sequence Sync Call (▸)" },
  { value: "async", label: "Sequence Async (>)" },
  { value: "return", label: "Sequence Return (- ->)" },
];

export function isContainerNode(kind: DiagramNodeKind): boolean {
  return (
    kind === "boundary" ||
    kind === "system-scope" ||
    kind === "lane" ||
    kind === "lane-vertical" ||
    kind === "net-subnet"
  );
}
