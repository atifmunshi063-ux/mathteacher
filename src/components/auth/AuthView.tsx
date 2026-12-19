/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Mathematics Excellence Center (MEC)
 * Premium 3D Educational Authentication Experience
 * 
 * Theme: Midnight Blue & Dark Navy (#030712, #060d1d, #0b1a3a)
 * Accents: Emerald (#10b981), Cyan (#06b6d4), Gold (#f59e0b)
 * Security: Strict RBAC enforcement, no teacher self-registration, server-verified parent gateway
 */

import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  KeyRound,
  Mail,
  User,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Sun,
  Moon,
  CheckCircle2,
  Loader2,
  Phone,
  Eye,
  EyeOff,
  Users,
  Compass,
  Lock,
  ChevronRight,
  ExternalLink,
  Activity,
  Check,
  MapPin,
  X,
  Maximize2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';
import { TeacherMascot } from './TeacherMascot';
import type { ConfirmationResult } from 'firebase/auth';

interface AuthViewProps {
  onSuccess?: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onSuccess }) => {
  const {
    login,
    loginParent,
    register,
    isLoading,
    loginWithGoogle,
    resetPassword,
    sendPhoneVerification,
    confirmPhoneVerification,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();

  // Role: 'student' | 'teacher' | 'parent'
  const [role, setRole] = useState<'student' | 'teacher' | 'parent'>('student');
  const [studentMode, setStudentMode] = useState<'login' | 'register'>('login');

  // Student Auth Method: 'email' | 'phone'
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [phoneConfirmation, setPhoneConfirmation] = useState<ConfirmationResult | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusField, setFocusField] = useState<'email' | 'password' | 'name' | 'pin' | null>(null);

  // Honeypot field for bot trapping (invisible to legitimate users)
  const [honeypot, setHoneypot] = useState('');
  const [formStartTime] = useState(() => Date.now());

  // Parent Gateway Form Fields
  const [parentStudentIdentifier, setParentStudentIdentifier] = useState('');
  const [parentPin, setParentPin] = useState('');

  // Touched state for inline validation
  const [touched, setTouched] = useState({
    email: false,
    password: false,
    name: false,
    parentStudentIdentifier: false,
    parentPin: false,
  });

  // Forgot Password Drawer State
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);
  const [resetErrorMessage, setResetErrorMessage] = useState<string | null>(null);

  // Global Alerts
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // 3D Motion Preference (respects user toggle & OS preferences)
  const [motionDisabled, setMotionDisabled] = useState(false);

  // Fullscreen Photo Modal for Alokesh Sir
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  // Expose onSubmit for Google reCAPTCHA Enterprise automatic button binding
  useEffect(() => {
    const handler = (token: string) => {
      (window as any).__recaptchaToken = token;
      if (role === 'parent') {
        const parentForm = document.getElementById('parent-auth-form') as HTMLFormElement | null;
        if (parentForm) {
          if (typeof parentForm.requestSubmit === 'function') parentForm.requestSubmit();
          else parentForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }
      } else {
        const authForm = document.getElementById('auth-form') as HTMLFormElement | null;
        if (authForm) {
          if (typeof authForm.requestSubmit === 'function') authForm.requestSubmit();
          else authForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }
      }
    };
    (window as any).onSubmit = handler;
    return () => {
      if ((window as any).onSubmit === handler) {
        (window as any).onSubmit = undefined;
      }
    };
  }, [role]);

  // Validation Helpers
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isEmailValid = emailRegex.test(email.trim());
  const isPasswordValid = password.length >= 8;
  const isNameValid = studentMode === 'login' || name.trim().length >= 2;

  const handleBlur = (field: keyof typeof touched) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  // Student & Teacher Submit
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    setTouched((prev) => ({ ...prev, email: true, password: true, name: true }));

    if (!isEmailValid) {
      setError('Please provide a valid email address.');
      return;
    }
    if (!isPasswordValid) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (role === 'student' && studentMode === 'register' && !isNameValid) {
      setError('Please provide your full name (minimum 2 characters).');
      return;
    }

    try {
      // 1. Honeypot anti-spam check
      if (honeypot && honeypot.trim()) {
        setError('Automated submission rejected.');
        return;
      }
      const cleanEmail = email.trim().toLowerCase();

      if (role === 'student' && studentMode === 'register') {
        // Public registration: Server strictly assigns STUDENT role
        await register(name.trim(), cleanEmail, password, 'STUDENT', undefined, undefined, { website: honeypot, _formStartTime: formStartTime });
        setSuccessMsg('Account created successfully! Launching your student portal...');
      } else {
        // Login for Student or Teacher
        await login(cleanEmail, password, role, { website: honeypot, _formStartTime: formStartTime });
        setSuccessMsg('Welcome back! Launching your workspace...');
      }

      setTimeout(() => {
        onSuccess?.();
      }, 500);
    } catch (err: any) {
      console.error('Authentication error:', err);
      let msg = 'Authentication failed. Please verify your credentials.';
      if (err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password') {
        msg = 'Invalid email or password. Please try again.';
      } else if (err?.code === 'auth/user-not-found') {
        msg = 'No account found with this email. Please check spelling or register.';
      } else if (err?.code === 'auth/email-already-in-use') {
        msg = 'This email is already registered. Please sign in instead.';
      } else if (err?.message) {
        msg = err.message;
      }
      setError(msg);
    }
  };

  // Parent Gateway Submit (Server-verified)
  const handleParentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    setTouched((prev) => ({ ...prev, parentStudentIdentifier: true, parentPin: true }));

    const cleanIdentifier = parentStudentIdentifier.trim();
    const cleanPin = parentPin.trim();

    if (!cleanIdentifier || cleanIdentifier.length < 2) {
      setError('Please enter the student full name or roll number.');
      return;
    }
    if (!cleanPin || cleanPin.length < 4) {
      setError('Please enter the last 4 digits of the registered parent mobile number.');
      return;
    }

    try {
      // 1. Honeypot anti-spam check
      if (honeypot && honeypot.trim()) {
        setError('Automated submission rejected.');
        return;
      }
      await loginParent(cleanIdentifier, cleanPin, { website: honeypot, _formStartTime: formStartTime });
      setSuccessMsg('Student record verified! Launching parent & guardian portal...');
      setTimeout(() => {
        onSuccess?.();
      }, 500);
    } catch (err: any) {
      console.error('Parent login error:', err);
      setError(err?.message || 'Verification failed. Please check student details and PIN.');
    }
  };

  // Google Login
  const handleGoogleLogin = async () => {
    setError(null);
    try {
      await loginWithGoogle();
      onSuccess?.();
    } catch (err: any) {
      console.error('Google auth error:', err);
      setError(err?.message || 'Google sign-in was cancelled or failed.');
    }
  };

  // Phone OTP Send
  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!phoneNumber.trim()) {
      setError('Please enter a valid phone number (e.g. +91 9876543210).');
      return;
    }
    let cleanPhone = phoneNumber.trim().replace(/[\s-]/g, '');
    if (!cleanPhone.startsWith('+')) {
      cleanPhone = cleanPhone.length === 10 ? `+91${cleanPhone}` : `+${cleanPhone}`;
    }
    setIsSendingOtp(true);
    try {
      const confirmation = await sendPhoneVerification(cleanPhone, 'phone-recaptcha-container');
      setPhoneConfirmation(confirmation);
      setOtpSent(true);
      setSuccessMsg(`Verification code sent to ${cleanPhone}. Please enter the 6-digit OTP below.`);
    } catch (err: any) {
      console.error('Phone OTP error:', err);
      setError(err?.message || 'Failed to send SMS code. Please verify the phone number format.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Phone OTP Verify
  const handleVerifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!phoneConfirmation) {
      setError('Please request an SMS OTP first.');
      return;
    }
    if (!verificationCode.trim() || verificationCode.trim().length < 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    setIsVerifyingOtp(true);
    try {
      await confirmPhoneVerification(phoneConfirmation, verificationCode.trim());
      setSuccessMsg('Phone verified successfully! Entering portal...');
      onSuccess?.();
    } catch (err: any) {
      console.error('Code verification error:', err);
      setError(err?.message || 'Invalid or expired verification code. Please try again.');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // Forgot Password Submit
  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetErrorMessage(null);
    setResetSuccessMessage(null);

    const cleanTargetEmail = forgotPasswordEmail.trim().toLowerCase();
    if (!emailRegex.test(cleanTargetEmail)) {
      setResetErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsResettingPassword(true);
    try {
      await resetPassword(cleanTargetEmail);
      setResetSuccessMessage(`Password recovery link sent to ${cleanTargetEmail}. Please check your inbox.`);
    } catch (err: any) {
      setResetErrorMessage(err?.message || 'Failed to send password recovery email.');
    } finally {
      setIsResettingPassword(false);
    }
  };



  return (
    <div
      className={`relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden bg-[#030712] text-slate-100 font-sans selection:bg-cyan-500/30 selection:text-cyan-200 ${
        motionDisabled ? 'motion-disabled' : ''
      }`}
    >
      {/* 1. Clean, Premium Ambient Lighting with Subtle Organic Drift */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[650px] h-[650px] bg-amber-500/10 rounded-full blur-[140px] mix-blend-screen ambient-drift-one" />
        <div className="absolute top-1/3 -right-40 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[160px] mix-blend-screen ambient-drift-two" />
        <div className="absolute -bottom-40 left-1/3 w-[700px] h-[700px] bg-indigo-900/15 rounded-full blur-[180px] mix-blend-screen" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #f59e0b 1px, transparent 0)`,
            backgroundSize: '36px 36px',
          }}
        />
      </div>

      {/* 4. Top Header & Accessibility Bar */}
      <header className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative p-1.5 rounded-xl bg-slate-900/80 border border-amber-400/40 shadow-lg shadow-amber-500/10">
            <img
              src="/images/mec-logo-transparent.png"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.tried) {
                  target.dataset.tried = 'true';
                  target.src = '/logo.svg';
                }
              }}
              alt="Mathematics Excellence Centre Emblem"
              className="h-10 sm:h-12 w-auto object-contain"
            />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2">
              <span>MATHEMATICS EXCELLENCE CENTRE</span>
              <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider rounded-md bg-amber-400/15 text-amber-300 border border-amber-400/30">
                ESTD. 2018
              </span>
            </h1>
            <p className="text-[11px] sm:text-xs text-amber-200/80 font-serif italic">
              Quality Mathematics Education by Alokesh Sir • Arambag
            </p>
          </div>
        </div>

        {/* Action Controls: Reduced Motion Toggle & Theme */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMotionDisabled(!motionDisabled)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all flex items-center gap-1.5 ${
              motionDisabled
                ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                : 'bg-slate-900/70 text-slate-300 border-slate-700/60 hover:text-white hover:border-slate-500'
            }`}
            title="Toggle 3D visual animations (Reduced Motion)"
          >
            <Activity className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{motionDisabled ? 'Motion: Off' : '3D Motion: On'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-full bg-slate-900/70 text-slate-300 border border-slate-700/60 hover:text-white hover:border-slate-500 transition-all"
            title="Toggle theme appearance"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-cyan-300" />}
          </button>
        </div>
      </header>

      {/* 5. Main Hero & Dual-Column Authentication View */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* LEFT COLUMN: 3D Cartoon Teacher Mascot & Reactive Interface */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="lg:col-span-5 flex flex-col items-center justify-center space-y-4 sm:space-y-6 order-2 lg:order-1"
          >
            {/* The 3D Cartoon Teacher Character */}
            <TeacherMascot
              focusField={focusField}
              showPassword={showPassword}
              isLoading={isLoading}
              error={error}
              success={Boolean(successMsg)}
              role={role}
              studentMode={studentMode}
              motionDisabled={motionDisabled}
            />


          </motion.div>

          {/* RIGHT COLUMN: Institutional Header & Luxury Authentication Card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
            className="lg:col-span-7 flex flex-col justify-center space-y-6 text-left order-1 lg:order-2"
          >
            {/* Top Mentor Badge with Alokesh Sir Photo */}
            <div className="flex items-center gap-3.5 p-2 sm:p-2.5 pr-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-slate-900/80 to-slate-950/80 border border-amber-400/40 text-amber-300 shadow-xl shadow-amber-500/5 w-fit group">
              <button
                type="button"
                onClick={() => setShowPhotoModal(true)}
                className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden border border-amber-400/70 shrink-0 shadow-md bg-slate-950 hover:scale-105 transition-transform cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                title="Click to view classroom photo of Alokesh Sir"
              >
                <img
                  src="/images/alokesh-sir.png"
                  alt="Alokesh Sir"
                  className="w-full h-full object-cover"
                  style={{ objectPosition: "center 15%" }}
                  loading="eager"
                />
                <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
                <div className="absolute bottom-0 right-0 p-0.5 bg-black/60 rounded-tl text-[8px] text-amber-300">
                  <Maximize2 className="w-2.5 h-2.5" />
                </div>
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-bold text-amber-200">Alokesh Sir</span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                    Lead Mentor &amp; Founder
                  </span>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse hidden sm:inline-block" />
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-300/90 font-light mt-0.5">
                  <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>Near Reliance Trends, Arambag, Hooghly</span>
                </div>
              </div>
            </div>

            {/* Hero Main Headline */}
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-extrabold tracking-tight text-white leading-[1.14]">
                Shape Your Mathematical <br />
                <span className="bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent drop-shadow-md">
                  Excellence &amp; Mastery
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
                Empowering students from School Board examinations to elite national competitive benchmarks with rigorous analytical problem-solving and conceptual clarity.
              </p>
            </div>
            <div className="relative rounded-3xl bg-slate-950/80 backdrop-blur-2xl border border-slate-700/60 hover:border-emerald-500/40 p-6 sm:p-8 shadow-[0_20px_70px_rgba(0,0,0,0.7)] hover:shadow-[0_20px_80px_rgba(16,185,129,0.12)] transition-all overflow-hidden group">
              {/* Top radiant accent border glow */}
              <div className="absolute top-0 left-10 right-10 h-[2px] bg-gradient-to-r from-transparent via-emerald-400/80 to-transparent" />
              <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-amber-400/50 via-emerald-400/60 to-cyan-400/50 blur-[1px]" />
              
              {/* Card Top Role Switcher */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Select Portal:</span>
                  {role === 'student' && (
                    <div className="flex items-center gap-1 bg-slate-950/60 p-1 rounded-lg border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setStudentMode('login')}
                        className={`px-2.5 py-0.5 rounded-md text-xs font-medium transition-all ${
                          studentMode === 'login'
                            ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudentMode('register')}
                        className={`px-2.5 py-0.5 rounded-md text-xs font-medium transition-all ${
                          studentMode === 'register'
                            ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Register
                      </button>
                    </div>
                  )}
                </div>

                {/* 3 Role Selection Tabs */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-950/80 border border-slate-800">
                  {/* 1. Student Tab */}
                  <button
                    type="button"
                    onClick={() => {
                      setRole('student');
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      role === 'student'
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md shadow-emerald-500/20'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>Student</span>
                  </button>

                  {/* 2. Teacher Tab */}
                  <button
                    type="button"
                    onClick={() => {
                      setRole('teacher');
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      role === 'teacher'
                        ? 'bg-gradient-to-r from-indigo-500 via-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Faculty</span>
                  </button>

                  {/* 3. Parent Tab */}
                  <button
                    type="button"
                    onClick={() => {
                      setRole('parent');
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      role === 'parent'
                        ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-slate-950 shadow-md shadow-amber-500/25'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Parent</span>
                  </button>
                </div>
              </div>

              {/* Role Title Banner */}
              <div className="mb-5 text-left">
                {role === 'student' && (
                  <div>
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                      <GraduationCap className="w-5 h-5 text-emerald-400" />
                      <span>{studentMode === 'login' ? 'Student Academic Sign In' : 'New Student Enrollment'}</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {studentMode === 'login'
                        ? 'Access your coursework, exam marks, and doubt sessions.'
                        : 'Create your authenticated student membership.'}
                    </p>
                  </div>
                )}

                {role === 'teacher' && (
                  <div>
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-indigo-400" />
                      <span>Faculty &amp; Educator Gateway</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Batch management, attendance recording, and question bank system.
                    </p>
                    <div className="mt-2.5 p-2 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-[11px] text-indigo-200 flex items-start gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                      <span>Faculty accounts are provisioned exclusively by Administration. Self-registration is disabled.</span>
                    </div>
                  </div>
                )}

                {role === 'parent' && (
                  <div>
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                      <Users className="w-5 h-5 text-amber-400" />
                      <span>Parent &amp; Guardian Gateway</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Verified access to monitor your child’s attendance, fees, and test performance.
                    </p>
                  </div>
                )}
              </div>

              {/* Alert Feedback Messages */}
              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-start gap-2 text-left"
                  >
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </motion.div>
                )}
                {successMsg && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mb-4 p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2 text-left"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Method Switcher for Students (Email/Password vs Phone SMS OTP) */}
              {role === 'student' && (
                <div className="flex items-center gap-1.5 p-1 bg-slate-950/80 border border-slate-800 rounded-xl mb-4">
                  <button
                    type="button"
                    onClick={() => { setAuthMethod('email'); setError(null); }}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      authMethod === 'email'
                        ? 'bg-slate-800 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email &amp; Password</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMethod('phone'); setError(null); }}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      authMethod === 'phone'
                        ? 'bg-slate-800 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Phone SMS OTP</span>
                  </button>
                </div>
              )}

              {/* FORMS SECTION: STUDENT / TEACHER vs PARENT */}
              {role !== 'parent' ? (
                role === 'student' && authMethod === 'phone' ? (
                  /* STUDENT PHONE AUTHENTICATION FORM */
                  <form onSubmit={otpSent ? handleVerifyPhoneOtp : handleSendPhoneOtp} className="space-y-4 text-left">
                    {/* Invisible reCAPTCHA container for Firebase Phone Auth */}
                    <div id="phone-recaptcha-container"></div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Mobile Phone Number (with Country Code)
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required
                          disabled={otpSent}
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all disabled:opacity-60"
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        An official SMS verification code will be dispatched to your phone number.
                      </p>
                    </div>

                    {otpSent && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-semibold text-emerald-300">
                            Enter 6-Digit SMS Verification Code
                          </label>
                          <button
                            type="button"
                            onClick={() => { setOtpSent(false); setVerificationCode(''); }}
                            className="text-[11px] text-emerald-400 hover:underline"
                          >
                            Change Number
                          </button>
                        </div>
                        <div className="relative">
                          <KeyRound className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            maxLength={6}
                            value={verificationCode}
                            onChange={(e) => setVerificationCode(e.target.value)}
                            placeholder="123456"
                            className="w-full bg-slate-950/80 border border-emerald-500/50 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white font-mono tracking-widest placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                            autoFocus
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSendingOtp || isVerifyingOtp || isLoading}
                      className="w-full py-2.5 px-4 rounded-xl font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 cursor-pointer bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-emerald-500/25"
                    >
                      {isSendingOtp || isVerifyingOtp || isLoading ? (
                        <div className="flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                          <span className="font-mono text-xs tracking-wider">
                            {isSendingOtp ? 'Sending SMS Code...' : 'Verifying Code...'}
                          </span>
                        </div>
                      ) : (
                        <>
                          <span>{otpSent ? 'Verify Code & Enter Portal' : 'Send SMS OTP'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                <form id="auth-form" onSubmit={handleAuthSubmit} className="space-y-4 text-left">
                  {/* Honeypot Bot Trap - Hidden from legitimate users */}
                  <div className="hidden" aria-hidden="true" style={{ display: 'none', position: 'absolute', opacity: 0, pointerEvents: 'none' }}>
                    <label htmlFor="website">Leave blank</label>
                    <input
                      type="text"
                      id="website"
                      name="website"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                    />
                  </div>
                  {/* Name field for Student Registration */}
                  {role === 'student' && studentMode === 'register' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          onFocus={() => setFocusField('name')}
                          onBlur={() => {
                            handleBlur('name');
                            setFocusField(null);
                          }}
                          placeholder="e.g. Souvik Mukherjee"
                          className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                        />
                      </div>
                    </div>
                  )}

                  {/* Email Field */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      {role === 'teacher' ? 'Educator Email' : 'Student Email'}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onFocus={() => setFocusField('email')}
                        onBlur={() => {
                          handleBlur('email');
                          setFocusField(null);
                        }}
                        placeholder={role === 'teacher' ? 'faculty@mec.edu' : 'student@example.com'}
                        className={`w-full bg-slate-950/80 border rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all ${
                          role === 'teacher'
                            ? 'border-slate-700/80 focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-400 focus:shadow-[0_0_20px_rgba(99,102,241,0.25)]'
                            : 'border-slate-700/80 focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-400 focus:shadow-[0_0_20px_rgba(16,185,129,0.25)]'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Password Field */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-300">Password</label>
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(true)}
                        className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300 hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onFocus={() => setFocusField('password')}
                        onBlur={() => {
                          handleBlur('password');
                          setFocusField(null);
                        }}
                        placeholder="••••••••••••"
                        className={`w-full bg-slate-950/80 border rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all ${
                          role === 'teacher'
                            ? 'border-slate-700/80 focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-400 focus:shadow-[0_0_20px_rgba(99,102,241,0.25)]'
                            : 'border-slate-700/80 focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-400 focus:shadow-[0_0_20px_rgba(16,185,129,0.25)]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Main Action Button */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`g-recaptcha w-full py-3 rounded-xl font-bold text-sm tracking-wide transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-98 ${
                      role === 'teacher'
                        ? 'bg-gradient-to-r from-indigo-500 via-indigo-600 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white shadow-indigo-600/30'
                        : 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-emerald-500/25'
                    }`}
                    data-sitekey="6LffWfUtAAAAAESswHnH4ZXUS16L1POnqLth2ea9"
                    data-callback="onSubmit"
                    data-action="submit"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <svg className="w-5 h-5 animate-spin text-current" viewBox="0 0 24 24" fill="none">
                          <path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.267-8-12.356-8-5.096 0-5.096 8 0 8 5.09 0 7.261-8 12.356-8z" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span className="font-mono text-xs tracking-wider animate-pulse">Calculating Verification...</span>
                      </div>
                    ) : (
                      <>
                        <span>{role === 'student' && studentMode === 'register' ? 'Register Student' : 'Sign In'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  {/* Google OAuth Alternative - Exclusively for Students (Faculty accounts use verified institutional credentials) */}
                  {role === 'student' && (
                    <>
                      <div className="relative py-2 flex items-center justify-center">
                        <div className="border-t border-slate-800 w-full" />
                        <span className="bg-slate-900 px-3 text-[11px] font-mono text-slate-500 uppercase">Or</span>
                      </div>

                      <button
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={isLoading}
                        className="w-full py-2.5 rounded-xl border border-slate-700/80 bg-slate-950/60 hover:bg-slate-900 text-slate-200 text-xs font-semibold tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24">
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                          />
                        </svg>
                        <span>Continue with Google</span>
                      </button>
                    </>
                  )}
                  </form>
                )
              ) : (
                /* PARENT VERIFICATION GATEWAY FORM */
                <form id="parent-auth-form" onSubmit={handleParentSubmit} className="space-y-4 text-left">
                  {/* Honeypot Bot Trap - Hidden from legitimate users */}
                  <div className="hidden" aria-hidden="true" style={{ display: 'none', position: 'absolute', opacity: 0, pointerEvents: 'none' }}>
                    <label htmlFor="parent_website">Leave blank</label>
                    <input
                      type="text"
                      id="parent_website"
                      name="website"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Student Full Name or Roll Number
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={parentStudentIdentifier}
                        onChange={(e) => setParentStudentIdentifier(e.target.value)}
                        onFocus={() => setFocusField('name')}
                        onBlur={() => setFocusField(null)}
                        placeholder="e.g. Souvik Mukherjee or MEC-101"
                        className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Parent Mobile Number / PIN (Last 4 Digits)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        maxLength={12}
                        value={parentPin}
                        onChange={(e) => setParentPin(e.target.value)}
                        onFocus={() => setFocusField('pin')}
                        onBlur={() => setFocusField(null)}
                        placeholder="e.g. 3456 (or full 10-digit mobile number)"
                        className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-400 focus:shadow-[0_0_20px_rgba(245,158,11,0.25)] transition-all font-mono tracking-wider"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Enter the last 4 digits (or full 10 digits) of the mobile number registered with MEC at admission.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="g-recaptcha w-full py-3 rounded-xl font-bold text-sm tracking-wide bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 shadow-lg shadow-amber-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                    data-sitekey="6LffWfUtAAAAAESswHnH4ZXUS16L1POnqLth2ea9"
                    data-callback="onSubmit"
                    data-action="submit"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <svg className="w-5 h-5 animate-spin text-slate-950" viewBox="0 0 24 24" fill="none">
                          <path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.267-8-12.356-8-5.096 0-5.096 8 0 8 5.09 0 7.261-8 12.356-8z" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span className="font-mono text-xs tracking-wider animate-pulse">Verifying Guardian Record...</span>
                      </div>
                    ) : (
                      <>
                        <span>Verify &amp; Enter Parent Portal</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>


          </motion.div>
        </div>
      </main>

      {/* 6. Forgot Password Inline Modal */}
      <AnimatePresence>
        {showForgotPassword && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-left"
            >
              <h4 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-cyan-400" />
                <span>Password Recovery</span>
              </h4>
              <p className="text-xs text-slate-400 mb-4">
                Enter your registered account email. A secure recovery link will be dispatched immediately.
              </p>

              {resetErrorMessage && (
                <div className="mb-3 p-2.5 rounded-lg bg-red-950/60 border border-red-500/30 text-red-200 text-xs">
                  {resetErrorMessage}
                </div>
              )}
              {resetSuccessMessage && (
                <div className="mb-3 p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-emerald-200 text-xs">
                  {resetSuccessMessage}
                </div>
              )}

              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Account Email</label>
                  <input
                    type="email"
                    required
                    value={forgotPasswordEmail}
                    onChange={(e) => setForgotPasswordEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(false)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={isResettingPassword}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-all flex items-center gap-1.5"
                  >
                    {isResettingPassword ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>Send Recovery Link</span>}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* 6B. Fullscreen Classroom Photo Modal for Alokesh Sir */}
        {showPhotoModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-lg rounded-3xl overflow-hidden bg-slate-900 border border-amber-400/50 shadow-2xl shadow-amber-500/20"
            >
              <div className="flex items-center justify-between px-5 py-3.5 bg-slate-950 border-b border-amber-400/20">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-xs sm:text-sm font-bold text-amber-200">
                    Alokesh Sir • Lead Faculty &amp; Founder
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPhotoModal(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  aria-label="Close photo preview"
                >
                  <X className="w-5 h-5 text-amber-400" />
                </button>
              </div>

              <div className="relative aspect-[4/5] w-full bg-black">
                <img
                  src="/images/alokesh-sir.png"
                  alt="Alokesh Sir in classroom at Mathematics Excellence Centre, Arambag"
                  className="w-full h-full object-cover"
                  style={{ objectPosition: "center 15%" }}
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 text-left pointer-events-none">
                  <p className="text-base font-serif font-bold text-white drop-shadow-md">
                    Mathematics Excellence Centre (MEC)
                  </p>
                  <p className="text-xs text-amber-300 font-light drop-shadow">
                    Near Reliance Trends, Arambag, Hooghly • Concept-First Pedagogy
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 7. Institutional Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 text-center text-xs text-slate-400 border-t border-slate-800/80">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} Mathematics Excellence Centre (MEC). All rights reserved.</p>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Arambag, Hooghly</span>
            <span>•</span>
            <span className="text-amber-400 font-medium">Head Faculty: Alokesh Sir</span>
            <span>•</span>
            <span>End-to-End Cryptographic Security</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
