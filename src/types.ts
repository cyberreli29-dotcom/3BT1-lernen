export type SubjectId =
  | 'anatomie'
  | 'biologie'
  | 'org_chemie'
  | 'ana_chemie'
  | 'italienisch'
  | 'deutsch'
  | 'geschichte'
  | 'englisch'
  | 'mathematik'
  | 'physik'
  | 'religion';

export type GlowStyleId =
  | ''
  | 'glow-cyber'
  | 'glow-gold'
  | 'glow-holo'
  | 'glow-plasma'
  | 'glow-vip'
  | 'glow-royal-ruby'
  | 'glow-cyber-creator';

export type AvatarMode = 'custom' | 'portrait';

export type MascotMood =
  | 'happy'
  | 'neutral'
  | 'thinking'
  | 'worried'
  | 'angry'
  | 'excited'
  | 'shy';

export type MainView = 'tests' | 'chat' | 'donate' | 'profile' | 'inbox' | 'users' | 'upload';

export interface AvatarConfig {
  avatarMode: AvatarMode;
  avatarOutfit: string;
  avatarHair: string;
  avatarEyes: string;
  avatarMouth: string;
  avatarPortraitId: string;
}

export interface ChatMessage extends AvatarConfig {
  id: string;
  roomId: 'class';
  uid: string;
  authorName: string;
  authorTitle: string;
  authorTitleGlow: GlowStyleId;
  authorIsAdmin: boolean;
  text: string;
  createdAt?: unknown;
  createdAtMs?: number;
}

export interface PublicProfile extends AvatarConfig {
  uid: string;
  username: string;
  titleText: string;
  titleGlow: GlowStyleId;
  gameBestScore?: number;
  completedItems?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type GameLeaderboardCategoryId =
  | 'all'
  | 'anatomie-knochen-1'
  | 'anatomie-bindegewebe-2'
  | 'anatomie-gefaesssystem-3'
  | 'physik-schwingungen-1';

export interface GameLeaderboardEntry extends AvatarConfig {
  id: string;
  uid: string;
  categoryId: GameLeaderboardCategoryId;
  bestScore: number;
  username: string;
  titleText: string;
  titleGlow: GlowStyleId;
  isAdmin: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtMs?: number;
}

export interface PublicProfileModalTarget extends AvatarConfig {
  uid: string;
  authorName: string;
  authorTitle: string;
  authorTitleGlow: GlowStyleId;
  authorIsAdmin: boolean;
  localProfileFallback?: PublicProfile;
}

export type ModerationStatus = 'active' | 'timeout' | 'banned';

export interface UserSanctionInfo {
  status: ModerationStatus;
  timeoutUntilMs: number | null;
  reason: string;
}

export type ActivityEventType =
  | 'login'
  | 'google_login'
  | 'register'
  | 'logout'
  | 'donation_created'
  | 'profile_updated'
  | 'admin_ban'
  | 'admin_timeout'
  | 'admin_unban'
  | 'admin_role_change'
  | 'admin_title_change';

export interface ActivityLogItem {
  id: string;
  actorUid: string;
  actorName: string;
  actorEmail: string;
  eventType: ActivityEventType;
  details: string;
  targetUid?: string;
  createdAt?: unknown;
  createdAtMs?: number;
}

export interface UserPrivate {
  uid: string;
  email: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  lastLoginAt?: unknown;
  lastActiveAt?: unknown;
  loginCount?: number;
  totalSeconds?: number;
  moderationStatus?: ModerationStatus;
  timeoutUntilMs?: number;
  moderationReason?: string;
  dashboardTourSeen?: boolean;
}

export interface AdminUserEntry {
  profile: PublicProfile;
  email: string;
  isAdmin: boolean;
  lastLoginAtMs: number | null;
  lastActiveAtMs: number | null;
  loginCount: number;
  totalSeconds: number;
  moderationStatus: ModerationStatus;
  timeoutUntilMs: number | null;
  moderationReason: string;
}

export interface DonationItem {
  id: string;
  subject: SubjectId;
  note: string;
  senderUid: string;
  senderName: string;
  status: 'open' | 'done';
  images: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TourStep {
  target: string | null;
  sideAvoidTarget?: string;
  prefer?: 'top' | 'bottom';
  mood: MascotMood;
  title: string;
  text: string;
  view?: MainView;
}

export type FlashcardDifficulty = 'easy' | 'medium' | 'hard';

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint?: string;
}

export interface FlashcardDeck {
  level: FlashcardDifficulty;
  title: string;
  subtitle: string;
  badgeLabel: string;
  externalUrl: string;
  cards: FlashcardItem[];
}

export interface SummaryChapterImage {
  url: string;
  alt: string;
  caption: string;
}

export type SummaryVisualWidget =
  | 'bone_bkb_ksmk'
  | 'bone_types_matrix'
  | 'ct_steel_concrete'
  | 'ct_tissue_matrix'
  | 'vascular_mechanisms'
  | 'vascular_capillaries'
  | 'vascular_matrix'
  | 'phys_pendulum_intro'
  | 'phys_freq_calculator'
  | 'phys_types_compare'
  | 'phys_harmonic_sine_lab'
  | 'phys_spring_pendulum_lab'
  | 'phys_thread_pendulum_lab'
  | 'phys_spring_thread_labs'
  | 'phys_wave_lab'
  | 'phys_formulas_and_quiz';

export interface SummarySection {
  id: string;
  number: string;
  title: string;
  lead: string;
  images?: SummaryChapterImage[];
  visualWidget?: SummaryVisualWidget;
  keyPoints: {
    term: string;
    detail: string;
  }[];
  examTip?: string;
}

export interface MindmapNode {
  id: string;
  title: string;
  summary: string;
  children?: MindmapNode[];
}

export interface AudioChapter {
  timeSec: number;
  label: string;
  description: string;
}

export interface SingleChoiceQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MultipleAnswerQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndices: number[];
  explanation: string;
}

