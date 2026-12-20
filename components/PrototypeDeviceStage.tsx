"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  getOrientedDimensions,
  type DeviceOrientation,
  type DevicePreset,
} from "@/src/data/devicePresets";
import {
  buildFilterString,
  type DesignFrame,
  type DesignLayer,
  type PrototypeTransition,
  type PrototypeTrigger,
} from "@/src/lib/design/templateHydrator";

interface PrototypeDeviceStageProps {
  preset: DevicePreset;
  orientation: DeviceOrientation;
  frame: DesignFrame;
  prevFrame: DesignFrame | null;
  transition: PrototypeTransition;
  transitionDurationMs: number;
  maxHeight?: number;
  onNavigate: (
    targetFrameId: string,
    transition: PrototypeTransition,
    trigger: PrototypeTrigger,
    durationMs?: number
  ) => void;
  interactive?: boolean;
}

/**
 * Hardware-accurate prototype stage renderer.
 * Always pass `key={`${preset.id}-${orientation}`}` from the caller so switching
 * iPhone <-> Android <-> Tablet <-> Watch <-> Desktop mounts the exact shell
 * immediately with zero Desktop fallback.
 */
export function PrototypeDeviceStage({
  preset,
  orientation,
  frame,
  prevFrame,
  transition,
  transitionDurationMs,
  maxHeight = 560,
  onNavigate,
  interactive = true,
}: PrototypeDeviceStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>({ w: 680, h: maxHeight });
  const [enteredFrameId, setEnteredFrameId] = useState<string>("");
  const enterActive = enteredFrameId === frame.id;
  const dragStartRef = useRef<{ x: number; y: number; layer: DesignLayer } | null>(null);

  // Measure only the viewport container to compute a uniform scale factor (NEVER alters preset!)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 40 && rect.height > 40) {
        setBoxSize({ w: rect.width, h: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Trigger CSS transition settle every time frame.id changes
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setEnteredFrameId(frame.id));
    return () => window.cancelAnimationFrame(raf);
  }, [frame.id]);

  // Execute "After Delay" triggers automatically during live prototype playback
  useEffect(() => {
    if (!interactive) return;
    const delayLayers = frame.layers.filter(
      (l) => l.visible && l.prototype?.trigger === "delay" && l.prototype.targetFrameId
    );
    if (delayLayers.length === 0) return;

    const timers = delayLayers.map((l) => {
      const p = l.prototype!;
      const wait = Math.max(150, Math.min(30000, p.delayMs ?? 1200));
      return window.setTimeout(() => {
        onNavigate(p.targetFrameId, p.transition, "delay", p.durationMs);
      }, wait);
    });
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [frame, interactive, onNavigate]);

  const oriented = useMemo(
    () => getOrientedDimensions(preset, orientation),
    [preset, orientation]
  );

  // Add chrome allowance so bezel/stand/home-button fit cleanly inside maxHeight & container
  const extraW =
    preset.chrome === "watch-squircle" || preset.chrome === "watch-round"
      ? 48
      : preset.chrome === "macbook-notch"
        ? 90
        : preset.bezelPx * 2 + 12;
  const extraH =
    preset.chrome === "home-button"
      ? 110
      : preset.chrome === "macbook-notch"
        ? 72
        : preset.chrome === "desktop-monitor" || preset.chrome === "ultrawide-monitor"
          ? 88
          : preset.chrome === "watch-squircle" || preset.chrome === "watch-round"
            ? 84
            : preset.bezelPx * 2 + 12;

  const availW = Math.max(180, boxSize.w - 24);
  const availH = Math.max(200, Math.min(maxHeight, boxSize.h > 80 ? boxSize.h - 12 : maxHeight));
  const scale = Math.min(1, availW / (oriented.width + extraW), availH / (oriented.height + extraH));

  const screenW = Math.max(120, Math.round(oriented.width * scale));
  const screenH = Math.max(120, Math.round(oriented.height * scale));
  const bezelScaled = Math.max(4, Math.round(preset.bezelPx * scale));
  const screenRadiusScaled =
    preset.screenRadius >= 9999 ? "9999px" : `${Math.max(2, Math.round(preset.screenRadius * scale))}px`;
  const shellRadiusScaled =
    preset.shellRadius >= 9999 ? "9999px" : `${Math.max(4, Math.round(preset.shellRadius * scale))}px`;

  // Map the frame's normalized artboard cleanly into the active device screen
  const artScaleX = oriented.width / Math.max(1, frame.width);
  const artScaleY = oriented.height / Math.max(1, frame.height);
  const artScale = Math.min(artScaleX, artScaleY);
  const artOffsetX = (oriented.width - frame.width * artScale) / 2;
  const artOffsetY = (oriented.height - frame.height * artScale) / 2;

  const bgCss = frame.bgGradient
    ? `linear-gradient(${frame.bgGradient.angle}deg, ${frame.bgGradient.from}, ${frame.bgGradient.to})`
    : frame.background;

  // Transition style on the artboard container
  const dur = transition === "instant" ? 0 : Math.max(120, Math.min(1200, transitionDurationMs || 300));
  const screenAnimStyle = useMemo<React.CSSProperties>(() => {
    if (transition === "instant" || transition === "smart-animate") return {};
    if (!enterActive) {
      if (transition === "dissolve") return { opacity: 0.1 };
      if (transition === "slide-left" || transition === "push") return { transform: "translateX(26%)", opacity: 0.7 };
      if (transition === "slide-right") return { transform: "translateX(-26%)", opacity: 0.7 };
      if (transition === "slide-up") return { transform: "translateY(28%)", opacity: 0.7 };
    }
    return {
      transform: "translate(0, 0)",
      opacity: 1,
      transition: `transform ${dur}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${dur}ms ease`,
    };
  }, [dur, enterActive, transition]);

  // Lookup matching layer names from previous frame for Smart Animate interpolation
  const prevByName = useMemo(() => {
    const map = new Map<string, DesignLayer>();
    if (prevFrame) {
      for (const l of prevFrame.layers) map.set(l.name.trim().toLowerCase(), l);
    }
    return map;
  }, [prevFrame]);

  const handleLayerPointerDown = (e: React.PointerEvent, l: DesignLayer) => {
    if (!interactive || !l.prototype) return;
    if (l.prototype.trigger === "drag") {
      e.stopPropagation();
      dragStartRef.current = { x: e.clientX, y: e.clientY, layer: l };
    }
  };

  const handleLayerPointerUp = (e: React.PointerEvent) => {
    const start = dragStartRef.current;
    if (!start) return;
    dragStartRef.current = null;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) >= 22 && start.layer.prototype) {
      const p = start.layer.prototype;
      onNavigate(p.targetFrameId, p.transition, "drag", p.durationMs);
    }
  };

  const isPhone = preset.category === "ios" || preset.category === "android";
  const isWatch = preset.category === "wearable";
  const showHomeBar =
    preset.chrome === "dynamic-island" ||
    preset.chrome === "punch-hole" ||
    preset.chrome === "galaxy-ultra";

  return (
    <div
      ref={containerRef}
      className="relative flex w-full flex-col items-center justify-center overflow-hidden select-none"
      style={{ minHeight: Math.min(maxHeight, Math.max(240, screenH + 72)) }}
    >
      {/* Hardware Device Assembly */}
      <div className="relative flex flex-col items-center justify-center">
        {/* Watch Top Strap Hint */}
        {isWatch && (
          <div
            aria-hidden="true"
            className="bg-zinc-800/90 border border-zinc-700/60"
            style={{
              width: Math.round(screenW * 0.56),
              height: Math.max(18, Math.round(28 * scale)),
              borderTopLeftRadius: Math.round(12 * scale),
              borderTopRightRadius: Math.round(12 * scale),
              marginBottom: -Math.round(6 * scale),
            }}
          />
        )}

        {/* Outer Bezel Shell */}
        <div
          className="relative flex flex-col items-center justify-center shadow-[0_28px_70px_rgba(0,0,0,0.55)]"
          style={{
            backgroundColor: preset.frameColor,
            paddingTop: preset.chrome === "home-button" ? Math.round(42 * scale) : bezelScaled,
            paddingBottom: preset.chrome === "home-button" ? Math.round(46 * scale) : bezelScaled,
            paddingLeft: bezelScaled,
            paddingRight: bezelScaled,
            borderRadius: shellRadiusScaled,
            border: `${Math.max(1, Math.round(2 * scale))}px solid rgba(255,255,255,0.18)`,
          }}
        >
          {/* Apple Watch Digital Crown & Side Button */}
          {preset.chrome === "watch-squircle" && (
            <>
              <div
                aria-hidden="true"
                className="absolute bg-zinc-600 border border-zinc-400/50 rounded-r"
                style={{
                  right: -Math.max(4, Math.round(7 * scale)),
                  top: "26%",
                  width: Math.max(4, Math.round(7 * scale)),
                  height: Math.max(18, Math.round(36 * scale)),
                }}
              />
              <div
                aria-hidden="true"
                className="absolute bg-zinc-700 rounded-r"
                style={{
                  right: -Math.max(3, Math.round(5 * scale)),
                  top: "52%",
                  width: Math.max(3, Math.round(5 * scale)),
                  height: Math.max(22, Math.round(44 * scale)),
                }}
              />
            </>
          )}

          {/* Galaxy Watch Side Buttons */}
          {preset.chrome === "watch-round" && (
            <>
              <div
                aria-hidden="true"
                className="absolute bg-zinc-500 rounded-sm"
                style={{
                  right: -Math.max(3, Math.round(6 * scale)),
                  top: "22%",
                  width: Math.max(4, Math.round(7 * scale)),
                  height: Math.max(12, Math.round(24 * scale)),
                  transform: "rotate(-26deg)",
                }}
              />
              <div
                aria-hidden="true"
                className="absolute bg-zinc-500 rounded-sm"
                style={{
                  right: -Math.max(3, Math.round(6 * scale)),
                  bottom: "22%",
                  width: Math.max(4, Math.round(7 * scale)),
                  height: Math.max(12, Math.round(24 * scale)),
                  transform: "rotate(26deg)",
                }}
              />
            </>
          )}

          {/* Side Power/Volume Rails for Phones */}
          {isPhone && (
            <>
              <div
                aria-hidden="true"
                className="absolute bg-zinc-600/80 rounded-l"
                style={{ left: -3, top: "24%", width: 3, height: Math.max(16, Math.round(34 * scale)) }}
              />
              <div
                aria-hidden="true"
                className="absolute bg-zinc-600/80 rounded-l"
                style={{ left: -3, top: "36%", width: 3, height: Math.max(16, Math.round(34 * scale)) }}
              />
              <div
                aria-hidden="true"
                className="absolute bg-zinc-600/80 rounded-r"
                style={{ right: -3, top: "28%", width: 3, height: Math.max(22, Math.round(46 * scale)) }}
              />
            </>
          )}

          {/* iPhone SE Top Speaker */}
          {preset.chrome === "home-button" && (
            <div
              aria-hidden="true"
              className="absolute flex items-center gap-2"
              style={{ top: Math.round(18 * scale) }}
            >
              <span
                className="rounded-full bg-zinc-700"
                style={{ width: Math.max(4, Math.round(6 * scale)), height: Math.max(4, Math.round(6 * scale)) }}
              />
              <span
                className="rounded-full bg-zinc-700"
                style={{ width: Math.max(24, Math.round(42 * scale)), height: Math.max(3, Math.round(4 * scale)) }}
              />
            </div>
          )}

          {/* Tablet Front Camera Dot */}
          {preset.chrome === "tablet-bezel" && (
            <div
              aria-hidden="true"
              className="absolute rounded-full bg-zinc-700 ring-1 ring-zinc-600"
              style={{
                top: Math.max(4, Math.round(7 * scale)),
                width: Math.max(4, Math.round(6 * scale)),
                height: Math.max(4, Math.round(6 * scale)),
              }}
            />
          )}

          {/* Screen Glass */}
          <div
            className="relative overflow-hidden bg-white"
            style={{
              width: screenW,
              height: screenH,
              borderRadius: screenRadiusScaled,
              background: bgCss,
            }}
          >
            {/* Inner Animated Artboard */}
            <div
              onPointerUp={handleLayerPointerUp}
              style={{
                position: "relative",
                width: screenW,
                height: screenH,
                ...screenAnimStyle,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: Math.round(artOffsetX * scale),
                  top: Math.round(artOffsetY * scale),
                  width: frame.width,
                  height: frame.height,
                  transform: `scale(${artScale * scale})`,
                  transformOrigin: "top left",
                }}
              >
                {frame.layers
                  .filter((l) => l.visible)
                  .sort((a, b) => a.zIndex - b.zIndex)
                  .map((l) => {
                    const prev =
                      transition === "smart-animate"
                        ? prevByName.get(l.name.trim().toLowerCase())
                        : undefined;
                    const usePrev = Boolean(prev && !enterActive);
                    const lx = usePrev ? prev!.x : l.x;
                    const ly = usePrev ? prev!.y : l.y;
                    const lw = usePrev ? prev!.w : l.w;
                    const lh = usePrev ? prev!.h : l.h;
                    const lOp = usePrev ? prev!.opacity : l.opacity;
                    const lRot = usePrev ? prev!.rotation : l.rotation;
                    const lRad = usePrev ? prev!.radius : l.radius;
                    const hasProto = interactive && Boolean(l.prototype?.targetFrameId || l.prototype?.trigger === "back");

                    return (
                      <div
                        key={l.id}
                        role={hasProto ? "button" : undefined}
                        tabIndex={hasProto ? 0 : undefined}
                        title={
                          hasProto && l.prototype
                            ? `${l.prototype.trigger === "delay" ? `Auto after ${l.prototype.delayMs ?? 1200}ms` : l.prototype.trigger.toUpperCase()} · ${l.prototype.transition}`
                            : undefined
                        }
                        onClick={(e) => {
                          if (!interactive || !l.prototype) return;
                          if (l.prototype.trigger === "click" || l.prototype.trigger === "back") {
                            e.stopPropagation();
                            onNavigate(
                              l.prototype.targetFrameId,
                              l.prototype.transition,
                              l.prototype.trigger,
                              l.prototype.durationMs
                            );
                          }
                        }}
                        onMouseEnter={() => {
                          if (!interactive || !l.prototype) return;
                          if (l.prototype.trigger === "hover") {
                            onNavigate(
                              l.prototype.targetFrameId,
                              l.prototype.transition,
                              "hover",
                              l.prototype.durationMs
                            );
                          }
                        }}
                        onPointerDown={(e) => handleLayerPointerDown(e, l)}
                        onKeyDown={(e) => {
                          if ((e.key === "Enter" || e.key === " ") && hasProto && l.prototype) {
                            e.preventDefault();
                            onNavigate(
                              l.prototype.targetFrameId,
                              l.prototype.transition,
                              l.prototype.trigger,
                              l.prototype.durationMs
                            );
                          }
                        }}
                        style={{
                          position: "absolute",
                          left: lx,
                          top: ly,
                          width: lw,
                          height: lh,
                          zIndex: l.zIndex,
                          opacity: lOp,
                          mixBlendMode: l.blendMode,
                          transform: lRot ? `rotate(${lRot}deg)` : undefined,
                          filter: buildFilterString(l.adjustments),
                          boxShadow: l.shadow ? "0 12px 30px rgba(15,23,42,0.28)" : undefined,
                          overflow: l.clipMask ? "hidden" : "visible",
                          borderRadius: l.kind === "circle" ? "9999px" : lRad,
                          background:
                            l.kind === "rect" || l.kind === "circle" || l.kind === "line"
                              ? l.fill
                              : "transparent",
                          border:
                            l.strokeWidth > 0 && l.stroke !== "transparent" && l.kind !== "text"
                              ? `${l.strokeWidth}px solid ${l.stroke}`
                              : undefined,
                          cursor: hasProto ? "pointer" : "default",
                          transition:
                            transition === "smart-animate"
                              ? `left ${dur}ms cubic-bezier(0.22,1,0.36,1), top ${dur}ms cubic-bezier(0.22,1,0.36,1), width ${dur}ms cubic-bezier(0.22,1,0.36,1), height ${dur}ms cubic-bezier(0.22,1,0.36,1), opacity ${dur}ms ease, transform ${dur}ms ease, border-radius ${dur}ms ease`
                              : undefined,
                        }}
                      >
                        {l.kind === "text" && (
                          <div
                            style={{
                              width: "100%",
                              height: "100%",
                              color: l.fill,
                              fontSize: l.fontSize || 24,
                              fontWeight: l.fontWeight || "600",
                              fontFamily: l.fontFamily || "Inter, system-ui, sans-serif",
                              lineHeight: l.lineHeight || 1.2,
                              letterSpacing: l.letterSpacing ? `${l.letterSpacing}px` : undefined,
                              textAlign: l.textAlign || "left",
                              whiteSpace: "pre-wrap",
                              wordBreak: "break-word",
                              WebkitTextStroke:
                                l.textStroke && l.textStrokeWidth
                                  ? `${l.textStrokeWidth}px ${l.textStroke}`
                                  : undefined,
                            }}
                          >
                            {l.text}
                          </div>
                        )}
                        {(l.kind === "image" || l.kind === "raster") && l.imageDataUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={l.imageDataUrl}
                            alt={l.name}
                            draggable={false}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: l.kind === "image" ? "cover" : "fill",
                              pointerEvents: "none",
                            }}
                          />
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Hardware Chrome Overlays (NEVER affect underlying artboard coords) */}
            {preset.chrome === "dynamic-island" && orientation === "portrait" && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-black shadow-inner flex items-center justify-end pr-2"
                style={{
                  top: Math.max(4, Math.round(11 * scale)),
                  width: Math.max(44, Math.round(118 * scale)),
                  height: Math.max(14, Math.round(32 * scale)),
                }}
              >
                <span
                  className="rounded-full bg-zinc-900 ring-1 ring-zinc-700"
                  style={{ width: Math.max(4, Math.round(10 * scale)), height: Math.max(4, Math.round(10 * scale)) }}
                />
              </div>
            )}

            {(preset.chrome === "punch-hole" || preset.chrome === "galaxy-ultra") && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-black ring-1 ring-zinc-700"
                style={{
                  top: Math.max(4, Math.round(11 * scale)),
                  width: Math.max(6, Math.round(13 * scale)),
                  height: Math.max(6, Math.round(13 * scale)),
                }}
              />
            )}

            {preset.chrome === "macbook-notch" && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-b-lg bg-zinc-950"
                style={{
                  width: Math.max(60, Math.round(180 * scale)),
                  height: Math.max(10, Math.round(24 * scale)),
                }}
              />
            )}

            {showHomeBar && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-zinc-900/60"
                style={{
                  bottom: Math.max(4, Math.round(8 * scale)),
                  width: Math.max(48, Math.round(134 * scale)),
                  height: Math.max(3, Math.round(5 * scale)),
                }}
              />
            )}
          </div>

          {/* iPhone SE Home Button */}
          {preset.chrome === "home-button" && (
            <div
              aria-hidden="true"
              className="absolute rounded-full border-2 border-zinc-600/80 bg-zinc-900"
              style={{
                bottom: Math.round(9 * scale),
                width: Math.max(20, Math.round(30 * scale)),
                height: Math.max(20, Math.round(30 * scale)),
              }}
            />
          )}
        </div>

        {/* MacBook Base Hinge */}
        {preset.chrome === "macbook-notch" && (
          <div className="flex flex-col items-center">
            <div
              aria-hidden="true"
              className="rounded-b-xl bg-gradient-to-b from-zinc-400 to-zinc-600 shadow-lg flex items-start justify-center"
              style={{
                width: Math.round(screenW * 1.12),
                height: Math.max(10, Math.round(16 * scale)),
              }}
            >
              <div
                className="rounded-b bg-zinc-700/70"
                style={{ width: Math.round(screenW * 0.14), height: Math.max(3, Math.round(5 * scale)) }}
              />
            </div>
          </div>
        )}

        {/* Desktop / Ultrawide Monitor Stand */}
        {(preset.chrome === "desktop-monitor" || preset.chrome === "ultrawide-monitor") && (
          <div aria-hidden="true" className="flex flex-col items-center">
            <div
              className="bg-gradient-to-b from-zinc-700 to-zinc-800"
              style={{
                width: Math.max(28, Math.round(76 * scale)),
                height: Math.max(16, Math.round(44 * scale)),
              }}
            />
            <div
              className="rounded-full bg-zinc-700 shadow-md"
              style={{
                width: Math.max(76, Math.round(180 * scale)),
                height: Math.max(5, Math.round(10 * scale)),
              }}
            />
          </div>
        )}

        {/* Watch Bottom Strap Hint */}
        {isWatch && (
          <div
            aria-hidden="true"
            className="bg-zinc-800/90 border border-zinc-700/60"
            style={{
              width: Math.round(screenW * 0.56),
              height: Math.max(18, Math.round(28 * scale)),
              borderBottomLeftRadius: Math.round(12 * scale),
              borderBottomRightRadius: Math.round(12 * scale),
              marginTop: -Math.round(6 * scale),
            }}
          />
        )}
      </div>

      {/* Accurate Device Spec Footer Badge */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-zinc-300">
        <span className="rounded bg-white/10 px-2 py-0.5 font-semibold text-white">
          {preset.shortLabel}
        </span>
        <span className="tabular-nums opacity-80">
          {oriented.width}×{oriented.height} · {orientation}
        </span>
        <span className="opacity-70">{Math.round(scale * 100)}% fit</span>
      </div>
    </div>
  );
}
