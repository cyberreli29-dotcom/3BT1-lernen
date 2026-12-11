import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Inbox,
  LogOut,
  Send,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  adminSetRole,
  adminUpdateUserProfile,
  createClassTest,
  createDonation,
  deleteClassTest,
  deleteDonation,
  fetchAllUsersForAdmin,
  fetchClassTests,
  fetchDonations,
  updateOwnProfile,
} from '../services/firestoreService';
import type {
  AdminUserEntry,
  AvatarConfig,
  DonationItem,
  GlowStyleId,
  MainView,
  SubjectId,
  TestItem,
  TourStep,
} from '../types';
import { AvatarCanvas } from './AvatarCanvas';
import { BrandLogo } from './BrandLogo';
import { CreateTestModal } from './CreateTestModal';
import { DonateView } from './DonateView';
import { InboxView } from './InboxView';
import { MascotAvatar } from './MascotAvatar';
import { ProfileView } from './ProfileView';
import { TestDetailModal } from './TestDetailModal';
import { TestsView } from './TestsView';
import { TourOverlay } from './TourOverlay';
import { UsersAdminView } from './UsersAdminView';

const DASH_TOUR_SEEN_PREFIX = '3bt1_tour_dash_seen_';

const SAMPLE_3BT1_TESTS: {
  title: string;
  subject: SubjectId;
  date: string;
  desc: string;
  summary: string;
  tasks: string;
  mindmap: string;
}[] = [
  {
    title: 'Zellatmung & ATP-Synthese',
    subject: 'biologie',
    date: '19.01.2027',
    desc: 'Glykolyse, Citratzyklus und Atmungskette im Überblick.',
    summary:
      '1. Glykolyse (Cytoplasma): Glucose (C6) wird zu 2 Pyruvat (C3) gespalten; Netto-Gewinn: 2 ATP + 2 NADH+H+.\n2. Oxidative Decarboxylierung & Citratzyklus (Mitochondrienmatrix): Pyruvat -> Acetyl-CoA; liefert NADH+H+, FADH2 und GTP/ATP.\n3. Atmungskette (innere Mitochondrienmembran): Protonengradient treibt die ATP-Synthase an (~30-32 ATP gesamt).',
    tasks:
      'Aufgabe 1: Benenne die drei Hauptabschnitte der Zellatmung und ihre genauen Reaktionsorte.\nAufgabe 2: Erkläre die Rolle von Sauerstoff als terminaler Elektronenakzeptor.\nAufgabe 3: Vergleiche die Energieausbeute von aerober Atmung und Milchsäuregärung.',
    mindmap:
      'Zellatmung\n├── Glykolyse (Cytoplasma) → 2 Pyruvat, 2 ATP\n├── Citratzyklus (Matrix) → CO₂, NADH, FADH₂\n└── Atmungskette (Cristae) → H⁺-Gradient → ATP-Synthase',
  },
  {
    title: 'Funktionelle Gruppen & Isomerie',
    subject: 'org_chemie',
    date: '26.01.2027',
    desc: 'Alkohole, Aldehyde, Ketone, Carbonsäuren und Ester sicher erkennen.',
    summary:
      'Hydroxylgruppe (-OH): Alkohole, polar, Wasserstoffbrücken.\nCarbonylgruppe (C=O): endständig = Aldehyd (-al), mittelständig = Keton (-on).\nCarboxygruppe (-COOH): schwache organische Säuren, reagieren mit Alkoholen zu Estern.',
    tasks:
      'Aufgabe 1: Zeichne Ethanol, Propanal und Aceton in Halbstrukturformel.\nAufgabe 2: Ordne nach steigender Siedetemperatur: Propan, Propan-1-ol, Propansäure.\nAufgabe 3: Formuliere die Veresterung von Essigsäure mit Ethanol.',
    mindmap:
      'Funktionelle Gruppen\n├── -OH → Alkohol (polar)\n├── -CHO → Aldehyd (reduzierend)\n├── >C=O → Keton\n└── -COOH → Carbonsäure → + Alkohol → Ester',
  },
  {
    title: 'Aufbau des Nervensystems & Synapse',
    subject: 'anatomie',
    date: '02.02.2027',
    desc: 'Neuron, Ruhepotential, Aktionspotential und chemische Erregungsübertragung.',
    summary:
      'Ruhepotential (~ -70 mV) entsteht durch Kalium-Leckströme und Na+/K+-ATPase.\nBei Überschreiten des Schwellenwerts (-50 mV) öffnen spannungsgesteuerte Na+-Kanäle (Depolarisation).\nAn der chemischen Synapse löst Ca2+-Einstrom die Vesikelfusion mit Neurotransmittern aus.',
    tasks:
      'Aufgabe 1: Beschrifte Dendrit, Soma, Axonhügel, Myelinscheide und Endknöpfchen.\nAufgabe 2: Erkläre, warum die Erregungsleitung in myelinisierten Axonen schneller ist.\nAufgabe 3: Unterscheide EPSP und IPSP.',
    mindmap:
      'Neuron & Synapse\n├── Ruhepotential (-70 mV)\n├── Aktionspotential (Alles-oder-Nichts)\n└── Synapse → Ca²⁺-Einstrom → Transmitter → Rezeptor',
  },
];