export interface OpenQuestionKeyword {
  label: string;
  patterns: string[];
  points: number;
}

export type OpenQuestionSection = 'rechnungen' | 'theorie' | 'beispiele';

export interface OpenQuestion {
  id: string;
  section?: OpenQuestionSection;
  prompt: string;
  sampleAnswer: string;
  keywords: OpenQuestionKeyword[];
  maxPoints: number;
}

export type DiagramKind =
  | 'long_bone'
  | 'bone_layers'
  | 'bone_types'
  | 'connective_classification'
  | 'cartilage_types'
  | 'connective_fibers'
  | 'circulation_vasa'
  | 'vessel_layers'
  | 'capillary_types'
  | 'oscillation_pendulum'
  | 'oscillation_sine_curve'
  | 'oscillation_pendulum_types';

export interface DiagramPin {
  id: string;
  number: number;
  x: number;
  y: number;
  correctLabel: string;
  hint: string;
}

export interface DiagramLabelTask {
  id: string;
  title: string;
  instruction: string;
  diagram: DiagramKind;
  pins: DiagramPin[];
  labelPool: string[];
}

export interface SlideItem {
  id: string;
  slideNumber: number;
  title: string;
  imageUrl: string;
  takeaways: string[];
  audioStartSec?: number;
}

export interface PracticeTestVariant {
  id: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  mode?: 'standard' | 'open_sections';
  singleChoice: SingleChoiceQuestion[];
  multipleAnswer: MultipleAnswerQuestion[];
  openQuestions: OpenQuestion[];
  diagramTasks: DiagramLabelTask[];
}

export interface PracticeAttemptRecord {
  id: string;
  unitId?: string;
  variantId: string;
  variantTitle: string;
  completedAtIso: string;
  totalScore: number;
  maxScore: number;
  percent: number;
  gradeLabel: string;
}

export interface LearningUnitContent {
  unitCode: string;
  summaryKind?: 'bone' | 'connective_tissue' | 'vascular' | 'physics_oscillations';
  summaryTitle?: string;
  summaryBadge?: string;
  heroImageUrl?: string;
  heroImageAlt?: string;
  quickTileSummarySubtitle?: string;
  hideMedia?: boolean;
  hideFlashcards?: boolean;
  audioUrl: string;
  audioTitle: string;
  audioDurationLabel: string;
  audioChapters: AudioChapter[];
  videoUrl?: string;
  videoTitle?: string;
  videoNote: string;
  mediaExternalUrl?: string;
  mediaExternalLabel?: string;
  slides: SlideItem[];
  mindmapExternalUrl: string;
  mindmapExternalLabel: string;
  mindmapRoot: MindmapNode;
  summaryIntro: string;
  summarySections: SummarySection[];
  flashcardDecks: FlashcardDeck[];
  practiceTests: PracticeTestVariant[];
  sourceNote: string;
}

export interface WorksheetPageDef {
  pageNumber: number;
  printPageNumber: number;
  title: string;
  subtitle: string;
  sectionTag: string;
  imageUrl: string;
  aspectRatio: number;
  hasExercises?: boolean;
}

export interface WorksheetGapQuestion {
  id: string;
  pageNumber: number;
  label: string;
  prompt: string;
  placeholder: string;
  acceptedAnswers: string[];
  sampleAnswer: string;
  multiline?: boolean;
}

export interface WorksheetChoiceQuestion {
  id: string;
  pageNumber: number;
  label: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface WorksheetWordBankGap {
  id: string;
  prefix: string;
  suffix: string;
  options: string[];
  correctAnswer: string;
}

export interface WorksheetPageExercises {
  pageNumber: number;
  stepTitle: string;
  intro: string;
  referenceImageUrl?: string;
  referenceLabel?: string;
}

export interface InteractiveWorksheetContent {
  worksheetCode: string;
  pdfUrl: string;
  heroImageUrl: string;
  heroImageAlt: string;
  sourceCredit: string;
  pages: WorksheetPageDef[];
  separateSheetPrompt: string;
  separateSheetTip: string;
  separateSheetSampleAnswer: string;
}

export interface WorksheetStrokePoint {
  x: number;
  y: number;
  p: number;
}

export interface WorksheetStroke {
  id: string;
  tool: 'pen' | 'highlighter';
  color: string;
  widthRatio: number;
  points: WorksheetStrokePoint[];
}

export interface WorksheetTextBox {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  fontSizeRatio: number;
}

export interface TestItem {
  id: string;
  title: string;
  subject: SubjectId;
  date: string;
  desc: string;
  summary: string;
  tasks: string;
  mindmap: string;
  visibility: 'class';
  authorUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  unit?: LearningUnitContent;
  worksheet?: InteractiveWorksheetContent;
}



