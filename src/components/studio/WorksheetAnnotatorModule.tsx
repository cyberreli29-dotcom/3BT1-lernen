import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileText,
  Hand,
  Highlighter,
  Keyboard,
  Maximize2,
  Minimize2,
  Pen,
  Trash2,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { WORKSHEET_PAGE_SOLUTIONS } from '../../constants/englishBarChartsUnitData';
import type {
  TestItem,
  WorksheetStroke,
  WorksheetTextBox,
} from '../../types';
import { safeGetLocal, safeSetLocal } from '../../utils/storage';
import {
  calculatePinchZoomPercent,
  clampZoomPercent,
  computeStrokeWidthPx,
  doesEraserHitStroke,
  getTouchDistance,
  getTouchMidpoint,
  MAX_WORKSHEET_ZOOM,
  MIN_WORKSHEET_ZOOM,
  normalizePagePoint,
  shouldAcceptPointerStroke,
} from '../../utils/worksheetEngine';
import { WorksheetMobileExercises } from './WorksheetMobileExercises';

export type WorksheetStudioMode = 'sheet' | 'exercises' | 'extra';
type ActiveTool = 'pen' | 'highlighter' | 'eraser' | 'text' | 'pan';

interface PageAnnotations {
  strokes: WorksheetStroke[];
  textBoxes: WorksheetTextBox[];
}

const PEN_COLORS = [
  { id: 'navy', label: 'Dunkelblau', hex: '#0b2545' },
  { id: 'teal', label: 'Teal', hex: '#0d9488' },
  { id: 'red', label: 'Rot', hex: '#dc2626' },
  { id: 'black', label: 'Schwarz', hex: '#111827' },
] as const;

const HIGHLIGHTER_COLORS = [
  { id: 'yellow', label: 'Gelb', hex: '#facc15' },
  { id: 'mint', label: 'Grün', hex: '#34d399' },
  { id: 'sky', label: 'Blau', hex: '#38bdf8' },
] as const;

const PEN_WIDTHS = [
  { id: 'thin', label: 'Fein', ratio: 0.0022, dotSizeClass: 'w-1.5 h-1.5' },
  { id: 'medium', label: 'Mittel', ratio: 0.0036, dotSizeClass: 'w-2.5 h-2.5' },
  { id: 'bold', label: 'Dick', ratio: 0.0058, dotSizeClass: 'w-3.5 h-3.5' },
] as const;

const ZOOM_STEP_BUTTONS = [100, 130, 165, 200, 240] as const;

function getPageStorageKey(testId: string, pageKey: string | number): string {
  return `3bt1_ws_ink_${testId}_p${pageKey}`;
}

function loadPageAnnotations(key: string): PageAnnotations {
  const raw = safeGetLocal(key);
  if (!raw) return { strokes: [], textBoxes: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<PageAnnotations>;
    return {
      strokes: Array.isArray(parsed.strokes) ? parsed.strokes : [],
      textBoxes: Array.isArray(parsed.textBoxes) ? parsed.textBoxes : [],
    };
  } catch {
    return { strokes: [], textBoxes: [] };
  }
}

