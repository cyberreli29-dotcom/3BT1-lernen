import React, { useState } from 'react';
import { X } from 'lucide-react';
import { SUBJECTS } from '../constants/subjects';
import type { SubjectId } from '../types';
import { validateTestInput } from '../utils/validation';

interface CreateTestModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    subject: SubjectId;
    date: string;
    desc: string;
    summary: string;
    tasks: string;
    mindmap: string;
  }) => Promise<void>;
}

export function CreateTestModal({ open, onClose, onCreate }: CreateTestModalProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<SubjectId>('biologie');
  const [date, setDate] = useState('');
  const [desc, setDesc] = useState('');
  const [summary, setSummary] = useState('');
  const [tasks, setTasks] = useState('');
  const [mindmap, setMindmap] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const err = validateTestInput({
      title,
      subject,
      date,
      desc,
      summary,
      tasks,
      mindmap,
    });
    if (err) {
      setErrorMsg(err);
      return;
    }

    setSaving(true);
    try {
      await onCreate({ title, subject, date, desc, summary, tasks, mindmap });
      setTitle('');
      setDate('');
      setDesc('');
      setSummary('');
      setTasks('');
      setMindmap('');
      onClose();
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Test konnte nicht gespeichert werden.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b2545]/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-test-title"
    >
      <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-7 shadow-xl border border-[#d8e6df]">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 id="create-test-title" className="text-xl font-bold text-[#0b2545]">
            Neuen Test für 3BT1 anlegen
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Formular schließen"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="test-subject"
                className="block text-sm font-semibold text-[#0b2545] mb-1"
              >
                Fach
              </label>
              <select
                id="test-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectId)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="test-date"
                className="block text-sm font-semibold text-[#0b2545] mb-1"
              >
                Datum
              </label>
              <input
                id="test-date"
                type="text"
                maxLength={40}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="z.B. 18.01.2027"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="test-title"
              className="block text-sm font-semibold text-[#0b2545] mb-1"
            >
              Test-Titel
            </label>
            <input
              id="test-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="z.B. Zellatmung & Fotosynthese"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="test-desc"
              className="block text-sm font-semibold text-[#0b2545] mb-1"
            >
              Kurzbeschreibung
            </label>
            <input
              id="test-desc"
              type="text"
              maxLength={500}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Stoffumfang und wichtige Kapitel"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="test-summary"
              className="block text-sm font-semibold text-[#0b2545] mb-1"
            >
              Zusammenfassung
            </label>
            <textarea
              id="test-summary"
              rows={3}
              maxLength={8000}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Wichtigste Lerninhalte..."
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="test-tasks"
              className="block text-sm font-semibold text-[#0b2545] mb-1"
            >
              Übungsaufgaben
            </label>
            <textarea
              id="test-tasks"
              rows={3}
              maxLength={8000}
              value={tasks}
              onChange={(e) => setTasks(e.target.value)}
              placeholder="Fragen zum Üben..."
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="test-mindmap"
              className="block text-sm font-semibold text-[#0b2545] mb-1"
            >
              Mindmap / Struktur
            </label>
            <textarea
              id="test-mindmap"
              rows={3}
              maxLength={8000}
              value={mindmap}
              onChange={(e) => setMindmap(e.target.value)}
              placeholder="Begriffe und Zusammenhänge..."
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#0b2545] via-[#0d9488] to-[#16a34a] text-white font-semibold text-sm cursor-pointer hover:opacity-95 disabled:opacity-60"
          >
            {saving ? 'Speichern...' : 'Test veröffentlichen'}
          </button>
        </form>
      </div>
    </div>
  );
}
