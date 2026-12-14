import type { WorksheetStroke, WorksheetStrokePoint } from '../types';

export type PointerInputType = 'pen' | 'touch' | 'mouse' | string;
export type WorksheetPointerRole = 'draw' | 'pan_or_zoom' | 'ignore';

/**
 * Determines whether a pointer event should draw on the worksheet canvas.
 * When tablet palm-rejection ("Nur Stift") is active, finger touch events are
 * ignored so the student can scroll/zoom freely while resting their palm,
 * whereas stylus ('pen') and desktop mouse ('mouse') continue to draw.
 */
export function shouldAcceptPointerStroke(
  pointerType: PointerInputType,
  stylusOnlyMode: boolean
): boolean {
  if (!stylusOnlyMode) return true;
  return pointerType === 'pen' || pointerType === 'mouse';
}

/**
 * Classifies any incoming pointer/touch event into 'draw', 'pan_or_zoom', or 'ignore' (palm rejection).
 * Ensures Apple Pencil / S-Pen / stylus ALWAYS writes, while fingers pan & pinch-zoom in Stift mode,
 * and accidental palm touches while the stylus is active or hovering are cleanly ignored.
 */
export function classifyWorksheetPointer(opts: {
  pointerType: PointerInputType;
  touchType?: string;
  stylusOnlyMode: boolean;
  isPenActiveOrRecent: boolean;
  activeTool: string;
}): WorksheetPointerRole {
  const effectiveType: PointerInputType =
    opts.touchType === 'stylus' ? 'pen' : opts.pointerType;

  if (effectiveType === 'pen' || effectiveType === 'mouse') {
    return opts.activeTool === 'pan' ? 'pan_or_zoom' : 'draw';
  }

  // Finger / palm ('touch')
  if (opts.isPenActiveOrRecent) {
    return 'ignore';
  }
  if (opts.stylusOnlyMode || opts.activeTool === 'pan') {
    return 'pan_or_zoom';
  }
  return 'draw';
}

export const MIN_WORKSHEET_ZOOM = 100;
export const MAX_WORKSHEET_ZOOM = 260;

export function clampZoomPercent(
  zoom: number,
  minZoom = MIN_WORKSHEET_ZOOM,
  maxZoom = MAX_WORKSHEET_ZOOM
): number {
  if (!Number.isFinite(zoom)) return minZoom;
  return Math.min(maxZoom, Math.max(minZoom, Math.round(zoom)));
}

export function getTouchDistance(
  p1: { x: number; y: number },
  p2: { x: number; y: number }
): number {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}

