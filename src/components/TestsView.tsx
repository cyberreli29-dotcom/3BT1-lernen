import React, { useMemo, useState } from 'react';
import { SUBJECTS, SUBJECT_MAP } from '../constants/subjects';
import type { SubjectId, TestItem } from '../types';
import { filterTestsBySubject } from '../utils/validation';
import { MascotAvatar } from './MascotAvatar';

interface TestsViewProps {
  tests: TestItem[];
  loading: boolean;
  onSelectTest: (test: TestItem) => void;
}

export function TestsView({
  tests,
  loading,
  onSelectTest,
}: TestsViewProps) {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId | 'all'>('all');

  const filteredTests = useMemo(
    () => filterTestsBySubject(tests, selectedSubject),
    [tests, selectedSubject]
  );

  return (
    <section aria-label="Tests und Lernmaterial">
      <div className="bg-gradient-to-br from-[#0b2545] via-[#0d9488] to-[#16a34a] text-white p-6 sm:p-7 rounded-3xl mb-6 shadow-md">
        <h2 className="text-2xl font-bold mb-1.5">Klassenübersicht 3BT1</h2>
        <p className="text-sm text-white/90 max-w-xl">
          Hier erscheinen alle kommenden Tests inklusive Zusammenfassungen,
          Übungsaufgaben und Mindmaps für alle Fächer.
        </p>
      </div>

      <div
        id="test-filters"
        className="flex flex-wrap gap-2 mb-6"
        role="group"
        aria-label="Fächer filtern"
      >
        <button
          type="button"
          onClick={() => setSelectedSubject('all')}
          className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
            selectedSubject === 'all'
              ? 'bg-[#0b2545] text-white border-transparent'
              : 'bg-white text-slate-600 border-[#d8e6df] hover:text-[#0b2545]'
          }`}
        >
          Alle Fächer
        </button>
        {SUBJECTS.map((subj) => (
          <button
            key={subj.id}
            type="button"
            onClick={() => setSelectedSubject(subj.id)}
            className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              selectedSubject === subj.id
                ? 'bg-[#0b2545] text-white border-transparent'
                : 'bg-white text-slate-600 border-[#d8e6df] hover:text-[#0b2545]'
            }`}
          >
            {subj.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white border border-[#d8e6df] rounded-2xl p-10 text-center text-slate-500 text-sm">
          Tests werden geladen...
        </div>
      ) : filteredTests.length === 0 ? (
        <div
          id="test-grid"
          className="bg-white border-2 border-dashed border-[#d8e6df] rounded-2xl p-10 text-center"
        >
          <div className="w-20 h-20 mx-auto mb-3">
            <MascotAvatar mood="neutral" className="w-20 h-20 mx-auto" />
          </div>
          <h3 className="text-lg font-bold text-[#0b2545] mb-1">
            Noch keine Tests vorhanden
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Sobald ein Test ansteht, werden hier Zusammenfassungen, Aufgaben und
            Mindmaps veröffentlicht.
          </p>
        </div>
      ) : (
        <div
          id="test-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {filteredTests.map((test) => {
            const meta = SUBJECT_MAP[test.subject];
            return (
              <article
                key={test.id}
                className="bg-white rounded-2xl p-5 border border-[#d8e6df] shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2 text-xs text-slate-500 font-semibold">
                    <span className="text-[#0d9488] uppercase tracking-wide">
                      {meta?.label || test.subject}
                    </span>
                    <span className="tabular-nums">{test.date}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#0b2545] mb-1.5">
                    {test.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5">
                    {test.desc}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectTest(test)}
                    className="text-sm font-semibold text-[#0d9488] hover:text-[#0b2545] cursor-pointer whitespace-nowrap"
                  >
                    Lernmaterial öffnen →
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

