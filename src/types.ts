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
  | 'glow-vip';

export type AvatarMode = 'custom' | 'portrait';

export type MascotMood =
  | 'happy'
  | 'neutral'
  | 'thinking'
  | 'worried'
  | 'angry'
  | 'excited'
  | 'shy';

export type MainView = 'tests' | 'donate' | 'profile' | 'inbox' | 'users';

export interface AvatarConfig {
  avatarMode: AvatarMode;
  avatarOutfit: string;
  avatarHair: string;
  avatarEyes: string;
  avatarMouth: string;
  avatarPortraitId: string;
}

export interface PublicProfile extends AvatarConfig {
  uid: string;
  username: string;
  titleText: string;
  titleGlow: GlowStyleId;
  createdAt?: unknown;
  updatedAt?: unknown;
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
}

export interface AdminUserEntry {
  profile: PublicProfile;
  email: string;
  isAdmin: boolean;
  lastLoginAtMs: number | null;
  lastActiveAtMs: number | null;
  loginCount: number;
  totalSeconds: number;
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