export function getTouchMidpoint(
  p1: { x: number; y: number },
  p2: { x: number; y: number }
): { x: number; y: number } {
  return { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
}

export function calculatePinchZoomPercent(
  startDistancePx: number,
  currentDistancePx: number,
  startZoomPercent: number,
  minZoom = MIN_WORKSHEET_ZOOM,
  maxZoom = MAX_WORKSHEET_ZOOM
): number {
  if (!Number.isFinite(startDistancePx) || startDistancePx <= 5) {
    return clampZoomPercent(startZoomPercent, minZoom, maxZoom);
  }
  const ratio = Math.max(0.25, currentDistancePx / startDistancePx);
  return clampZoomPercent(startZoomPercent * ratio, minZoom, maxZoom);
}

/**
 * Computes GPU-composited translate3d + scale parameters during an active 2-finger pinch gesture
 * so zooming runs at 60-120fps without React re-renders, DOM reflow, or canvas reallocation.
 */
export function computePinchTransform(params: {
  startDist: number;
  currentDist: number;
  startZoomPercent: number;
  committedZoomPercent: number;
  anchorContentX: number;
  anchorContentY: number;
  scrollLeft0: number;
  scrollTop0: number;
  currentMidX: number;
  currentMidY: number;
}): {
  targetZoomPercent: number;
  relScale: number;
  tx: number;
  ty: number;
} {
  const targetZoomPercent = calculatePinchZoomPercent(
    params.startDist,
    params.currentDist,
    params.startZoomPercent
  );
  const safeCommitted = Math.max(MIN_WORKSHEET_ZOOM, params.committedZoomPercent);
  const relScale = targetZoomPercent / safeCommitted;
  const tx = params.scrollLeft0 + params.currentMidX - params.anchorContentX * relScale;
  const ty = params.scrollTop0 + params.currentMidY - params.anchorContentY * relScale;
  return { targetZoomPercent, relScale, tx, ty };
}

/**
 * Computes the exact scrollLeft / scrollTop needed immediately after committing a zoomed layout
 * so the focal point beneath the user's fingers never jumps when lifting.
 */
export function computeCommittedScrollOffsets(params: {
  anchorContentX: number;
  anchorContentY: number;
  committedZoomPercent: number;
  targetZoomPercent: number;
  currentMidX: number;
  currentMidY: number;
}): { scrollLeft: number; scrollTop: number } {
  const ratio = params.targetZoomPercent / Math.max(MIN_WORKSHEET_ZOOM, params.committedZoomPercent);
  return {
    scrollLeft: Math.max(0, Math.round(params.anchorContentX * ratio - params.currentMidX)),
    scrollTop: Math.max(0, Math.round(params.anchorContentY * ratio - params.currentMidY)),
  };
}

/**
 * Caps canvas backing bitmap resolution cleanly so zooming to 260% never triggers
 * multi-hundred-megabyte canvas reallocations or browser GPU crashes.
 */
export function computeCanvasBackingSize(
  cssWidth: number,
  cssHeight: number,
  devicePixelRatio: number,
  maxWidthPx = 1650
): { width: number; height: number } {
  const safeW = Math.max(1, cssWidth);
  const safeH = Math.max(1, cssHeight);
  const dpr = Math.min(2, Math.max(1, devicePixelRatio || 1));
  const rawW = safeW * dpr;
  const width = Math.round(Math.min(maxWidthPx, Math.max(safeW, rawW)));
  const height = Math.round((width / safeW) * safeH);
  return { width: Math.max(1, width), height: Math.max(1, height) };
}

/**
 * Clamps a raw pointer coordinate relative to a canvas rect into normalized [0..1]
 * page coordinates so ink strokes stay 1:1 aligned across zoom levels & devices.
 */
export function normalizePagePoint(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  pressure = 0.5
): WorksheetStrokePoint {
  const safeW = Math.max(1, rect.width);
  const safeH = Math.max(1, rect.height);
  const x = Math.min(1, Math.max(0, (clientX - rect.left) / safeW));
  const y = Math.min(1, Math.max(0, (clientY - rect.top) / safeH));
  const p = Number.isFinite(pressure) && pressure > 0 ? Math.min(1, Math.max(0.15, pressure)) : 0.5;
  return { x, y, p };
}

/**
 * Computes stroke pixel width taking device pressure (for stylus) into account.
 */
export function computeStrokeWidthPx(
  baseWidthRatio: number,
  canvasWidthPx: number,
  pressure: number,
  tool: 'pen' | 'highlighter'
): number {
  const basePx = Math.max(1.2, baseWidthRatio * canvasWidthPx);
  if (tool === 'highlighter') {
    return basePx;
  }
  const factor = 0.65 + Math.min(1, Math.max(0.15, pressure)) * 0.7;
  return Math.max(1.2, basePx * factor);
}

/**
 * Returns true if any point of `stroke` comes within normalized distance `radius`
 * of `(normX, normY)` — used for instant stroke-level eraser on stylus & touch.
 */
export function doesEraserHitStroke(
  stroke: WorksheetStroke,
  normX: number,
  normY: number,
  radiusNormalized = 0.022
): boolean {
  const r2 = radiusNormalized * radiusNormalized;
  for (let i = 0; i < stroke.points.length; i++) {
    const pt = stroke.points[i];
    const dx = pt.x - normX;
    const dy = pt.y - normY;
    if (dx * dx + dy * dy <= r2) {
      return true;
    }
  }
  return false;
}

/**
 * Normalizes student English worksheet input for tolerant checking
 * (case-insensitive, trims whitespace, ignores repeated spaces & minor punctuation).
 */
export function normalizeWorksheetAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .replace(/^[.,;:!?]+|[.,;:!?]+$/g, '');
}

/**
 * Checks if a user input matches at least one accepted answer or keyword pattern.
 */
export function isWorksheetAnswerMatch(
  userInput: string,
  acceptedPatterns: readonly string[]
): boolean {
  const norm = normalizeWorksheetAnswer(userInput);
  if (!norm) return false;
  return acceptedPatterns.some((pat) => {
    const normPat = normalizeWorksheetAnswer(pat);
    return norm === normPat || norm.includes(normPat);
  });
}

/**
 * Evaluates Bar Chart 2 Exercise 3 sentence-order bubbles.
 * Correct target sentence pair:
 * "The bars for women are yellow and the bars for men are orange. Each bar shows the percentage of women/men who do that task solely."
 */
export function isBarChart2OrderCorrect(selectedIds: readonly string[]): boolean {
  const expected = [
    'bc2-ord-1', // The bars for women
    'bc2-ord-2', // are yellow
    'bc2-ord-3', // and
    'bc2-ord-4', // the bars for men
    'bc2-ord-5', // are orange.
    'bc2-ord-6', // Each bar shows
    'bc2-ord-7', // the percentage of women/men
    'bc2-ord-8', // who do that task solely.
  ];
  if (selectedIds.length !== expected.length) return false;
  return expected.every((id, idx) => selectedIds[idx] === id);
}
