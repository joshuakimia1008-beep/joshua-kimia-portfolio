"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export type DirectionalCursorSpring = {
  stiffness?: number;
  damping?: number;
  mass?: number;
  restDelta?: number;
};

export type DirectionalCursorProps = {
  /** Disable the custom cursor on mobile viewports (< 768px) and touch-only devices. */
  hideOnMobile?: boolean;
  /** Disable the custom cursor on tablet viewports (768px–1023px) and touch-only devices. */
  hideOnTablet?: boolean;
  /** Keep the native browser cursor visible alongside the custom cursor. */
  keepBrowserCursor?: boolean;
  /** Preserve the native I-beam cursor over text inputs and editable elements. */
  keepTextCursor?: boolean;
  /** Preserve the native pointer/grab cursor over links, buttons, and draggable stages. */
  keepPointerCursor?: boolean;
  /** Control mode: "beginner" derives physics from followSpeed; "advanced" uses explicit spring settings. */
  controlMode?: "beginner" | "advanced";
  /** Follow speed (1–100) used when controlMode is "beginner". */
  followSpeed?: number;
  /** Explicit spring physics used when controlMode is "advanced". */
  spring?: DirectionalCursorSpring;
  /** Rendered cursor size in pixels. */
  cursorSize?: number;
  /** Morph glass tint & luminance dynamically to match each portfolio section and backdrop. */
  adaptiveColor?: boolean;
  /** Render customSvgCode instead of the built-in crystal glass directional arrow. */
  useCustomSvg?: boolean;
  /** Full <svg> markup used when useCustomSvg is true (sanitized before rendering). */
  customSvgCode?: string;
  /** Route prefixes where the custom cursor is completely disabled. */
  excludePaths?: string[];
};

type ResolvedSpring = {
  stiffness: number;
  damping: number;
  mass: number;
  restDelta: number;
};

type RGB = [number, number, number];

type SectionPalette = {
  primary: RGB;
  secondary: RGB;
  accent: RGB;
  forceDarkSurface?: boolean;
};

type DualPalette = {
  light: SectionPalette;
  dark: SectionPalette;
};

const BASE_CURSOR_SIZE = 34;
const DEFAULT_EXCLUDE_PATHS = ["/admin", "/login"];

/** Curated crystal glass palettes mapped directly to the portfolio's section accents. */
const SECTION_PALETTES: Record<string, DualPalette> = {
  home: {
    light: {
      primary: [29, 78, 216], // #1d4ed8 royal cobalt
      secondary: [14, 165, 233], // #0ea5e9 crystal sky
      accent: [96, 165, 250], // #60a5fa luminous sapphire
    },
    dark: {
      primary: [96, 165, 250], // #60a5fa sapphire mist
      secondary: [56, 189, 248], // #38bdf8 sky prism
      accent: [115, 221, 244], // #73ddf4 cyan glint
    },
  },
  about: {
    light: {
      primary: [15, 118, 110], // #0f766e deep seafoam
      secondary: [71, 123, 115], // #477b73 section teal
      accent: [45, 212, 191], // #2dd4bf emerald quartz
    },
    dark: {
      primary: [45, 212, 191], // #2dd4bf seafoam crystal
      secondary: [94, 234, 212], // #5eead4 aqua glass
      accent: [153, 246, 228], // #99f6e4 mist glint
    },
  },
  skills: {
    light: {
      primary: [79, 70, 229], // #4f46e5 royal indigo
      secondary: [98, 103, 168], // #6267a8 section periwinkle
      accent: [129, 140, 248], // #818cf8 iris sheen
    },
    dark: {
      primary: [129, 140, 248], // #818cf8 luminous indigo
      secondary: [165, 180, 252], // #a5b4fc periwinkle glass
      accent: [199, 210, 254], // #c7d2fe pearl iris
    },
  },
  certifications: {
    light: {
      primary: [14, 116, 144], // #0e7490 cerulean quartz
      secondary: [77, 126, 139], // #4d7e8b section slate-cyan
      accent: [34, 211, 238], // #22d3ee glacier gleam
    },
    dark: {
      primary: [34, 211, 238], // #22d3ee glacier cyan
      secondary: [115, 221, 244], // #73ddf4 luminous ice
      accent: [186, 242, 255], // #baf2ff diamond cyan
    },
  },
  work: {
    light: {
      primary: [37, 99, 235], // #2563eb sapphire
      secondary: [65, 111, 203], // #416fcb section blue
      accent: [96, 165, 250], // #60a5fa bright azure
    },
    dark: {
      primary: [96, 165, 250], // #60a5fa sapphire glass
      secondary: [147, 197, 253], // #93c5fd ice sapphire
      accent: [125, 211, 252], // #7dd3fc sky crystal
    },
  },
  experience: {
    light: {
      primary: [51, 92, 133], // #335c85 steel sapphire
      secondary: [88, 115, 149], // #587395 section slate-blue
      accent: [100, 149, 196], // #6495c4 brushed silver-blue
    },
    dark: {
      primary: [127, 179, 230], // #7fb3e6 steel mist
      secondary: [147, 197, 253], // #93c5fd crystal blue
      accent: [203, 213, 225], // #cbd5e1 silver pearl
    },
  },
  contact: {
    light: {
      primary: [3, 105, 161], // #0369a1 ocean azure
      secondary: [66, 111, 142], // #426f8e section steel-teal
      accent: [56, 189, 248], // #38bdf8 luminous sky
    },
    dark: {
      primary: [56, 189, 248], // #38bdf8 ocean crystal
      secondary: [103, 212, 239], // #67d4ef mist cyan
      accent: [186, 230, 253], // #bae6fd ice pearl
    },
  },
  "site-footer": {
    light: {
      primary: [115, 221, 244], // #73ddf4 aurora cyan (footer is always dark)
      secondary: [147, 197, 253], // #93c5fd pearl sapphire
      accent: [224, 242, 254], // #e0f2fe starlight ice
      forceDarkSurface: true,
    },
    dark: {
      primary: [115, 221, 244], // #73ddf4 aurora cyan
      secondary: [165, 180, 252], // #a5b4fc starlight indigo
      accent: [224, 242, 254], // #e0f2fe diamond pearl
      forceDarkSurface: true,
    },
  },
  default: {
    light: {
      primary: [29, 78, 216],
      secondary: [77, 126, 139],
      accent: [56, 189, 248],
    },
    dark: {
      primary: [96, 165, 250],
      secondary: [115, 221, 244],
      accent: [186, 230, 253],
    },
  },
};

