/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
import { X, Sliders, Check, RotateCcw } from 'lucide-react';
import { StudentFeeProfile } from '../../fees/types';
import { setCustomStudentFee, removeCustomStudentFee } from '../../fees/feeService';
import { Button } from '../common/Button';

interface CustomFeeOverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: StudentFeeProfile;
  onSuccess: () => void;
}

export const CustomFeeOverrideModal: React.FC<CustomFeeOverrideModalProps> = ({
  isOpen,
  onClose,
  profile,
  onSuccess,
}) => {
  const [customAmount, setCustomAmount] = useState<number>(
    profile.customMonthlyFeeOverride !== undefined
      ? profile.customMonthlyFeeOverride
      : profile.standardMonthlyFee
  );
  const [reason, setReason] = useState<string>(profile.discountReason || '');

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomStudentFee(profile.studentId, customAmount, reason);
    onSuccess();
    onClose();
  };

  const handleResetToStandard = () => {
    removeCustomStudentFee(profile.studentId);
    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Custom Fee &amp; Concession
              </h3>
              <p className="text-xs text-slate-400">Student: {profile.studentName}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl flex justify-between text-slate-700 dark:text-slate-300 font-medium">
            <span>Batch Standard Monthly Fee:</span>
            <strong className="font-mono text-slate-900 dark:text-slate-100">
              ₹{profile.standardMonthlyFee}
            </strong>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              Custom Monthly Fee (₹)
            </label>
            <input
              type="number"
              min={0}
              required
              value={customAmount}
              onChange={(e) => setCustomAmount(Number(e.target.value))}
              className="w-full text-base font-mono font-bold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-indigo-600"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Set to ₹0 for full scholarship/free admission.
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              Concession / Override Reason
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Merit scholarship or sibling discount"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            {profile.customMonthlyFeeOverride !== undefined ? (
              <button
                type="button"
                onClick={handleResetToStandard}
                className="text-rose-600 hover:underline flex items-center gap-1 font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset to Standard
              </button>
            ) : <div />}

            <div className="flex gap-2">
              <Button size="sm" variant="outline" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" type="submit" className="font-bold text-xs">
                <Check className="w-3.5 h-3.5 mr-1" /> Apply Override
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
