import React, { useState } from 'react';
import { X } from 'lucide-react';
import { SUBJECT_MAP } from '../constants/subjects';
import type { TestItem } from '../types';

interface TestDetailModalProps {
  test: TestItem | null;
  onClose: () => void;
}

type DetailTab = 'summary' | 'tasks' | 'mindmap';

export function TestDetailModal({ test, onClose }: TestDetailModalProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('summary');

  if (!test) return null;

  const meta = SUBJECT_MAP[test.subject];
  const content =
    activeTab === 'summary'
      ? test.summary || 'Noch keine Zusammenfassung hinterlegt.'
      : activeTab === 'tasks'
      ? test.tasks || 'Noch keine Aufgaben hinterlegt.'
      : test.mindmap || 'Noch keine Mindmap hinterlegt.';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b2545]/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-7 shadow-xl border border-[#d8e6df]">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
              <span className="text-[#0d9488] uppercase tracking-wide">
                {meta?.label || test.subject}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{test.date}</span>
            </div>
            <h2
              id="detail-modal-title"
              className="text-2xl font-bold text-[#0b2545]"
            >
              {test.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Details schließen"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Lernmaterial"
          className="flex gap-2 border-b border-slate-200 mb-4 overflow-x-auto"
        >
          {(
            [
              { id: 'summary', label: 'Zusammenfassung' },
              { id: 'tasks', label: 'Aufgaben' },
              { id: 'mindmap', label: 'Mindmap' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'text-[#0d9488] border-[#0d9488]'
                  : 'text-slate-500 border-transparent hover:text-[#0b2545]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="bg-[#f4f7f6] rounded-2xl p-5 text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line min-h-[160px]">
          {content}
        </div>
      </div>
    </div>
  );
}
