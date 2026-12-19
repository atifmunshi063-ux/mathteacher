/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { LogOut, BookOpen, CheckCircle2, User, Phone, ArrowRight, ShieldCheck } from 'lucide-react';
import { getBatches } from '../../teaching/teachingService';
import { BatchItem as Batch } from '../../teaching/types';

interface StudentOnboardingFormProps {
  onComplete?: () => void;
}

export const StudentOnboardingForm: React.FC<StudentOnboardingFormProps> = ({ onComplete }) => {
  const { user, logout } = useAuth();
  const [batches, setBatches] = useState<Batch[]>([]);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: '',
    className: 'Class 10',
    batchId: '',
    parentPhone: '',
    schoolName: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    try {
      const activeBatches = getBatches();
      setBatches(activeBatches);
      if (activeBatches.length > 0) {
        setFormData((prev) => ({
          ...prev,
          batchId: prev.batchId || activeBatches[0].id,
          className: prev.className || activeBatches[0].academicClass || 'Class 10',
        }));
      }
    } catch (e) {
      console.warn('Could not load batches for onboarding:', e);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim() || !formData.className.trim()) {
      setError('Please fill in your full name, phone number, and class.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (user?.id) {
        const studentId = `MT-${new Date().getFullYear()}-${user.id.slice(-5).toUpperCase()}`;
        const selectedBatch = batches.find((b) => b.id === formData.batchId);

        await api.put('/auth/profile', {
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          parentPhone: formData.parentPhone.trim(),
          className: formData.className.trim(),
          batchId: formData.batchId || null,
          batchName: selectedBatch?.name || null,
          schoolName: formData.schoolName.trim(),
          student_id: studentId,
        });

        // Set local storage markers
        localStorage.setItem('mathteacher_user_role', 'student');
        localStorage.setItem(`user_role_${user.id}`, 'STUDENT');
        if (user.email) {
          localStorage.setItem(`user_role_${user.email.toLowerCase()}`, 'STUDENT');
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
      console.error('Student onboarding error:', err);
      setError(err?.message || 'Failed to save student profile. Please check connection.');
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
            Student Profile Completed!
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
            Welcome to MEC Math Student Portal. Preparing your mathematics assignments and tests...
          </p>
          <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 font-sans">
      <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden">
        {/* Banner Header */}
        <div className="p-8 pb-6 border-b border-slate-100 dark:border-slate-800 bg-linear-to-b from-emerald-50/70 dark:from-emerald-950/30 to-transparent">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              Student Enrollment
            </span>
            <span className="text-xs text-slate-400">Step 2 of 2</span>
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Complete Student Profile
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Welcome, Student! Please provide your academic class and contact details so Sir can enrol you in your batch and track your homework & test scores.
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-semibold rounded-xl border border-rose-200 dark:border-rose-900/50">
              {error}
            </div>
          )}

          {/* Full Name */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <User className="w-3 h-3 text-emerald-600" />
              <span>Full Name *</span>
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Rahim Ahmed"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Student Phone */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <Phone className="w-3 h-3 text-emerald-600" />
              <span>Student Mobile / WhatsApp *</span>
            </label>
            <input
              type="tel"
              required
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="e.g. 017... or +91..."
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Academic Class */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Academic Class / Grade *
              </label>
              <select
                value={formData.className}
                onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="Class 9">Class 9 (Foundation Mathematics)</option>
                <option value="Class 10">Class 10 (Board Exam Batch)</option>
                <option value="Class 11">Class 11 (Higher Secondary Maths)</option>
                <option value="Class 12">Class 12 (Board &amp; Competitive Entrance)</option>
                <option value="General Batch">General Mathematics</option>
              </select>
            </div>

            {/* Target Batch */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Enrolled Batch (Optional)
              </label>
              <select
                value={formData.batchId}
                onChange={(e) => setFormData({ ...formData, batchId: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="">Select your batch...</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.academicClass})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Parent Contact */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Parent / Guardian Contact Phone</span>
              <span className="text-[10px] text-slate-400 font-normal">For SMS/WhatsApp Attendance &amp; Report Card</span>
            </label>
            <input
              type="tel"
              value={formData.parentPhone}
              onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
              placeholder="e.g. 018... or +91... (Father or Mother)"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* School Name */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              School / College Name (Optional)
            </label>
            <input
              type="text"
              value={formData.schoolName}
              onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
              placeholder="e.g. St. Xavier's / DPS / Model School"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Enrolling Profile...</span>
                </>
              ) : (
                <>
                  <span>Save Profile & Enter Student Portal</span>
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
