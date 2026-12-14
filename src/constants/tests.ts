import type { TestItem } from '../types';
import { BONE_LEARNING_UNIT } from './boneUnitData';
import { BINDEGEWEBE_LEARNING_UNIT } from './connectiveTissueUnitData';
import { VASCULAR_LEARNING_UNIT } from './vascularUnitData';
import { PHYSICS_OSCILLATION_LEARNING_UNIT } from './physicsOscillationUnitData';
import { ENGLISH_BAR_CHARTS_TEST } from './englishBarChartsUnitData';

/**
 * Kuratierte Klassen-Tests & Lerneinheiten für 3BT1.
 */
export const CURATED_TESTS: TestItem[] = [
  {
    id: 'anatomie-knochen-1',
    title: 'Aufbau & Funktion unserer Knochen',
    subject: 'anatomie',
    date: 'Lerneinheit 1',
    desc: 'Komplette Prüfungsvorbereitung: Lernzusammenfassung, Audio-Podcast, Mindmap, 3-Level-Karteikarten (Grün/Orange/Rot) und mehrere Probetests mit Bilder-Beschriftung & Noten-Auswertung.',
    summary: BONE_LEARNING_UNIT.summaryIntro,
    tasks: 'Interaktive Probetests (Single Choice, Multiple Answer, Offene Fragen & Bilder beschriften) im Lernstudio öffnen.',
    mindmap: 'Interaktive Mindmap & NotebookLM-Verknüpfung im Lernstudio öffnen.',
    visibility: 'class',
    authorUid: 'curated',
    unit: BONE_LEARNING_UNIT,
  },
  {
    id: 'anatomie-bindegewebe-2',
    title: 'Histologie: Binde-, Fett- & Stützgewebe',
    subject: 'anatomie',
    date: 'Lerneinheit 2',
    desc: 'Komplette Prüfungsvorbereitung: 23 PowerPoint-Folien, Kapitel-Audio-Player, Lernzusammenfassung, Mindmap, 3-Level-Karteikarten (Grün/Orange/Rot) und Probetests mit Histologie-Grafiken.',
    summary: BINDEGEWEBE_LEARNING_UNIT.summaryIntro,
    tasks: 'Interaktive Probetests (Single Choice, Multiple Answer, Offene Fragen & Bindegewebe-Grafiken) im Lernstudio öffnen.',
    mindmap: 'Interaktive Mindmap & NotebookLM-Verknüpfung im Lernstudio öffnen.',
    visibility: 'class',
    authorUid: 'curated',
    unit: BINDEGEWEBE_LEARNING_UNIT,
  },
  {
    id: 'anatomie-gefaesssystem-3',
    title: 'Gefäßsystem & Feinbau der Blutgefäße',
    subject: 'anatomie',
    date: 'Lerneinheit 3',
    desc: 'Komplette Prüfungsvorbereitung: 9 PowerPoint-Folien, Windkessel-Video, Admin-Audio-Upload, Lernzusammenfassung, Mindmap, 3-Level-Karteikarten (Grün/Orange/Rot) und Probetests mit Gefäß-Grafiken.',
    summary: VASCULAR_LEARNING_UNIT.summaryIntro,
    tasks: 'Interaktive Probetests (Single Choice, Multiple Answer, Offene Fragen & Gefäß-Grafiken beschriften) im Lernstudio öffnen.',
    mindmap: 'Interaktive Mindmap & NotebookLM-Verknüpfung im Lernstudio öffnen.',
    visibility: 'class',
    authorUid: 'curated',
    unit: VASCULAR_LEARNING_UNIT,
  },
  {
    id: 'physik-schwingungen-1',
    title: 'Mechanische Schwingungen & Wellen',
    subject: 'physik',
    date: 'Lerneinheit 1',
    desc: 'Interaktive Lernzusammenfassung mit 8 Physik-Experimenten, Mindmap sowie reine Freitext-Probetests in drei Sektionen (Rechnungen, Theoriefragen & Beispiele).',
    summary: PHYSICS_OSCILLATION_LEARNING_UNIT.summaryIntro,
    tasks: 'Offene Probetests mit drei eigenen Sektionen (1. Rechnungen, 2. Theoriefragen, 3. Beispiele) + Musterlösungen & Notenauswertung im Lernstudio öffnen.',
    mindmap: 'Interaktive Mindmap zu mechanischen Schwingungen & Wellen im Lernstudio öffnen.',
    visibility: 'class',
    authorUid: 'curated',
    unit: PHYSICS_OSCILLATION_LEARNING_UNIT,
  },
  ENGLISH_BAR_CHARTS_TEST,
];

