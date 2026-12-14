import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculatePinchZoomPercent,
  clampZoomPercent,
  computeStrokeWidthPx,
  doesEraserHitStroke,
  getTouchDistance,
  getTouchMidpoint,
  isBarChart2OrderCorrect,
  isWorksheetAnswerMatch,
  normalizePagePoint,
  shouldAcceptPointerStroke,
} from './worksheetEngine';
import {
  BAR_CHARTS_WORKSHEET_DATA,
  BC1_EX4_CORRECT_INDEX,
  BC2_EX4_TABLE,
  ENGLISH_BAR_CHARTS_TEST,
  WORKSHEET_PAGE_SOLUTIONS,
} from '../constants/englishBarChartsUnitData';
import type { WorksheetStroke } from '../types';

describe('worksheetEngine (Stylus, Touch & Mobile Answer Logic)', () => {
  it('enforces palm rejection only for touch when stylusOnlyMode is active', () => {
    assert.equal(shouldAcceptPointerStroke('pen', true), true);
    assert.equal(shouldAcceptPointerStroke('mouse', true), true);
    assert.equal(shouldAcceptPointerStroke('touch', true), false);
    assert.equal(shouldAcceptPointerStroke('touch', false), true);
  });

  it('computes 2-finger pinch zoom and clamps within [100..260]', () => {
    assert.equal(clampZoomPercent(50), 100);
    assert.equal(clampZoomPercent(340), 260);
    assert.equal(getTouchDistance({ x: 0, y: 0 }, { x: 30, y: 40 }), 50);
    assert.deepEqual(getTouchMidpoint({ x: 10, y: 20 }, { x: 50, y: 80 }), { x: 30, y: 50 });
    assert.equal(calculatePinchZoomPercent(100, 150, 100), 150);
    assert.equal(calculatePinchZoomPercent(100, 300, 120), 260);
    assert.equal(calculatePinchZoomPercent(100, 40, 120), 100);
  });

  it('clamps normalized coordinates to [0..1] across zoom viewports', () => {
    const pt = normalizePagePoint(250, 400, { left: 100, top: 200, width: 300, height: 400 }, 0.8);
    assert.equal(pt.x, 0.5);
    assert.equal(pt.y, 0.5);
    assert.equal(pt.p, 0.8);

    const outOfBounds = normalizePagePoint(50, 999, { left: 100, top: 200, width: 300, height: 400 }, 0);
    assert.equal(outOfBounds.x, 0);
    assert.equal(outOfBounds.y, 1);
    assert.equal(outOfBounds.p, 0.5);
  });

  it('scales pen width smoothly by stylus pressure', () => {
    const light = computeStrokeWidthPx(0.003, 1000, 0.2, 'pen');
    const heavy = computeStrokeWidthPx(0.003, 1000, 1.0, 'pen');
    assert.ok(heavy > light);
    const marker = computeStrokeWidthPx(0.02, 1000, 0.2, 'highlighter');
    assert.equal(marker, 20);
  });

  it('detects eraser hit against normalized stroke points', () => {
    const stroke: WorksheetStroke = {
      id: 's1',
      tool: 'pen',
      color: '#0b2545',
      widthRatio: 0.003,
      points: [
        { x: 0.2, y: 0.3, p: 0.5 },
        { x: 0.25, y: 0.35, p: 0.5 },
      ],
    };
    assert.equal(doesEraserHitStroke(stroke, 0.255, 0.355), true);
    assert.equal(doesEraserHitStroke(stroke, 0.8, 0.8), false);
  });

  it('validates Bar Chart 1 & 2 gap answers and sentence ordering', () => {
    assert.equal(isWorksheetAnswerMatch('  GREATER. ', ['greater']), true);
    assert.equal(isWorksheetAnswerMatch('Fourth of July', ['fourth of july']), true);
    assert.equal(isWorksheetAnswerMatch('tinier', ['greater']), false);

    assert.equal(
      isBarChart2OrderCorrect([
        'bc2-ord-1',
        'bc2-ord-2',
        'bc2-ord-3',
        'bc2-ord-4',
        'bc2-ord-5',
        'bc2-ord-6',
        'bc2-ord-7',
        'bc2-ord-8',
      ]),
      true
    );
    assert.equal(isBarChart2OrderCorrect(['bc2-ord-1', 'bc2-ord-3']), false);
  });
});

describe('English Bar Charts 1:1 Worksheet Asset Integrity', () => {
  it('registers the English worksheet with all 8 existing page images and source PDF on disk', () => {
    assert.equal(ENGLISH_BAR_CHARTS_TEST.subject, 'englisch');
    assert.equal(BAR_CHARTS_WORKSHEET_DATA.pages.length, 8);
    assert.equal(BC1_EX4_CORRECT_INDEX, 1);
    assert.equal(BC2_EX4_TABLE.length, 7);

    const pdfPath = path.resolve(
      process.cwd(),
      'public',
      BAR_CHARTS_WORKSHEET_DATA.pdfUrl.replace(/^\//, '')
    );
    assert.ok(fs.existsSync(pdfPath), `Missing source PDF on disk: ${pdfPath}`);

    BAR_CHARTS_WORKSHEET_DATA.pages.forEach((p, idx) => {
      assert.equal(p.pageNumber, idx + 1);
      assert.equal(p.printPageNumber, idx + 4);
      const pagePath = path.resolve(process.cwd(), 'public', p.imageUrl.replace(/^\//, ''));
      assert.ok(fs.existsSync(pagePath), `Missing worksheet page ${p.pageNumber} PNG: ${pagePath}`);
    });

    [3, 4, 6, 7, 8].forEach((pageNum) => {
      const sol = WORKSHEET_PAGE_SOLUTIONS[pageNum];
      assert.ok(sol, `Missing solution data for page ${pageNum}`);
      assert.ok(sol.summaryLines.length > 0);
      sol.overlays.forEach((ov) => {
        assert.ok(ov.x >= 0 && ov.x <= 1, `Invalid overlay x on page ${pageNum}`);
        assert.ok(ov.y >= 0 && ov.y <= 1, `Invalid overlay y on page ${pageNum}`);
        assert.ok(ov.text.trim().length > 0);
      });
    });
  });
});

