import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../constants/subjects';
import { DEFAULT_AVATAR } from '../constants/assets';
import type {
  AdminUserEntry,
  AvatarConfig,
  DonationItem,
  GlowStyleId,
  PublicProfile,
  SubjectId,
  TestItem,
} from '../types';
import { BLUEPRINT_LIMITS, deriveDefaultUsername } from '../utils/validation';

function getMillis(ts: unknown): number {
  if (
    ts &&
    typeof ts === 'object' &&
    'toMillis' in ts &&
    typeof (ts as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function checkIsAdmin(user: User): Promise<boolean> {
  if (
    user.emailVerified &&
    user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  ) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfile(
  user: User,
  preferredUsername?: string
): Promise<PublicProfile> {
  const isBootAdmin =
    user.emailVerified &&
    user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const profileRef = doc(db, 'publicProfiles', user.uid);
  const privateRef = doc(db, 'userPrivate', user.uid);

  let existingProfile: PublicProfile | null = null;
  try {
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      existingProfile = snap.data() as PublicProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `publicProfiles/${user.uid}`);
  }

  try {
    const privSnap = await getDoc(privateRef);
    if (!privSnap.exists()) {
      await setDoc(privateRef, {
        uid: user.uid,
        email: (user.email || 'unknown@example.com').slice(0, BLUEPRINT_LIMITS.EMAIL_MAX),
        lastLoginAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
        loginCount: 0,
        totalSeconds: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `userPrivate/${user.uid}`);
  }

  if (existingProfile) {
    return existingProfile;
  }

  const username = (
    preferredUsername?.trim() || deriveDefaultUsername(user.displayName || user.email)
  ).slice(0, BLUEPRINT_LIMITS.USERNAME_MAX);

  const newProfile: PublicProfile = {
    uid: user.uid,
    username,
    titleText: isBootAdmin ? 'Klassen-Boss' : '',
    titleGlow: isBootAdmin ? 'glow-gold' : '',
    ...DEFAULT_AVATAR,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(profileRef, newProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `publicProfiles/${user.uid}`);
  }

  return newProfile;
}

export async function updateOwnProfile(
  uid: string,
  username: string,
  avatar: AvatarConfig
): Promise<void> {
  const cleanName = username.trim().slice(0, BLUEPRINT_LIMITS.USERNAME_MAX);
  const path = `publicProfiles/${uid}`;
  try {
    await updateDoc(doc(db, 'publicProfiles', uid), {
      username: cleanName,
      avatarMode: avatar.avatarMode,
      avatarOutfit: avatar.avatarOutfit.slice(0, 32),
      avatarHair: avatar.avatarHair.slice(0, 32),
      avatarEyes: avatar.avatarEyes.slice(0, 32),
      avatarMouth: avatar.avatarMouth.slice(0, 32),
      avatarPortraitId: avatar.avatarPortraitId.slice(0, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchClassTests(): Promise<TestItem[]> {
  const path = 'tests';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'class'),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<TestItem, 'id'>),
    }));
    items.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createClassTest(
  authorUid: string,
  input: {
    title: string;
    subject: SubjectId;
    date: string;
    desc: string;
    summary: string;
    tasks: string;
    mindmap: string;
  }
): Promise<void> {
  const path = 'tests';
  try {
    await addDoc(collection(db, path), {
      title: input.title.trim().slice(0, BLUEPRINT_LIMITS.TEST_TITLE_MAX),
      subject: input.subject,
      date: input.date.trim().slice(0, BLUEPRINT_LIMITS.TEST_DATE_MAX),
      desc: input.desc.trim().slice(0, BLUEPRINT_LIMITS.TEST_DESC_MAX),
      summary: input.summary.slice(0, BLUEPRINT_LIMITS.TEST_CONTENT_MAX),
      tasks: input.tasks.slice(0, BLUEPRINT_LIMITS.TEST_CONTENT_MAX),
      mindmap: input.mindmap.slice(0, BLUEPRINT_LIMITS.TEST_CONTENT_MAX),
      visibility: 'class',
      authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteClassTest(testId: string): Promise<void> {
  const path = `tests/${testId}`;
  try {
    await deleteDoc(doc(db, 'tests', testId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchDonations(
  uid: string,
  isAdmin: boolean
): Promise<DonationItem[]> {
  const path = 'donations';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('senderUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<DonationItem, 'id'>),
    }));
    items.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createDonation(
  senderUid: string,
  senderName: string,
  input: {
    subject: SubjectId;
    note: string;
    images: string[];
  }
): Promise<void> {
  const path = 'donations';
  try {
    await addDoc(collection(db, path), {
      subject: input.subject,
      note: (input.note.trim() || 'Keine Bemerkung').slice(
        0,
        BLUEPRINT_LIMITS.DONATION_NOTE_MAX
      ),
      senderUid,
      senderName: (senderName.trim() || 'Schüler').slice(
        0,
        BLUEPRINT_LIMITS.DONATION_SENDER_MAX
      ),
      status: 'open',
      images: input.images.slice(0, BLUEPRINT_LIMITS.DONATION_MAX_IMAGES),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteDonation(donationId: string): Promise<void> {
  const path = `donations/${donationId}`;
  try {
    await deleteDoc(doc(db, 'donations', donationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordLoginSession(uid: string): Promise<void> {
  const path = `userPrivate/${uid}`;
  try {
    await updateDoc(doc(db, 'userPrivate', uid), {
      lastLoginAt: serverTimestamp(),
      lastActiveAt: serverTimestamp(),
      loginCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Aktivitäts-Login konnte nicht gespeichert werden:', err);
  }
}

export async function recordActiveDuration(
  uid: string,
  deltaSeconds: number
): Promise<void> {
  const rounded = Math.min(Math.max(Math.round(deltaSeconds), 0), 43200);
  if (rounded <= 0) return;
  try {
    await updateDoc(doc(db, 'userPrivate', uid), {
      lastActiveAt: serverTimestamp(),
      totalSeconds: increment(rounded),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Nutzungsdauer konnte nicht gespeichert werden:', err);
  }
}

export async function fetchAllUsersForAdmin(): Promise<AdminUserEntry[]> {
  try {
    const [profilesSnap, privateSnap, adminsSnap] = await Promise.all([
      getDocs(query(collection(db, 'publicProfiles'), limit(100))),
      getDocs(query(collection(db, 'userPrivate'), limit(100))),
      getDocs(query(collection(db, 'admins'), limit(100))),
    ]);

    const privateByUid = new Map<
      string,
      {
        email: string;
        lastLoginAtMs: number | null;
        lastActiveAtMs: number | null;
        loginCount: number;
        totalSeconds: number;
      }
    >();
    privateSnap.docs.forEach((d) => {
      const data = d.data() as {
        uid?: string;
        email?: string;
        lastLoginAt?: unknown;
        lastActiveAt?: unknown;
        loginCount?: number;
        totalSeconds?: number;
      };
      if (data.uid) {
        const loginMs = getMillis(data.lastLoginAt);
        const activeMs = getMillis(data.lastActiveAt);
        privateByUid.set(data.uid, {
          email: data.email || '',
          lastLoginAtMs: loginMs > 0 ? loginMs : null,
          lastActiveAtMs: activeMs > 0 ? activeMs : null,
          loginCount: typeof data.loginCount === 'number' ? data.loginCount : 0,
          totalSeconds: typeof data.totalSeconds === 'number' ? data.totalSeconds : 0,
        });
      }
    });

    const adminUids = new Set<string>();
    adminsSnap.docs.forEach((d) => adminUids.add(d.id));

    const entries = profilesSnap.docs.map((d) => {
      const profile = d.data() as PublicProfile;
      const priv = privateByUid.get(profile.uid);
      const email = priv?.email || '';
      const isUserAdmin =
        adminUids.has(profile.uid) ||
        email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      return {
        profile,
        email,
        isAdmin: isUserAdmin,
        lastLoginAtMs: priv?.lastLoginAtMs ?? null,
        lastActiveAtMs: priv?.lastActiveAtMs ?? null,
        loginCount: priv?.loginCount ?? 0,
        totalSeconds: priv?.totalSeconds ?? 0,
      };
    });

    entries.sort(
      (a, b) =>
        (b.lastActiveAtMs ?? b.lastLoginAtMs ?? 0) -
        (a.lastActiveAtMs ?? a.lastLoginAtMs ?? 0)
    );
    return entries;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'publicProfiles');
  }
}

export async function adminUpdateUserProfile(
  targetUid: string,
  username: string,
  titleText: string,
  titleGlow: GlowStyleId
): Promise<void> {
  const cleanName = username.trim().slice(0, BLUEPRINT_LIMITS.USERNAME_MAX);
  const cleanTitle = titleText.trim().slice(0, BLUEPRINT_LIMITS.TITLE_TEXT_MAX);
  const finalGlow: GlowStyleId = cleanTitle ? titleGlow || 'glow-cyber' : '';

  const path = `publicProfiles/${targetUid}`;
  try {
    await updateDoc(doc(db, 'publicProfiles', targetUid), {
      username: cleanName,
      titleText: cleanTitle,
      titleGlow: finalGlow,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSetRole(
  targetUid: string,
  grantAdmin: boolean,
  actingAdminUid: string
): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    if (grantAdmin) {
      await setDoc(doc(db, 'admins', targetUid), {
        uid: targetUid,
        grantedBy: actingAdminUid,
        createdAt: serverTimestamp(),
      });
    } else if (targetUid !== actingAdminUid) {
      await deleteDoc(doc(db, 'admins', targetUid));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
