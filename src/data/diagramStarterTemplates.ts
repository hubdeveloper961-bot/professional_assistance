/**
 * Dedicated Starter Templates for all 8 System Analysis & Engineering diagram suites.
 * 22 clean, non-overlapping, fully editable starter blueprints (100% client-side, zero AI).
 */

import {
  isContainerNode,
  type DiagramDocument,
  type DiagramNode,
  type DiagramTypeId,
} from "@/src/lib/diagrams/diagramSchemas";

export interface DiagramStarterTemplate {
  id: string;
  diagramType: DiagramTypeId;
  title: string;
  subtitle: string;
  tags: string[];
  build: () => DiagramDocument;
}

export const DIAGRAM_STARTER_TEMPLATES: DiagramStarterTemplate[] = [
  // ──────────────────────────────────────────────────────────────
  // 1. USE CASE DIAGRAM (3 Templates)
  // ──────────────────────────────────────────────────────────────
  {
    id: "usecase-university-attendance",
    diagramType: "usecase",
    title: "University Attendance System",
    subtitle: "Student, Lecturer & Admin actors with <<include>> and <<extend>> rules.",
    tags: ["Academic", "QR", "Attendance"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "University Attendance System",
      diagramType: "usecase",
      canvasW: 980,
      canvasH: 560,
      nodes: [
        { id: "uc-bnd", kind: "boundary", label: "University Attendance System", x: 225, y: 48, w: 530, h: 455, fill: "#f8fafc", stroke: "#334155" },
        { id: "uc-stu", kind: "actor", label: "Student", x: 64, y: 120, w: 96, h: 112, fill: "#ffffff", stroke: "#0f172a" },
        { id: "uc-lec", kind: "actor", label: "Lecturer", x: 64, y: 315, w: 96, h: 112, fill: "#ffffff", stroke: "#0f172a" },
        { id: "uc-adm", kind: "actor", label: "Registrar", x: 820, y: 215, w: 96, h: 112, fill: "#ffffff", stroke: "#0f172a" },
        { id: "uc-1", kind: "usecase", label: "Scan Class QR", x: 268, y: 98, w: 184, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "uc-2", kind: "usecase", label: "Verify Student ID", x: 525, y: 98, w: 188, h: 64, fill: "#fef3c7", stroke: "#b45309" },
        { id: "uc-3", kind: "usecase", label: "View Attendance Log", x: 268, y: 205, w: 196, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "uc-4", kind: "usecase", label: "Start Attendance Session", x: 268, y: 310, w: 208, h: 64, fill: "#dcfce7", stroke: "#15803d" },
        { id: "uc-5", kind: "usecase", label: "Request Absence Excuse", x: 525, y: 205, w: 196, h: 64, fill: "#ede9fe", stroke: "#6d28d9" },
        { id: "uc-6", kind: "usecase", label: "Export Term Report", x: 525, y: 392, w: 190, h: 64, fill: "#f1f5f9", stroke: "#334155" },
      ],
      edges: [
        { id: "e-1", from: "uc-stu", to: "uc-1", label: "", style: "association", routing: "straight" },
        { id: "e-2", from: "uc-stu", to: "uc-3", label: "", style: "association", routing: "straight" },
        { id: "e-3", from: "uc-lec", to: "uc-4", label: "", style: "association", routing: "straight" },
        { id: "e-4", from: "uc-lec", to: "uc-6", label: "", style: "association", routing: "orthogonal" },
        { id: "e-5", from: "uc-adm", to: "uc-6", label: "", style: "association", routing: "orthogonal" },
        { id: "e-6", from: "uc-1", to: "uc-2", label: "<<include>>", style: "include", routing: "straight" },
        { id: "e-7", from: "uc-5", to: "uc-3", label: "<<extend>>", style: "extend", routing: "straight" },
        { id: "e-8", from: "uc-adm", to: "uc-2", label: "audit", style: "association", routing: "orthogonal" },
      ],
    }),
  },
  {
    id: "usecase-ecommerce-checkout",
    diagramType: "usecase",
    title: "E-Commerce Checkout",
    subtitle: "Shopper, Payment Gateway & Courier flows with coupon and payment includes.",
    tags: ["Retail", "Checkout", "Payments"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "E-Commerce Checkout",
      diagramType: "usecase",
      canvasW: 980,
      canvasH: 560,
      nodes: [
        { id: "ec-bnd", kind: "boundary", label: "E-Commerce Storefront", x: 230, y: 50, w: 520, h: 448, fill: "#f8fafc", stroke: "#334155" },
        { id: "ec-cust", kind: "actor", label: "Shopper", x: 64, y: 185, w: 96, h: 112, fill: "#ffffff", stroke: "#0f172a" },
        { id: "ec-pay", kind: "actor", label: "Payment API", x: 822, y: 135, w: 102, h: 112, fill: "#ffffff", stroke: "#0f172a" },
        { id: "ec-ship", kind: "actor", label: "Courier", x: 822, y: 315, w: 96, h: 112, fill: "#ffffff", stroke: "#0f172a" },
        { id: "ec-1", kind: "usecase", label: "Browse & Add to Cart", x: 268, y: 100, w: 196, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "ec-2", kind: "usecase", label: "Place Order", x: 268, y: 215, w: 182, h: 64, fill: "#dcfce7", stroke: "#15803d" },
        { id: "ec-3", kind: "usecase", label: "Process Payment", x: 525, y: 160, w: 188, h: 64, fill: "#fef3c7", stroke: "#b45309" },
        { id: "ec-4", kind: "usecase", label: "Apply Discount Code", x: 525, y: 270, w: 194, h: 64, fill: "#ede9fe", stroke: "#6d28d9" },
        { id: "ec-5", kind: "usecase", label: "Schedule Delivery", x: 525, y: 378, w: 188, h: 64, fill: "#f1f5f9", stroke: "#334155" },
      ],
      edges: [
        { id: "e-1", from: "ec-cust", to: "ec-1", label: "", style: "association", routing: "straight" },
        { id: "e-2", from: "ec-cust", to: "ec-2", label: "", style: "association", routing: "straight" },
        { id: "e-3", from: "ec-2", to: "ec-3", label: "<<include>>", style: "include", routing: "orthogonal" },
        { id: "e-4", from: "ec-4", to: "ec-2", label: "<<extend>>", style: "extend", routing: "orthogonal" },
        { id: "e-5", from: "ec-2", to: "ec-5", label: "<<include>>", style: "include", routing: "orthogonal" },
        { id: "e-6", from: "ec-3", to: "ec-pay", label: "", style: "association", routing: "straight" },
        { id: "e-7", from: "ec-5", to: "ec-ship", label: "", style: "association", routing: "straight" },
      ],
    }),
  },
  {
    id: "usecase-mobile-banking",
    diagramType: "usecase",
    title: "Mobile Banking",
    subtitle: "Account holder transfers, balance inquiries, OTP verification & fraud alerts.",
    tags: ["FinTech", "Mobile", "Security"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Mobile Banking App",
      diagramType: "usecase",
      canvasW: 980,
      canvasH: 560,
      nodes: [
        { id: "mb-bnd", kind: "boundary", label: "Mobile Banking Platform", x: 230, y: 50, w: 520, h: 452, fill: "#f8fafc", stroke: "#334155" },
        { id: "mb-usr", kind: "actor", label: "Customer", x: 64, y: 190, w: 96, h: 112, fill: "#ffffff", stroke: "#0f172a" },
        { id: "mb-core", kind: "actor", label: "Core Bank", x: 822, y: 190, w: 96, h: 112, fill: "#ffffff", stroke: "#0f172a" },
        { id: "mb-1", kind: "usecase", label: "Authenticate (PIN/OTP)", x: 268, y: 98, w: 196, h: 64, fill: "#fef3c7", stroke: "#b45309" },
        { id: "mb-2", kind: "usecase", label: "Check Balance", x: 268, y: 204, w: 182, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "mb-3", kind: "usecase", label: "Transfer Funds", x: 268, y: 312, w: 182, h: 64, fill: "#dcfce7", stroke: "#15803d" },
        { id: "mb-4", kind: "usecase", label: "Pay Utility Bill", x: 525, y: 204, w: 184, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "mb-5", kind: "usecase", label: "Flag Suspicious Txn", x: 525, y: 356, w: 194, h: 64, fill: "#fee2e2", stroke: "#dc2626" },
      ],
      edges: [
        { id: "e-1", from: "mb-usr", to: "mb-2", label: "", style: "association", routing: "straight" },
        { id: "e-2", from: "mb-usr", to: "mb-3", label: "", style: "association", routing: "straight" },
        { id: "e-3", from: "mb-usr", to: "mb-4", label: "", style: "association", routing: "orthogonal" },
        { id: "e-4", from: "mb-3", to: "mb-1", label: "<<include>>", style: "include", routing: "orthogonal" },
        { id: "e-5", from: "mb-4", to: "mb-1", label: "<<include>>", style: "include", routing: "orthogonal" },
        { id: "e-6", from: "mb-5", to: "mb-3", label: "<<extend>>", style: "extend", routing: "orthogonal" },
        { id: "e-7", from: "mb-3", to: "mb-core", label: "", style: "association", routing: "orthogonal" },
        { id: "e-8", from: "mb-2", to: "mb-core", label: "", style: "association", routing: "orthogonal" },
      ],
    }),
  },

  // ──────────────────────────────────────────────────────────────
  // 2. ERD — ENTITY-RELATIONSHIP (3 Templates)
  // ──────────────────────────────────────────────────────────────
  {
    id: "erd-school-enrollment",
    diagramType: "erd",
    title: "School Enrollment & Courses",
    subtitle: "Normalized STUDENT, ENROLLMENT weak entity, COURSE & INSTRUCTOR with Crow's Foot.",
    tags: ["Academic", "PK/FK", "1:N"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "School Enrollment & Courses ERD",
      diagramType: "erd",
      canvasW: 1000,
      canvasH: 560,
      nodes: [
        { id: "erd-stu", kind: "entity", label: "STUDENT", details: "PK student_id : INT\nfull_name : VARCHAR\nemail : VARCHAR\nprogram : VARCHAR", x: 45, y: 95, w: 205, h: 138, fill: "#ffffff", stroke: "#0f766e" },
        { id: "erd-r1", kind: "relationship", label: "enrolls", x: 290, y: 122, w: 126, h: 84, fill: "#fef3c7", stroke: "#b45309" },
        { id: "erd-enr", kind: "weak-entity", label: "ENROLLMENT", details: "PK,FK student_id : INT\nPK,FK course_id : INT\nterm : VARCHAR\ngrade : CHAR(2)", x: 458, y: 95, w: 222, h: 138, fill: "#f0fdfa", stroke: "#0d9488" },
        { id: "erd-crs", kind: "entity", label: "COURSE", details: "PK course_id : INT\ncode : VARCHAR\ntitle : VARCHAR\ncredits : INT", x: 740, y: 95, w: 210, h: 138, fill: "#ffffff", stroke: "#0f766e" },
        { id: "erd-ins", kind: "entity", label: "INSTRUCTOR", details: "PK instructor_id : INT\nname : VARCHAR\ndepartment : VARCHAR", x: 740, y: 328, w: 210, h: 126, fill: "#ffffff", stroke: "#0369a1" },
        { id: "erd-r2", kind: "relationship", label: "teaches", x: 505, y: 348, w: 126, h: 84, fill: "#fef3c7", stroke: "#b45309" },
      ],
      edges: [
        { id: "e-1", from: "erd-stu", to: "erd-r1", label: "1", style: "one-to-one", routing: "straight" },
        { id: "e-2", from: "erd-r1", to: "erd-enr", label: "1:N", style: "one-to-many", routing: "straight" },
        { id: "e-3", from: "erd-crs", to: "erd-enr", label: "1:N", style: "one-to-many", routing: "straight" },
        { id: "e-4", from: "erd-ins", to: "erd-r2", label: "1", style: "one-to-one", routing: "straight" },
        { id: "e-5", from: "erd-r2", to: "erd-crs", label: "1:N", style: "one-to-many", routing: "orthogonal" },
      ],
    }),
  },
  {
    id: "erd-marketplace-orders",
    diagramType: "erd",
    title: "Marketplace Orders & Payments",
    subtitle: "CUSTOMER, ORDER, ORDER_ITEM, PRODUCT & PAYMENT entities with cardinality.",
    tags: ["E-Commerce", "Orders", "Billing"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Marketplace Orders & Payments ERD",
      diagramType: "erd",
      canvasW: 1000,
      canvasH: 560,
      nodes: [
        { id: "mk-cust", kind: "entity", label: "CUSTOMER", details: "PK customer_id : INT\nname : VARCHAR\nphone : VARCHAR\nemail : VARCHAR", x: 40, y: 80, w: 205, h: 138, fill: "#ffffff", stroke: "#0f766e" },
        { id: "mk-ord", kind: "entity", label: "ORDER", details: "PK order_id : INT\nFK customer_id : INT\nstatus : ENUM\ntotal : DECIMAL", x: 355, y: 80, w: 205, h: 138, fill: "#ffffff", stroke: "#0f766e" },
        { id: "mk-item", kind: "weak-entity", label: "ORDER_ITEM", details: "PK,FK order_id : INT\nPK,FK product_id : INT\nqty : INT\nunit_price : DECIMAL", x: 675, y: 80, w: 220, h: 138, fill: "#f0fdfa", stroke: "#0d9488" },
        { id: "mk-pay", kind: "entity", label: "PAYMENT", details: "PK payment_id : INT\nFK order_id : INT\nmethod : VARCHAR\npaid_at : TIMESTAMP", x: 355, y: 315, w: 205, h: 138, fill: "#eff6ff", stroke: "#1d4ed8" },
        { id: "mk-prod", kind: "entity", label: "PRODUCT", details: "PK product_id : INT\nsku : VARCHAR\ntitle : VARCHAR\nprice : DECIMAL", x: 675, y: 315, w: 220, h: 138, fill: "#ffffff", stroke: "#0f766e" },
      ],
      edges: [
        { id: "e-1", from: "mk-cust", to: "mk-ord", label: "1:N places", style: "one-to-many", routing: "straight" },
        { id: "e-2", from: "mk-ord", to: "mk-item", label: "1:N contains", style: "one-to-many", routing: "straight" },
        { id: "e-3", from: "mk-prod", to: "mk-item", label: "1:N listed", style: "one-to-many", routing: "straight" },
        { id: "e-4", from: "mk-ord", to: "mk-pay", label: "1:1 settled", style: "one-to-one", routing: "straight" },
      ],
    }),
  },
  {
    id: "erd-inventory-suppliers",
    diagramType: "erd",
    title: "Inventory & Suppliers",
    subtitle: "SUPPLIER, PURCHASE_ORDER, WAREHOUSE & STOCK_ITEM relational schema.",
    tags: ["Supply Chain", "Stock", "ERP"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Inventory & Suppliers ERD",
      diagramType: "erd",
      canvasW: 1000,
      canvasH: 560,
      nodes: [
        { id: "iv-sup", kind: "entity", label: "SUPPLIER", details: "PK supplier_id : INT\ncompany : VARCHAR\ncontact : VARCHAR\nlead_days : INT", x: 45, y: 95, w: 205, h: 138, fill: "#ffffff", stroke: "#0f766e" },
        { id: "iv-po", kind: "entity", label: "PURCHASE_ORDER", details: "PK po_id : INT\nFK supplier_id : INT\norder_date : DATE\nstatus : VARCHAR", x: 355, y: 95, w: 215, h: 138, fill: "#ffffff", stroke: "#0369a1" },
        { id: "iv-item", kind: "entity", label: "STOCK_ITEM", details: "PK item_id : INT\nsku : VARCHAR\nname : VARCHAR\nreorder_lvl : INT", x: 690, y: 95, w: 210, h: 138, fill: "#ffffff", stroke: "#0f766e" },
        { id: "iv-wh", kind: "entity", label: "WAREHOUSE", details: "PK warehouse_id : INT\nlocation : VARCHAR\ncapacity : INT", x: 355, y: 325, w: 215, h: 126, fill: "#fefce8", stroke: "#a16207" },
        { id: "iv-bal", kind: "weak-entity", label: "STOCK_BALANCE", details: "PK,FK warehouse_id : INT\nPK,FK item_id : INT\non_hand_qty : INT", x: 690, y: 325, w: 220, h: 126, fill: "#f0fdfa", stroke: "#0d9488" },
      ],
      edges: [
        { id: "e-1", from: "iv-sup", to: "iv-po", label: "1:N issues", style: "one-to-many", routing: "straight" },
        { id: "e-2", from: "iv-po", to: "iv-item", label: "M:N orders", style: "many-to-many", routing: "straight" },
        { id: "e-3", from: "iv-wh", to: "iv-bal", label: "1:N holds", style: "one-to-many", routing: "straight" },
        { id: "e-4", from: "iv-item", to: "iv-bal", label: "1:N tracked", style: "one-to-many", routing: "straight" },
      ],
    }),
  },

  // ──────────────────────────────────────────────────────────────
  // 3. UML SUITE (3 Templates)
  // ──────────────────────────────────────────────────────────────
  {
    id: "uml-auth-sequence",
    diagramType: "uml",
    title: "Auth & Token Sequence",
    subtitle: "Client, AuthAPI, TokenStore & UserDB lifelines with sync/return calls.",
    tags: ["Sequence", "Auth", "JWT"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Auth & Token Sequence Diagram",
      diagramType: "uml",
      canvasW: 980,
      canvasH: 560,
      nodes: [
        { id: "sq-cli", kind: "lifeline", label: ":WebClient", x: 70, y: 65, w: 146, h: 380, fill: "#eff6ff", stroke: "#2563eb" },
        { id: "sq-api", kind: "lifeline", label: ":AuthService", x: 310, y: 65, w: 146, h: 380, fill: "#f3e8ff", stroke: "#7e22ce" },
        { id: "sq-db", kind: "lifeline", label: ":UserRepository", x: 550, y: 65, w: 152, h: 380, fill: "#ecfdf5", stroke: "#047857" },
        { id: "sq-tok", kind: "lifeline", label: ":TokenIssuer", x: 785, y: 65, w: 146, h: 380, fill: "#fef3c7", stroke: "#b45309" },
      ],
      edges: [
        { id: "e-1", from: "sq-cli", to: "sq-api", label: "1. POST /login", style: "sync", routing: "straight" },
        { id: "e-2", from: "sq-api", to: "sq-db", label: "2. verifyHash()", style: "sync", routing: "straight" },
        { id: "e-3", from: "sq-db", to: "sq-api", label: "3. userRecord", style: "return", routing: "curved" },
        { id: "e-4", from: "sq-api", to: "sq-tok", label: "4. signJWT(uid)", style: "sync", routing: "straight" },
        { id: "e-5", from: "sq-tok", to: "sq-cli", label: "5. access + refresh", style: "return", routing: "curved" },
      ],
    }),
  },
  {
    id: "uml-order-state-machine",
    diagramType: "uml",
    title: "Order Lifecycle State Machine",
    subtitle: "Initial node to Pending, Paid, Shipped, Delivered, Cancelled & Final state.",
    tags: ["State", "Lifecycle", "Orders"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Order Lifecycle State Machine",
      diagramType: "uml",
      canvasW: 980,
      canvasH: 520,
      nodes: [
        { id: "st-init", kind: "uml-activity-start", label: "Start", x: 46, y: 175, w: 42, h: 42, fill: "#0f172a", stroke: "#0f172a" },
        { id: "st-pend", kind: "uml-state", label: "Pending Payment", x: 140, y: 166, w: 158, h: 60, fill: "#fef9c3", stroke: "#a16207" },
        { id: "st-paid", kind: "uml-state", label: "Paid / Confirmed", x: 356, y: 166, w: 158, h: 60, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "st-ship", kind: "uml-state", label: "Dispatched", x: 572, y: 166, w: 146, h: 60, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "st-del", kind: "uml-state", label: "Delivered", x: 770, y: 166, w: 136, h: 60, fill: "#dcfce7", stroke: "#15803d" },
        { id: "st-can", kind: "uml-state", label: "Cancelled", x: 250, y: 318, w: 152, h: 58, fill: "#fee2e2", stroke: "#dc2626" },
        { id: "st-end", kind: "uml-activity-end", label: "End", x: 815, y: 324, w: 46, h: 46, fill: "#ffffff", stroke: "#0f172a" },
      ],
      edges: [
        { id: "e-1", from: "st-init", to: "st-pend", label: "create", style: "arrow", routing: "straight" },
        { id: "e-2", from: "st-pend", to: "st-paid", label: "pay OK", style: "arrow", routing: "straight" },
        { id: "e-3", from: "st-paid", to: "st-ship", label: "pack", style: "arrow", routing: "straight" },
        { id: "e-4", from: "st-ship", to: "st-del", label: "signed", style: "arrow", routing: "straight" },
        { id: "e-5", from: "st-pend", to: "st-can", label: "timeout", style: "dashed", routing: "orthogonal" },
        { id: "e-6", from: "st-del", to: "st-end", label: "close", style: "arrow", routing: "straight" },
        { id: "e-7", from: "st-can", to: "st-end", label: "archive", style: "dashed", routing: "orthogonal" },
      ],
    }),
  },
  {
    id: "uml-three-layer-class",
    diagramType: "uml",
    title: "3-Layer Class Model",
    subtitle: "Controller → Service → Repository classes with DTO model and inheritance.",
    tags: ["Class", "MVC", "Architecture"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "3-Layer Class Model",
      diagramType: "uml",
      canvasW: 980,
      canvasH: 560,
      nodes: [
        { id: "cl-ctrl", kind: "uml-class", label: "OrderController", details: "- service: OrderService\n--\n+ create(req): Response\n+ getById(id): Response", x: 55, y: 120, w: 222, h: 142, fill: "#eff6ff", stroke: "#1e40af" },
        { id: "cl-svc", kind: "uml-class", label: "OrderService", details: "- repo: OrderRepository\n--\n+ placeOrder(dto): Order\n+ cancel(id): void", x: 368, y: 120, w: 222, h: 142, fill: "#ffffff", stroke: "#7e22ce" },
        { id: "cl-repo", kind: "uml-class", label: "OrderRepository", details: "- db: StorageEngine\n--\n+ save(order): void\n+ findById(id): Order", x: 682, y: 120, w: 222, h: 142, fill: "#ecfdf5", stroke: "#047857" },
        { id: "cl-base", kind: "uml-class", label: "BaseEntity", details: "# id: string\n# createdAt: Date\n--\n+ isValid(): boolean", x: 220, y: 345, w: 214, h: 132, fill: "#f8fafc", stroke: "#334155" },
        { id: "cl-ord", kind: "uml-class", label: "Order", details: "- status: string\n- total: number\n--\n+ calculateTotal(): num", x: 525, y: 345, w: 214, h: 132, fill: "#fefce8", stroke: "#a16207" },
      ],
      edges: [
        { id: "e-1", from: "cl-ctrl", to: "cl-svc", label: "calls", style: "dependency", routing: "straight" },
        { id: "e-2", from: "cl-svc", to: "cl-repo", label: "persists via", style: "aggregation", routing: "straight" },
        { id: "e-3", from: "cl-ord", to: "cl-base", label: "extends", style: "inheritance", routing: "straight" },
        { id: "e-4", from: "cl-svc", to: "cl-ord", label: "creates", style: "dependency", routing: "orthogonal" },
        { id: "e-5", from: "cl-repo", to: "cl-ord", label: "maps", style: "association", routing: "orthogonal" },
      ],
    }),
  },

  // ──────────────────────────────────────────────────────────────
  // 4. FLOWCHART & PROCESS (2 Templates)
  // ──────────────────────────────────────────────────────────────
  {
    id: "flowchart-payment-verification",
    diagramType: "flowchart",
    title: "Payment Verification Flow",
    subtitle: "Receipt input, validation diamond, DB record, retry & confirmation PDF.",
    tags: ["Payments", "Decision", "Receipt"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Payment Verification Flow",
      diagramType: "flowchart",
      canvasW: 980,
      canvasH: 560,
      nodes: [
        { id: "pv-s", kind: "terminator", label: "Start", x: 405, y: 30, w: 146, h: 50, fill: "#dcfce7", stroke: "#15803d" },
        { id: "pv-io", kind: "io", label: "Read Txn Reference", x: 382, y: 118, w: 192, h: 60, fill: "#ede9fe", stroke: "#6d28d9" },
        { id: "pv-sub", kind: "subprocess", label: "Verify Gateway Check", x: 388, y: 215, w: 180, h: 62, fill: "#e0f2fe", stroke: "#0369a1" },
        { id: "pv-dec", kind: "decision", label: "Paid & Valid?", x: 398, y: 312, w: 160, h: 94, fill: "#fef3c7", stroke: "#b45309" },
        { id: "pv-db", kind: "database", label: "Ledger DB", x: 118, y: 316, w: 136, h: 86, fill: "#ecfdf5", stroke: "#047857" },
        { id: "pv-ok", kind: "document", label: "Issue Receipt PDF", x: 672, y: 322, w: 170, h: 74, fill: "#fff7ed", stroke: "#c2410c" },
        { id: "pv-err", kind: "delay", label: "Retry in 30s", x: 118, y: 448, w: 146, h: 56, fill: "#f4f4f5", stroke: "#52525b" },
        { id: "pv-end", kind: "terminator", label: "Complete", x: 684, y: 450, w: 146, h: 50, fill: "#dcfce7", stroke: "#15803d" },
      ],
      edges: [
        { id: "e-1", from: "pv-s", to: "pv-io", label: "", style: "arrow", routing: "straight" },
        { id: "e-2", from: "pv-io", to: "pv-sub", label: "", style: "arrow", routing: "straight" },
        { id: "e-3", from: "pv-sub", to: "pv-dec", label: "status", style: "arrow", routing: "straight" },
        { id: "e-4", from: "pv-dec", to: "pv-ok", label: "Yes", style: "arrow", routing: "straight" },
        { id: "e-5", from: "pv-dec", to: "pv-err", label: "No / pending", style: "dashed", routing: "orthogonal" },
        { id: "e-6", from: "pv-sub", to: "pv-db", label: "lookup", style: "dashed", routing: "orthogonal" },
        { id: "e-7", from: "pv-ok", to: "pv-end", label: "done", style: "arrow", routing: "straight" },
      ],
    }),
  },
  {
    id: "flowchart-document-approval",
    diagramType: "flowchart",
    title: "Document Approval Loop",
    subtitle: "Draft submission, reviewer decision loop, revisions, stamp & final archive.",
    tags: ["Office", "Review", "Approval"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Document Approval Loop",
      diagramType: "flowchart",
      canvasW: 980,
      canvasH: 540,
      nodes: [
        { id: "da-s", kind: "terminator", label: "Draft Created", x: 55, y: 185, w: 150, h: 52, fill: "#dcfce7", stroke: "#15803d" },
        { id: "da-p1", kind: "process", label: "Format & Attach", x: 255, y: 180, w: 164, h: 62, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "da-dec", kind: "decision", label: "Approved?", x: 472, y: 164, w: 152, h: 94, fill: "#fef3c7", stroke: "#b45309" },
        { id: "da-rev", kind: "process", label: "Apply Revisions", x: 466, y: 332, w: 164, h: 62, fill: "#fee2e2", stroke: "#dc2626" },
        { id: "da-doc", kind: "document", label: "Signed Copy", x: 695, y: 174, w: 156, h: 74, fill: "#fff7ed", stroke: "#c2410c" },
        { id: "da-db", kind: "database", label: "Archive DB", x: 708, y: 320, w: 130, h: 86, fill: "#ecfdf5", stroke: "#047857" },
      ],
      edges: [
        { id: "e-1", from: "da-s", to: "da-p1", label: "", style: "arrow", routing: "straight" },
        { id: "e-2", from: "da-p1", to: "da-dec", label: "submit", style: "arrow", routing: "straight" },
        { id: "e-3", from: "da-dec", to: "da-doc", label: "Yes", style: "arrow", routing: "straight" },
        { id: "e-4", from: "da-dec", to: "da-rev", label: "No (fix)", style: "dashed", routing: "straight" },
        { id: "e-5", from: "da-rev", to: "da-p1", label: "resubmit", style: "dashed", routing: "orthogonal" },
        { id: "e-6", from: "da-doc", to: "da-db", label: "store", style: "arrow", routing: "straight" },
      ],
    }),
  },

  // ──────────────────────────────────────────────────────────────
  // 5. DFD, CONTEXT & SYSTEM IDENTIFICATION (3 Templates)
  // ──────────────────────────────────────────────────────────────
  {
    id: "dfd-context-level0",
    diagramType: "dfd",
    title: "Context Diagram (Level 0)",
    subtitle: "Single core system process interacting with Customer, Staff & Bank entities.",
    tags: ["Level 0", "Context", "SAD"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Context Diagram (Level 0)",
      diagramType: "dfd",
      canvasW: 980,
      canvasH: 520,
      nodes: [
        { id: "cx-cust", kind: "dfd-entity", label: "Customer", x: 60, y: 205, w: 162, h: 68, fill: "#fef3c7", stroke: "#d97706" },
        { id: "cx-sys", kind: "dfd-process", label: "0.0 Order & Billing System", x: 380, y: 185, w: 220, h: 108, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "cx-mgr", kind: "dfd-entity", label: "Manager", x: 752, y: 95, w: 162, h: 68, fill: "#fef3c7", stroke: "#d97706" },
        { id: "cx-bnk", kind: "dfd-entity", label: "Bank / Mobile Money", x: 745, y: 318, w: 176, h: 68, fill: "#fef3c7", stroke: "#d97706" },
      ],
      edges: [
        { id: "e-1", from: "cx-cust", to: "cx-sys", label: "Order + Payment", style: "arrow", routing: "straight" },
        { id: "e-2", from: "cx-sys", to: "cx-cust", label: "Invoice / Receipt", style: "dashed", routing: "curved" },
        { id: "e-3", from: "cx-sys", to: "cx-mgr", label: "Sales Reports", style: "arrow", routing: "orthogonal" },
        { id: "e-4", from: "cx-sys", to: "cx-bnk", label: "Settlement Req", style: "arrow", routing: "orthogonal" },
      ],
    }),
  },
  {
    id: "dfd-level1-order",
    diagramType: "dfd",
    title: "Level-1 Order DFD",
    subtitle: "Decomposed processes 1.0–3.0 with open-ended D1 Orders & D2 Inventory stores.",
    tags: ["Level 1", "DFD", "Data Store"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Level-1 Order DFD",
      diagramType: "dfd",
      canvasW: 980,
      canvasH: 560,
      nodes: [
        { id: "d1-ext", kind: "dfd-entity", label: "Customer", x: 40, y: 205, w: 150, h: 66, fill: "#fef3c7", stroke: "#d97706" },
        { id: "d1-p1", kind: "dfd-process", label: "1.0 Validate Order", x: 255, y: 80, w: 178, h: 86, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "d1-p2", kind: "dfd-process", label: "2.0 Process Payment", x: 255, y: 295, w: 178, h: 86, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "d1-p3", kind: "dfd-process", label: "3.0 Dispatch Order", x: 525, y: 192, w: 178, h: 86, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "d1-s1", kind: "dfd-store", label: "D1 Orders", x: 752, y: 95, w: 185, h: 56, fill: "#dcfce7", stroke: "#15803d" },
        { id: "d1-s2", kind: "dfd-store", label: "D2 Inventory", x: 752, y: 310, w: 185, h: 56, fill: "#dcfce7", stroke: "#15803d" },
      ],
      edges: [
        { id: "e-1", from: "d1-ext", to: "d1-p1", label: "Cart Items", style: "arrow", routing: "orthogonal" },
        { id: "e-2", from: "d1-p1", to: "d1-p2", label: "Approved Total", style: "arrow", routing: "straight" },
        { id: "e-3", from: "d1-p2", to: "d1-p3", label: "Paid Flag", style: "arrow", routing: "orthogonal" },
        { id: "e-4", from: "d1-p1", to: "d1-s1", label: "Write Order", style: "arrow", routing: "straight" },
        { id: "e-5", from: "d1-p3", to: "d1-s2", label: "Deduct Stock", style: "arrow", routing: "orthogonal" },
        { id: "e-6", from: "d1-p3", to: "d1-s1", label: "Mark Shipped", style: "dashed", routing: "orthogonal" },
      ],
    }),
  },
  {
    id: "dfd-system-scope",
    diagramType: "dfd",
    title: "System Scope Map",
    subtitle: "System Identification boundary separating In-Scope modules from External actors.",
    tags: ["Scope", "Boundary", "Analysis"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "System Identification & Scope Map",
      diagramType: "dfd",
      canvasW: 980,
      canvasH: 560,
      nodes: [
        { id: "ss-bnd", kind: "system-scope", label: "In-Scope: NagaFile Local Browser Toolkit", x: 255, y: 65, w: 470, h: 380, fill: "#f0f9ff", stroke: "#0369a1" },
        { id: "ss-u", kind: "dfd-entity", label: "Student / Shop User", x: 42, y: 210, w: 168, h: 68, fill: "#fef3c7", stroke: "#d97706" },
        { id: "ss-m1", kind: "dfd-process", label: "Document Engine", x: 300, y: 120, w: 175, h: 80, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "ss-m2", kind: "dfd-process", label: "Design & Diagram Studio", x: 505, y: 120, w: 185, h: 80, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "ss-s1", kind: "dfd-store", label: "D1 Local Storage", x: 390, y: 315, w: 205, h: 58, fill: "#dcfce7", stroke: "#15803d" },
        { id: "ss-out", kind: "dfd-entity", label: "Printer / File Export", x: 775, y: 210, w: 165, h: 68, fill: "#f1f5f9", stroke: "#334155" },
      ],
      edges: [
        { id: "e-1", from: "ss-u", to: "ss-m1", label: "Upload File", style: "arrow", routing: "orthogonal" },
        { id: "e-2", from: "ss-m1", to: "ss-m2", label: "Asset Data", style: "arrow", routing: "straight" },
        { id: "e-3", from: "ss-m2", to: "ss-s1", label: "Save Draft", style: "arrow", routing: "orthogonal" },
        { id: "e-4", from: "ss-m2", to: "ss-out", label: "PDF / PNG / SVG", style: "arrow", routing: "orthogonal" },
      ],
    }),
  },

  // ──────────────────────────────────────────────────────────────
  // 6. IPO DIAGRAM (2 Templates)
  // ──────────────────────────────────────────────────────────────
  {
    id: "ipo-payroll-calculator",
    diagramType: "ipo",
    title: "Payroll Calculator IPO",
    subtitle: "Structured Input → Process → Output table for monthly employee payroll.",
    tags: ["Payroll", "Finance", "IPO"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Payroll Calculator IPO",
      diagramType: "ipo",
      canvasW: 960,
      canvasH: 480,
      nodes: [
        { id: "ip-in", kind: "ipo-input", label: "INPUT", details: "• Employee ID & Name\n• Base Monthly Salary\n• Overtime Hours\n• Tax Band & Deductions\n• Allowances", x: 55, y: 110, w: 235, h: 195, fill: "#eff6ff", stroke: "#2563eb" },
        { id: "ip-pr", kind: "ipo-process", label: "PROCESS", details: "• Gross = Base + Overtime\n• Apply Statutory Tax\n• Subtract Pension & Loans\n• Net = Gross − Deductions\n• Format A4 Payslip", x: 358, y: 110, w: 245, h: 195, fill: "#fefce8", stroke: "#ca8a04" },
        { id: "ip-ou", kind: "ipo-output", label: "OUTPUT", details: "• Net Pay Amount\n• Tax & Deduction Summary\n• Employer Cost Sheet\n• Printable PDF Payslip\n• Bank CSV Export", x: 672, y: 110, w: 235, h: 195, fill: "#f0fdf4", stroke: "#16a34a" },
      ],
      edges: [
        { id: "e-1", from: "ip-in", to: "ip-pr", label: "validated records", style: "arrow", routing: "straight" },
        { id: "e-2", from: "ip-pr", to: "ip-ou", label: "computed pay", style: "arrow", routing: "straight" },
      ],
    }),
  },
  {
    id: "ipo-biometric-attendance",
    diagramType: "ipo",
    title: "Biometric / QR Attendance IPO",
    subtitle: "Check-in scan validation, lateness rules, and daily roll-call summary output.",
    tags: ["QR", "Attendance", "Academic"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Biometric / QR Attendance IPO",
      diagramType: "ipo",
      canvasW: 960,
      canvasH: 480,
      nodes: [
        { id: "ba-in", kind: "ipo-input", label: "INPUT", details: "• Student / Staff QR Badge\n• Session Timestamp\n• Course / Shift Code\n• Device Check-in ID", x: 55, y: 110, w: 235, h: 195, fill: "#eff6ff", stroke: "#2563eb" },
        { id: "ba-pr", kind: "ipo-process", label: "PROCESS", details: "• Match ID in Roster\n• Reject Duplicate Scans\n• Compare vs Start Time\n• Tag Present / Late\n• Update Term %", x: 358, y: 110, w: 245, h: 195, fill: "#fefce8", stroke: "#ca8a04" },
        { id: "ba-ou", kind: "ipo-output", label: "OUTPUT", details: "• Live Roll-Call Sheet\n• Late / Absent Alert List\n• Weekly Attendance %\n• Exportable CSV / PDF", x: 672, y: 110, w: 235, h: 195, fill: "#f0fdf4", stroke: "#16a34a" },
      ],
      edges: [
        { id: "e-1", from: "ba-in", to: "ba-pr", label: "raw scan", style: "arrow", routing: "straight" },
        { id: "e-2", from: "ba-pr", to: "ba-ou", label: "attendance log", style: "arrow", routing: "straight" },
      ],
    }),
  },

  // ──────────────────────────────────────────────────────────────
  // 7. SWIMLANE / BPMN (2 Templates)
  // ──────────────────────────────────────────────────────────────
  {
    id: "swimlane-print-shop",
    diagramType: "swimlane",
    title: "Print-Shop Order Fulfillment",
    subtitle: "Customer, Shop Operator & Cashier horizontal BPMN swimlanes with gateway.",
    tags: ["Stationary", "Print", "BPMN"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Print-Shop Order Fulfillment",
      diagramType: "swimlane",
      canvasW: 980,
      canvasH: 540,
      nodes: [
        { id: "ps-l1", kind: "lane", label: "Customer", x: 40, y: 40, w: 900, h: 142, fill: "#f8fafc", stroke: "#64748b" },
        { id: "ps-l2", kind: "lane", label: "Print Operator", x: 40, y: 190, w: 900, h: 148, fill: "#f1f5f9", stroke: "#64748b" },
        { id: "ps-l3", kind: "lane", label: "Cashier / Desk", x: 40, y: 346, w: 900, h: 140, fill: "#f8fafc", stroke: "#64748b" },
        { id: "ps-ev", kind: "bpmn-event", label: "Start", x: 96, y: 82, w: 56, h: 56, fill: "#dcfce7", stroke: "#15803d" },
        { id: "ps-t1", kind: "process", label: "Send PDF / Photo", x: 196, y: 80, w: 162, h: 60, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "ps-t2", kind: "process", label: "Preflight & Size A4", x: 268, y: 234, w: 162, h: 60, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "ps-gw", kind: "bpmn-gateway", label: "Clear?", x: 478, y: 222, w: 84, h: 84, fill: "#fef3c7", stroke: "#b45309" },
        { id: "ps-t3", kind: "process", label: "Print & Laminate", x: 615, y: 234, w: 162, h: 60, fill: "#dcfce7", stroke: "#15803d" },
        { id: "ps-t4", kind: "process", label: "Issue Receipt", x: 615, y: 388, w: 162, h: 60, fill: "#ede9fe", stroke: "#6d28d9" },
        { id: "ps-end", kind: "bpmn-event", label: "Done", x: 832, y: 82, w: 56, h: 56, fill: "#fee2e2", stroke: "#dc2626" },
      ],
      edges: [
        { id: "e-1", from: "ps-ev", to: "ps-t1", label: "", style: "arrow", routing: "straight" },
        { id: "e-2", from: "ps-t1", to: "ps-t2", label: "queue", style: "arrow", routing: "orthogonal" },
        { id: "e-3", from: "ps-t2", to: "ps-gw", label: "", style: "arrow", routing: "straight" },
        { id: "e-4", from: "ps-gw", to: "ps-t3", label: "Yes", style: "arrow", routing: "straight" },
        { id: "e-5", from: "ps-gw", to: "ps-t1", label: "No (resend)", style: "dashed", routing: "orthogonal" },
        { id: "e-6", from: "ps-t3", to: "ps-t4", label: "bill", style: "arrow", routing: "straight" },
        { id: "e-7", from: "ps-t4", to: "ps-end", label: "pickup", style: "arrow", routing: "orthogonal" },
      ],
    }),
  },
  {
    id: "swimlane-student-clearance",
    diagramType: "swimlane",
    title: "Student Clearance Workflow",
    subtitle: "Student, Library & Finance clearance check before graduation transcript.",
    tags: ["Academic", "Clearance", "BPMN"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Student Clearance Workflow",
      diagramType: "swimlane",
      canvasW: 980,
      canvasH: 540,
      nodes: [
        { id: "sc-l1", kind: "lane", label: "Student", x: 40, y: 40, w: 900, h: 142, fill: "#f8fafc", stroke: "#64748b" },
        { id: "sc-l2", kind: "lane", label: "Library", x: 40, y: 190, w: 900, h: 148, fill: "#f1f5f9", stroke: "#64748b" },
        { id: "sc-l3", kind: "lane", label: "Finance / Registrar", x: 40, y: 346, w: 900, h: 140, fill: "#f8fafc", stroke: "#64748b" },
        { id: "sc-ev", kind: "bpmn-event", label: "Apply", x: 96, y: 82, w: 56, h: 56, fill: "#dcfce7", stroke: "#15803d" },
        { id: "sc-t1", kind: "process", label: "Submit Clearance Form", x: 196, y: 80, w: 176, h: 60, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "sc-gw1", kind: "bpmn-gateway", label: "Books OK?", x: 380, y: 222, w: 86, h: 86, fill: "#fef3c7", stroke: "#b45309" },
        { id: "sc-t2", kind: "process", label: "Sign Library Stamp", x: 520, y: 234, w: 162, h: 60, fill: "#dcfce7", stroke: "#15803d" },
        { id: "sc-gw2", kind: "bpmn-gateway", label: "Fees 0?", x: 560, y: 374, w: 86, h: 86, fill: "#fef3c7", stroke: "#b45309" },
        { id: "sc-t3", kind: "process", label: "Release Transcript", x: 702, y: 386, w: 166, h: 60, fill: "#ede9fe", stroke: "#6d28d9" },
        { id: "sc-end", kind: "bpmn-event", label: "Cleared", x: 832, y: 82, w: 56, h: 56, fill: "#dcfce7", stroke: "#15803d" },
      ],
      edges: [
        { id: "e-1", from: "sc-ev", to: "sc-t1", label: "", style: "arrow", routing: "straight" },
        { id: "e-2", from: "sc-t1", to: "sc-gw1", label: "check", style: "arrow", routing: "orthogonal" },
        { id: "e-3", from: "sc-gw1", to: "sc-t2", label: "Yes", style: "arrow", routing: "straight" },
        { id: "e-4", from: "sc-gw1", to: "sc-t1", label: "No (return)", style: "dashed", routing: "orthogonal" },
        { id: "e-5", from: "sc-t2", to: "sc-gw2", label: "audit", style: "arrow", routing: "orthogonal" },
        { id: "e-6", from: "sc-gw2", to: "sc-t3", label: "Yes", style: "arrow", routing: "straight" },
        { id: "e-7", from: "sc-gw2", to: "sc-t1", label: "No (pay)", style: "dashed", routing: "orthogonal" },
        { id: "e-8", from: "sc-t3", to: "sc-end", label: "issued", style: "arrow", routing: "orthogonal" },
      ],
    }),
  },

  // ──────────────────────────────────────────────────────────────
  // 8. ENGINEERING & ARCHITECTURE (3 Templates)
  // ──────────────────────────────────────────────────────────────
  {
    id: "eng-client-pwa",
    diagramType: "engineering",
    title: "Client-Side PWA Architecture",
    subtitle: "Browser shell, Web Workers, Canvas/WASM engines & local storage with zero server.",
    tags: ["PWA", "Offline", "Architecture"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Client-Side PWA Architecture",
      diagramType: "engineering",
      canvasW: 980,
      canvasH: 540,
      nodes: [
        { id: "pw-sub", kind: "net-subnet", label: "User Browser Sandbox (100% Local — Zero Uploads)", x: 245, y: 65, w: 690, h: 390, fill: "#f0f9ff", stroke: "#0369a1" },
        { id: "pw-usr", kind: "net-client", label: "User Device", x: 50, y: 205, w: 142, h: 64, fill: "#f1f5f9", stroke: "#334155" },
        { id: "pw-ui", kind: "svc-cdn", label: "App Shell / SW", x: 280, y: 120, w: 162, h: 64, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "pw-q", kind: "svc-queue", label: "Web Worker Pool", x: 280, y: 280, w: 162, h: 60, fill: "#fef3c7", stroke: "#b45309" },
        { id: "pw-api", kind: "svc-api", label: "Local Engines", details: "PDF / Canvas / OCR", x: 525, y: 120, w: 168, h: 72, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "pw-cch", kind: "svc-cache", label: "Cache API", x: 525, y: 280, w: 152, h: 60, fill: "#fee2e2", stroke: "#b91c1c" },
        { id: "pw-db", kind: "database", label: "LocalStorage", x: 755, y: 192, w: 142, h: 88, fill: "#ecfdf5", stroke: "#047857" },
      ],
      edges: [
        { id: "e-1", from: "pw-usr", to: "pw-ui", label: "interact", style: "arrow", routing: "orthogonal" },
        { id: "e-2", from: "pw-ui", to: "pw-api", label: "process", style: "sync", routing: "straight" },
        { id: "e-3", from: "pw-api", to: "pw-q", label: "offload", style: "async", routing: "orthogonal" },
        { id: "e-4", from: "pw-ui", to: "pw-cch", label: "offline", style: "dashed", routing: "orthogonal" },
        { id: "e-5", from: "pw-api", to: "pw-db", label: "prefs", style: "sync", routing: "orthogonal" },
        { id: "e-6", from: "pw-q", to: "pw-db", label: "save", style: "dashed", routing: "orthogonal" },
      ],
    }),
  },
  {
    id: "eng-zero-trust-edge",
    diagramType: "engineering",
    title: "Zero-Trust Edge Network",
    subtitle: "CDN, WAF/Firewall, Core Router, Load Balancer & Private App Subnet.",
    tags: ["Network", "Security", "Subnet"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Zero-Trust Edge Network",
      diagramType: "engineering",
      canvasW: 980,
      canvasH: 540,
      nodes: [
        { id: "zt-sub", kind: "net-subnet", label: "Private Subnet 10.0.1.0/24", x: 525, y: 75, w: 410, h: 355, fill: "#f8fafc", stroke: "#475569" },
        { id: "zt-cli", kind: "net-client", label: "Client / Mobile", x: 35, y: 210, w: 132, h: 64, fill: "#f1f5f9", stroke: "#334155" },
        { id: "zt-cdn", kind: "svc-cdn", label: "Edge CDN", x: 205, y: 120, w: 136, h: 60, fill: "#f0f9ff", stroke: "#0369a1" },
        { id: "zt-fw", kind: "net-firewall", label: "WAF / Firewall", x: 205, y: 280, w: 138, h: 62, fill: "#fee2e2", stroke: "#dc2626" },
        { id: "zt-rtr", kind: "net-router", label: "Core Router", x: 372, y: 210, w: 130, h: 62, fill: "#ede9fe", stroke: "#6d28d9" },
        { id: "zt-lb", kind: "svc-lb", label: "Load Balancer", x: 558, y: 130, w: 152, h: 62, fill: "#e0f2fe", stroke: "#0284c7" },
        { id: "zt-api", kind: "svc-api", label: "Auth / API", details: "mTLS Enforced", x: 558, y: 270, w: 152, h: 68, fill: "#dbeafe", stroke: "#1d4ed8" },
        { id: "zt-db", kind: "database", label: "Vault DB", x: 768, y: 192, w: 132, h: 86, fill: "#ecfdf5", stroke: "#047857" },
      ],
      edges: [
        { id: "e-1", from: "zt-cli", to: "zt-cdn", label: "TLS 1.3", style: "arrow", routing: "orthogonal" },
        { id: "e-2", from: "zt-cli", to: "zt-fw", label: "inspect", style: "arrow", routing: "orthogonal" },
        { id: "e-3", from: "zt-fw", to: "zt-rtr", label: "allow", style: "arrow", routing: "orthogonal" },
        { id: "e-4", from: "zt-cdn", to: "zt-rtr", label: "origin", style: "dashed", routing: "orthogonal" },
        { id: "e-5", from: "zt-rtr", to: "zt-lb", label: "route", style: "sync", routing: "orthogonal" },
        { id: "e-6", from: "zt-lb", to: "zt-api", label: "mTLS", style: "sync", routing: "straight" },
        { id: "e-7", from: "zt-api", to: "zt-db", label: "encrypted", style: "sync", routing: "orthogonal" },
      ],
    }),
  },
  {
    id: "eng-half-adder",
    diagramType: "engineering",
    title: "Half-Adder Logic Circuit",
    subtitle: "IEEE XOR (Sum = A ⊕ B) and AND (Carry = A · B) digital logic blueprint.",
    tags: ["Logic Gates", "IEEE", "Circuit"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Half-Adder Logic Circuit",
      diagramType: "engineering",
      canvasW: 960,
      canvasH: 480,
      nodes: [
        { id: "ha-a", kind: "io", label: "Input A", x: 75, y: 118, w: 148, h: 56, fill: "#ede9fe", stroke: "#6d28d9" },
        { id: "ha-b", kind: "io", label: "Input B", x: 75, y: 265, w: 148, h: 56, fill: "#ede9fe", stroke: "#6d28d9" },
        { id: "ha-xor", kind: "gate-xor", label: "XOR", x: 405, y: 112, w: 128, h: 68, fill: "#ffffff", stroke: "#0f172a" },
        { id: "ha-and", kind: "gate-and", label: "AND", x: 405, y: 260, w: 128, h: 68, fill: "#ffffff", stroke: "#0f172a" },
        { id: "ha-sum", kind: "terminator", label: "Sum (A ⊕ B)", x: 695, y: 118, w: 175, h: 54, fill: "#dcfce7", stroke: "#15803d" },
        { id: "ha-cry", kind: "terminator", label: "Carry (A · B)", x: 695, y: 266, w: 175, h: 54, fill: "#fef3c7", stroke: "#b45309" },
      ],
      edges: [
        { id: "e-1", from: "ha-a", to: "ha-xor", label: "A", style: "arrow", routing: "straight" },
        { id: "e-2", from: "ha-b", to: "ha-xor", label: "B", style: "dashed", routing: "orthogonal" },
        { id: "e-3", from: "ha-a", to: "ha-and", label: "A", style: "dashed", routing: "orthogonal" },
        { id: "e-4", from: "ha-b", to: "ha-and", label: "B", style: "arrow", routing: "straight" },
        { id: "e-5", from: "ha-xor", to: "ha-sum", label: "S", style: "arrow", routing: "straight" },
        { id: "e-6", from: "ha-and", to: "ha-cry", label: "C", style: "arrow", routing: "straight" },
      ],
    }),
  },
  {
    id: "eng-cad-bracket",
    diagramType: "engineering",
    title: "Dimensioned CAD Plate & Spec",
    subtitle: "Linear dims, diameter callout, angular marker, scale/unit metadata & ISO title block.",
    tags: ["CAD", "Dimensions", "Blueprint"],
    build: () => ({
      format: "nagadiagram",
      version: "2.0",
      title: "Mounting Bracket CAD Sheet",
      diagramType: "engineering",
      canvasW: 960,
      canvasH: 520,
      cadMeta: { scale: "1:2", unit: "mm", tolerance: "±0.5mm" },
      nodes: [
        { id: "cad-dl", kind: "dim-linear", label: "160.0 mm", details: "±0.5", x: 140, y: 74, w: 360, h: 42, fill: "transparent", stroke: "#0369a1" },
        { id: "cad-pl", kind: "cad-rect", label: "MOUNTING BRACKET PLATE", details: "MAT: AL-6061-T6 · THK: 6mm", x: 140, y: 126, w: 360, h: 196, fill: "#f8fafc", stroke: "#0f172a" },
        { id: "cad-dr", kind: "dim-radius", label: "Ø 28.0 mm", details: "R14.0 CENTER BORE", x: 560, y: 112, w: 190, h: 110, fill: "#ffffff", stroke: "#0f172a" },
        { id: "cad-ang", kind: "dim-angle", label: "45°", details: "±0.5° CHAMFER", x: 575, y: 248, w: 156, h: 86, fill: "transparent", stroke: "#b45309" },
        { id: "cad-dl2", kind: "dim-linear", label: "80.0 mm", details: "HOLE CTR", x: 140, y: 342, w: 220, h: 38, fill: "transparent", stroke: "#0369a1" },
        { id: "cad-tb", kind: "cad-title-block", label: "DWG-101 · MOUNTING BRACKET", details: "Scale: 1:2 | Unit: mm | Rev: A\nTolerance: ±0.5mm | Finish: Anodized\nDrawn by: NagaFile Engineering", x: 545, y: 372, w: 375, h: 108, fill: "#ffffff", stroke: "#0f172a" },
      ],
      edges: [],
    }),
  },
];

