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
import type { TourStep } from './types';

const LOGIN_TOUR_SEEN_KEY = '3bt1_tour_login_seen';

function AppShell() {
  const { authReady, user, isVerified, profile } = useAuth();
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

    const timer = window.setTimeout(() => {
      setLoginTourActive(true);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [authReady, user]);

  const loginTourSteps: TourStep[] = useMemo(() => {
    const steps: TourStep[] = [
      {
        target: null,
        mood: 'excited',
        title: 'Hey! Willkommen bei 3BT1!',
        text: 'Ich zeige dir kurz die Anmeldung. Du kannst während ich erkläre schon alles direkt ausfüllen und anklicken!',
      },
      {
        target: '#login-role-tabs',
        sideAvoidTarget: '#login-card',
        prefer: 'top',
        mood: 'happy',
        title: 'Anmelden oder neu registrieren',
        text: 'Wähle „Mit E-Mail anmelden“, wenn du schon ein Konto hast, oder „Registrieren“ für einen neuen Account.',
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
        target: '#mascot-login-btn',
        prefer: 'bottom',
        mood: 'shy',
        title: 'Tutorial wiederholen?',
        text: 'Du findest mich immer hier oben rechts – ein Klick und ich erkläre es nochmal!',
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
          onSkipTour={closeLoginTour}
        />
        <TourOverlay
          steps={loginTourSteps}
          active={loginTourActive}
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
