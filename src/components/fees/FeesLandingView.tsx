import React, { useState } from 'react';
import {
  Receipt,
  Search,
  Sliders,
  Undo2,
  CheckCircle2,
  Cloud,
  MessageCircle,
} from 'lucide-react';
import { useFees } from '../../fees/useFees';
import { useTeaching } from '../../teaching/useTeaching';
import { useAuth } from '../../context/AuthContext';
import { StudentFeeProfile, FeePaymentRecord } from '../../fees/types';
import { RecordPaymentModal } from './RecordPaymentModal';
import { PrintableFeeReceiptModal } from './PrintableFeeReceiptModal';
import { CustomFeeOverrideModal } from './CustomFeeOverrideModal';
import { Button } from '../common/Button';
import { Toast, ToastMessage } from '../common/Toast';
import { Badge } from '../common/Badge';
import { recordFeePayment, revokeFeePayment, updateFeePaymentDriveInfo } from '../../fees/feeService';
import { sendNotice } from '../../notices/noticeService';
import { uploadFeeReceiptToDrive, isGoogleDriveConnected } from '../../services/googleDriveService';
import { generateFeeReceiptPdf } from '../../services/receiptPdfGenerator';
import { sendFeeDueWhatsApp } from '../../services/whatsappService';

export const FeesLandingView: React.FC = () => {
  const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
  const { filteredProfiles, stats, filterState, setFilterState, refresh, payments } = useFees(currentMonth);
  const { batches } = useTeaching();

  const { user } = useAuth();
  const [activePaymentProfile, setActivePaymentProfile] = useState<StudentFeeProfile | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<FeePaymentRecord | null>(null);
  const [activeOverrideProfile, setActiveOverrideProfile] = useState<StudentFeeProfile | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const handleViewReceipt = (receiptNo?: string) => {
    if (!receiptNo) return;
    const record = payments.find((p) => p.receiptNo === receiptNo);
    if (record) setActiveReceipt(record);
  };

  const handleMarkPaidCash = (profile: StudentFeeProfile) => {
    if (!window.confirm(`Mark ₹${profile.effectiveMonthlyFee} as paid in cash for ${profile.studentName}?`)) return;
    
    const rec = recordFeePayment({
      studentId: profile.studentId,
      month: currentMonth,
      amountPaid: profile.effectiveMonthlyFee,
      paymentMode: 'Cash',
      notes: 'Manually marked as paid',
    });
    
    if (rec) {
      if (isGoogleDriveConnected()) {
        const pdfBlob = generateFeeReceiptPdf(rec, user?.name);
        uploadFeeReceiptToDrive(rec, pdfBlob)
          .then((uploaded) => {
            updateFeePaymentDriveInfo(rec.receiptNo, uploaded.webViewLink, uploaded.id);
            rec.driveReceiptUrl = uploaded.webViewLink;
          })
          .catch((e) => console.warn('Background Drive receipt upload failed:', e));
      }
      sendNotice({
        title: 'Fee Payment Received',
        message: `Your fee payment of ₹${profile.effectiveMonthlyFee} for ${currentMonth} has been received via Cash. Receipt No: ${rec.receiptNo}`,
        audienceType: 'specific',
        targetStudents: [profile.studentId],
        priority: 'normal',
        category: 'fees',
      });
      refresh();
      setActiveReceipt(rec);
    }
  };

  const handleRevokePayment = (profile: StudentFeeProfile) => {
    if (!profile.lastReceiptNo) return;
    if (!window.confirm(`Are you sure you want to revert the payment (${profile.lastReceiptNo}) for ${profile.studentName}?`)) return;
    
    const success = revokeFeePayment(profile.lastReceiptNo);
    if (success) {
      setToast({
        id: `toast-${Date.now()}`,
        type: 'success',
        title: 'Payment Reverted',
        message: `Successfully reverted receipt ${profile.lastReceiptNo} for ${profile.studentName}.`,
      });
      refresh();
    } else {
      setToast({
        id: `toast-${Date.now()}`,
        type: 'error',
        title: 'Error',
        message: 'Failed to revert payment. Please try again.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Batch Fees Module
            </span>
            <span className="text-xs text-slate-400">Customizable Tuition Fees &amp; Money Receipts</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Fees Management &amp; Collection Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track monthly collections, record cash or UPI payments, set student concessions, and print receipts.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-emerald-600 block mb-1">
            Collected ({currentMonth})
          </span>
          <div className="text-2xl font-black font-mono text-emerald-600">
            ₹{stats.totalCollectedThisMonth.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400 block mt-0.5">
            {stats.paidStudentsCount} students cleared
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-amber-600 block mb-1">
            Pending Dues
          </span>
          <div className="text-2xl font-black font-mono text-amber-600">
            ₹{stats.totalPendingThisMonth.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400 block mt-0.5">
            {stats.pendingStudentsCount} students pending
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-indigo-600 block mb-1">
            Collection Efficiency
          </span>
          <div className="text-2xl font-black font-mono text-indigo-600">
            {stats.collectionRate}%
          </div>
          <span className="text-[11px] text-slate-400 block mt-0.5">Monthly target: 90%</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
            Payment Receipts
          </span>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
            {payments.length}
          </div>
          <span className="text-[11px] text-slate-400 block mt-0.5">Issued digital vouchers</span>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search student name, roll, or batch..."
            value={filterState.search}
            onChange={(e) => setFilterState({ ...filterState, search: e.target.value })}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={filterState.batchId}
            onChange={(e) => setFilterState({ ...filterState, batchId: e.target.value })}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.className} • {b.name}
              </option>
            ))}
          </select>

          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl ml-2">
            <button
              type="button"
              onClick={() => setFilterState({ ...filterState, status: 'all' })}
              className={`px-4 py-1 text-[11px] font-bold rounded-lg transition-all ${
                filterState.status === 'all'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              All Students
            </button>
            <button
              type="button"
              onClick={() => setFilterState({ ...filterState, status: 'Paid' })}
              className={`px-4 py-1 text-[11px] font-bold rounded-lg transition-all ${
                filterState.status === 'Paid'
                  ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Paid
            </button>
            <button
              type="button"
              onClick={() => setFilterState({ ...filterState, status: 'Due' })}
              className={`px-4 py-1 text-[11px] font-bold rounded-lg transition-all ${
                filterState.status === 'Due'
                  ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Non-Paid
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-850 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800 uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4 w-14 text-center">Roll</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Batch Cohort</th>
                <th className="py-3 px-3 text-center">Monthly Fee</th>
                <th className="py-3 px-3 text-center">Status ({currentMonth})</th>
                <th className="py-3 px-4">Receipt / Last Payment</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredProfiles.map((p) => {
                const isPaid = p.currentMonthStatus === 'Paid';
                return (
                  <tr key={p.studentId} className="hover:bg-slate-50/60 dark:hover:bg-slate-850/40">
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-600">
                      #{p.rollNumber}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 dark:text-slate-100 block">
                        {p.studentName}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">{p.studentId}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                        {p.className}
                      </span>
                      <span className="text-[11px] text-slate-400">{p.batchName}</span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="font-mono font-black text-slate-900 dark:text-slate-100">
                        ₹{p.effectiveMonthlyFee}
                      </div>
                      {p.customMonthlyFeeOverride !== undefined && (
                        <span
                          className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold block truncate max-w-[120px]"
                          title={p.discountReason}
                        >
                          Concession applied
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <Badge variant={isPaid ? 'emerald' : 'amber'} size="sm" className="font-bold">
                        {isPaid ? 'Paid' : 'Due'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      {p.lastReceiptNo ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleViewReceipt(p.lastReceiptNo)}
                            className="text-xs font-mono font-bold text-indigo-600 hover:underline flex items-center gap-1"
                          >
                            <Receipt className="w-3 h-3" />
                            <span>{p.lastReceiptNo}</span>
                          </button>
                          {p.lastDriveReceiptUrl && (
                            <a
                              href={p.lastDriveReceiptUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 flex items-center gap-0.5 hover:bg-emerald-100"
                              title="Open Receipt PDF in Google Drive"
                            >
                              <Cloud className="w-2.5 h-2.5" />
                              <span>Drive</span>
                            </a>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px] italic">No receipt yet</span>
                      )}
                      {p.lastPaymentDate && (
                        <span className="text-[10px] text-slate-400 font-mono block">
                          {p.lastPaymentDate}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveOverrideProfile(p)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100"
                          title="Custom Fee / Concession"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                        </button>
                        {!isPaid && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const due = Math.max(0, p.effectiveMonthlyFee - p.paidAmountThisMonth);
                                sendFeeDueWhatsApp({
                                  studentName: p.studentName,
                                  phone: p.phone,
                                  parentPhone: p.parentPhone,
                                  className: p.className,
                                  batchName: p.batchName,
                                  month: currentMonth,
                                  dueAmount: due,
                                  teacherName: user?.name,
                                });
                              }}
                              className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors"
                              title="Send Fee Due Reminder on WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleMarkPaidCash(p)}
                              className="text-[11px] py-1 font-bold text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
                              title="Mark Paid (Cash)"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Cash
                            </Button>
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => setActivePaymentProfile(p)}
                              className="text-[11px] py-1 font-bold"
                            >
                              Collect Fee
                            </Button>
                          </>
                        )}
                        {isPaid && p.lastReceiptNo && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRevokePayment(p)}
                            className="text-[11px] py-1 font-bold text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-900/30"
                            title="Undo Payment"
                          >
                            <Undo2 className="w-3.5 h-3.5 mr-1" /> Undo
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {activePaymentProfile && (
        <RecordPaymentModal
          isOpen={Boolean(activePaymentProfile)}
          onClose={() => setActivePaymentProfile(null)}
          profile={activePaymentProfile}
          month={currentMonth}
          onPaymentSuccess={(rec) => {
            if (isGoogleDriveConnected()) {
              const pdfBlob = generateFeeReceiptPdf(rec, user?.name);
              uploadFeeReceiptToDrive(rec, pdfBlob)
                .then((uploaded) => {
                  updateFeePaymentDriveInfo(rec.receiptNo, uploaded.webViewLink, uploaded.id);
                  rec.driveReceiptUrl = uploaded.webViewLink;
                })
                .catch((e) => console.warn('Background Drive receipt upload failed:', e));
            }
            refresh();
            setActiveReceipt(rec);
          }}
        />
      )}

      {activeOverrideProfile && (
        <CustomFeeOverrideModal
          isOpen={Boolean(activeOverrideProfile)}
          onClose={() => setActiveOverrideProfile(null)}
          profile={activeOverrideProfile}
          onSuccess={refresh}
        />
      )}

      {activeReceipt && (
        <PrintableFeeReceiptModal
          receipt={activeReceipt}
          isOpen={Boolean(activeReceipt)}
          onClose={() => setActiveReceipt(null)}
        />
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