export function getTemplatesForDiagramType(type: DiagramTypeId): DiagramStarterTemplate[] {
  return DIAGRAM_STARTER_TEMPLATES.filter((t) => t.diagramType === type);
}

export function getDiagramTemplateById(id: string): DiagramStarterTemplate | undefined {
  return DIAGRAM_STARTER_TEMPLATES.find((t) => t.id === id);
}

export function cloneTemplateDocument(template: DiagramStarterTemplate): DiagramDocument {
  const built = template.build();
  return {
    ...built,
    nodes: built.nodes.map((n) => ({ ...n })),
    edges: built.edges.map((e) => ({ ...e })),
  };
}

/** Auto-arranges foreground nodes onto a crisp, non-overlapping grid while keeping container bounds neat. */
export function autoArrangeDiagramGrid(doc: DiagramDocument): DiagramDocument {
  const containers = doc.nodes.filter((n) => isContainerNode(n.kind));
  const fgNodes = doc.nodes.filter((n) => !isContainerNode(n.kind));
  if (fgNodes.length === 0) return doc;

  const cols = fgNodes.length <= 3 ? fgNodes.length : Math.min(4, Math.ceil(Math.sqrt(fgNodes.length * 1.3)));
  const maxW = Math.max(...fgNodes.map((n) => n.w), 160);
  const maxH = Math.max(...fgNodes.map((n) => n.h), 72);
  const gapX = 56;
  const gapY = 58;
  const padX = 52;
  const padY = 64;

  const arrangedFg: DiagramNode[] = fgNodes.map((node, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cellX = padX + col * (maxW + gapX);
    const cellY = padY + row * (maxH + gapY);
    return {
      ...node,
      x: Math.round(cellX + (maxW - node.w) / 2),
      y: Math.round(cellY + (maxH - node.h) / 2),
    };
  });

  const rows = Math.ceil(fgNodes.length / cols);
  const neededW = Math.max(960, padX * 2 + cols * maxW + (cols - 1) * gapX);
  const neededH = Math.max(520, padY * 2 + rows * maxH + (rows - 1) * gapY);

  const arrangedContainers: DiagramNode[] = containers.map((c, idx) => {
    if (c.kind === "lane") {
      const laneH = Math.max(130, Math.floor((neededH - 80) / Math.max(1, containers.length)));
      return { ...c, x: 32, y: 36 + idx * (laneH + 10), w: neededW - 64, h: laneH };
    }
    if (c.kind === "lane-vertical") {
      const laneW = Math.max(210, Math.floor((neededW - 80) / Math.max(1, containers.length)));
      return { ...c, x: 36 + idx * (laneW + 10), y: 32, w: laneW, h: neededH - 64 };
    }
    return {
      ...c,
      x: 28,
      y: 30,
      w: neededW - 56,
      h: neededH - 60,
    };
  });

  return {
    ...doc,
    canvasW: neededW,
    canvasH: neededH,
    nodes: [...arrangedContainers, ...arrangedFg],
  };
}
