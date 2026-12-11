/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Dashboard } from './components/Dashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { MascotAvatar } from './components/MascotAvatar';
import { TourOverlay } from './components/TourOverlay';
import { VerifyEmailView } from './components/VerifyEmailView';
import { formatTimeoutRemaining } from './utils/validation';
import type { TourStep } from './types';

const LOGIN_TOUR_SEEN_KEY = '3bt1_tour_login_seen';

function AppShell() {
  const { authReady, user, isVerified, isAdmin, profile, sanction, logout } =
    useAuth();
  const [loginTourActive, setLoginTourActive] = useState(false);
  const [loginTourMode, setLoginTourMode] = useState<'login' | 'register'>('login');

  useEffect(() => {
    if (!authReady || user) {
      setLoginTourActive(false);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return;

    if (localStorage.getItem(LOGIN_TOUR_SEEN_KEY) === '1') return;

    setLoginTourActive(true);
  }, [authReady, user]);

  const loginTourSteps: TourStep[] = useMemo(() => {
    const steps: TourStep[] = [
      {
        target: null,
        mood: 'excited',
        title: 'Hey! Willkommen bei 3BT1!',
        text: 'Ich begleite dich komplett durch die Anmeldung. Das Tutorial bleibt aktiv, bis du dich einloggst oder auf „Überspringen“ klickst.',
      },
      {
        target: '#login-role-tabs',
        sideAvoidTarget: '#login-card',
        prefer: 'top',
        mood: 'happy',
        title: 'Anmelden oder neu registrieren',
        text: 'Wähle „Mit E-Mail anmelden“, wenn du schon ein Konto hast, oder „Registrieren“ für einen neuen Klassen-Account.',
      },
    ];

    if (loginTourMode === 'register') {
      steps.push({
        target: '#username-group',
        sideAvoidTarget: '#login-card',
        prefer: 'top',
        mood: 'thinking',
        title: 'Dein Benutzername',
        text: 'Gib hier deinen Spitznamen oder Vornamen ein. Du kannst ihn später jederzeit im Profil ändern.',
      });
    }

    steps.push(
      {
        target: '#email-group',
        sideAvoidTarget: '#login-card',
        prefer: 'top',
        mood: 'neutral',
        title: 'Deine E-Mail-Adresse',
        text: 'Nach der Registrierung bekommst du automatisch einen Bestätigungslink per E-Mail.',
      },
      {
        target: '#password-group',
        sideAvoidTarget: '#login-card',
        prefer: 'top',
        mood: 'worried',
        title: 'Sicheres Passwort',
        text: 'Mindestens 6 Zeichen. Falls du es einmal vergisst, kannst du über „Passwort vergessen?“ einen Reset-Link anfordern.',
      },
      {
        target: '#login-submit-btn',
        sideAvoidTarget: '#login-card',
        prefer: 'top',
        mood: 'excited',
        title: 'Anmelden oder mit Google starten',
        text: 'Melde dich hier mit E-Mail oder direkt darunter mit Google an – danach startet automatisch deine Klassen-Tour!',
      },
      {
        target: '#mascot-login-btn',
        prefer: 'bottom',
        mood: 'shy',
        title: 'Immer für dich da!',
        text: 'Wenn du Hilfe brauchst, findest du mich immer hier oben rechts. Klick auf „Von vorn ↺“ für eine weitere Runde oder auf „Überspringen“.',
      }
    );

    return steps;
  }, [loginTourMode]);

  const closeLoginTour = () => {
    localStorage.setItem(LOGIN_TOUR_SEEN_KEY, '1');
    setLoginTourActive(false);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl px-8 py-7 border border-[#d8e6df] shadow-sm text-center">
          <div className="w-16 h-16 mx-auto mb-3">
            <MascotAvatar mood="happy" className="w-16 h-16 mx-auto" />
          </div>
          <p className="text-sm font-semibold text-[#0b2545]">
            Lernplattform 3BT1 wird geladen...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginView
          onStartTour={(mode) => {
            setLoginTourMode(mode);
            setLoginTourActive(true);
          }}
          onAuthModeChange={(mode) => {
            if (mode === 'login' || mode === 'register') {
              setLoginTourMode(mode);
            }
          }}
          onSkipTour={closeLoginTour}
        />
        <TourOverlay
          steps={loginTourSteps}
          active={loginTourActive}
          loopOnFinish
          onClose={closeLoginTour}
        />
      </>
    );
  }

  if (!isVerified) {
    return <VerifyEmailView />;
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl px-8 py-7 border border-[#d8e6df] shadow-sm text-center">
          <div className="w-16 h-16 mx-auto mb-3">
            <MascotAvatar mood="thinking" className="w-16 h-16 mx-auto" />
          </div>
          <p className="text-sm font-semibold text-[#0b2545]">
            Dein Klassenprofil wird vorbereitet...
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin && sanction.status !== 'active') {
    const isBan = sanction.status === 'banned';
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-3xl p-7 border border-red-200 shadow-lg text-center animate-card-enter">
          <div className="w-20 h-20 mx-auto mb-3">
            <MascotAvatar mood={isBan ? 'angry' : 'worried'} className="w-20 h-20 mx-auto" />
          </div>
          <span className="inline-block px-3 py-1 rounded-full bg-red-100 text-red-800 text-xs font-extrabold uppercase mb-2">
            {isBan ? 'Account dauerhaft gesperrt' : 'Vorübergehender Timeout'}
          </span>
          <h2 className="text-xl font-bold text-[#0b2545] mb-2">
            {isBan
              ? 'Dein Zugang wurde gesperrt'
              : 'Dein Zugang ist pausiert'}
          </h2>
          {!isBan && sanction.timeoutUntilMs && (
            <p className="text-sm font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2 mb-3">
              Verbleibende Zeit: {formatTimeoutRemaining(sanction.timeoutUntilMs)}
            </p>
          )}
          {sanction.reason && (
            <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 mb-4">
              <strong className="text-[#0b2545]">Begründung:</strong> {sanction.reason}
            </p>
          )}
          <p className="text-xs text-slate-500 mb-5">
            Wende dich bei Fragen direkt an deinen Klassen-Admin.
          </p>
          <button
            type="button"
            onClick={logout}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0b2545] text-white text-sm font-semibold cursor-pointer hover:opacity-95"
          >
            Abmelden
          </button>
        </div>
      </div>
    );
  }

  return <Dashboard />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
