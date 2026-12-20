/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { AuthUser, UserRole } from '../types';
import { auth, isFirebaseConfigured, functions } from '../firebase/config';
import { httpsCallable } from 'firebase/functions';
import { setActiveTeacherId } from '../utils/teacherScope';
import { clearApiCache } from '../lib/api';
import {
  getUserProfile,
  syncUserProfile,
  loginWithFirebase,
  registerWithFirebase,
  logoutFirebase,
  loginWithGoogle as loginWithGoogleService,
  resetUserPassword,
  syncFirebaseSessionWithBackend,
  setupRecaptcha,
  sendPhoneOtp,
  verifyPhoneOtp,
  clearRecaptcha,
} from '../firebase/authService';
import type { ConfirmationResult } from 'firebase/auth';

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string, requestedRole?: string, extra?: { website?: string; _formStartTime?: number }) => Promise<AuthUser>;
  loginParent: (studentIdentifier: string, parentPinOrPhone: string, extra?: { website?: string; _formStartTime?: number }) => Promise<AuthUser>;
  register: (name: string, email: string, password: string, role?: UserRole, student_id?: string, invite_code?: string, extra?: { website?: string; _formStartTime?: number }) => Promise<AuthUser>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => void;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  loginWithGoogle: () => Promise<AuthUser>;
  sendPhoneVerification: (phoneNumber: string, containerId: string) => Promise<ConfirmationResult>;
  confirmPhoneVerification: (confirmationResult: ConfirmationResult, code: string) => Promise<AuthUser>;
  setSession: (user: AuthUser, token: string) => void;
  setUserRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'mathteacher_auth_token';

