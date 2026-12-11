import React, { useState } from 'react';
import { Clock, LogIn } from 'lucide-react';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  GLOW_STYLES,
  TITLE_PRESETS,
} from '../constants/subjects';
import type { AdminUserEntry, GlowStyleId } from '../types';
import {
  BLUEPRINT_LIMITS,
  formatDurationGerman,
  formatRelativeActivity,
} from '../utils/validation';
import { AvatarCanvas } from './AvatarCanvas';

interface UsersAdminViewProps {
  users: AdminUserEntry[];
  loading: boolean;
  currentUid: string;
  onSaveUser: (
    targetUid: string,
    username: string,
    titleText: string,
    titleGlow: GlowStyleId,
    makeAdmin: boolean
  ) => Promise<void>;
}

function formatLoginDate(ms: number | null): string {
  if (!ms) return 'Noch nie';
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

function UserAdminCard({
  entry,
  currentUid,
  onSaveUser,
}: {
  entry: AdminUserEntry;
  currentUid: string;
  onSaveUser: UsersAdminViewProps['onSaveUser'];
}) {
  const [username, setUsername] = useState(entry.profile.username);
  const [titleText, setTitleText] = useState(entry.profile.titleText);
  const [titleGlow, setTitleGlow] = useState<GlowStyleId>(
    entry.profile.titleGlow
  );
  const [makeAdmin, setMakeAdmin] = useState(entry.isAdmin);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const isBootstrapped =
    entry.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
  const isSelf = entry.profile.uid === currentUid;
  const activity = formatRelativeActivity(entry.lastActiveAtMs);

  const handleSave = async () => {
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveUser(
        entry.profile.uid,
        username,
        titleText,
        titleGlow,
        makeAdmin
      );
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="bg-white rounded-2xl p-5 border border-[#d8e6df] shadow-xs flex flex-col gap-4">
      <div className="flex items-center gap-3.5">
        <AvatarCanvas avatar={entry.profile} className="w-16 h-16" />
        <div className="min-w-0 flex-1">
          <div className="font-bold text-[#0b2545] text-base truncate mb-1">
            {username || entry.profile.username}
          </div>
          <div className="mb-1">
            {titleText ? (
              <span className={`player-title ${titleGlow || 'glow-cyber'}`}>
                {titleText}
              </span>
            ) : (
              <span className="text-xs text-slate-400">Kein Titel vergeben</span>
            )}
          </div>
          <div className="text-xs text-slate-500 break-all">
            {entry.isAdmin ? 'Admin · ' : ''}
            {entry.email || entry.profile.uid}
          </div>
        </div>
      </div>

      <div className="bg-[#f4f7f6] border border-[#d8e6df] rounded-xl p-3 text-xs text-slate-600 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0b2545]">
            <span
              className={`w-2 h-2 rounded-full ${
                activity.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {activity.label}
          </span>
          <span className="font-semibold text-[#0b2545]">
            {entry.loginCount}× Logins
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 text-slate-500">
          <span className="inline-flex items-center gap-1">
            <LogIn className="w-3.5 h-3.5 text-[#0d9488]" />
            Letzter Login: {formatLoginDate(entry.lastLoginAtMs)}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#0b2545]">
            <Clock className="w-3.5 h-3.5 text-[#0d9488]" />
            {formatDurationGerman(entry.totalSeconds)}
          </span>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#0b2545] mb-1">
          Benutzername ändern
        </label>
        <input
          type="text"
          maxLength={BLUEPRINT_LIMITS.USERNAME_MAX}
          value={username}
          onChange={(e) => {
            setSavedNotice(false);
            setUsername(e.target.value);
          }}
          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#0b2545] mb-1">
          Spielertitel
        </label>
        <input
          type="text"
          maxLength={BLUEPRINT_LIMITS.TITLE_TEXT_MAX}
          value={titleText}
          onChange={(e) => {
            setSavedNotice(false);
            setTitleText(e.target.value);
          }}
          placeholder="z.B. Bio-Legende, Spenden-König..."
          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
        />
        <div className="flex flex-wrap gap-1.5 mt-2">
          {TITLE_PRESETS.map((preset) => (
            <button
              key={preset.text}
              type="button"
              onClick={() => {
                setSavedNotice(false);
                setTitleText(preset.text);
                setTitleGlow(preset.glow);
              }}
              className="text-xs font-semibold px-2.5 py-1 rounded-full border border-[#d8e6df] bg-[#f4f7f6] text-[#0b2545] hover:bg-emerald-50 cursor-pointer"
            >
              {preset.text}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#0b2545] mb-1">
          Leuchteffekt
        </label>
        <select
          value={titleGlow}
          onChange={(e) => {
            setSavedNotice(false);
            setTitleGlow(e.target.value as GlowStyleId);
          }}
          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
        >
          {GLOW_STYLES.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
      </div>

      {!isBootstrapped && !isSelf && (
        <label className="flex items-center gap-2 text-xs font-semibold text-[#0b2545] cursor-pointer">
          <input
            type="checkbox"
            checked={makeAdmin}
            onChange={(e) => {
              setSavedNotice(false);
              setMakeAdmin(e.target.checked);
            }}
            className="rounded border-slate-300"
          />
          <span>Admin-Rechte gewähren</span>
        </label>
      )}

      <div className="flex items-center gap-3 mt-auto">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0b2545] via-[#0d9488] to-[#16a34a] text-white font-semibold text-sm cursor-pointer hover:opacity-95 disabled:opacity-60"
        >
          {saving ? 'Speichert...' : 'Speichern'}
        </button>
        {savedNotice && (
          <span className="text-xs font-bold text-emerald-700">Gespeichert</span>
        )}
      </div>
    </article>
  );
}

export function UsersAdminView({
  users,
  loading,
  currentUid,
  onSaveUser,
}: UsersAdminViewProps) {
  return (
    <section aria-label="Klassen-Accounts, Aktivität und Spielertitel">
      <div className="bg-gradient-to-br from-[#0b2545] via-[#0d9488] to-[#16a34a] text-white p-6 sm:p-7 rounded-3xl mb-6 shadow-md">
        <h2 className="text-2xl font-bold mb-1.5">
          Klassen-Accounts, Aktivität &amp; Spielertitel
        </h2>
        <p className="text-sm text-white/90 max-w-2xl">
          Sieh nach, wer sich zuletzt angemeldet hat und wie lange Mitschüler aktiv
          lernen, und vergib leuchtende Spielertitel oder Admin-Rechte.
        </p>
      </div>

      {loading ? (
        <div className="bg-white border border-[#d8e6df] rounded-2xl p-10 text-center text-slate-500 text-sm">
          Benutzer werden geladen...
        </div>
      ) : users.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-[#d8e6df] rounded-2xl p-10 text-center text-slate-500">
          Noch keine registrierten Accounts.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {users.map((entry) => (
            <UserAdminCard
              key={entry.profile.uid}
              entry={entry}
              currentUid={currentUid}
              onSaveUser={onSaveUser}
            />
          ))}
        </div>
      )}
    </section>
  );
}