function drawSmoothStroke(
  ctx: CanvasRenderingContext2D,
  stroke: WorksheetStroke,
  widthPx: number,
  heightPx: number
) {
  if (stroke.points.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;

  if (stroke.tool === 'highlighter') {
    ctx.globalAlpha = 0.34;
    ctx.globalCompositeOperation = 'multiply';
  } else {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  const pts = stroke.points;
  if (pts.length === 1) {
    const r = computeStrokeWidthPx(stroke.widthRatio, widthPx, pts[0].p, stroke.tool) / 2;
    ctx.beginPath();
    ctx.arc(pts[0].x * widthPx, pts[0].y * heightPx, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (stroke.tool === 'highlighter') {
    ctx.lineWidth = computeStrokeWidthPx(stroke.widthRatio, widthPx, 0.5, 'highlighter');
    ctx.beginPath();
    ctx.moveTo(pts[0].x * widthPx, pts[0].y * heightPx);
    for (let i = 1; i < pts.length - 1; i++) {
      const xc = ((pts[i].x + pts[i + 1].x) / 2) * widthPx;
      const yc = ((pts[i].y + pts[i + 1].y) / 2) * heightPx;
      ctx.quadraticCurveTo(pts[i].x * widthPx, pts[i].y * heightPx, xc, yc);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x * widthPx, last.y * heightPx);
    ctx.stroke();
    ctx.restore();
    return;
  }

  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const prevX = prev.x * widthPx;
    const prevY = prev.y * heightPx;
    const currX = curr.x * widthPx;
    const currY = curr.y * heightPx;
    ctx.lineWidth = computeStrokeWidthPx(
      stroke.widthRatio,
      widthPx,
      (prev.p + curr.p) / 2,
      'pen'
    );
    ctx.beginPath();
    if (i === 1) {
      ctx.moveTo(prevX, prevY);
      ctx.lineTo((prevX + currX) / 2, (prevY + currY) / 2);
    } else {
      const prev2 = pts[i - 2];
      const mid1X = ((prev2.x + prev.x) / 2) * widthPx;
      const mid1Y = ((prev2.y + prev.y) / 2) * heightPx;
      const mid2X = (prevX + currX) / 2;
      const mid2Y = (prevY + currY) / 2;
      ctx.moveTo(mid1X, mid1Y);
      ctx.quadraticCurveTo(prevX, prevY, mid2X, mid2Y);
    }
    ctx.stroke();
  }

  const last = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  ctx.lineWidth = computeStrokeWidthPx(stroke.widthRatio, widthPx, last.p, 'pen');
  ctx.beginPath();
  ctx.moveTo(((prev.x + last.x) / 2) * widthPx, ((prev.y + last.y) / 2) * heightPx);
  ctx.lineTo(last.x * widthPx, last.y * heightPx);
  ctx.stroke();

  ctx.restore();
}

interface ContinuousWorksheetPageProps {
  testId: string;
  pageKey: string | number;
  pageNumber?: number;
  pageLabel: string;
  backgroundImageUrl?: string;
  backgroundAlt?: string;
  aspectRatio: number;
  linedPaper?: boolean;
  promptBanner?: string;
  activeTool: ActiveTool;
  penColor: string;
  highlighterColor: string;
  penWidthRatio: number;
  stylusOnlyMode: boolean;
  zoomPercent: number;
  showSolutions: boolean;
  undoSignal?: { targetKey: string | number; seq: number } | null;
  onPageInteract: (key: string | number) => void;
  registerPageRef?: (pageNumber: number, el: HTMLDivElement | null) => void;
}

function ContinuousWorksheetPage({
  testId,
  pageKey,
  pageNumber,
  pageLabel,
  backgroundImageUrl,
  backgroundAlt,
  aspectRatio,
  linedPaper = false,
  promptBanner,
  activeTool,
  penColor,
  highlighterColor,
  penWidthRatio,
  stylusOnlyMode,
  zoomPercent,
  showSolutions,
  undoSignal,
  onPageInteract,
  registerPageRef,
}: ContinuousWorksheetPageProps) {
  const storageKey = getPageStorageKey(testId, pageKey);
  const [annotations, setAnnotations] = useState<PageAnnotations>(() =>
    loadPageAnnotations(storageKey)
  );
  const [editingBoxId, setEditingBoxId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [palmNotice, setPalmNotice] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<WorksheetStroke | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const strokesRef = useRef<WorksheetStroke[]>(annotations.strokes);
  const textInputRef = useRef<HTMLTextAreaElement | null>(null);

  const solution = pageNumber ? WORKSHEET_PAGE_SOLUTIONS[pageNumber] : undefined;

  useEffect(() => {
    const loaded = loadPageAnnotations(storageKey);
    setAnnotations(loaded);
    strokesRef.current = loaded.strokes;
  }, [storageKey]);

  useEffect(() => {
    strokesRef.current = annotations.strokes;
    safeSetLocal(storageKey, JSON.stringify(annotations));
  }, [annotations, storageKey]);

  // Respond to side-rail Undo trigger when this page is the active target
  useEffect(() => {
    if (!undoSignal || undoSignal.targetKey !== pageKey) return;
    setAnnotations((prev) => {
      if (prev.strokes.length > 0) {
        return { ...prev, strokes: prev.strokes.slice(0, -1) };
      }
      if (prev.textBoxes.length > 0) {
        return { ...prev, textBoxes: prev.textBoxes.slice(0, -1) };
      }
      return prev;
    });
  }, [undoSignal, pageKey]);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const cssWidth = stage.clientWidth;
    const cssHeight = stage.clientHeight;
    if (cssWidth <= 0 || cssHeight <= 0) return;

    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const targetW = Math.round(cssWidth * dpr);
    const targetH = Math.round(cssHeight * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    for (const s of strokesRef.current) {
      drawSmoothStroke(ctx, s, cssWidth, cssHeight);
    }
    if (activeStrokeRef.current) {
      drawSmoothStroke(ctx, activeStrokeRef.current, cssWidth, cssHeight);
    }
  }, []);

  useEffect(() => {
    redrawCanvas();
  }, [annotations.strokes, zoomPercent, redrawCanvas]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(() => {
      redrawCanvas();
    });
    obs.observe(stage);
    return () => obs.disconnect();
  }, [redrawCanvas]);

  useEffect(() => {
    if (editingBoxId && textInputRef.current) {
      textInputRef.current.focus();
    }
  }, [editingBoxId]);

  const commitTextBox = () => {
    if (!editingBoxId) return;
    const trimmed = draftText.trim();
    setAnnotations((prev) => ({
      ...prev,
      textBoxes: trimmed
        ? prev.textBoxes.map((b) => (b.id === editingBoxId ? { ...b, text: draftText } : b))
        : prev.textBoxes.filter((b) => b.id !== editingBoxId),
    }));
    setEditingBoxId(null);
    setDraftText('');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTool === 'pan') return;
    onPageInteract(pageKey);

    if (activeTool === 'text') {
      if (!shouldAcceptPointerStroke(e.pointerType, stylusOnlyMode)) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const pt = normalizePagePoint(
        e.clientX,
        e.clientY,
        canvas.getBoundingClientRect(),
        e.pressure
      );
      const newBox: WorksheetTextBox = {
        id: `tb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        x: Math.min(0.75, Math.max(0.04, pt.x)),
        y: Math.min(0.92, Math.max(0.03, pt.y)),
        text: '',
        color: penColor,
        fontSizeRatio: 0.017,
      };
      setAnnotations((prev) => ({
        ...prev,
        textBoxes: [...prev.textBoxes, newBox],
      }));
      setEditingBoxId(newBox.id);
      setDraftText('');
      return;
    }

    if (!shouldAcceptPointerStroke(e.pointerType, stylusOnlyMode)) {
      // Finger touches silently pan & pinch-zoom when stylus-separation mode is active
      return;
    }

    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;
    // Lock touchAction synchronously while pen/mouse stroke is active so tablet browsers never steal pen strokes for scroll
    canvas.style.touchAction = 'none';
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures
    }

    const pt = normalizePagePoint(
      e.clientX,
      e.clientY,
      canvas.getBoundingClientRect(),
      e.pressure
    );

    if (activeTool === 'eraser') {
      activePointerIdRef.current = e.pointerId;
      setAnnotations((prev) => ({
        ...prev,
        strokes: prev.strokes.filter((s) => !doesEraserHitStroke(s, pt.x, pt.y)),
      }));
      return;
    }

    activePointerIdRef.current = e.pointerId;
    activeStrokeRef.current = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tool: activeTool === 'highlighter' ? 'highlighter' : 'pen',
      color: activeTool === 'highlighter' ? highlighterColor : penColor,
      widthRatio: activeTool === 'highlighter' ? 0.022 : penWidthRatio,
      points: [pt],
    };
    redrawCanvas();
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (activeTool === 'pan') return;
    const t = e.touches[0] as (React.Touch & { touchType?: string }) | undefined;
    // On iPadOS Safari, Apple Pencil reports touchType === 'stylus'; prevent Safari scroll/callout without blocking fingers
    if (t?.touchType === 'stylus' || !stylusOnlyMode) {
      if (e.touches.length === 1) {
        e.preventDefault();
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (!shouldAcceptPointerStroke(e.pointerType, stylusOnlyMode)) return;
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const pt = normalizePagePoint(
      e.clientX,
      e.clientY,
      canvas.getBoundingClientRect(),
      e.pressure
    );

    if (activeTool === 'eraser') {
      setAnnotations((prev) => {
        const nextStrokes = prev.strokes.filter((s) => !doesEraserHitStroke(s, pt.x, pt.y));
        if (nextStrokes.length === prev.strokes.length) return prev;
        return { ...prev, strokes: nextStrokes };
      });
      return;
    }

    if (!activeStrokeRef.current) return;
    activeStrokeRef.current.points.push(pt);
    redrawCanvas();
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.style.touchAction =
        stylusOnlyMode || activeTool === 'pan' || activeTool === 'text' ? 'pan-x pan-y' : 'none';
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    }

    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (finished && finished.points.length > 0) {
      setAnnotations((prev) => ({
        ...prev,
        strokes: [...prev.strokes, finished],
      }));
    }
  };

  const allowBrowserTouchPan =
    stylusOnlyMode || activeTool === 'pan' || activeTool === 'text';
  const hasInk = annotations.strokes.length > 0 || annotations.textBoxes.length > 0;

  return (
    <section
      ref={(el) => {
        if (pageNumber && registerPageRef) {
          registerPageRef(pageNumber, el as HTMLDivElement | null);
        }
      }}
      data-page-number={pageNumber}
      aria-label={pageLabel}
      className="space-y-2"
    >
      {/* Subtle Page Header Strip */}
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="text-[11px] sm:text-xs font-mono font-bold text-slate-600">
          {pageLabel}
        </span>
        <div className="flex items-center gap-2">
          {palmNotice && (
            <span className="text-[11px] font-bold text-amber-700">
              Nur Stift aktiv (Handballen-Schutz)
            </span>
          )}
          {hasInk && (
            <button
              type="button"
              onClick={() => {
                setAnnotations({ strokes: [], textBoxes: [] });
                setEditingBoxId(null);
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Seite leeren</span>
            </button>
          )}
        </div>
      </div>

      {promptBanner && (
        <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm font-semibold text-[#0b2545]">
          {promptBanner}
        </div>
      )}

      {/* Page Stage (full width of zoomed stream; unified viewport handles 2D pan/zoom) */}
      <div
        ref={stageRef}
        data-testid={`worksheet-stage-${pageKey}`}
        style={{
          aspectRatio: String(aspectRatio),
          containerType: 'inline-size',
        }}
        className={`relative w-full mx-auto bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden select-none ${
          linedPaper
            ? 'bg-[linear-gradient(to_bottom,transparent_35px,#cbd5e1_36px)] bg-[length:100%_36px]'
            : ''
        }`}
      >
        {backgroundImageUrl && (
          <img
            src={backgroundImageUrl}
            alt={backgroundAlt || pageLabel}
            draggable={false}
            className="w-full h-full object-contain block pointer-events-none select-none"
          />
        )}

        {/* 1:1 Baseline-Anchored Solution Overlays (scale proportionally via cqw, never hide printed text) */}
        {showSolutions && solution && solution.overlays.length > 0 && (
          <div
            data-testid={`solution-overlay-${pageKey}`}
            className="absolute inset-0 z-[5] pointer-events-none"
          >
            {solution.overlays.map((ov, idx) => {
              const variant = ov.variant ?? 'line';
              if (variant === 'circle') {
                return (
                  <span
                    key={`${pageKey}-sol-${idx}`}
                    style={{
                      left: `${ov.x * 100}%`,
                      top: `${ov.y * 100}%`,
                      fontSize: '1.35cqw',
                      transform: 'translate(-10%, -52%)',
                    }}
                    className="absolute font-bold text-emerald-700 leading-none select-text"
                  >
                    {ov.text}
                  </span>
                );
              }

              if (variant === 'block') {
                return (
                  <div
                    key={`${pageKey}-sol-${idx}`}
                    style={{
                      left: `${ov.x * 100}%`,
                      top: `${ov.y * 100}%`,
                      maxWidth: `${(ov.maxW ?? 0.68) * 100}%`,
                      fontSize: '1.3cqw',
                    }}
                    className="absolute px-2 py-1.5 rounded-lg bg-emerald-50/92 border border-emerald-400/70 text-emerald-900 font-medium leading-[1.35] whitespace-pre-line shadow-2xs"
                  >
                    {ov.text}
                  </div>
                );
              }

              return (
                <span
                  key={`${pageKey}-sol-${idx}`}
                  style={{
                    left: `${ov.x * 100}%`,
                    top: `${ov.y * 100}%`,
                    maxWidth: `${(ov.maxW ?? 0.45) * 100}%`,
                    fontSize: '1.32cqw',
                    transform: 'translateY(-86%)',
                  }}
                  className="absolute px-1 py-0 rounded-xs bg-emerald-50/82 text-emerald-800 font-semibold leading-[1.12] border-b border-emerald-500/70 break-normal"
                >
                  {ov.text}
                </span>
              );
            })}
          </div>
        )}

        {/* High-DPI Stylus Drawing Canvas (fingers pan & pinch-zoom when stylusOnlyMode is active) */}
        <canvas
          ref={canvasRef}
          data-testid={`worksheet-canvas-${pageKey}`}
          onTouchStart={handleTouchStart}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          style={{ touchAction: allowBrowserTouchPan ? 'pan-x pan-y' : 'none' }}
          className={`absolute inset-0 w-full h-full z-10 ${
            activeTool === 'pan'
              ? 'cursor-grab active:cursor-grabbing'
              : activeTool === 'text'
              ? 'cursor-text'
              : activeTool === 'eraser'
              ? 'cursor-cell'
              : 'cursor-crosshair'
          }`}
        />

          {/* Placed Typed Text Notes directly on the Sheet */}
          {annotations.textBoxes.map((box) => {
            const isEditing = editingBoxId === box.id;
            return (
              <div
                key={box.id}
                style={{
                  left: `${box.x * 100}%`,
                  top: `${box.y * 100}%`,
                }}
                className="absolute z-20 max-w-[46%]"
              >
                {isEditing ? (
                  <div className="bg-white border-2 border-[#0d9488] rounded-xl shadow-lg p-2 min-w-[180px] sm:min-w-[250px] space-y-1.5">
                    <textarea
                      ref={textInputRef}
                      rows={2}
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      placeholder="Text direkt aufs Blatt schreiben..."
                      className="w-full px-2 py-1 text-xs sm:text-sm text-[#0b2545] border border-slate-200 rounded-lg focus:outline-none focus:border-[#0d9488]"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAnnotations((prev) => ({
                            ...prev,
                            textBoxes: prev.textBoxes.filter((b) => b.id !== box.id),
                          }));
                          setEditingBoxId(null);
                        }}
                        className="px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                      >
                        Löschen
                      </button>
                      <button
                        type="button"
                        onClick={commitTextBox}
                        className="px-2.5 py-1 text-[11px] font-bold bg-[#0d9488] text-white rounded-md cursor-pointer"
                      >
                        Fertig
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBoxId(box.id);
                      setDraftText(box.text);
                    }}
                    style={{ color: box.color }}
                    title="Antippen zum Bearbeiten"
                    className="px-2 py-0.5 rounded-md bg-white/90 border border-[#0d9488]/45 shadow-2xs text-left text-xs sm:text-sm font-semibold leading-snug hover:border-[#0b2545] cursor-pointer whitespace-pre-wrap break-words"
                  >
                    {box.text}
                  </button>
                )}
              </div>
            );
          })}
      </div>

      {/* Collapsible / Toggled Full Musterlösung Card Directly Beneath Exercise Pages */}
      {showSolutions && solution && (
        <div
          data-testid={`solution-summary-${pageKey}`}
          className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 sm:p-4 text-xs sm:text-sm text-emerald-950 space-y-1"
        >
          <div className="flex items-center gap-1.5 font-bold text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{solution.summaryTitle}</span>
          </div>
          <ul className="space-y-1 pl-1">
            {solution.summaryLines.map((line) => (
              <li key={line} className="leading-relaxed">
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

interface WorksheetAnnotatorModuleProps {
  test: TestItem;
  initialMode?: WorksheetStudioMode;
  onClose: () => void;
}

export function WorksheetAnnotatorModule({
  test,
  initialMode = 'sheet',
  onClose,
}: WorksheetAnnotatorModuleProps) {
  const worksheet = test.worksheet;
  const [mode, setMode] = useState<WorksheetStudioMode>(initialMode);
  const [visiblePageNum, setVisiblePageNum] = useState(1);
  const [lastInteractedKey, setLastInteractedKey] = useState<string | number>(1);
  const [undoSignal, setUndoSignal] = useState<{
    targetKey: string | number;
    seq: number;
  } | null>(null);

  const [activeTool, setActiveTool] = useState<ActiveTool>('pen');
  const [penColor, setPenColor] = useState<string>(PEN_COLORS[0].hex);
  const [highlighterColor, setHighlighterColor] = useState<string>(HIGHLIGHTER_COLORS[0].hex);
  const [penWidthRatio, setPenWidthRatio] = useState<number>(PEN_WIDTHS[1].ratio);
  // Default TRUE: Stylus ('pen') & Mouse write, Finger ('touch') pans & pinch-zooms automatically
  const [stylusOnlyMode, setStylusOnlyMode] = useState(true);
  const [zoomPercent, setZoomPercent] = useState<number>(MIN_WORKSHEET_ZOOM);
  const [showSolutions, setShowSolutions] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const zoomPercentRef = useRef(zoomPercent);
  zoomPercentRef.current = zoomPercent;

  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    anchorFracX: number;
    anchorFracY: number;
    clientMidX: number;
    clientMidY: number;
  } | null>(null);

  const mousePanRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startScrollLeft: number;
    startScrollTop: number;
  } | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode, test.id]);

  // Sync browser fullscreen state cleanly
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
          if (document.fullscreenElement) {
            void document.exitFullscreen().catch(() => {});
          }
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, onClose]);

  // 2-Finger Pinch-to-Zoom + Ctrl/Trackpad Wheel Zoom on the PDF Viewport
  useEffect(() => {
    if (mode !== 'sheet' && mode !== 'extra') return;
    const viewport = scrollViewportRef.current;
    if (!viewport) return;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const t1 = e.touches[0] as Touch & { touchType?: string };
        const t2 = e.touches[1] as Touch & { touchType?: string };
        if (t1.touchType === 'stylus' || t2.touchType === 'stylus') return;

        e.preventDefault();
        const p1 = { x: t1.clientX, y: t1.clientY };
        const p2 = { x: t2.clientX, y: t2.clientY };
        const dist = getTouchDistance(p1, p2);
        const mid = getTouchMidpoint(p1, p2);
        const rect = viewport.getBoundingClientRect();
        const contentW = Math.max(1, viewport.scrollWidth);
        const contentH = Math.max(1, viewport.scrollHeight);

        pinchRef.current = {
          active: true,
          startDist: dist,
          startZoom: zoomPercentRef.current,
          anchorFracX: (viewport.scrollLeft + (mid.x - rect.left)) / contentW,
          anchorFracY: (viewport.scrollTop + (mid.y - rect.top)) / contentH,
          clientMidX: mid.x - rect.left,
          clientMidY: mid.y - rect.top,
        };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const pinch = pinchRef.current;
      if (!pinch?.active || e.touches.length < 2) return;
      e.preventDefault();

      const p1 = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      const p2 = { x: e.touches[1].clientX, y: e.touches[1].clientY };
      const currDist = getTouchDistance(p1, p2);
      const currMid = getTouchMidpoint(p1, p2);
      const rect = viewport.getBoundingClientRect();
      const nextZoom = calculatePinchZoomPercent(
        pinch.startDist,
        currDist,
        pinch.startZoom,
        MIN_WORKSHEET_ZOOM,
        MAX_WORKSHEET_ZOOM
      );

      setZoomPercent(nextZoom);

      window.requestAnimationFrame(() => {
        if (!scrollViewportRef.current) return;
        const vp = scrollViewportRef.current;
        const targetScrollX = pinch.anchorFracX * vp.scrollWidth - (currMid.x - rect.left);
        const targetScrollY = pinch.anchorFracY * vp.scrollHeight - (currMid.y - rect.top);
        vp.scrollLeft = Math.max(0, targetScrollX);
        vp.scrollTop = Math.max(0, targetScrollY);
      });
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2 && pinchRef.current) {
        pinchRef.current = null;
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 12 : -12;
        setZoomPercent((prev) => clampZoomPercent(prev + delta, MIN_WORKSHEET_ZOOM, MAX_WORKSHEET_ZOOM));
      }
    };

    viewport.addEventListener('touchstart', handleTouchStart, { passive: false });
    viewport.addEventListener('touchmove', handleTouchMove, { passive: false });
    viewport.addEventListener('touchend', handleTouchEnd);
    viewport.addEventListener('touchcancel', handleTouchEnd);
    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewport.removeEventListener('touchstart', handleTouchStart);
      viewport.removeEventListener('touchmove', handleTouchMove);
      viewport.removeEventListener('touchend', handleTouchEnd);
      viewport.removeEventListener('touchcancel', handleTouchEnd);
      viewport.removeEventListener('wheel', handleWheel);
    };
  }, [mode]);

  // Automatically track which page is in view as the user scrolls down continuously
  useEffect(() => {
    if (mode !== 'sheet' && mode !== 'extra') return;
    if (typeof IntersectionObserver === 'undefined') return;

    const rootEl = scrollViewportRef.current;
    const obs = new IntersectionObserver(
      (entries) => {
        let bestPage: number | null = null;
        let bestRatio = 0;
        entries.forEach((entry) => {
          const p = Number((entry.target as HTMLElement).dataset.pageNumber);
          if (Number.isFinite(p) && entry.intersectionRatio > bestRatio) {
            bestRatio = entry.intersectionRatio;
            bestPage = p;
          }
        });
        if (bestPage !== null && bestRatio > 0.12) {
          setVisiblePageNum(bestPage);
        }
      },
      { root: rootEl, threshold: [0.15, 0.4, 0.7] }
    );

    Object.values(pageRefs.current).forEach((el) => {
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [mode, worksheet]);

  const toggleFullscreen = async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (rootRef.current && rootRef.current.requestFullscreen) {
          await rootRef.current.requestFullscreen();
        }
      } catch {
        // Fallback CSS fullscreen already active via isFullscreen state
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore
      }
    }
  };

  if (!worksheet) return null;

  const registerPageRef = (pageNumber: number, el: HTMLDivElement | null) => {
    pageRefs.current[pageNumber] = el;
  };

  const scrollToPage = (pageNumber: number) => {
    setMode('sheet');
    window.requestAnimationFrame(() => {
      const target = pageRefs.current[pageNumber];
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const triggerUndo = () => {
    setUndoSignal((prev) => ({
      targetKey: lastInteractedKey || visiblePageNum,
      seq: (prev?.seq || 0) + 1,
    }));
  };

  const stepZoom = (dir: 1 | -1) => {
    if (dir === 1) {
      const next = ZOOM_STEP_BUTTONS.find((z) => z > zoomPercent) ?? MAX_WORKSHEET_ZOOM;
      setZoomPercent(next);
    } else {
      const prev =
        [...ZOOM_STEP_BUTTONS].reverse().find((z) => z < zoomPercent) ?? MIN_WORKSHEET_ZOOM;
      setZoomPercent(prev);
    }
  };

  const showDocumentView = mode === 'sheet' || mode === 'extra';

  return (
    <div
      ref={rootRef}
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      data-stylus-only={stylusOnlyMode ? 'true' : 'false'}
      className="fixed inset-0 z-50 bg-[#eef3f2] flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={test.title}
    >
      {/* Ultra-Clean Top Reader Bar */}
      <header className="shrink-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div
          className={`${
            isFullscreen ? 'max-w-none px-2.5 sm:px-5' : 'max-w-7xl mx-auto px-2.5 sm:px-5'
          } h-12 sm:h-14 flex items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {!isFullscreen && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Zurück zur Übersicht"
                className="inline-flex items-center justify-center gap-1.5 min-w-[38px] min-h-[38px] sm:px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0b2545] cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Zurück</span>
              </button>
            )}

            <div className="min-w-0 flex items-center gap-2">
              <h2 className="hidden md:block font-display text-base font-bold text-[#0b2545] truncate">
                {test.title}
              </h2>
              {showDocumentView && (
                <span
                  data-testid="reader-page-indicator"
                  className="font-mono text-xs font-bold text-[#0d9488] tabular-nums shrink-0"
                >
                  S. {visiblePageNum}/{worksheet.pages.length}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Global Solutions Toggle */}
            <button
              type="button"
              aria-pressed={showSolutions}
              onClick={() => setShowSolutions((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                showSolutions
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-white text-[#0b2545] border-slate-200 hover:border-[#0d9488]'
              }`}
            >
              {showSolutions ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-[#0d9488]" />}
              <span className="sm:hidden">Lösungen</span>
              <span className="hidden sm:inline">
                {showSolutions ? 'Lösungen ausblenden' : 'Lösungen einblenden'}
              </span>
            </button>

            {/* Quick Mode Toggle: PDF Document vs Mobile Typing Form */}
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'exercises' ? 'sheet' : 'exercises'))}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                mode === 'exercises'
                  ? 'bg-[#0b2545] text-white border-[#0b2545]'
                  : 'bg-white text-[#0b2545] border-slate-200 hover:border-[#0d9488]'
              }`}
            >
              {mode === 'exercises' ? (
                <>
                  <FileText className="w-3.5 h-3.5" />
                  <span className="sm:hidden">PDF</span>
                  <span className="hidden sm:inline">Zurück zum PDF</span>
                </>
              ) : (
                <>
                  <Keyboard className="w-3.5 h-3.5 text-[#0d9488]" />
                  <span className="sm:hidden">Eintippen</span>
                  <span className="hidden sm:inline">Handy-Aufgaben</span>
                </>
              )}
            </button>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              aria-pressed={isFullscreen}
              aria-label={isFullscreen ? 'Vollbild beenden' : 'PDF Vollbild öffnen'}
              onClick={toggleFullscreen}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                isFullscreen
                  ? 'bg-[#0b2545] text-white border-[#0b2545]'
                  : 'bg-white text-[#0b2545] border-slate-200 hover:border-[#0d9488]'
              }`}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Vollbild aus</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-[#0d9488]" />
                  <span className="hidden sm:inline">Vollbild</span>
                </>
              )}
            </button>

            <a
              href={worksheet.pdfUrl}
              download="Bar_Charts_Describing_and_analysing_statistics.pdf"
              aria-label="Original-PDF herunterladen"
              className="hidden sm:inline-flex sm:px-2.5 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 items-center justify-center gap-1 text-xs font-semibold text-[#0b2545]"
            >
              <Download className="w-4 h-4 text-[#0d9488]" />
              <span className="hidden lg:inline">PDF</span>
            </a>

            {!isFullscreen && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Arbeitsblatt schließen"
                className="hidden sm:flex w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 items-center justify-center text-slate-700 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      {mode === 'exercises' ? (
        <main className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 pt-4 pb-16">
          <div className="max-w-5xl mx-auto">
            <WorksheetMobileExercises
              testId={test.id}
              worksheet={worksheet}
              onOpenPageInAnnotator={scrollToPage}
            />
          </div>
        </main>
      ) : (
        <main
          className={`flex-1 min-h-0 flex items-stretch gap-1.5 sm:gap-4 ${
            isFullscreen ? 'max-w-none px-1.5 sm:px-4' : 'max-w-7xl w-full mx-auto px-1.5 sm:px-5'
          } pt-2 sm:pt-4 pb-2`}
        >
          {/* Unified 2D Scroll & 2-Finger Pinch-Zoom PDF Viewport */}
          <div
            ref={scrollViewportRef}
            data-testid="pdf-scroll-viewport"
            onPointerDown={(e) => {
              if (activeTool !== 'pan' || e.pointerType === 'touch') return;
              const vp = scrollViewportRef.current;
              if (!vp) return;
              mousePanRef.current = {
                active: true,
                startX: e.clientX,
                startY: e.clientY,
                startScrollLeft: vp.scrollLeft,
                startScrollTop: vp.scrollTop,
              };
            }}
            onPointerMove={(e) => {
              const pan = mousePanRef.current;
              const vp = scrollViewportRef.current;
              if (!pan?.active || !vp) return;
              vp.scrollLeft = pan.startScrollLeft - (e.clientX - pan.startX);
              vp.scrollTop = pan.startScrollTop - (e.clientY - pan.startY);
            }}
            onPointerUp={() => {
              mousePanRef.current = null;
            }}
            onPointerCancel={() => {
              mousePanRef.current = null;
            }}
            style={{ touchAction: 'pan-x pan-y' }}
            className="flex-1 min-w-0 min-h-0 overflow-auto overscroll-contain rounded-2xl pr-1 pb-12"
          >
            {/* Continuous Vertically Scrollable 1:1 PDF Pages 1..8 + Separate Sheet */}
            <div
              data-testid="pdf-continuous-stream"
              style={{
                width: `${zoomPercent}%`,
                minWidth: zoomPercent > 100 ? `${zoomPercent}%` : '100%',
              }}
              className={`space-y-6 sm:space-y-8 ${
                zoomPercent <= 100
                  ? isFullscreen
                    ? 'max-w-5xl mx-auto'
                    : 'max-w-4xl mx-auto'
                  : ''
              }`}
            >
              {worksheet.pages.map((page) => (
                <ContinuousWorksheetPage
                  key={page.pageNumber}
                  testId={test.id}
                  pageKey={page.pageNumber}
                  pageNumber={page.pageNumber}
                  pageLabel={`Seite ${page.pageNumber} / ${worksheet.pages.length} · ${page.title}`}
                  backgroundImageUrl={page.imageUrl}
                  backgroundAlt={page.title}
                  aspectRatio={page.aspectRatio}
                  activeTool={activeTool}
                  penColor={penColor}
                  highlighterColor={highlighterColor}
                  penWidthRatio={penWidthRatio}
                  stylusOnlyMode={stylusOnlyMode}
                  zoomPercent={zoomPercent}
                  showSolutions={showSolutions}
                  undoSignal={undoSignal}
                  onPageInteract={setLastInteractedKey}
                  registerPageRef={registerPageRef}
                />
              ))}

              {/* Continuous Zusatzblatt (Separate Sheet of Paper for Bar Chart 3) at the end of scroll */}
              <div
                id="worksheet-extra-sheet"
                className="pt-2 border-t-2 border-dashed border-slate-300 space-y-3"
              >
                <ContinuousWorksheetPage
                  testId={test.id}
                  pageKey="extra-sheet"
                  pageLabel="Zusatzblatt · Bar Chart 3 (Separate Sheet of Paper)"
                  aspectRatio={1.25}
                  linedPaper
                  promptBanner={`Task: ${worksheet.separateSheetPrompt} (TIP: ${worksheet.separateSheetTip})`}
                  activeTool={activeTool}
                  penColor={penColor}
                  highlighterColor={highlighterColor}
                  penWidthRatio={penWidthRatio}
                  stylusOnlyMode={stylusOnlyMode}
                  zoomPercent={zoomPercent}
                  showSolutions={false}
                  undoSignal={undoSignal}
                  onPageInteract={setLastInteractedKey}
                />

                {showSolutions && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs sm:text-sm text-emerald-950 whitespace-pre-line leading-relaxed">
                    <strong className="block mb-1 text-emerald-900">
                      Ausführliche Musterlösung · Zusatzblatt (Bar Chart 3 komplettes Beispiel):
                    </strong>
                    {worksheet.separateSheetSampleAnswer}
                  </div>
                )}
              </div>

              <p className="text-[11px] text-center text-slate-500 pt-2">
                {worksheet.sourceCredit}
              </p>
            </div>
          </div>

          {/* Sticky Side Pen & Tool Rail (bleibt beim Zoomen & Scrollen immer auf 100% Größe rechts) */}
          <aside
            aria-label="Stifte und Werkzeuge"
            data-testid="side-pen-rail"
            className="shrink-0 self-start z-20 w-12 sm:w-14 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-md p-1.5 flex flex-col items-center gap-1.5 max-h-full overflow-y-auto no-scrollbar"
          >
              {(
                [
                  { id: 'pen', label: 'Stift', icon: Pen },
                  { id: 'highlighter', label: 'Marker', icon: Highlighter },
                  { id: 'eraser', label: 'Radierer', icon: Eraser },
                  { id: 'text', label: 'Text-Notiz setzen', icon: Type },
                  { id: 'pan', label: 'Scrollen ohne Malen', icon: Hand },
                ] as const
              ).map((tool) => {
                const Icon = tool.icon;
                const active = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    aria-label={tool.label}
                    title={tool.label}
                    aria-pressed={active}
                    onClick={() => setActiveTool(tool.id)}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                      active
                        ? 'bg-[#0d9488] text-white shadow-xs'
                        : 'bg-slate-50 text-[#0b2545] hover:bg-emerald-50 hover:text-[#0d9488]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}

              <div className="w-7 h-px bg-slate-200 my-0.5 shrink-0" />

              {/* Color Swatches */}
              <div className="flex flex-col items-center gap-1.5" role="group" aria-label="Stiftfarbe">
                {(activeTool === 'highlighter' ? HIGHLIGHTER_COLORS : PEN_COLORS).map((c) => {
                  const selected =
                    activeTool === 'highlighter'
                      ? highlighterColor === c.hex
                      : penColor === c.hex;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-label={`Farbe ${c.label}`}
                      title={c.label}
                      onClick={() =>
                        activeTool === 'highlighter'
                          ? setHighlighterColor(c.hex)
                          : setPenColor(c.hex)
                      }
                      className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-transform cursor-pointer shrink-0 ${
                        selected
                          ? 'border-[#0b2545] scale-110 shadow-xs'
                          : 'border-slate-200 hover:scale-105'
                      }`}
                    >
                      <span
                        style={{ backgroundColor: c.hex }}
                        className="w-4.5 h-4.5 rounded-full block"
                      />
                    </button>
                  );
                })}
              </div>

              {/* Stroke Thickness Dots */}
              {activeTool === 'pen' && (
                <>
                  <div className="w-7 h-px bg-slate-200 my-0.5 shrink-0" />
                  <div
                    className="flex flex-col items-center gap-1"
                    role="group"
                    aria-label="Strichstärke"
                  >
                    {PEN_WIDTHS.map((w) => {
                      const active = penWidthRatio === w.ratio;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          aria-label={`Strichstärke ${w.label}`}
                          title={`Strich: ${w.label}`}
                          onClick={() => setPenWidthRatio(w.ratio)}
                          className={`w-8 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                            active ? 'bg-[#0b2545] text-white' : 'bg-slate-50 text-[#0b2545] hover:bg-slate-100'
                          }`}
                        >
                          <span className={`${w.dotSizeClass} rounded-full bg-current block`} />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="w-7 h-px bg-slate-200 my-0.5 shrink-0" />

              {/* Stylus vs. Finger Mode Switch (Default AN: Stift schreibt, Finger verschiebt & zoomt) */}
              <button
                type="button"
                aria-pressed={stylusOnlyMode}
                aria-label={
                  stylusOnlyMode
                    ? 'Stift-Modus aktiv: Stift schreibt, Finger verschiebt und zoomt'
                    : 'Finger-Malen aktiv: Finger und Stift schreiben'
                }
                title={
                  stylusOnlyMode
                    ? 'Stift schreibt · Finger verschiebt & zoomt (Tippen für Finger-Malen)'
                    : 'Finger & Stift malen (Tippen für Stift-Schutz)'
                }
                onClick={() => setStylusOnlyMode((v) => !v)}
                className={`w-9 sm:w-10 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] font-extrabold cursor-pointer transition-colors shrink-0 border ${
                  stylusOnlyMode
                    ? 'bg-[#0b2545] text-emerald-300 border-[#0b2545]'
                    : 'bg-amber-50 text-amber-800 border-amber-300 hover:border-[#0d9488]'
                }`}
              >
                <Pen className="w-3.5 h-3.5" />
                <span>{stylusOnlyMode ? 'Stift' : 'Finger'}</span>
              </button>

              {/* Zoom + / - (or 2-Finger Pinch-Zoom) */}
              <button
                type="button"
                aria-label="Hineinzoomen"
                title={`Zoom (${zoomPercent}%)`}
                onClick={() => stepZoom(1)}
                disabled={zoomPercent >= MAX_WORKSHEET_ZOOM}
                className="w-9 h-8 rounded-lg flex items-center justify-center bg-slate-50 text-[#0b2545] hover:bg-slate-100 disabled:opacity-35 cursor-pointer shrink-0"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                title="Zoom auf 100% zurücksetzen"
                aria-label="Zoom zurücksetzen"
                onClick={() => setZoomPercent(MIN_WORKSHEET_ZOOM)}
                className="text-[10px] font-mono font-bold text-slate-600 tabular-nums hover:text-[#0d9488] cursor-pointer"
              >
                {zoomPercent}%
              </button>
              <button
                type="button"
                aria-label="Herauszoomen"
                title="Herauszoomen"
                onClick={() => stepZoom(-1)}
                disabled={zoomPercent <= MIN_WORKSHEET_ZOOM}
                className="w-9 h-8 rounded-lg flex items-center justify-center bg-slate-50 text-[#0b2545] hover:bg-slate-100 disabled:opacity-35 cursor-pointer shrink-0"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              {/* Quick Undo */}
              <button
                type="button"
                aria-label="Letzten Strich rückgängig"
                title="Rückgängig"
                onClick={triggerUndo}
                className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-50 text-[#0b2545] hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <Undo2 className="w-4 h-4" />
              </button>
            </aside>
        </main>
      )}
    </div>
  );
}
