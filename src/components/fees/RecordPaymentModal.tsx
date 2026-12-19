/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
import { X, Receipt, Check } from 'lucide-react';
import { StudentFeeProfile, PaymentMode, FeePaymentRecord } from '../../fees/types';
import { recordFeePayment } from '../../fees/feeService';
import { Button } from '../common/Button';

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: StudentFeeProfile;
  month: string;
  onPaymentSuccess: (record: FeePaymentRecord) => void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  profile,
  month,
  onPaymentSuccess,
}) => {
  const remainingDue = Math.max(0, profile.effectiveMonthlyFee - profile.paidAmountThisMonth);
  const [amountPaid, setAmountPaid] = useState<number>(remainingDue || profile.effectiveMonthlyFee);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI (GPay / PhonePe / Paytm)');
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amountPaid <= 0) return;

    const res = recordFeePayment({
      studentId: profile.studentId,
      month,
      amountPaid,
      paymentMode,
      transactionRef,
      notes,
    });

    if (res) {
      onPaymentSuccess(res);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Collect Tuition Fee
              </h3>
              <p className="text-xs text-slate-400">Month: {month}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 space-y-1">
            <div className="flex justify-between font-bold text-slate-900 dark:text-slate-100">
              <span>{profile.studentName}</span>
              <span className="font-mono text-indigo-600">Roll #{profile.rollNumber}</span>
            </div>
            <div className="text-slate-500 font-mono text-[11px]">
              {profile.className} • {profile.batchName}
            </div>
            <div className="pt-1 flex justify-between text-slate-700 dark:text-slate-300 font-semibold">
              <span>Monthly Fee:</span>
              <span className="font-mono font-bold">₹{profile.effectiveMonthlyFee}</span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              Amount Collected (₹) *
            </label>
            <input
              type="number"
              required
              min={1}
              value={amountPaid}
              onChange={(e) => setAmountPaid(Number(e.target.value))}
              className="w-full text-base font-mono font-bold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Payment Mode *</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="UPI (GPay / PhonePe / Paytm)">UPI (GPay / PhonePe / Paytm)</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>

          {paymentMode !== 'Cash' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Transaction ID / Ref Number (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. UPI/260922894121"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Receipt Note</label>
            <input
              type="text"
              placeholder="e.g. Paid in full for September batch classes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button size="sm" variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" type="submit" className="font-bold text-xs">
              <Check className="w-3.5 h-3.5 mr-1" /> Confirm &amp; Generate Receipt
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
