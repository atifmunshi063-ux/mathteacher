/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
import { Receipt, Printer } from 'lucide-react';
import { useStudentContext } from './StudentContext';
import { useFees } from '../fees/useFees';
import { PrintableFeeReceiptModal } from '../components/fees/PrintableFeeReceiptModal';
import { FeePaymentRecord } from '../fees/types';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';

export const StudentFeesView: React.FC = () => {
  const { activeStudent } = useStudentContext();
  const DEFAULT_MONTH = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
  const { profiles, payments } = useFees(DEFAULT_MONTH);
  const [selectedReceipt, setSelectedReceipt] = useState<FeePaymentRecord | null>(null);

  if (!activeStudent) return null;

  const profile = profiles.find((p) => p.studentId === activeStudent.id);
  const myPayments = payments.filter((p) => p.studentId === activeStudent.id);

  const isCleared = profile?.currentMonthStatus === 'Paid';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Receipt className="w-5 h-5 text-emerald-600" />
          <span>My Tuition Fees &amp; Money Receipts</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Track your monthly tuition fees status, payment vouchers, and official money receipts.
        </p>
      </div>

      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-xs font-mono font-bold text-slate-400 block uppercase">
              CURRENT BILLING PERIOD: {DEFAULT_MONTH}
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {activeStudent.className} ({activeStudent.batchName})
            </h3>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant={isCleared ? 'emerald' : 'amber'} size="md" className="font-bold text-xs">
              {isCleared ? 'Fee Paid (Cleared)' : 'Payment Due'}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div>
            <span className="text-slate-400 block">Your Monthly Fee:</span>
            <strong className="text-base text-slate-900 dark:text-slate-100">
              ₹{profile?.effectiveMonthlyFee || 1500}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block">Amount Paid:</span>
            <strong className="text-base text-emerald-600">
              ₹{profile?.paidAmountThisMonth || 0}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block">Pending Dues:</span>
            <strong className="text-base text-rose-600">
              ₹{Math.max(0, (profile?.effectiveMonthlyFee || 1500) - (profile?.paidAmountThisMonth || 0))}
            </strong>
          </div>
        </div>

        {profile?.discountReason && (
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 text-xs text-indigo-900 dark:text-indigo-200">
            <strong>Sir&apos;s Concession Note:</strong> {profile.discountReason}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-2xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Receipt className="w-4 h-4 text-emerald-600" />
          <span>Official Money Receipts ({myPayments.length})</span>
        </h3>

        {myPayments.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400 italic bg-slate-50 dark:bg-slate-850 rounded-xl">
            No payment receipts issued yet. Receipts will appear here once Sir records payment.
          </div>
        ) : (
          <div className="space-y-3">
            {myPayments.map((pay) => (
              <div
                key={pay.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-indigo-600">{pay.receiptNo}</span>
                    <span className="text-slate-400">• {pay.month}</span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                    Paid on {pay.paymentDate} via <strong>{pay.paymentMode}</strong>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono font-black text-sm text-emerald-600">
                    ₹{pay.amountPaid}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedReceipt(pay)}
                    className="text-xs py-1"
                  >
                    <Printer className="w-3.5 h-3.5 mr-1" /> View Receipt
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedReceipt && (
        <PrintableFeeReceiptModal
          receipt={selectedReceipt}
          isOpen={Boolean(selectedReceipt)}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
};
