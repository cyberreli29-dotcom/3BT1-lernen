import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Crown,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  GAME_LEADERBOARD_TABS,
  mergeLocalLeaderboardEntry,
  readLocalCategoryHighScore,
  toPublicProfileTargetFromLeaderboard,
} from '../../game/gameLeaderboard';
import {
  fetchGameLeaderboard,
  upsertGameLeaderboardEntry,
} from '../../services/firestoreService';
import type {
  GameLeaderboardCategoryId,
  GameLeaderboardEntry,
  PublicProfile,
  PublicProfileModalTarget,
} from '../../types';
import { readLocalProgressSnapshot } from '../../utils/progressSync';
import { AvatarCanvas } from '../AvatarCanvas';
import { PlayerTitleBadge } from '../PlayerTitleBadge';
import { PublicProfileModal } from '../PublicProfileModal';

interface GameLeaderboardOverlayProps {
  open: boolean;
  initialCategoryId: GameLeaderboardCategoryId;
  onClose: () => void;
}

export function GameLeaderboardOverlay({
  open,
  initialCategoryId,
  onClose,
}: GameLeaderboardOverlayProps) {
  const { user, profile, isAdmin, isEarlyAccess } = useAuth();

  const [activeCategory, setActiveCategory] =
    useState<GameLeaderboardCategoryId>(initialCategoryId);
  const [entries, setEntries] = useState<GameLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [selectedProfileTarget, setSelectedProfileTarget] =
    useState<PublicProfileModalTarget | null>(null);

  useEffect(() => {
    if (open) {
      setActiveCategory(initialCategoryId);
    } else {
      setSelectedProfileTarget(null);
    }
  }, [open, initialCategoryId]);

  const localBestForCategory = useMemo(
    () => (open ? readLocalCategoryHighScore(activeCategory) : 0),
    [open, activeCategory]
  );

  const loadCategory = useCallback(
    async (categoryId: GameLeaderboardCategoryId) => {
      const localBest = readLocalCategoryHighScore(categoryId);

      if (!user || isEarlyAccess || !profile) {
        if (profile) {
          setEntries(
            mergeLocalLeaderboardEntry([], {
              profile,
              isAdmin: false,
              categoryId,
              localBestScore: localBest,
              isEarlyAccess: true,
            })
          );
        } else {
          setEntries([]);
        }
        setInfoNotice(
          'In der Vorschau wird nur dein eigener lokaler Rekord angezeigt. Für die gemeinsame Klassen-Bestenliste melde dich mit deinem Klassen-Account an.'
        );
        setLoading(false);
        return;
      }

      setLoading(true);
      setInfoNotice(null);

      try {
        let fetched = await fetchGameLeaderboard(categoryId);
        const ownRemote = fetched.find((e) => e.uid === profile.uid);
        if (localBest > 0 && (!ownRemote || localBest > ownRemote.bestScore)) {
          try {
            await upsertGameLeaderboardEntry({
              profile,
              isAdmin,
              categoryId,
              bestScore: localBest,
            });
            fetched = await fetchGameLeaderboard(categoryId);
          } catch {
            // Merge optimistically if remote write failed
          }
        }
        setEntries(
          mergeLocalLeaderboardEntry(fetched, {
            profile,
            isAdmin,
            categoryId,
            localBestScore: localBest,
          })
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const isPermissionIssue = /permission|insufficient/i.test(msg);
        setInfoNotice(
          isPermissionIssue
            ? 'Die gemeinsame Bestenliste wird freigeschaltet, sobald die aktualisierten Firestore-Regeln aktiv sind. Solange siehst du deinen lokalen Rekord.'
            : 'Die Klassen-Bestenliste konnte gerade nicht geladen werden.'
        );
        setEntries(
          mergeLocalLeaderboardEntry([], {
            profile,
            isAdmin,
            categoryId,
            localBestScore: localBest,
          })
        );
      } finally {
        setLoading(false);
      }
    },
    [user, isEarlyAccess, profile, isAdmin]
  );

  useEffect(() => {
    if (!open) return;
    void loadCategory(activeCategory);
  }, [open, activeCategory, loadCategory]);

  // Escape closes leaderboard when profile sub-modal is not open
  useEffect(() => {
    if (!open || selectedProfileTarget) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open, selectedProfileTarget, onClose]);

  if (!open) return null;

  const handleOpenAccountProfile = (entry: GameLeaderboardEntry) => {
    let fallback: PublicProfile | undefined;
    if ((!user || isEarlyAccess) && profile && entry.uid === profile.uid) {
      const snap = readLocalProgressSnapshot();
      fallback = {
        ...profile,
        gameBestScore: snap.gameBestScore,
        completedItems: snap.completedItems,
      };
    }
    setSelectedProfileTarget(toPublicProfileTargetFromLeaderboard(entry, fallback));
  };

  return (
    <div
      data-testid="game-leaderboard-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Bio-Flug Bestenliste"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65"
    >
      <div className="animate-quiz-glass w-full max-w-2xl max-h-[88vh] rounded-3xl bg-white border-2 border-[#0d9488]/35 shadow-2xl text-[#0b2545] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-5 bg-gradient-to-r from-[#0b2545] via-[#0d9488] to-[#16a34a] text-white flex items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-xl font-extrabold leading-tight truncate">
                Bio-Flug Bestenliste
              </h3>
              <p className="text-[11px] sm:text-xs text-white/85 truncate">
                Rekord je Kategorie · Klick für Klassenprofil
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void loadCategory(activeCategory)}
              disabled={loading}
              aria-label="Bestenliste aktualisieren"
              title="Aktualisieren"
              className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bestenliste schließen"
              className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-4 py-3 sm:px-6 bg-[#f7faf9] border-b border-[#d8e6df] shrink-0">
          <div
            role="tablist"
            aria-label="Bestenliste nach Kategorie"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {GAME_LEADERBOARD_TABS.map((tab) => {
              const isSelected = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`px-3 py-2 min-h-[42px] rounded-xl border text-xs font-bold transition-colors cursor-pointer truncate ${
                    isSelected
                      ? 'bg-[#0b2545] text-white border-[#0b2545] shadow-xs'
                      : 'bg-white text-[#0b2545] border-slate-200 hover:border-[#0d9488] hover:bg-emerald-50/40'
                  }`}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </div>
          {localBestForCategory > 0 && (
            <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-slate-600 px-0.5">
              <span>Dein Rekord in dieser Kategorie</span>
              <span className="font-bold text-[#0d9488] tabular-nums">
                {localBestForCategory} Punkte
              </span>
            </div>
          )}
        </div>

        {/* Ranking List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {infoNotice && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 leading-relaxed">
              {infoNotice}
            </div>
          )}

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-6 h-6 animate-spin text-[#0d9488]" />
              <span>Bestenliste wird geladen...</span>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-2xl border-2 border-dashed border-[#d8e6df] bg-[#f7faf9]">
              <Trophy className="w-9 h-9 text-amber-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-[#0b2545]">
                Noch kein Rekord in dieser Kategorie
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Starte einen Flug und stelle den ersten Bestwert auf!
              </p>
            </div>
          ) : (
            <ul className="space-y-2" aria-label="Rangliste">
              {entries.map((entry, idx) => {
                const rank = idx + 1;
                const isOwn = profile?.uid === entry.uid;
                const rankBadgeClass =
                  rank === 1
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : rank === 2
                    ? 'bg-slate-200 text-slate-700 border-slate-300'
                    : rank === 3
                    ? 'bg-orange-100 text-orange-800 border-orange-300'
                    : 'bg-slate-100 text-slate-600 border-slate-200';

                return (
                  <li key={`${entry.categoryId}-${entry.uid}`}>
                    <button
                      type="button"
                      onClick={() => handleOpenAccountProfile(entry)}
                      aria-label={`Profil von ${entry.username} öffnen (${entry.bestScore} Punkte)`}
                      className={`w-full min-h-[60px] px-3 sm:px-4 py-2.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer group ${
                        isOwn
                          ? 'bg-emerald-50/70 border-[#0d9488]/45 hover:border-[#0d9488] hover:bg-emerald-50'
                          : 'bg-white border-[#d8e6df] hover:border-[#0d9488] hover:bg-[#f7faf9]'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-xl border font-mono text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums ${rankBadgeClass}`}
                      >
                        {rank === 1 ? (
                          <Crown className="w-4 h-4 text-amber-600" />
                        ) : (
                          rank
                        )}
                      </div>

                      <AvatarCanvas
                        avatar={{
                          avatarMode: entry.avatarMode,
                          avatarOutfit: entry.avatarOutfit,
                          avatarHair: entry.avatarHair,
                          avatarEyes: entry.avatarEyes,
                          avatarMouth: entry.avatarMouth,
                          avatarPortraitId: entry.avatarPortraitId,
                        }}
                        className="w-10 h-10 shrink-0 rounded-full ring-1 ring-[#d8e6df] group-hover:ring-[#0d9488]"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm text-[#0b2545] group-hover:text-[#0d9488] group-hover:underline truncate">
                            {entry.username}
                          </span>
                          {isOwn && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#0d9488]/15 text-[#0f766e] text-[10px] font-bold">
                              Du
                            </span>
                          )}
                          {entry.isAdmin && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#0b2545] text-white text-[10px] font-bold">
                              <ShieldCheck className="w-2.5 h-2.5" />
                              Admin
                            </span>
                          )}
                          {entry.titleText && (
                            <PlayerTitleBadge
                              text={entry.titleText}
                              glow={entry.titleGlow || 'glow-cyber'}
                              size="sm"
                            />
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <div className="font-display text-lg font-extrabold text-[#0d9488] tabular-nums leading-none">
                            {entry.bestScore}
                          </div>
                          <div className="text-[10px] font-bold uppercase text-slate-400 mt-0.5">
                            Rekord
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0d9488] shrink-0" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <PublicProfileModal
        target={selectedProfileTarget}
        onClose={() => setSelectedProfileTarget(null)}
      />
    </div>
  );
}