export function Dashboard() {
  const { user, profile, isAdmin, logout, reloadProfile } = useAuth();

  const [activeView, setActiveView] = useState<MainView>('tests');
  const [tests, setTests] = useState<TestItem[]>([]);
  const [testsLoading, setTestsLoading] = useState(true);
  const [donations, setDonations] = useState<DonationItem[]>([]);
  const [donationsLoading, setDonationsLoading] = useState(true);
  const [adminUsers, setAdminUsers] = useState<AdminUserEntry[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  const [selectedTest, setSelectedTest] = useState<TestItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [tourActive, setTourActive] = useState(false);

  const loadTests = useCallback(async () => {
    setTestsLoading(true);
    try {
      const items = await fetchClassTests();
      setTests(items);
    } catch {
      setActionError('Tests konnten nicht geladen werden.');
    } finally {
      setTestsLoading(false);
    }
  }, []);

  const loadDonations = useCallback(async () => {
    if (!user) return;
    setDonationsLoading(true);
    try {
      const items = await fetchDonations(user.uid, isAdmin);
      setDonations(items);
    } catch {
      setActionError('Spenden konnten nicht geladen werden.');
    } finally {
      setDonationsLoading(false);
    }
  }, [user, isAdmin]);

  const loadAdminUsers = useCallback(async () => {
    if (!isAdmin) return;
    setUsersLoading(true);
    try {
      const list = await fetchAllUsersForAdmin();
      setAdminUsers(list);
    } catch {
      setActionError('Klassen-Accounts konnten nicht geladen werden.');
    } finally {
      setUsersLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadTests();
    void loadDonations();
    if (isAdmin) {
      void loadAdminUsers();
    }
  }, [loadTests, loadDonations, loadAdminUsers, isAdmin]);

  // Auto-start dashboard tutorial on first login on this device
  useEffect(() => {
    if (!user || !profile) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return;

    const seenKey = `${DASH_TOUR_SEEN_PREFIX}${user.uid}`;
    if (localStorage.getItem(seenKey) === '1') return;

    const timer = window.setTimeout(() => {
      setTourActive(true);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [user, profile]);

  useEffect(() => {
    if (!lightboxSrc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxSrc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxSrc]);

  const ownDonations = useMemo(
    () => (user ? donations.filter((d) => d.senderUid === user.uid) : []),
    [donations, user]
  );

  const dashboardTourSteps: TourStep[] = useMemo(() => {
    const base: TourStep[] = [
      {
        target: null,
        mood: 'excited',
        view: 'tests',
        title: `Willkommen auf der Plattform, ${profile?.username || 'Schüler'}!`,
        text: 'Ich führe dich kurz durch alle Bereiche – du kannst hier alles direkt ausprobieren.',
      },
      {
        target: '#test-filters',
        mood: 'thinking',
        view: 'tests',
        prefer: 'bottom',
        title: 'Nach Fächern filtern',
        text: 'Filtere blitzschnell nach Anatomie, Biologie, Chemie, Mathe, Deutsch und allen weiteren 3BT1-Fächern.',
      },
      {
        target: '#test-grid',
        mood: 'happy',
        view: 'tests',
        prefer: 'top',
        title: 'Zusammenfassungen & Mindmaps',
        text: 'Öffne jeden Test für strukturierte Zusammenfassungen, Übungsaufgaben und Mindmaps.',
      },
      {
        target: '#nav-donate-btn',
        mood: 'excited',
        view: 'tests',
        prefer: 'bottom',
        title: 'Mitschriften spenden',
        text: 'Lade bis zu 4 Fotos deiner Hefteinträge hoch – daraus entstehen neue Lernunterlagen für die Klasse.',
      },
      {
        target: '#nav-profile-btn',
        mood: 'happy',
        view: 'profile',
        prefer: 'bottom',
        title: 'Dein Avatar & Profil',
        text: 'Passe deinen Benutzernamen, dein Outfit, Haare, Augen, Mund oder ein Studio-Porträt an.',
      },
    ];

    if (isAdmin) {
      base.push(
        {
          target: '#nav-inbox-btn',
          mood: 'happy',
          view: 'tests',
          prefer: 'bottom',
          title: 'Admin: Spenden-Posteingang',
          text: 'Hier prüfst du alle hochgeladenen Fotos deiner Klasse und markierst erledigte Spenden.',
        },
        {
          target: '#nav-users-btn',
          mood: 'excited',
          view: 'tests',
          prefer: 'bottom',
          title: 'Admin: Spielertitel & Rechte',
          text: 'Vergib leuchtende Spielertitel und benenne weitere Klassen-Admins.',
        }
      );
    }

    base.push({
      target: '#mascot-nav-btn',
      mood: 'shy',
      view: 'tests',
      prefer: 'bottom',
      title: 'Ich bin immer hier oben!',
      text: 'Klick jederzeit oben auf „Tutorial“, wenn ich dir alles nochmal zeigen soll. Viel Erfolg!',
    });

    return base;
  }, [profile?.username, isAdmin]);

  if (!user || !profile) return null;

  const closeDashboardTour = () => {
    localStorage.setItem(`${DASH_TOUR_SEEN_PREFIX}${user.uid}`, '1');
    setTourActive(false);
  };

  const handleCreateTest = async (payload: {
    title: string;
    subject: SubjectId;
    date: string;
    desc: string;
    summary: string;
    tasks: string;
    mindmap: string;
  }) => {
    setActionError(null);
    await createClassTest(user.uid, payload);
    await loadTests();
  };

  const handleSeedSampleTests = async () => {
    setActionError(null);
    try {
      for (const sample of SAMPLE_3BT1_TESTS) {
        await createClassTest(user.uid, sample);
      }
      await loadTests();
    } catch {
      setActionError('Beispiel-Tests konnten nicht geladen werden.');
    }
  };

  const handleDeleteTest = async (testId: string) => {
    setActionError(null);
    try {
      await deleteClassTest(testId);
      setTests((prev) => prev.filter((t) => t.id !== testId));
    } catch {
      setActionError('Test konnte nicht gelöscht werden.');
    }
  };

  const handleSubmitDonation = async (payload: {
    subject: SubjectId;
    note: string;
    images: string[];
  }) => {
    setActionError(null);
    await createDonation(user.uid, profile.username, payload);
    await loadDonations();
  };

  const handleDeleteDonation = async (donationId: string) => {
    setActionError(null);
    try {
      await deleteDonation(donationId);
      setDonations((prev) => prev.filter((d) => d.id !== donationId));
    } catch {
      setActionError('Spende konnte nicht gelöscht werden.');
    }
  };

  const handleSaveOwnProfile = async (
    newUsername: string,
    avatar: AvatarConfig
  ) => {
    setActionError(null);
    await updateOwnProfile(user.uid, newUsername, avatar);
    await reloadProfile();
    if (isAdmin) {
      await loadAdminUsers();
    }
  };

  const handleAdminSaveUser = async (
    targetUid: string,
    username: string,
    titleText: string,
    titleGlow: GlowStyleId,
    makeAdmin: boolean
  ) => {
    setActionError(null);
    await adminUpdateUserProfile(targetUid, username, titleText, titleGlow);
    await adminSetRole(targetUid, makeAdmin, user.uid);
    if (targetUid === user.uid) {
      await reloadProfile();
    }
    await loadAdminUsers();
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#d8e6df]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <BrandLogo compact className="shrink-0" />
            <div className="flex items-baseline gap-2">
              <span className="font-display font-extrabold text-[#0b2545] text-base sm:text-lg tracking-tight whitespace-nowrap">
                3BT1
              </span>
              <span className="hidden sm:inline text-sm font-semibold text-slate-500 whitespace-nowrap">
                Lernplattform
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              id="mascot-nav-btn"
              onClick={() => setTourActive(true)}
              aria-label="Tutorial starten"
              className="inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-full border border-emerald-300 bg-emerald-50/80 text-[#0b2545] text-xs font-bold hover:bg-emerald-100/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="w-6 h-6 rounded-full bg-white border border-emerald-200 flex items-center justify-center overflow-hidden shrink-0">
                <MascotAvatar mood="happy" className="w-5 h-5" />
              </span>
              <span className="hidden sm:inline">Tutorial</span>
            </button>

            <button
              type="button"
              id="nav-profile-pill"
              onClick={() => setActiveView('profile')}
              className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeView === 'profile'
                  ? 'border-[#0b2545] bg-[#f4f7f6]'
                  : 'border-[#d8e6df] bg-white hover:border-[#0d9488]'
              }`}
            >
              <AvatarCanvas avatar={profile} className="w-7 h-7" />
              <span className="text-xs sm:text-sm font-bold text-[#0b2545] max-w-[110px] truncate">
                {profile.username}
              </span>
              {profile.titleText && (
                <span
                  className={`hidden md:inline-flex player-title ${
                    profile.titleGlow || 'glow-cyber'
                  }`}
                >
                  {profile.titleText}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={logout}
              aria-label="Abmelden"
              title="Abmelden"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer shrink-0 text-xs font-semibold"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">Abmelden</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
        <nav
          id="nav-tabs"
          aria-label="Bereiche der Lernplattform"
          className="flex items-center gap-2 mb-6 overflow-x-auto pb-1"
        >
          <button
            type="button"
            onClick={() => setActiveView('tests')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeView === 'tests'
                ? 'bg-[#0b2545] text-white border-[#0b2545] shadow-xs'
                : 'bg-white text-slate-600 border-[#d8e6df] hover:text-[#0b2545] hover:border-[#0d9488]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Tests &amp; Lernmaterial</span>
          </button>

          <button
            type="button"
            id="nav-donate-btn"
            onClick={() => setActiveView('donate')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeView === 'donate'
                ? 'bg-[#0b2545] text-white border-[#0b2545] shadow-xs'
                : 'bg-white text-slate-600 border-[#d8e6df] hover:text-[#0b2545] hover:border-[#0d9488]'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Mitschriften spenden</span>
          </button>

          <button
            type="button"
            id="nav-profile-btn"
            onClick={() => setActiveView('profile')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeView === 'profile'
                ? 'bg-[#0b2545] text-white border-[#0b2545] shadow-xs'
                : 'bg-white text-slate-600 border-[#d8e6df] hover:text-[#0b2545] hover:border-[#0d9488]'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Mein Profil &amp; Avatar</span>
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                id="nav-inbox-btn"
                onClick={() => setActiveView('inbox')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeView === 'inbox'
                    ? 'bg-[#0b2545] text-white border-[#0b2545] shadow-xs'
                    : 'bg-white text-slate-600 border-[#d8e6df] hover:text-[#0b2545] hover:border-[#0d9488]'
                }`}
              >
                <Inbox className="w-4 h-4" />
                <span>Eingang ({donations.length})</span>
              </button>

              <button
                type="button"
                id="nav-users-btn"
                onClick={() => setActiveView('users')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeView === 'users'
                    ? 'bg-[#0b2545] text-white border-[#0b2545] shadow-xs'
                    : 'bg-white text-slate-600 border-[#d8e6df] hover:text-[#0b2545] hover:border-[#0d9488]'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Benutzer &amp; Titel</span>
              </button>
            </>
          )}
        </nav>

        {actionError && (
          <div
            role="alert"
            className="mb-5 flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Fehlermeldung schließen"
              className="p-1 hover:bg-red-100 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeView === 'tests' && (
          <TestsView
            tests={tests}
            loading={testsLoading}
            isAdmin={isAdmin}
            onSelectTest={setSelectedTest}
            onOpenCreate={() => setCreateOpen(true)}
            onDeleteTest={handleDeleteTest}
            onSeedSampleTests={handleSeedSampleTests}
          />
        )}

        {activeView === 'donate' && (
          <DonateView
            ownDonations={ownDonations}
            onSubmitDonation={handleSubmitDonation}
            onDeleteOwnDonation={handleDeleteDonation}
            onOpenLightbox={setLightboxSrc}
          />
        )}

        {activeView === 'profile' && (
          <ProfileView
            profile={profile}
            email={user.email || ''}
            isAdmin={isAdmin}
            onSaveProfile={handleSaveOwnProfile}
          />
        )}

        {activeView === 'inbox' && isAdmin && (
          <InboxView
            donations={donations}
            loading={donationsLoading}
            onDeleteDonation={handleDeleteDonation}
            onOpenLightbox={setLightboxSrc}
          />
        )}

        {activeView === 'users' && isAdmin && (
          <UsersAdminView
            users={adminUsers}
            loading={usersLoading}
            currentUid={user.uid}
            onSaveUser={handleAdminSaveUser}
          />
        )}
      </main>

      <TestDetailModal
        test={selectedTest}
        onClose={() => setSelectedTest(null)}
      />

      <CreateTestModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateTest}
      />

      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Bildvorschau"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxSrc(null);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Bildvorschau schließen"
            className="fixed top-4 right-4 w-10 h-10 rounded-full bg-white text-[#0b2545] flex items-center justify-center shadow-lg cursor-pointer hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxSrc}
            alt="Vergrößerte Mitschrift"
            className="max-w-full max-h-[88vh] rounded-2xl shadow-2xl object-contain bg-white"
          />
        </div>
      )}

      <TourOverlay
        steps={dashboardTourSteps}
        active={tourActive}
        onClose={closeDashboardTour}
        onStepViewChange={(step) => {
          if (step.view) setActiveView(step.view);
        }}
      />
    </div>
  );
}
