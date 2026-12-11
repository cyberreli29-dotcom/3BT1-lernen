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