const PALETTE_SELECTOR = [
  "#home",
  "#about",
  "#skills",
  "#certifications",
  "#work",
  "#experience",
  "#contact",
  "#site-footer",
].join(", ");

const TEXT_CURSOR_SELECTOR = [
  'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="color"]):not([type="image"])',
  "textarea",
  '[contenteditable="true"]',
  '[contenteditable=""]',
].join(", ");

const POINTER_CURSOR_SELECTOR = [
  "a[href]",
  "button:not(:disabled)",
  '[role="button"]:not([aria-disabled="true"])',
  "select:not(:disabled)",
  "summary",
  "label[for]",
  'input[type="checkbox"]:not(:disabled)',
  'input[type="radio"]:not(:disabled)',
  'input[type="submit"]:not(:disabled)',
  'input[type="button"]:not(:disabled)',
  'input[type="reset"]:not(:disabled)',
  'input[type="file"]:not(:disabled)',
  'input[type="range"]:not(:disabled)',
  ".credential-card:not(.is-active)",
].join(", ");

const DRAG_CURSOR_SELECTOR = [
  ".credential-stage",
  ".credential-card.is-active",
  ".cert-3d-stage canvas",
].join(", ");

const FORBIDDEN_SVG_TAGS = new Set([
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
  "style",
]);

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function lerpRgb(target: RGB, goal: RGB, t: number): void {
  target[0] = lerp(target[0], goal[0], t);
  target[1] = lerp(target[1], goal[1], t);
  target[2] = lerp(target[2], goal[2], t);
}

function rgbDiff(a: RGB, b: RGB): number {
  return (
    Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])
  );
}

