/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { LogOut, GraduationCap, CheckCircle2, Building, Phone, BookOpen, Award, ArrowRight, KeyRound } from 'lucide-react';
import { SettingsService } from '../../settings/service';

interface TeacherOnboardingFormProps {
  onComplete?: () => void;
}

export const TeacherOnboardingForm: React.FC<TeacherOnboardingFormProps> = ({ onComplete }) => {
  const { user, logout, setSession } = useAuth();

  const [formData, setFormData] = useState({
    code: '',
    name: user?.name || '',
    phone: '',
    designation: 'Senior Mathematics Faculty',
    institution: 'MEC Mathematics Centre',
    department: 'Pure & Applied Mathematics',
    qualifications: 'M.Sc in Mathematics, B.Ed',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim() || !formData.institution.trim()) {
      setError('Please fill in your name, phone number, and institution/academy name.');
      return;
    }

    if (user?.role !== 'TEACHER' && !formData.code.trim()) {
      setError('Please provide your Faculty Access / Invite Code.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (user?.id) {
        // 1. Upgrade role to TEACHER and update profile on server (Bug 7 fix)
        const claimRes: any = await api.post('/auth/claim-teacher', {
          code: formData.code.trim(),
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          institution: formData.institution.trim(),
          department: formData.department.trim(),
          qualifications: formData.qualifications.trim(),
          designation: formData.designation.trim(),
        });

        if (claimRes?.user && claimRes?.token) {
          setSession(claimRes.user, claimRes.token);
        }

        // 2. Sync to local SettingsService
        try {
          SettingsService.updateSetting('academyName' as any, formData.institution.trim());
        } catch (sErr) {
          console.warn('SettingsService update warning:', sErr);
        }

        // 3. Update localStorage markers
        localStorage.setItem('mathteacher_user_role', 'teacher');
        localStorage.setItem(`user_role_${user.id}`, 'TEACHER');
        if (user.email) {
          localStorage.setItem(`user_role_${user.email.toLowerCase()}`, 'TEACHER');
        }
      }

      setSuccess(true);
      setTimeout(() => {
        if (onComplete) {
          onComplete();
        } else {
          window.location.reload();
        }
      }, 1200);
    } catch (err: any) {
      console.error('Error saving teacher profile:', err);
      setError(err?.message || 'Failed to save educator profile. Please check connection and access code.');
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 text-center animate-in fade-in duration-300">
          <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-xs">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Educator Profile Configured!
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
            Welcome to MEC Math Teacher Workspace. Taking you to your Faculty Command Center...
          </p>
          <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 font-sans">
      <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden">
        {/* Banner Header */}
        <div className="p-8 pb-6 border-b border-slate-100 dark:border-slate-800 bg-linear-to-b from-indigo-50/70 dark:from-indigo-950/30 to-transparent">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5" />
              Faculty Onboarding
            </span>
            <span className="text-xs text-slate-400">Step 2 of 2</span>
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Complete Educator Profile
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Welcome, Teacher! Configure your faculty credentials and academy branding to personalize student report cards, exam papers, and fee receipts.
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-semibold rounded-xl border border-rose-200 dark:border-rose-900/50">
              {error}
            </div>
          )}

          {/* Faculty Access Code (Required if not already assigned TEACHER role on server) */}
          {user?.role !== 'TEACHER' && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
                <span>Faculty Access / Invite Code *</span>
              </label>
              <input
                type="text"
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="Enter secret faculty access code (e.g. MEC_TEACHER_SECURE_9824)"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {/* Full Name */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Full Faculty Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Prof. Munshim Datif"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Phone / WhatsApp */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <Phone className="w-3 h-3 text-indigo-500" />
              <span>Contact / WhatsApp Number *</span>
            </label>
            <input
              type="tel"
              required
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="e.g. +91 98765 43210 (Used for parent notifications)"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Institution / Academy */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Building className="w-3 h-3 text-indigo-500" />
                <span>Academy / Institution *</span>
              </label>
              <input
                type="text"
                required
                value={formData.institution}
                onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                placeholder="e.g. MEC Mathematics Centre"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Designation */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Award className="w-3 h-3 text-indigo-500" />
                <span>Designation / Title</span>
              </label>
              <input
                type="text"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                placeholder="e.g. Senior Mathematics Faculty"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Department / Subject */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <BookOpen className="w-3 h-3 text-indigo-500" />
              <span>Department / Subjects Taught</span>
            </label>
            <input
              type="text"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              placeholder="e.g. Pure & Applied Mathematics (Class 9 - 12, JEE Prep)"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Qualifications */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Qualifications & Credentials (Optional)
            </label>
            <input
              type="text"
              value={formData.qualifications}
              onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
              placeholder="e.g. M.Sc in Mathematics, B.Ed"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving Profile...</span>
                </>
              ) : (
                <>
                  <span>Save Profile & Enter Command Center</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Footer Sign out */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 text-center">
          <button
            onClick={logout}
            type="button"
            className="text-xs text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center gap-1.5 mx-auto transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out and use another account</span>
          </button>
        </div>
      </div>
    </div>
  );
};
