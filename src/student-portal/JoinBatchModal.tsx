import React, { useState } from 'react';
import { X, Key, Phone } from 'lucide-react';
import { Button } from '../components/common/Button';
import { useStudentContext } from './StudentContext';
import { useAuth } from '../context/AuthContext';
import { getBatches, findBatchByCode, syncBatchesWithBackend } from '../teaching/teachingService';
import { createJoinRequest } from '../students/joinRequestService';

interface JoinBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Returns an error string if the phone is invalid, or null if it's fine. */
function validateIndianPhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Phone number is required.';
  // Reject if contains any letter
  if (/[a-zA-Z]/.test(trimmed)) return 'Phone number must contain digits only.';
  // Strip common non-digit chars users might type (+, -, spaces) then check length
  const digitsOnly = trimmed.replace(/[\s\-+()\u00A0]/g, '');
  if (!/^\d+$/.test(digitsOnly)) return 'Phone number must contain digits only.';
  if (digitsOnly.length < 10) return 'Phone number must be at least 10 digits.';
  return null;
}

export const JoinBatchModal: React.FC<JoinBatchModalProps> = ({ isOpen, onClose }) => {
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const { activeStudent } = useStudentContext();
  const { user } = useAuth();

  if (!isOpen || !activeStudent) return null;

  const handleJoin = async () => {
    setError('');
    setSuccess('');
    setPhoneError('');

    if (!code.trim()) {
      setError('Please enter a valid invite code.');
      return;
    }

    // Phone validation — same rules as StudentBatchesView
    const phoneValidationError = validateIndianPhone(phone);
    if (phoneValidationError) {
      setPhoneError(phoneValidationError);
      return;
    }

    let allBatches = getBatches();
    let batch = findBatchByCode(allBatches, code);
    
    if (!batch) {
      const fresh = await syncBatchesWithBackend();
      if (fresh && fresh.length > 0) {
        batch = findBatchByCode(fresh, code);
      }
    }

    if (!batch) {
      setError('Invalid batch code. Please check with your teacher.');
      return;
    }

    if (activeStudent.batchId === batch.id) {
      setError('You are already a member of this batch.');
      return;
    }

    const studentId = activeStudent.id || user?.student_id || user?.id || `std_${Date.now()}`;
    const studentName = activeStudent.name || user?.name || 'Student';

    const result = createJoinRequest(
      studentId,
      studentName,
      batch.id,
      batch.inviteCode || code.trim().toUpperCase(),
      phone.trim()
    );
    
    if (result.success) {
      setSuccess(`Request sent to join ${batch.name}! Waiting for approval.`);
      setTimeout(() => {
        onClose();
      }, 2000);
    } else {
      setError(result.error || 'Failed to send request.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Join a New Batch
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg text-sm">
              {success}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Batch Invite Code <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 uppercase tracking-widest font-mono font-bold"
              placeholder="e.g. WBBSE06"
              maxLength={10}
            />
            <p className="text-[11px] text-slate-500 mt-1.5">
              Ask your teacher for the 6-8 character batch invite code.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Your Phone Number <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setPhoneError(''); }}
                className={`w-full pl-9 pr-3 text-sm py-2 rounded-xl border focus:outline-none focus:ring-2 bg-white dark:bg-slate-900 ${
                  phoneError
                    ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-400/20'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500/20'
                }`}
                placeholder="e.g. 9876543210"
                maxLength={15}
              />
            </div>
            {phoneError && (
              <p className="text-[11px] text-rose-500 mt-1 font-medium">{phoneError}</p>
            )}
            {!phoneError && (
              <p className="text-[11px] text-slate-500 mt-1.5">
                Your teacher will use this to contact you. You can update it later from your profile.
              </p>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleJoin}
            disabled={!code.trim() || !!success}
            icon={<Key className="w-4 h-4" />}
          >
            Join Batch
          </Button>
        </div>
      </div>
    </div>
  );
};
