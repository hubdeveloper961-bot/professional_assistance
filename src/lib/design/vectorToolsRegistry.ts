/**
 * Complete 100-tool registry for Quick Vector Canvas.
 * Every entry maps 1:1 to a live handler in DesignCanvasStudio (zero dead stubs).
 */

export type VectorToolGroup =
  | "select-path"
  | "align-arrange"
  | "shapes-gen"
  | "brush-paint"
  | "typography"
  | "layers-export";

export interface VectorToolDef {
  id: string;
  index: number;
  label: string;
  group: VectorToolGroup;
  keywords: string;
  isMode?: boolean;
}

export const VECTOR_TOOL_GROUPS: Array<{ id: VectorToolGroup; label: string; count: number }> = [
  { id: "select-path", label: "Select, Transform & Path Ops", count: 20 },
  { id: "align-arrange", label: "Align, Distribute & Arrange", count: 15 },
  { id: "shapes-gen", label: "Shapes & Generators", count: 20 },
  { id: "brush-paint", label: "Brushes, Filters & Fills", count: 17 },
  { id: "typography", label: "Typography & Effects", count: 12 },
  { id: "layers-export", label: "Layers, View & Export", count: 16 },
];

export const VECTOR_TOOLS_100: VectorToolDef[] = [
  // 1. Selection, Transform & Path Ops (1-20)
  { id: "select", index: 1, label: "Select / Marquee", group: "select-path", keywords: "pointer box pick", isMode: true },
  { id: "node-select", index: 2, label: "Node / Anchor Edit", group: "select-path", keywords: "bezier vertex tangent point", isMode: true },
  { id: "select-all", index: 3, label: "Select All", group: "select-path", keywords: "all objects" },
  { id: "deselect", index: 4, label: "Deselect", group: "select-path", keywords: "clear selection" },
  { id: "invert-select", index: 5, label: "Invert Selection", group: "select-path", keywords: "swap toggle" },
  { id: "scale-up", index: 6, label: "Scale +10%", group: "select-path", keywords: "grow resize larger" },
  { id: "scale-down", index: 7, label: "Scale -10%", group: "select-path", keywords: "shrink resize smaller" },
  { id: "scale-reset", index: 8, label: "Reset Scale 1:1", group: "select-path", keywords: "normalize size" },
  { id: "rotate-ccw", index: 9, label: "Rotate -90°", group: "select-path", keywords: "turn left" },
  { id: "rotate-cw", index: 10, label: "Rotate +90°", group: "select-path", keywords: "turn right" },
  { id: "flip-h", index: 11, label: "Flip Horizontal", group: "select-path", keywords: "mirror x" },
  { id: "flip-v", index: 12, label: "Flip Vertical", group: "select-path", keywords: "mirror y" },
  { id: "skew-x", index: 13, label: "Skew X +10°", group: "select-path", keywords: "shear slant horizontal" },
  { id: "skew-y", index: 14, label: "Skew Y +10°", group: "select-path", keywords: "shear slant vertical" },
  { id: "bool-union", index: 15, label: "Boolean Union", group: "select-path", keywords: "combine merge add path" },
  { id: "bool-subtract", index: 16, label: "Boolean Subtract", group: "select-path", keywords: "cut difference minus path" },
  { id: "bool-intersect", index: 17, label: "Boolean Intersect", group: "select-path", keywords: "overlap clip path" },
  { id: "bool-exclude", index: 18, label: "Boolean Exclude", group: "select-path", keywords: "xor cutout path" },
  { id: "bool-divide", index: 19, label: "Boolean Divide", group: "select-path", keywords: "split slices path" },
  { id: "node-smooth", index: 20, label: "Smooth / Corner Points", group: "select-path", keywords: "bezier curve toggle tangents" },

  // 2. Align, Distribute & Arrange (21-35)
  { id: "align-left", index: 21, label: "Align Left", group: "align-arrange", keywords: "edge horizontal" },
  { id: "align-center", index: 22, label: "Align Center X", group: "align-arrange", keywords: "middle horizontal" },
  { id: "align-right", index: 23, label: "Align Right", group: "align-arrange", keywords: "edge horizontal" },
  { id: "align-top", index: 24, label: "Align Top", group: "align-arrange", keywords: "edge vertical" },
  { id: "align-middle", index: 25, label: "Align Middle Y", group: "align-arrange", keywords: "center vertical" },
  { id: "align-bottom", index: 26, label: "Align Bottom", group: "align-arrange", keywords: "edge vertical" },
  { id: "dist-h", index: 27, label: "Distribute Horizontally", group: "align-arrange", keywords: "even gap spacing x" },
  { id: "dist-v", index: 28, label: "Distribute Vertically", group: "align-arrange", keywords: "even gap spacing y" },
  { id: "match-width", index: 29, label: "Match Width", group: "align-arrange", keywords: "same size x" },
  { id: "match-height", index: 30, label: "Match Height", group: "align-arrange", keywords: "same size y" },
  { id: "z-front", index: 31, label: "Bring to Front", group: "align-arrange", keywords: "top order layer" },
  { id: "z-forward", index: 32, label: "Bring Forward", group: "align-arrange", keywords: "up order layer" },
  { id: "z-backward", index: 33, label: "Send Backward", group: "align-arrange", keywords: "down order layer" },
  { id: "z-back", index: 34, label: "Send to Back", group: "align-arrange", keywords: "bottom order layer" },
  { id: "auto-align", index: 35, label: "Auto-Align & Safe Clamp", group: "align-arrange", keywords: "recover bounds snap grid" },

  // 3. Shapes & Generators (36-55)
  { id: "shape-rect", index: 36, label: "Rectangle", group: "shapes-gen", keywords: "box square" },
  { id: "shape-rounded", index: 37, label: "Rounded Rect", group: "shapes-gen", keywords: "pill radius box" },
  { id: "shape-circle", index: 38, label: "Circle", group: "shapes-gen", keywords: "round dot" },
  { id: "shape-ellipse", index: 39, label: "Ellipse", group: "shapes-gen", keywords: "oval" },
  { id: "shape-triangle", index: 40, label: "Triangle", group: "shapes-gen", keywords: "delta pyramid" },
  { id: "shape-pentagon", index: 41, label: "Pentagon", group: "shapes-gen", keywords: "5 sides polygon" },
  { id: "shape-hexagon", index: 42, label: "Hexagon", group: "shapes-gen", keywords: "6 sides polygon" },
  { id: "shape-octagon", index: 43, label: "Octagon", group: "shapes-gen", keywords: "8 sides stop polygon" },
  { id: "shape-star-5", index: 44, label: "5-Point Star", group: "shapes-gen", keywords: "rating award" },
  { id: "shape-star-8", index: 45, label: "8-Point Burst", group: "shapes-gen", keywords: "sparkle seal sticker" },
  { id: "gen-gear", index: 46, label: "Gear Generator", group: "shapes-gen", keywords: "cog wheel mechanical" },
  { id: "gen-callout", index: 47, label: "Speech Callout", group: "shapes-gen", keywords: "bubble chat quote" },
  { id: "gen-badge", index: 48, label: "Seal Badge", group: "shapes-gen", keywords: "stamp rosette medal" },
  { id: "gen-ribbon", index: 49, label: "Banner Ribbon", group: "shapes-gen", keywords: "header scroll flag" },
  { id: "gen-grid", index: 50, label: "Layout Grid Block", group: "shapes-gen", keywords: "columns wireframe boxes" },
  { id: "gen-spiral", index: 51, label: "Vector Spiral", group: "shapes-gen", keywords: "coil swirl helix" },
  { id: "gen-wave", index: 52, label: "Wave Divider", group: "shapes-gen", keywords: "sine curve banner" },
  { id: "gen-divider", index: 53, label: "Ornamental Divider", group: "shapes-gen", keywords: "rule line break" },
  { id: "gen-qr", index: 54, label: "QR Code Block", group: "shapes-gen", keywords: "scan matrix code" },
  { id: "gen-barcode", index: 55, label: "Barcode Block", group: "shapes-gen", keywords: "ean code128 retail" },

  // 4. Brushes, Paint, Filters & Fills (56-72)
  { id: "tool-pen", index: 56, label: "Pen / Bezier Path", group: "brush-paint", keywords: "draw anchor curve", isMode: true },
  { id: "tool-brush", index: 57, label: "Freehand Brush", group: "brush-paint", keywords: "paint stroke", isMode: true },
  { id: "tool-pencil", index: 58, label: "Fine Pencil", group: "brush-paint", keywords: "sketch thin", isMode: true },
  { id: "tool-calligraphy", index: 59, label: "Calligraphy Nib", group: "brush-paint", keywords: "ink nib wide", isMode: true },
  { id: "tool-airbrush", index: 60, label: "Airbrush Spray", group: "brush-paint", keywords: "dots soft scatter", isMode: true },
  { id: "tool-marker", index: 61, label: "Highlighter Marker", group: "brush-paint", keywords: "transparent chisel", isMode: true },
  { id: "tool-eraser", index: 62, label: "Eraser", group: "brush-paint", keywords: "remove delete stroke", isMode: true },
  { id: "tool-smudge", index: 63, label: "Smudge Soften", group: "brush-paint", keywords: "blend feather soft" },
  { id: "fx-blur", index: 64, label: "Blur Effect", group: "brush-paint", keywords: "gaussian soft focus" },
  { id: "fx-sharpen", index: 65, label: "Sharpen / Contrast", group: "brush-paint", keywords: "crisp clarity" },
  { id: "tool-clone", index: 66, label: "Clone / Stamp", group: "brush-paint", keywords: "duplicate offset repeat" },
  { id: "tool-eyedropper", index: 67, label: "Eyedropper Pick", group: "brush-paint", keywords: "sample color", isMode: true },
  { id: "tool-bucket", index: 68, label: "Paint Bucket Fill", group: "brush-paint", keywords: "flood fill swatch", isMode: true },
  { id: "fill-linear", index: 69, label: "Linear Gradient", group: "brush-paint", keywords: "fade blend angle" },
  { id: "fill-radial", index: 70, label: "Radial Gradient", group: "brush-paint", keywords: "glow sphere fade" },
  { id: "fill-conic", index: 71, label: "Mesh / Conic Fill", group: "brush-paint", keywords: "multi-stop gradient" },
  { id: "fill-pattern", index: 72, label: "Pattern Hatch Fill", group: "brush-paint", keywords: "dots stripes texture" },

  // 5. Typography & Effects (73-84)
  { id: "txt-heading", index: 73, label: "Heading Text", group: "typography", keywords: "title h1 display" },
  { id: "txt-subhead", index: 74, label: "Subheading Text", group: "typography", keywords: "subtitle h2" },
  { id: "txt-body", index: 75, label: "Body Paragraph", group: "typography", keywords: "copy text block" },
  { id: "txt-curved", index: 76, label: "Curved / Arc Text", group: "typography", keywords: "circular path badge" },
  { id: "txt-outline", index: 77, label: "Text Outline", group: "typography", keywords: "stroke border letters" },
  { id: "txt-shadow", index: 78, label: "Text Drop Shadow", group: "typography", keywords: "depth glow" },
  { id: "txt-case", index: 79, label: "Cycle Text Case", group: "typography", keywords: "upper lower title" },
  { id: "txt-track-up", index: 80, label: "Tracking +40", group: "typography", keywords: "letter spacing wider" },
  { id: "txt-track-down", index: 81, label: "Tracking -20", group: "typography", keywords: "letter spacing tighter" },
  { id: "txt-lead-up", index: 82, label: "Leading +0.15", group: "typography", keywords: "line height taller" },
  { id: "txt-rtl", index: 83, label: "Toggle RTL / LTR", group: "typography", keywords: "arabic hebrew right to left" },
  { id: "txt-autofit", index: 84, label: "Auto-Fit Text Box", group: "typography", keywords: "wrap clamp safe width" },

  // 6. Layers, Masks, View & Export (85-100)
  { id: "layer-group", index: 85, label: "Group Layers", group: "layers-export", keywords: "combine bundle" },
  { id: "layer-ungroup", index: 86, label: "Ungroup Layers", group: "layers-export", keywords: "explode split" },
  { id: "layer-mask-circle", index: 87, label: "Circle Clip Mask", group: "layers-export", keywords: "crop frame shape" },
  { id: "layer-mask-clear", index: 88, label: "Clear Clip Mask", group: "layers-export", keywords: "unmask reveal" },
  { id: "layer-lock", index: 89, label: "Lock / Unlock", group: "layers-export", keywords: "freeze protect" },
  { id: "layer-visibility", index: 90, label: "Hide / Show Layer", group: "layers-export", keywords: "eye toggle" },
  { id: "view-grid", index: 91, label: "Grid Overlay", group: "layers-export", keywords: "graph lines" },
  { id: "view-snap", index: 92, label: "Snap-to-Grid", group: "layers-export", keywords: "magnet align" },
  { id: "view-rulers", index: 93, label: "Rulers X/Y", group: "layers-export", keywords: "px measure ticks" },
  { id: "view-safe-area", index: 94, label: "Safe-Area Overlay", group: "layers-export", keywords: "margin bleed trim" },
  { id: "view-guides", index: 95, label: "Center Cross Guides", group: "layers-export", keywords: "crosshair symmetry" },
  { id: "tool-pan", index: 96, label: "Pan Viewport", group: "layers-export", keywords: "hand drag move", isMode: true },
  { id: "exp-svg", index: 97, label: "Export SVG", group: "layers-export", keywords: "vector download" },
  { id: "exp-png", index: 98, label: "Export PNG 2×", group: "layers-export", keywords: "raster image download" },
  { id: "exp-copy-code", index: 99, label: "Copy SVG / CSS Code", group: "layers-export", keywords: "clipboard inspect" },
  { id: "view-inspector", index: 100, label: "Bounds & Spacing Inspector", group: "layers-export", keywords: "metrics x y w h" },
];

export const VECTOR_TOOLS_COUNT = VECTOR_TOOLS_100.length;