function rgba(rgb: RGB, alpha: number): string {
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${alpha.toFixed(3)})`;
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function positiveMod(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

function shortestAngleDelta(from: number, to: number): number {
  return positiveMod(to - from + 540, 360) - 180;
}

function isExcludedPath(pathname: string | null, excludePaths: string[]): boolean {
  if (!pathname) return false;
  return excludePaths.some((prefix) => {
    const normalized =
      prefix.length > 1 && prefix.endsWith("/") ? prefix.slice(0, -1) : prefix;
    return pathname === normalized || pathname.startsWith(`${normalized}/`);
  });
}

function isDocumentDark(): boolean {
  return document.documentElement.dataset.theme === "dark";
}

function getSectionKey(target: EventTarget | null, pathname: string | null): string {
  if (target instanceof Element) {
    const section = target.closest(PALETTE_SELECTOR);
    if (section?.id && SECTION_PALETTES[section.id]) {
      return section.id;
    }
  }
  if (pathname?.startsWith("/certifications")) return "certifications";
  return "home";
}

function resolveSpring(
  controlMode: "beginner" | "advanced",
  followSpeed: number,
  spring?: DirectionalCursorSpring,
): ResolvedSpring {
  if (controlMode === "advanced") {
    return {
      stiffness: clamp(spring?.stiffness ?? 460, 20, 2400),
      damping: clamp(spring?.damping ?? 32, 4, 240),
      mass: clamp(spring?.mass ?? 0.6, 0.1, 10),
      restDelta: clamp(spring?.restDelta ?? 0.01, 0.001, 2),
    };
  }

  const normalized = clamp(followSpeed, 1, 100) / 100;
  const stiffness = 110 + normalized * 540;
  const mass = 0.95 - normalized * 0.45;
  const dampingRatio = 0.82 + normalized * 0.14;
  const damping = 2 * Math.sqrt(stiffness * mass) * dampingRatio;

  return {
    stiffness,
    damping,
    mass,
    restDelta: 0.01,
  };
}

function sanitizeSvgMarkup(rawSvg: string): string | null {
  if (typeof window === "undefined") return null;
  const trimmed = rawSvg.trim();
  if (!trimmed) return null;

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, "image/svg+xml");
    if (doc.querySelector("parsererror")) return null;

    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== "svg") return null;

    const elements = Array.from(root.querySelectorAll("*"));
    for (const el of elements) {
      const tag = el.tagName.toLowerCase();
      if (FORBIDDEN_SVG_TAGS.has(tag)) {
        el.remove();
        continue;
      }
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const value = attr.value.trim().toLowerCase();
        if (name.startsWith("on")) {
          el.removeAttribute(attr.name);
        } else if (
          (name === "href" || name === "xlink:href") &&
          !value.startsWith("#")
        ) {
          el.removeAttribute(attr.name);
        }
      }
    }

    for (const attr of Array.from(root.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on")) {
        root.removeAttribute(attr.name);
      }
    }

    root.setAttribute("width", "100%");
    root.setAttribute("height", "100%");
    root.setAttribute("aria-hidden", "true");
    root.setAttribute("focusable", "false");

    return new XMLSerializer().serializeToString(root);
  } catch {
    return null;
  }
}

export default function DirectionalCursor({
  hideOnMobile = true,
  hideOnTablet = true,
  keepBrowserCursor = false,
  keepTextCursor = true,
  keepPointerCursor = true,
  controlMode = "beginner",
  followSpeed = 72,
  spring,
  cursorSize = BASE_CURSOR_SIZE,
  adaptiveColor = true,
  useCustomSvg = false,
  customSvgCode = "",
  excludePaths = DEFAULT_EXCLUDE_PATHS,
}: DirectionalCursorProps) {
  const pathname = usePathname();
  const rawId = useId();
  const gradId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

  const excludePathsKey = excludePaths.join("\n");
  const excluded = useMemo(
    () =>
      isExcludedPath(pathname, excludePathsKey ? excludePathsKey.split("\n") : []),
    [pathname, excludePathsKey],
  );

  const [enabled, setEnabled] = useState(false);
  const [sanitizedSvg, setSanitizedSvg] = useState<string | null>(null);

  const cursorRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const pulseRef = useRef<HTMLSpanElement>(null);
  const sizeRef = useRef(clamp(cursorSize, 16, 96));
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const pathnameRef = useRef(pathname);
  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const springStiffness = spring?.stiffness;
  const springDamping = spring?.damping;
  const springMass = spring?.mass;
  const springRestDelta = spring?.restDelta;

  const resolvedSpring = useMemo(
    () =>
      resolveSpring(controlMode, followSpeed, {
        stiffness: springStiffness,
        damping: springDamping,
        mass: springMass,
        restDelta: springRestDelta,
      }),
    [
      controlMode,
      followSpeed,
      springStiffness,
      springDamping,
      springMass,
      springRestDelta,
    ],
  );

  // Sync dynamic cursor size without restarting the animation loop.
  useEffect(() => {
    sizeRef.current = clamp(cursorSize, 16, 96);
    wakeLoopRef.current?.();
  }, [cursorSize]);

  // Sanitize custom SVG on the client when enabled.
  useEffect(() => {
    if (!useCustomSvg || !customSvgCode.trim()) {
      setSanitizedSvg(null);
      return;
    }
    setSanitizedSvg(sanitizeSvgMarkup(customSvgCode));
  }, [useCustomSvg, customSvgCode]);

  // Evaluate route exclusions, pointer capabilities, viewport size, and reduced motion.
  useEffect(() => {
    if (excluded) {
      setEnabled(false);
      return;
    }

    const finePointerMq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileMq = window.matchMedia("(max-width: 767px)");
    const tabletMq = window.matchMedia("(min-width: 768px) and (max-width: 1023px)");

    const sync = () => {
      const blockedByViewport =
        (hideOnMobile && mobileMq.matches) || (hideOnTablet && tabletMq.matches);
      setEnabled(
        finePointerMq.matches && !reducedMotionMq.matches && !blockedByViewport,
      );
    };

    sync();

    finePointerMq.addEventListener("change", sync);
    reducedMotionMq.addEventListener("change", sync);
    mobileMq.addEventListener("change", sync);
    tabletMq.addEventListener("change", sync);

    return () => {
      finePointerMq.removeEventListener("change", sync);
      reducedMotionMq.removeEventListener("change", sync);
      mobileMq.removeEventListener("change", sync);
      tabletMq.removeEventListener("change", sync);
    };
  }, [excluded, hideOnMobile, hideOnTablet]);

  // Manage global browser-cursor CSS state cleanly on <html>.
  useEffect(() => {
    const root = document.documentElement;
    if (!enabled || keepBrowserCursor) {
      root.classList.remove("dc-active", "dc-keep-text", "dc-keep-pointer");
      return;
    }

    root.classList.add("dc-active");
    root.classList.toggle("dc-keep-text", keepTextCursor);
    root.classList.toggle("dc-keep-pointer", keepPointerCursor);

    return () => {
      root.classList.remove("dc-active", "dc-keep-text", "dc-keep-pointer");
    };
  }, [enabled, keepBrowserCursor, keepTextCursor, keepPointerCursor]);

  // Physics-driven animation loop + adaptive liquid glass color engine.
  useEffect(() => {
    if (!enabled) return;

    const cursorEl = cursorRef.current;
    const innerEl = innerRef.current;
    const pulseEl = pulseRef.current;
    if (!cursorEl || !innerEl) return;

    let rafId = 0;
    let lastTime = 0;

    let hasPointer = false;
    let pointerInside = false;
    let hiddenForNativeCursor = false;
    let hiddenForTouch = false;
    let pressed = false;
    let lastTarget: EventTarget | null = null;

    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;

    let angle = 0;
    let angleVel = 0;
    let targetAngle = 0;

    let stretch = 0;
    let opacity = 0;
    let visualScale = 0.55;
    let pressScale = 1;
    let currentSizeScale = sizeRef.current / BASE_CURSOR_SIZE;
    let glowBoost = 0;

    // One-shot click crystal ripple (0 = idle, >0..1 = expanding ring).
    let pulseProgress = 0;
    let pulseActive = false;

    // Live RGB interpolation state for majestic section-to-section color shifts.
    const resolveGoalPalette = (sectionKey: string) => {
      const dark = isDocumentDark();
      const key = adaptiveColor ? sectionKey : "default";
      const entry = SECTION_PALETTES[key] ?? SECTION_PALETTES.default;
      const palette = dark ? entry.dark : entry.light;
      return {
        palette,
        darkSurface: dark || palette.forceDarkSurface ? 1 : 0,
      };
    };

    let currentSection = adaptiveColor
      ? pathnameRef.current?.startsWith("/certifications")
        ? "certifications"
        : "home"
      : "default";

    const initialGoal = resolveGoalPalette(currentSection);
    const curPrimary: RGB = [...initialGoal.palette.primary];
    const curSecondary: RGB = [...initialGoal.palette.secondary];
    const curAccent: RGB = [...initialGoal.palette.accent];
    let curDarkSurface = initialGoal.darkSurface;

    let goalPrimary: RGB = [...initialGoal.palette.primary];
    let goalSecondary: RGB = [...initialGoal.palette.secondary];
    let goalAccent: RGB = [...initialGoal.palette.accent];
    let goalDarkSurface = initialGoal.darkSurface;

    const WHITE: RGB = [255, 255, 255];
    const DEEP_NAVY: RGB = [11, 31, 58];
    const PURE_BLACK: RGB = [4, 12, 24];

    const shouldHideForTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      if (target.closest("iframe")) return true;
      if (keepBrowserCursor) return false;
      if (keepTextCursor && target.closest(TEXT_CURSOR_SELECTOR)) return true;
      if (
        keepPointerCursor &&
        (target.closest(POINTER_CURSOR_SELECTOR) ||
          target.closest(DRAG_CURSOR_SELECTOR))
      ) {
        return true;
      }
      return false;
    };

    const syncPaletteFromTarget = (target: EventTarget | null) => {
      const nextSection = adaptiveColor
        ? getSectionKey(target, pathnameRef.current)
        : "default";
      currentSection = nextSection;
      const { palette, darkSurface } = resolveGoalPalette(nextSection);
      goalPrimary = [...palette.primary];
      goalSecondary = [...palette.secondary];
      goalAccent = [...palette.accent];
      goalDarkSurface = darkSurface;
    };

    const applyGlassColors = () => {
      // Shift tint subtly toward luminous accent while gliding rapidly.
      const primary = mixRgb(curPrimary, curAccent, glowBoost * 0.24);
      const secondary = mixRgb(curSecondary, WHITE, glowBoost * 0.14);
      const accent = curAccent;

      // Directional lighting: upper/lower crystal facets catch overhead light as the dart rotates.
      const rad = (angle * Math.PI) / 180;
      const lightBias = Math.sin(rad + 0.65); // -1..1
      const topGlint = clamp(0.5 + lightBias * 0.16 + glowBoost * 0.12, 0.26, 0.84);
      const bottomDepth = clamp(0.32 - lightBias * 0.1 + glowBoost * 0.1, 0.16, 0.56);

      const d = curDarkSurface; // 0 = light paper surface, 1 = dark surface / footer

      // Glass body translucent base (behind SVG facets, refracting page via backdrop-filter).
      const glassTop = rgba(
        mixRgb(WHITE, secondary, lerp(0.28, 0.2, d)),
        lerp(0.62, 0.34, d),
      );
      const glassMid = rgba(primary, lerp(0.28, 0.22, d));
      const glassBottom = rgba(
        mixRgb(primary, secondary, 0.55),
        lerp(0.42, 0.34, d),
      );

      // Upper crystal facet specular wash.
      const facetTopA = rgba(WHITE, lerp(topGlint * 0.86, topGlint * 0.54, d));
      const facetTopB = rgba(
        mixRgb(secondary, accent, 0.45),
        lerp(0.24, 0.2, d),
      );

      // Lower crystal facet chromatic refraction wash.
      const facetBottomA = rgba(
        mixRgb(primary, DEEP_NAVY, lerp(0.18, 0, d)),
        lerp(bottomDepth + 0.1, bottomDepth, d),
      );
      const facetBottomB = rgba(
        accent,
        lerp(0.26 + glowBoost * 0.18, 0.32 + glowBoost * 0.2, d),
      );

      // Iridescent Fresnel rim stroke — sharp on both pure white and pure black.
      const rimA = rgba(
        mixRgb(primary, DEEP_NAVY, lerp(0.28, 0, d)),
        lerp(0.84, 0.78, d),
      );
      const rimPeak = rgba(WHITE, lerp(0.96, 0.94, d));
      const rimB = rgba(
        mixRgb(accent, secondary, 0.4),
        lerp(0.88, 0.92, d),
      );

      // Subtle inner refraction wall highlight.
      const innerEdge = rgba(WHITE, lerp(0.62, 0.42, d));

      // Center chiseled spine highlight.
      const spineStart = rgba(accent, lerp(0.55, 0.65, d));
      const spineTip = rgba(WHITE, lerp(0.96, 0.98, d));

      // Optical jewel core.
      const coreColor = rgba(mixRgb(accent, WHITE, lerp(0.25, 0.5, d)), 0.96);
      const coreHalo = rgba(accent, lerp(0.48, 0.68, d));

      // Soft ambient aura glow & grounded cast shadow.
      const auraA = rgba(accent, lerp(0.28 + glowBoost * 0.2, 0.34 + glowBoost * 0.24, d));
      const auraB = rgba(secondary, lerp(0.14 + glowBoost * 0.1, 0.18 + glowBoost * 0.12, d));
      const castShadow = rgba(
        mixRgb(DEEP_NAVY, PURE_BLACK, d),
        lerp(0.24, 0.52, d),
      );

      cursorEl.style.setProperty("--dc-glass-top", glassTop);
      cursorEl.style.setProperty("--dc-glass-mid", glassMid);
      cursorEl.style.setProperty("--dc-glass-bottom", glassBottom);
      cursorEl.style.setProperty("--dc-facet-top-a", facetTopA);
      cursorEl.style.setProperty("--dc-facet-top-b", facetTopB);
      cursorEl.style.setProperty("--dc-facet-bottom-a", facetBottomA);
      cursorEl.style.setProperty("--dc-facet-bottom-b", facetBottomB);
      cursorEl.style.setProperty("--dc-rim-a", rimA);
      cursorEl.style.setProperty("--dc-rim-peak", rimPeak);
      cursorEl.style.setProperty("--dc-rim-b", rimB);
      cursorEl.style.setProperty("--dc-inner-edge", innerEdge);
      cursorEl.style.setProperty("--dc-spine-start", spineStart);
      cursorEl.style.setProperty("--dc-spine-tip", spineTip);
      cursorEl.style.setProperty("--dc-core", coreColor);
      cursorEl.style.setProperty("--dc-core-halo", coreHalo);
      cursorEl.style.setProperty("--dc-aura-a", auraA);
      cursorEl.style.setProperty("--dc-aura-b", auraB);
      cursorEl.style.setProperty("--dc-cast-shadow", castShadow);
      cursorEl.style.setProperty("--dc-pulse-color", rgba(accent, lerp(0.65, 0.8, d)));
    };

    const { stiffness, damping, mass, restDelta } = resolvedSpring;
    const naturalFreq = Math.sqrt(stiffness / mass);
    const angleStiffness = 260;
    const angleDamping = 28;
    const angleMass = 0.7;

    const applyStyles = () => {
      cursorEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%)`;
      cursorEl.style.setProperty("--dc-opacity", opacity.toFixed(3));
      cursorEl.style.visibility = opacity > 0.004 || pulseActive ? "visible" : "hidden";

      const scaleX = visualScale * currentSizeScale * pressScale * (1 + stretch);
      const scaleY =
        visualScale * currentSizeScale * pressScale * (1 - stretch * 0.36);
      innerEl.style.transform = `rotate(${angle.toFixed(2)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;

      if (pulseEl) {
        if (pulseActive) {
          const eased = 1 - Math.pow(1 - pulseProgress, 3);
          const pScale = 0.45 + eased * 1.45;
          const pOpacity = (1 - pulseProgress) * 0.82;
          pulseEl.style.transform = `translate(-50%, -50%) scale(${pScale.toFixed(3)})`;
          pulseEl.style.opacity = pOpacity.toFixed(3);
        } else {
          pulseEl.style.opacity = "0";
        }
      }

      applyGlassColors();
    };

    const step = (now: number) => {
      if (!lastTime) lastTime = now;
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;

      if (dt > 0) {
        const substeps = clamp(Math.ceil((dt * naturalFreq) / 0.35), 1, 8);
        const subDt = dt / substeps;

        for (let i = 0; i < substeps; i++) {
          const ax = (stiffness * (targetX - x) - damping * vx) / mass;
          const ay = (stiffness * (targetY - y) - damping * vy) / mass;
          vx += ax * subDt;
          vy += ay * subDt;
          x += vx * subDt;
          y += vy * subDt;

          const speed = Math.hypot(vx, vy);
          if (speed > 40) {
            const heading = (Math.atan2(vy, vx) * 180) / Math.PI;
            targetAngle = angle + shortestAngleDelta(angle, heading);
          }

          const angleForce =
            angleStiffness * shortestAngleDelta(angle, targetAngle) -
            angleDamping * angleVel;
          angleVel += (angleForce / angleMass) * subDt;
          angle += angleVel * subDt;
        }

        const speed = Math.hypot(vx, vy);
        const targetStretch = clamp((speed / 2400) * 0.24, 0, 0.24);
        stretch += (targetStretch - stretch) * (1 - Math.exp(-18 * dt));

        const targetGlowBoost = clamp(speed / 1600, 0, 1);
        glowBoost += (targetGlowBoost - glowBoost) * (1 - Math.exp(-8 * dt));

        // Smooth organic color & dark-surface morphing between sections/themes.
        const colorLerp = 1 - Math.exp(-5.2 * dt);
        lerpRgb(curPrimary, goalPrimary, colorLerp);
        lerpRgb(curSecondary, goalSecondary, colorLerp);
        lerpRgb(curAccent, goalAccent, colorLerp);
        curDarkSurface += (goalDarkSurface - curDarkSurface) * (1 - Math.exp(-6.5 * dt));

        const isVisible =
          hasPointer &&
          pointerInside &&
          !hiddenForNativeCursor &&
          !hiddenForTouch;
        const targetOpacity = isVisible ? 1 : 0;
        const targetVisualScale = isVisible ? 1 : 0.42;
        const targetPressScale = pressed && isVisible ? 0.82 : 1;
        const targetSizeScale = sizeRef.current / BASE_CURSOR_SIZE;

        const fadeRate = isVisible ? 18 : 22;
        const fadeLerp = 1 - Math.exp(-fadeRate * dt);
        opacity += (targetOpacity - opacity) * fadeLerp;
        visualScale += (targetVisualScale - visualScale) * fadeLerp;

        pressScale += (targetPressScale - pressScale) * (1 - Math.exp(-26 * dt));
        currentSizeScale +=
          (targetSizeScale - currentSizeScale) * (1 - Math.exp(-16 * dt));

        if (pulseActive) {
          pulseProgress += dt / 0.46;
          if (pulseProgress >= 1) {
            pulseProgress = 0;
            pulseActive = false;
          }
        }

        applyStyles();

        const colorsSettled =
          rgbDiff(curPrimary, goalPrimary) < 0.7 &&
          rgbDiff(curSecondary, goalSecondary) < 0.7 &&
          rgbDiff(curAccent, goalAccent) < 0.7 &&
          Math.abs(curDarkSurface - goalDarkSurface) < 0.005;

        const settled =
          !pulseActive &&
          colorsSettled &&
          Math.abs(targetX - x) < restDelta &&
          Math.abs(targetY - y) < restDelta &&
          Math.abs(vx) < restDelta * 2 &&
          Math.abs(vy) < restDelta * 2 &&
          Math.abs(shortestAngleDelta(angle, targetAngle)) < 0.08 &&
          Math.abs(angleVel) < 0.5 &&
          Math.abs(targetStretch - stretch) < 0.002 &&
          Math.abs(targetGlowBoost - glowBoost) < 0.005 &&
          Math.abs(targetOpacity - opacity) < 0.004 &&
          Math.abs(targetVisualScale - visualScale) < 0.004 &&
          Math.abs(targetPressScale - pressScale) < 0.004 &&
          Math.abs(targetSizeScale - currentSizeScale) < 0.004;

        if (settled) {
          x = targetX;
          y = targetY;
          vx = 0;
          vy = 0;
          angle = targetAngle;
          angleVel = 0;
          stretch = targetStretch;
          glowBoost = targetGlowBoost;
          curPrimary[0] = goalPrimary[0];
          curPrimary[1] = goalPrimary[1];
          curPrimary[2] = goalPrimary[2];
          curSecondary[0] = goalSecondary[0];
          curSecondary[1] = goalSecondary[1];
          curSecondary[2] = goalSecondary[2];
          curAccent[0] = goalAccent[0];
          curAccent[1] = goalAccent[1];
          curAccent[2] = goalAccent[2];
          curDarkSurface = goalDarkSurface;
          opacity = targetOpacity;
          visualScale = targetVisualScale;
          pressScale = targetPressScale;
          currentSizeScale = targetSizeScale;
          applyStyles();
          rafId = 0;
          lastTime = 0;
          return;
        }
      }

      rafId = requestAnimationFrame(step);
    };

    const ensureLoop = () => {
      if (!rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(step);
      }
    };
    wakeLoopRef.current = ensureLoop;

    // Seed glass colors immediately on activation.
    applyGlassColors();

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        hiddenForTouch = true;
        ensureLoop();
        return;
      }

      hiddenForTouch = false;
      pointerInside = true;
      targetX = event.clientX;
      targetY = event.clientY;

      if (event.target !== lastTarget) {
        lastTarget = event.target;
        hiddenForNativeCursor = shouldHideForTarget(event.target);
        syncPaletteFromTarget(event.target);
      }

      if (!hasPointer) {
        hasPointer = true;
        x = targetX;
        y = targetY;
        // Snap color immediately to initial hovered section to avoid startup flash.
        const { palette, darkSurface } = resolveGoalPalette(currentSection);
        curPrimary[0] = goalPrimary[0] = palette.primary[0];
        curPrimary[1] = goalPrimary[1] = palette.primary[1];
        curPrimary[2] = goalPrimary[2] = palette.primary[2];
        curSecondary[0] = goalSecondary[0] = palette.secondary[0];
        curSecondary[1] = goalSecondary[1] = palette.secondary[1];
        curSecondary[2] = goalSecondary[2] = palette.secondary[2];
        curAccent[0] = goalAccent[0] = palette.accent[0];
        curAccent[1] = goalAccent[1] = palette.accent[1];
        curAccent[2] = goalAccent[2] = palette.accent[2];
        curDarkSurface = goalDarkSurface = darkSurface;
        applyStyles();
      }

      ensureLoop();
    };

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      if (event.target !== lastTarget) {
        lastTarget = event.target;
        hiddenForNativeCursor = shouldHideForTarget(event.target);
        syncPaletteFromTarget(event.target);
      }
      ensureLoop();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        hiddenForTouch = true;
        ensureLoop();
        return;
      }
      pressed = true;
      lastTarget = event.target;
      hiddenForNativeCursor = shouldHideForTarget(event.target);
      syncPaletteFromTarget(event.target);
      if (!hiddenForNativeCursor && !hiddenForTouch && pointerInside) {
        pulseProgress = 0;
        pulseActive = true;
      }
      ensureLoop();
    };

    const onPointerUp = () => {
      pressed = false;
      ensureLoop();
    };

    const onPointerLeave = () => {
      pointerInside = false;
      pressed = false;
      ensureLoop();
    };

    const onScroll = () => {
      if (!hasPointer || !pointerInside || hiddenForTouch) return;
      const el = document.elementFromPoint(targetX, targetY);
      if (el !== lastTarget) {
        lastTarget = el;
        hiddenForNativeCursor = shouldHideForTarget(el);
        syncPaletteFromTarget(el);
        ensureLoop();
      }
    };

    const onWindowBlur = () => {
      pointerInside = false;
      pressed = false;
      ensureLoop();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        pointerInside = false;
        pressed = false;
        ensureLoop();
      }
    };

    // React immediately when the user switches Light <-> Dark theme.
    const themeObserver = new MutationObserver(() => {
      const { palette, darkSurface } = resolveGoalPalette(currentSection);
      goalPrimary = [...palette.primary];
      goalSecondary = [...palette.secondary];
      goalAccent = [...palette.accent];
      goalDarkSurface = darkSurface;
      ensureLoop();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerover", onPointerOver, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("blur", onWindowBlur);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      wakeLoopRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerover", onPointerOver);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [
    enabled,
    resolvedSpring,
    keepBrowserCursor,
    keepTextCursor,
    keepPointerCursor,
    adaptiveColor,
  ]);

  if (!enabled) return null;

  const topFacetId = `dc-ft-${gradId}`;
  const bottomFacetId = `dc-fb-${gradId}`;
  const rimId = `dc-rim-${gradId}`;
  const spineId = `dc-sp-${gradId}`;
  const coreId = `dc-cr-${gradId}`;

  return (
    <div ref={cursorRef} className="directional-cursor" aria-hidden="true">
      <span ref={pulseRef} className="dc-pulse" />
      <div ref={innerRef} className="directional-cursor-inner">
        <span className="dc-aura" />
        {sanitizedSvg ? (
          <span
            className="directional-cursor-custom"
            dangerouslySetInnerHTML={{ __html: sanitizedSvg }}
          />
        ) : (
          <>
            <span className="dc-cast-shadow" />
            <span className="dc-glass" />
            <svg
              className="directional-cursor-svg"
              viewBox="0 0 44 44"
              width="100%"
              height="100%"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <linearGradient
                  id={topFacetId}
                  x1="7"
                  y1="7.5"
                  x2="38"
                  y2="22"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="var(--dc-facet-top-a)" />
                  <stop offset="55%" stopColor="var(--dc-facet-top-b)" />
                  <stop offset="100%" stopColor="var(--dc-facet-top-a)" />
                </linearGradient>

                <linearGradient
                  id={bottomFacetId}
                  x1="15.5"
                  y1="22"
                  x2="24"
                  y2="36.5"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="var(--dc-facet-bottom-a)" />
                  <stop offset="100%" stopColor="var(--dc-facet-bottom-b)" />
                </linearGradient>

                <linearGradient
                  id={rimId}
                  x1="7"
                  y1="7.5"
                  x2="39"
                  y2="34"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="var(--dc-rim-peak)" />
                  <stop offset="32%" stopColor="var(--dc-rim-b)" />
                  <stop offset="68%" stopColor="var(--dc-rim-a)" />
                  <stop offset="100%" stopColor="var(--dc-rim-peak)" />
                </linearGradient>

                <linearGradient
                  id={spineId}
                  x1="15.5"
                  y1="22"
                  x2="39.5"
                  y2="22"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="var(--dc-spine-start)" />
                  <stop offset="65%" stopColor="var(--dc-spine-tip)" />
                  <stop offset="100%" stopColor="var(--dc-rim-peak)" />
                </linearGradient>

                <radialGradient id={coreId} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="var(--dc-core)" />
                  <stop offset="48%" stopColor="var(--dc-core-halo)" />
                  <stop offset="100%" stopColor="transparent" />
                </radialGradient>
              </defs>

              {/* Upper cut-crystal facet (catches specular key light) */}
              <polygon
                points="40,22 23,12.2 7,7.5 15.5,22"
                fill={`url(#${topFacetId})`}
              />

              {/* Lower cut-crystal facet (carries rich chromatic refraction) */}
              <polygon
                points="40,22 15.5,22 7,36.5 23,31.8"
                fill={`url(#${bottomFacetId})`}
              />

              {/* Subtle shoulder refraction glint */}
              <polyline
                points="9.4,9.6 22.7,13.5 36.2,21.4"
                stroke="var(--dc-inner-edge)"
                strokeWidth="0.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Precision chiseled center spine */}
              <line
                x1="15.6"
                y1="22"
                x2="39"
                y2="22"
                stroke={`url(#${spineId})`}
                strokeWidth="1.05"
                strokeLinecap="round"
              />

              {/* Subtle facet seam lines */}
              <line
                x1="23"
                y1="12.2"
                x2="17.8"
                y2="22"
                stroke="var(--dc-inner-edge)"
                strokeWidth="0.55"
                strokeOpacity="0.65"
              />
              <line
                x1="23"
                y1="31.8"
                x2="17.8"
                y2="22"
                stroke="var(--dc-inner-edge)"
                strokeWidth="0.55"
                strokeOpacity="0.35"
              />

              {/* Optical inner jewel core */}
              <circle cx="18.2" cy="22" r="4.8" fill={`url(#${coreId})`} />
              <polygon
                points="20.6,22 18.2,20.2 15.8,22 18.2,23.8"
                fill="var(--dc-core)"
              />

              {/* Crisp tip specular spark */}
              <circle cx="35.6" cy="22" r="1.15" fill="var(--dc-rim-peak)" />

              {/* Outer iridescent Fresnel crystal rim */}
              <polygon
                points="40,22 23,12.2 7,7.5 15.5,22 7,36.5 23,31.8"
                stroke={`url(#${rimId})`}
                strokeWidth="1.25"
                strokeLinejoin="round"
              />
            </svg>
          </>
        )}
      </div>
    </div>
  );
}