// Determine backend API host dynamically
const getApiBaseUrl = (): string => {
  if (typeof window === 'undefined') return '';
  const hostname = window.location.hostname;
  const port = window.location.port;
  if ((hostname === 'localhost' || hostname === '127.0.0.1') && port && port !== '3001') {
    return `http://${hostname}:3001`;
  }
  return '';
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem(TOKEN_KEY);
  });
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const apiBase = getApiBaseUrl();

  // Helper for authenticated HTTP requests
  const authFetch = useCallback(
    async (endpoint: string, options: RequestInit = {}): Promise<Response> => {
      const url = endpoint.startsWith('http') ? endpoint : `${apiBase}${endpoint}`;
      const headers = new Headers(options.headers || {});

      const currentToken = token || localStorage.getItem(TOKEN_KEY);
      if (currentToken) {
        headers.set('Authorization', `Bearer ${currentToken}`);
      }
      if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
      }

      return fetch(url, { ...options, headers });
    },
    [token, apiBase]
  );

  // Restore session on app boot: Firebase listener or API token fallback
  const prevUidRef = React.useRef<string | null>(null);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const safetyTimer = setTimeout(() => {
        setIsLoading(false);
      }, 2500);

      const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        const nextUid = fbUser?.uid || null;
        if (prevUidRef.current !== null && prevUidRef.current !== nextUid) {
          clearApiCache();
        }
        prevUidRef.current = nextUid;
        try {
          if (fbUser) {
            const userEmail = fbUser.email?.toLowerCase().trim();

            // Retrieve cryptographically verified custom claims from Firebase Auth token
            let tokenClaimsRole: string | undefined = undefined;
            try {
              const tokenResult = await fbUser.getIdTokenResult();
              tokenClaimsRole = tokenResult?.claims?.role as string | undefined;
            } catch (err) {
              console.warn('Failed to fetch token claims:', err);
            }

            // Retrieve verified profile document from Firestore
            let profile: any = null;
            try {
              profile = await Promise.race([
                getUserProfile(fbUser.uid),
                new Promise<null>((res) => setTimeout(() => res(null), 1800)),
              ]);
            } catch (err) {
              console.warn('Failed to fetch user profile:', err);
            }

            // Authoritative role resolution:
            // 1. Firebase Token Custom Claims (cryptographically signed by Firebase Auth server)
            // 2. Server-stored Firestore Profile
            // Never rely on client localStorage to grant Teacher or Admin privileges.
            const tokenRole = tokenClaimsRole?.toUpperCase();
            const profileRole = profile?.role?.toUpperCase();
            const isTeacher = tokenRole === 'TEACHER' || profileRole === 'TEACHER';
            const isParent = profileRole === 'PARENT';
            const normalizedRole: UserRole = isTeacher ? 'TEACHER' : isParent ? 'PARENT' : 'STUDENT';

            if (!profile) {
              const defaultRole = isTeacher ? 'teacher' : 'student';
              try {
                await Promise.race([
                  syncUserProfile(fbUser, defaultRole),
                  new Promise<null>((res) => setTimeout(() => res(null), 1500)),
                ]);
              } catch (err) {
                console.warn('Failed to sync user profile:', err);
              }
            }

            const idToken = await Promise.race([
              fbUser.getIdToken(),
              new Promise<string>((res) => setTimeout(() => res(''), 1500)),
            ]);

            const authUser: AuthUser = {
              id: fbUser.uid,
              name: profile?.name || fbUser.displayName || (userEmail ? userEmail.split('@')[0] : 'User'),
              email: profile?.email || userEmail || '',
              role: normalizedRole,
              student_id: profile?.student_id || null,
              status: profile?.status,
            };

            let sessionToken = idToken;
            if (idToken) {
              try {
                const synced = await syncFirebaseSessionWithBackend(apiBase, idToken);
                if (synced?.token) {
                  sessionToken = synced.token;
                  if (synced.user?.student_id) {
                    authUser.student_id = synced.user.student_id;
                  }
                  if (synced.user?.role) {
                    authUser.role = (synced.user.role === 'TEACHER' || synced.user.role === 'ADMIN' ? synced.user.role : normalizedRole) as UserRole;
                  }
                }
              } catch (syncErr) {
                console.warn('Backend session bridge warning on boot:', syncErr);
              }
            }

            if (authUser.role === 'TEACHER' || authUser.role === 'ADMIN') {
              setActiveTeacherId(authUser.id);
            } else {
              setActiveTeacherId(null);
            }
            setUser(authUser);
            if (sessionToken) {
              setToken(sessionToken);
              localStorage.setItem(TOKEN_KEY, sessionToken);
              if (authUser.student_id) {
                localStorage.setItem('mathteacher_active_student_id', authUser.student_id);
              }
            }

          } else {
            const storedToken = localStorage.getItem(TOKEN_KEY);
            if (storedToken) {
              // Authoritative token verification: never trust unverified client localStorage
              try {
                const res = await fetch(`${apiBase}/api/auth/me`, {
                  headers: {
                    Authorization: `Bearer ${storedToken}`,
                  },
                });
                if (res.ok) {
                  const data = await res.json();
                  if (data?.user) {
                    setUser(data.user);
                    setToken(storedToken);
                    if (data.user?.role === 'TEACHER' || data.user?.role === 'ADMIN') {
                      setActiveTeacherId(data.user.id);
                    } else {
                      setActiveTeacherId(null);
                    }
                    return;
                  }
                }
              } catch (e) {
                console.warn('Session verification error:', e);
              }
              // If token verification fails, clear untrusted session
              setUser(null);
              setToken(null);
              localStorage.removeItem(TOKEN_KEY);
            } else {
              setUser(null);
              setToken(null);
              localStorage.removeItem(TOKEN_KEY);
            }
          }
        } finally {
          setIsLoading(false);
          clearTimeout(safetyTimer);
        }
      });

      return () => {
        clearTimeout(safetyTimer);
        unsubscribe();
      };
    }

    // Fallback if Firebase credentials are not yet configured: check local JWT
    const restoreLocalSession = async () => {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch(`${apiBase}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        });

        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setToken(savedToken);
        } else {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
        }
      } catch (err) {
        console.error('Failed to verify authentication token:', err);
      } finally {
        setIsLoading(false);
      }
    };

    restoreLocalSession();
  }, [apiBase]);

  // Synchronize authentication state across multiple browser tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === TOKEN_KEY) {
        if (!e.newValue) {
          // User logged out in another tab
          setUser(null);
          setToken(null);
          setActiveTeacherId(null);
        } else if (e.newValue !== token) {
          // User logged in or switched account in another tab
          setToken(e.newValue);
          fetch(`${apiBase}/api/auth/me`, {
            headers: { Authorization: `Bearer ${e.newValue}` },
          })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
              if (data?.user) {
                setUser(data.user);
                if (data.user.role === 'TEACHER' || data.user.role === 'ADMIN') {
                  setActiveTeacherId(data.user.id);
                } else {
                  setActiveTeacherId(null);
                }
              }
            })
            .catch((err) => {
              console.warn('Cross-tab session synchronization failed:', err);
            });
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [token, apiBase]);

  // Login
  const login = async (
    email: string,
    password: string,
    _requestedRole?: string,
    extra?: { website?: string; _formStartTime?: number }
  ): Promise<AuthUser> => {
    setIsLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const isDemoAccount =
        cleanEmail === 'demostudent@gmail.com' ||
        cleanEmail === 'demoteacher@gmail.com' ||
        cleanEmail === 'teacher@test.com';

      // For standard accounts (non-demo), attempt Firebase first if configured
      if (isFirebaseConfigured && !isDemoAccount) {
        try {
          const { user: authUser, token: idToken } = await loginWithFirebase(cleanEmail, password);

          // Synchronize with Express backend to bridge Firebase ID token to local HMAC JWT & auto-sync SQLite records
          let sessionToken = idToken;
          try {
            const synced = await syncFirebaseSessionWithBackend(apiBase, idToken);
            if (synced?.token) {
              sessionToken = synced.token;
              if (synced.user?.student_id) {
                authUser.student_id = synced.user.student_id;
              }
              if (synced.user?.role) {
                authUser.role = synced.user.role;
              }
            }
          } catch (syncErr) {
            console.warn('Backend sync warning:', syncErr);
          }

          if (authUser.role === 'TEACHER') {
            try {
              await auth.currentUser?.getIdToken(true);
            } catch (e) {
              console.warn('Token refresh warning:', e);
            }
          }

          setSession(authUser, sessionToken);
          return authUser;
        } catch (fbErr: any) {
          console.warn('Firebase login failed, falling back to local backend authentication:', fbErr);
        }
      }

      // Try local Express backend API
      try {
        const res = await fetch(`${apiBase}/api/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: cleanEmail,
            password,
            website: extra?.website || undefined,
            _formStartTime: extra?._formStartTime || undefined,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const receivedUser: AuthUser = data.user;
          const receivedToken: string = data.token;

          localStorage.setItem(TOKEN_KEY, receivedToken);
          if (receivedUser.student_id) {
            localStorage.setItem('mathteacher_active_student_id', receivedUser.student_id);
          }
          setToken(receivedToken);
          setUser(receivedUser);

          return receivedUser;
        } else {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || 'Login failed. Please check your credentials.');
        }
      } catch (backendErr: any) {
        throw backendErr;
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Register
  const register = async (
    name: string,
    email: string,
    password: string,
    role: UserRole = 'STUDENT',
    student_id?: string,
    invite_code?: string,
    extra?: { website?: string; _formStartTime?: number }
  ): Promise<AuthUser> => {
    setIsLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const normalizedRole: UserRole = role.toLowerCase() === 'teacher' ? 'TEACHER' : 'STUDENT';



      if (isFirebaseConfigured) {
        const { user: authUser, token: idToken } = await registerWithFirebase(
          name,
          cleanEmail,
          password,
          normalizedRole,
          invite_code
        );
        
        if (normalizedRole === 'TEACHER') {
          let verified = false;
          let verificationError = 'Failed to verify teacher invite code with server.';

          // 1. Try Firebase Cloud Function setTeacherClaim
          if (functions) {
            try {
              const setTeacherClaim = httpsCallable(functions, 'setTeacherClaim');
              await setTeacherClaim({ code: invite_code?.trim() || '', name: name.trim() });
              await auth.currentUser?.getIdToken(true);
              verified = true;
            } catch (cloudErr: any) {
              verificationError = cloudErr?.message || verificationError;
            }
          }

          // 2. If Cloud Function not available, upgrade role via authenticated Express server /api/auth/claim-teacher
          if (!verified) {
            try {
              const res = await fetch(`${apiBase}/api/auth/claim-teacher`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                  code: invite_code?.trim() || '',
                  name: name.trim(),
                }),
              });
              if (res.ok) {
                const claimData = await res.json();
                if (claimData?.user) {
                  authUser.role = 'TEACHER';
                  authUser.status = 'active';
                }
                verified = true;
              } else {
                const data = await res.json();
                verificationError = data.error || 'Invalid teacher invite code.';
              }
            } catch (serverErr) {
              // Express backend unreachable
            }
          }

          if (!verified) {
            try {
              await auth.currentUser?.delete();
            } catch {}
            throw new Error(verificationError);
          }
        }

        // Synchronize with Express backend to bridge Firebase ID token to local HMAC JWT & auto-sync SQLite records
        let sessionToken = idToken;
        try {
          const synced = await syncFirebaseSessionWithBackend(apiBase, idToken);
          if (synced?.token) {
            sessionToken = synced.token;
            if (synced.user?.student_id) {
              authUser.student_id = synced.user.student_id;
            }
          }
        } catch (syncErr) {
          console.warn('Backend sync warning:', syncErr);
        }

        setSession(authUser, sessionToken);
        return authUser;
      }

      const res = await fetch(`${apiBase}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          student_id,
          invite_code,
          website: extra?.website || undefined,
          _formStartTime: extra?._formStartTime || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed. Please check inputs.');
      }

      const receivedUser: AuthUser = data.user;
      const receivedToken: string = data.token;

      localStorage.setItem(TOKEN_KEY, receivedToken);
      if (receivedUser.student_id) {
        localStorage.setItem('mathteacher_active_student_id', receivedUser.student_id);
      }
      setToken(receivedToken);
      setUser(receivedUser);

      return receivedUser;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (): Promise<AuthUser> => {
    setIsLoading(true);
    try {
      const { user: authUser, token: idToken } = await loginWithGoogleService();
      let sessionToken = idToken;
      try {
        const synced = await syncFirebaseSessionWithBackend(apiBase, idToken);
        if (synced?.token) {
          sessionToken = synced.token;
          if (synced.user?.student_id) {
            authUser.student_id = synced.user.student_id;
          }
          if (synced.user?.role) {
            authUser.role = synced.user.role;
          }
        }
      } catch (syncErr) {
        console.warn('Backend sync warning:', syncErr);
      }
      setSession(authUser, sessionToken);
      return authUser;
    } finally {
      setIsLoading(false);
    }
  };

  const sendPhoneVerification = async (phoneNumber: string, containerId: string): Promise<ConfirmationResult> => {
    setIsLoading(true);
    try {
      const verifier = setupRecaptcha(containerId);
      const confirmationResult = await sendPhoneOtp(phoneNumber, verifier);
      return confirmationResult;
    } finally {
      setIsLoading(false);
    }
  };

  const confirmPhoneVerification = async (
    confirmationResult: ConfirmationResult,
    code: string
  ): Promise<AuthUser> => {
    setIsLoading(true);
    try {
      const { user: authUser, token: idToken } = await verifyPhoneOtp(confirmationResult, code);
      let sessionToken = idToken;
      try {
        const synced = await syncFirebaseSessionWithBackend(apiBase, idToken);
        if (synced?.token) {
          sessionToken = synced.token;
          if (synced.user?.student_id) {
            authUser.student_id = synced.user.student_id;
          }
          if (synced.user?.role) {
            authUser.role = synced.user.role;
          }
        }
      } catch (syncErr) {
        console.warn('Backend sync warning:', syncErr);
      }
      setSession(authUser, sessionToken);
      return authUser;
    } finally {
      setIsLoading(false);
    }
  };

  const setSession = (authUser: AuthUser, idToken: string) => {
    setUser(authUser);
    setToken(idToken);
    localStorage.setItem(TOKEN_KEY, idToken);
    localStorage.setItem('mathteacher_user_id', authUser.id);
    if (authUser.student_id) {
      localStorage.setItem('mathteacher_active_student_id', authUser.student_id);
    }
    if (authUser.role === 'TEACHER' || authUser.role === 'ADMIN') {
      setActiveTeacherId(authUser.id);
    } else {
      setActiveTeacherId(null);
    }
  };

  // Secure server-side parent verification
  const loginParent = async (
    studentIdentifier: string,
    parentPinOrPhone: string,
    extra?: { website?: string; _formStartTime?: number }
  ): Promise<AuthUser> => {
    setIsLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/parent-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentIdentifier,
          parentPinOrPhone,
          website: extra?.website || undefined,
          _formStartTime: extra?._formStartTime || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Parent verification failed');
      }

      const parentUser: AuthUser = data.user;
      const parentToken: string = data.token;

      localStorage.setItem(TOKEN_KEY, parentToken);
      localStorage.setItem('mathteacher_user_role', 'parent');
      localStorage.setItem('mathteacher_active_student_id', parentUser.student_id || '');
      localStorage.setItem('mathteacher_parent_name', parentUser.name);
      localStorage.setItem('mathteacher_parent_email', parentUser.email);
      setToken(parentToken);
      setUser(parentUser);
      setActiveTeacherId(null);
      return parentUser;
    } finally {
      setIsLoading(false);
    }
  };

  const setUserRole = (newRole: UserRole) => {
    const roleUpper = String(newRole).toUpperCase();
    // Security restriction: Only authenticated TEACHER or ADMIN can switch to PARENT preview mode
    if (user && (user.role === 'TEACHER' || user.role === 'ADMIN')) {
      if (roleUpper === 'PARENT') {
        localStorage.setItem('mathteacher_user_role', 'parent');
        return;
      }
      if (roleUpper === 'TEACHER') {
        localStorage.setItem('mathteacher_user_role', 'teacher');
        return;
      }
    }
    // Prevent unauthenticated guests or students from granting themselves TEACHER or ADMIN privileges
  };

  // Logout
  const logout = async () => {
    try {
      if (isFirebaseConfigured) {
        await logoutFirebase();
      }
    } catch (err) {
      console.warn('Firebase logout notice:', err);
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('mathteacher_user_role');
    localStorage.removeItem('mathteacher_active_student_id');
    localStorage.removeItem('mathteacher_parent_name');
    localStorage.removeItem('mathteacher_parent_email');
    setActiveTeacherId(null);
    clearApiCache();
    localStorage.removeItem('mathteacher_user_id');
    setToken(null);
    setUser(null);
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.replaceState(null, '', '/');
    }
  };

  const resetPassword = async (email: string): Promise<void> => {
    if (isFirebaseConfigured) {
      await resetUserPassword(email);
    } else {
      throw new Error(
        'Self-service password recovery requires cloud mail services. Please contact the MEC administrator directly at admin@mathteacher.app to reset your credentials.'
      );
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        loginParent,
        register,
        resetPassword,
        logout,
        authFetch,
        loginWithGoogle,
        sendPhoneVerification,
        confirmPhoneVerification,
        setSession,
        setUserRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
