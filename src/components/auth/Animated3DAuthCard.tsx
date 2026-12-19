/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Animated 3D Effect Login & Sign Up Form
 * Adapted from: https://github.com/AymanAltairi73/The-Animated-3D-Effect-Login-And-SignUp-Form
 * Enhanced for Mathematics Excellence Platform with Firebase & Express Authentication
 */

import React, { useState } from 'react';
import { Mail, Lock, User, Eye, EyeOff, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface Animated3DAuthCardProps {
  onSuccess?: () => void;
  onForgotPasswordClick?: () => void;
}

export const Animated3DAuthCard: React.FC<Animated3DAuthCardProps> = ({
  onSuccess,
  onForgotPasswordClick,
}) => {
  const { login, register, isLoading } = useAuth();

  // Mode: false = Log In (front), true = Sign Up (back)
  const [isFlipped, setIsFlipped] = useState(false);

  // Form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPass, setSignupPass] = useState('');
  const [showSignupPass, setShowSignupPass] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!loginEmail.trim() || !loginPass.trim()) {
      setErrorMessage('Please enter your email and password.');
      return;
    }

    try {
      await login(loginEmail.trim(), loginPass);
      setSuccessMessage('Welcome back! Successfully logged in.');
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed. Please check credentials.');
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!signupName.trim() || !signupEmail.trim() || !signupPass.trim()) {
      setErrorMessage('Please fill in your name, email, and password.');
      return;
    }

    if (signupPass.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    try {
      await register(
        signupName.trim(),
        signupEmail.trim(),
        signupPass,
        'student'
      );
      setSuccessMessage('Account registered successfully! Logging you in...');
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center p-2 sm:p-4 select-none">
      {/* 3D Mode Header & Toggle */}
      <div className="text-center mb-4">
        <h6 className="text-xs uppercase tracking-widest font-mono font-bold text-slate-300 flex items-center justify-center gap-6">
          <span
            onClick={() => setIsFlipped(false)}
            className={`cursor-pointer transition-colors ${
              !isFlipped ? 'text-[#12f8ad] font-extrabold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Log In
          </span>
          <span
            onClick={() => setIsFlipped(true)}
            className={`cursor-pointer transition-colors ${
              isFlipped ? 'text-[#12f8ad] font-extrabold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign Up
          </span>
        </h6>

        {/* 3D Animated Flip Toggle Switch */}
        <div className="relative inline-block my-2">
          <input
            type="checkbox"
            id="reg-log-3d"
            checked={isFlipped}
            onChange={(e) => {
              setIsFlipped(e.target.checked);
              setErrorMessage(null);
            }}
            className="sr-only"
          />
          <label
            htmlFor="reg-log-3d"
            className="block w-16 h-5 rounded-full bg-slate-800 border border-slate-700 cursor-pointer relative shadow-inner transition-colors"
          >
            <div
              className={`absolute top-[-7px] w-8 h-8 rounded-full bg-[#2a2b38] border-2 border-[#12f8ad] flex items-center justify-center text-[#12f8ad] shadow-lg shadow-[#12f8ad]/30 transition-all duration-500 ease-in-out cursor-pointer ${
                isFlipped ? 'left-[36px] rotate-[180deg]' : 'left-[-4px] rotate-0'
              }`}
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </label>
        </div>
      </div>

      {/* Global Alerts */}
      {errorMessage && (
        <div className="w-full max-w-[440px] mb-3 p-2.5 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-xs flex items-center gap-2 animate-in fade-in duration-200">
          <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="w-full max-w-[440px] mb-3 p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* 3D Card Wrap (Perspective Container) */}
      <div
        className="relative w-full max-w-[440px] h-[480px]"
        style={{
          perspective: '1000px',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* 3D Card Wrapper (Rotates 180deg on Y-axis) */}
        <div
          className="w-full h-full relative transition-transform duration-700 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}
        >
          {/* ===================== FRONT: LOG IN ===================== */}
          <div
            className="absolute inset-0 w-full h-full rounded-2xl p-6 sm:p-8 flex flex-col justify-center shadow-2xl border border-slate-700/60"
            style={{
              backgroundColor: '#1b1e2c',
              backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(18, 248, 173, 0.08), transparent 70%)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transformStyle: 'preserve-3d',
            }}
          >
            <div
              className="w-full text-center"
              style={{
                transform: 'translate3d(0, 0, 30px)',
              }}
            >
              <h4 className="text-xl sm:text-2xl font-bold text-white mb-2 tracking-tight">
                Log In
              </h4>
              <p className="text-xs text-slate-400 mb-6 font-mono">
                Access your Mathematics Excellence account
              </p>

              <form onSubmit={handleLoginSubmit} className="space-y-4 text-left">
                {/* Email Input */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#12f8ad]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Your Email Address"
                    autoComplete="username"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#0f111a] border border-slate-700/80 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-[#12f8ad] focus:ring-1 focus:ring-[#12f8ad]/40 transition-all shadow-inner"
                  />
                </div>

                {/* Password Input */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#12f8ad]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showLoginPass ? 'text' : 'password'}
                    required
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    placeholder="Your Password"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-10 py-3 rounded-xl bg-[#0f111a] border border-slate-700/80 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-[#12f8ad] focus:ring-1 focus:ring-[#12f8ad]/40 transition-all shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass(!showLoginPass)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="g-recaptcha w-full py-3 px-6 rounded-xl font-bold text-xs uppercase tracking-wider text-slate-950 bg-gradient-to-r from-[#12f8ad] via-teal-300 to-[#12f8ad] hover:from-[#12f8ad]/90 hover:to-teal-200 shadow-lg shadow-[#12f8ad]/20 transition-all duration-200 active:scale-[0.98] cursor-pointer disabled:opacity-50 mt-2"
                  data-sitekey="6LffWfUtAAAAAESswHnH4ZXUS16L1POnqLth2ea9"
                  data-callback="onSubmit"
                  data-action="submit"
                >
                  {isLoading ? 'Signing In...' : 'Submit & Enter Portal'}
                </button>
              </form>

              {/* Forgot Password Link */}
              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={onForgotPasswordClick}
                  className="text-xs text-slate-400 hover:text-[#12f8ad] transition-colors underline underline-offset-4 cursor-pointer"
                >
                  Forgot your password?
                </button>
              </div>
            </div>
          </div>

          {/* ===================== BACK: SIGN UP ===================== */}
          <div
            className="absolute inset-0 w-full h-full rounded-2xl p-6 sm:p-8 flex flex-col justify-center shadow-2xl border border-slate-700/60"
            style={{
              backgroundColor: '#1b1e2c',
              backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(18, 248, 173, 0.08), transparent 70%)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              transformStyle: 'preserve-3d',
            }}
          >
            <div
              className="w-full text-center"
              style={{
                transform: 'translate3d(0, 0, 30px)',
              }}
            >
              <h4 className="text-xl sm:text-2xl font-bold text-white mb-2 tracking-tight">
                Sign Up
              </h4>
              <p className="text-xs text-slate-400 mb-5 font-mono">
                Create your Student Academic Account
              </p>

              <form onSubmit={handleSignupSubmit} className="space-y-3.5 text-left">
                {/* Full Name */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#12f8ad]">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    placeholder="Your Full Name"
                    autoComplete="name"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0f111a] border border-slate-700/80 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-[#12f8ad] focus:ring-1 focus:ring-[#12f8ad]/40 transition-all shadow-inner"
                  />
                </div>

                {/* Email Input */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#12f8ad]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="Your Email Address"
                    autoComplete="username"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0f111a] border border-slate-700/80 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-[#12f8ad] focus:ring-1 focus:ring-[#12f8ad]/40 transition-all shadow-inner"
                  />
                </div>

                {/* Password Input */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#12f8ad]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showSignupPass ? 'text' : 'password'}
                    required
                    value={signupPass}
                    onChange={(e) => setSignupPass(e.target.value)}
                    placeholder="Create a Password (min 8 chars)"
                    autoComplete="new-password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#0f111a] border border-slate-700/80 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-[#12f8ad] focus:ring-1 focus:ring-[#12f8ad]/40 transition-all shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPass(!showSignupPass)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {showSignupPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="g-recaptcha w-full py-3 px-6 rounded-xl font-bold text-xs uppercase tracking-wider text-slate-950 bg-gradient-to-r from-[#12f8ad] via-teal-300 to-[#12f8ad] hover:from-[#12f8ad]/90 hover:to-teal-200 shadow-lg shadow-[#12f8ad]/20 transition-all duration-200 active:scale-[0.98] cursor-pointer disabled:opacity-50 mt-1"
                  data-sitekey="6LffWfUtAAAAAESswHnH4ZXUS16L1POnqLth2ea9"
                  data-callback="onSubmit"
                  data-action="submit"
                >
                  {isLoading ? 'Creating Account...' : 'Complete Registration'}
                </button>
              </form>

              <div className="mt-4 text-center">
                <span className="text-xs text-slate-400">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setIsFlipped(false)}
                    className="text-[#12f8ad] font-semibold hover:underline cursor-pointer"
                  >
                    Switch to Log In
                  </button>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
