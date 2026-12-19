/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  User as FirebaseUser,
  GoogleAuthProvider,
  signInWithPopup,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from './config';
import { AuthUser, UserProfileDocument, UserRole } from '../types';

export const getUserProfile = async (uid: string): Promise<UserProfileDocument | null> => {
  try {
    const res = await fetch(`/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('mathteacher_auth_token') || ''}`
      }
    });
    if (res.ok) {
      const data = await res.json();
      return data?.user || null;
    }
  } catch (error) {
    console.warn('Error fetching user profile from backend API:', error);
  }
  return null;
};

export const syncUserProfile = async (
  firebaseUser: FirebaseUser,
  defaultRole: 'teacher' | 'student' = 'student',
  customName?: string
): Promise<UserProfileDocument | null> => {
  return null;
};

export const loginWithFirebase = async (
  email: string,
  pass: string
): Promise<{ user: AuthUser; token: string }> => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase credentials are not configured in .env. Please check your settings.');
  }

  const credential = await signInWithEmailAndPassword(auth, email.trim(), pass);
  const fbUser = credential.user;
  const userEmail = (fbUser.email || email).toLowerCase().trim();
  const idToken = await fbUser.getIdToken();

  // Establish verified backend session using Express API & Firebase Admin SDK
  const session = await syncFirebaseSessionWithBackend('', idToken);
  if (session && session.user) {
    return { user: session.user, token: session.token };
  }

  const user: AuthUser = {
    id: fbUser.uid,
    name: fbUser.displayName || (userEmail ? userEmail.split('@')[0] : 'User'),
    email: userEmail,
    role: 'STUDENT',
    student_id: null,
  };

  return { user, token: idToken };
};

export const registerWithFirebase = async (
  name: string,
  email: string,
  pass: string,
  role: 'teacher' | 'student' | 'TEACHER' | 'STUDENT' = 'student',
  _inviteCode?: string
): Promise<{ user: AuthUser; token: string }> => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase credentials are not configured in .env. Please check your settings.');
  }

  // Security policy: Public self-registration ONLY creates STUDENT accounts.
  // Teacher accounts must be provisioned by an authenticated administrator.
  if (role.toLowerCase() === 'teacher') {
    throw new Error('Faculty accounts cannot be created via public self-registration. Please contact the MEC administrator for faculty onboarding.');
  }

  const credential = await createUserWithEmailAndPassword(auth, email.trim(), pass);
  const fbUser = credential.user;

  // Update display name
  if (name.trim()) {
    try {
      await updateProfile(fbUser, { displayName: name.trim() });
    } catch (err) {
      console.warn('Failed to update displayName:', err);
    }
  }

  const idToken = await fbUser.getIdToken();

  // Establish verified backend session and register profile in Cloud Firestore via Firebase Admin SDK
  const session = await syncFirebaseSessionWithBackend('', idToken);
  if (session && session.user) {
    return { user: session.user, token: session.token };
  }

  const user: AuthUser = {
    id: fbUser.uid,
    name: name.trim() || fbUser.displayName || 'Student',
    email: email.trim().toLowerCase(),
    role: 'STUDENT',
    student_id: null,
    status: 'pending_profile',
  };

  return { user, token: idToken };
};

export const loginWithGoogle = async (): Promise<{ user: AuthUser; token: string }> => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase credentials are not configured in .env. Please check your settings.');
  }

  const provider = new GoogleAuthProvider();
  const credential = await signInWithPopup(auth, provider);
  const fbUser = credential.user;
  const idToken = await fbUser.getIdToken();

  // Bridge session to backend
  const session = await syncFirebaseSessionWithBackend('', idToken);
  if (session && session.user) {
    return { user: session.user, token: session.token };
  }

  const user: AuthUser = {
    id: fbUser.uid,
    name: fbUser.displayName || 'Google User',
    email: fbUser.email || '',
    role: 'STUDENT',
    student_id: null,
  };

  return { user, token: idToken };
};

let activeRecaptchaVerifier: RecaptchaVerifier | null = null;

export const clearRecaptcha = (): void => {
  if (activeRecaptchaVerifier) {
    try {
      activeRecaptchaVerifier.clear();
    } catch (e) {
      console.warn('Error clearing reCAPTCHA widget:', e);
    }
    activeRecaptchaVerifier = null;
  }
};

export const setupRecaptcha = (containerId: string): RecaptchaVerifier => {
  if (!auth) throw new Error('Firebase Auth not initialized.');
  clearRecaptcha();
  const verifier = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
  activeRecaptchaVerifier = verifier;
  return verifier;
};

export const sendPhoneOtp = async (phoneNumber: string, appVerifier: RecaptchaVerifier): Promise<ConfirmationResult> => {
  if (!auth) throw new Error('Firebase Auth not initialized.');
  try {
    return await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
  } catch (err) {
    clearRecaptcha();
    throw err;
  }
};

export const verifyPhoneOtp = async (
  confirmationResult: ConfirmationResult,
  code: string,
  targetRole: 'teacher' | 'student' = 'student'
): Promise<{ user: AuthUser; token: string }> => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase credentials are not configured in .env.');
  }
  const credential = await confirmationResult.confirm(code);
  const fbUser = credential.user;

  let profile = await getUserProfile(fbUser.uid);
  if (!profile) {
    profile = await syncUserProfile(fbUser, targetRole, fbUser.phoneNumber || 'Phone User');
  }

  const token = await fbUser.getIdToken();
  const resolvedRole = profile?.role || targetRole;
  const normalizedRole: UserRole = resolvedRole.toLowerCase() === 'teacher' ? 'TEACHER' : 'STUDENT';

  const user: AuthUser = {
    id: fbUser.uid,
    name: profile?.name || fbUser.displayName || fbUser.phoneNumber || 'User',
    email: profile?.email || fbUser.email || '',
    role: normalizedRole,
    student_id: profile?.student_id || null,
  };

  return { user, token };
};

export const logoutFirebase = async (): Promise<void> => {
  if (auth) {
    await signOut(auth);
  }
};

export const resetUserPassword = async (email: string): Promise<void> => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase credentials are not configured.');
  }
  await sendPasswordResetEmail(auth, email.trim());
};

/**
 * Bridges a Firebase Auth ID token to a local Express HMAC JWT session.
 * Ensures the user and student records are automatically provisioned in SQLite.
 */
export const syncFirebaseSessionWithBackend = async (
  apiBase: string,
  idToken: string
): Promise<{ token: string; user: AuthUser } | null> => {
  try {
    const res = await fetch(`${apiBase}/api/auth/firebase-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.token && data?.user) {
        return { token: data.token, user: data.user };
      }
    }
  } catch (err) {
    console.warn('Failed to sync Firebase session with SQLite backend:', err);
  }
  return null;
};
