import { generateSafeId } from "../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  FeePaymentRecord,
  StudentFeeProfile,
  FeesDashboardStats,
  PaymentMode,
  FeeStatus,
} from './types';
import { getAllStudents } from '../students/service';

import { createLocalStore, createLocalObjectStore } from '../lib/createStore';
import { api, hasStoredToken } from '../lib/api';

const PAYMENTS_KEY = 'mathteacher_fee_payments_v1';
const CUSTOM_FEES_KEY = 'mathteacher_custom_fees_v1';

export const BATCH_DEFAULT_FEES: Record<string, number> = {
  batch_c10_morn: 1500,
  batch_c10_eve: 1500,
  batch_c11_morn: 1800,
  batch_c11_eve: 1800,
  batch_c12_morn: 2000,
  batch_c9_afternoon: 1200,
};

export const INITIAL_PAYMENTS: FeePaymentRecord[] = [];
export const INITIAL_CUSTOM_FEES: Record<string, { fee: number; reason: string }> = {};

const paymentsStore = createLocalStore<FeePaymentRecord>(PAYMENTS_KEY, INITIAL_PAYMENTS);
const customFeesStore = createLocalObjectStore<Record<string, { fee: number; reason: string }>>(
  CUSTOM_FEES_KEY,
  INITIAL_CUSTOM_FEES
);

export const subscribeToFeeStore = (callback: () => void) => {
  const unsub1 = paymentsStore.subscribe(callback);
  const unsub2 = customFeesStore.subscribe(callback);
  return () => {
    unsub1();
    unsub2();
  };
};

export async function syncFeesWithBackend(studentId?: string): Promise<FeePaymentRecord[]> {
  if (!hasStoredToken()) return paymentsStore.get();
  try {
    const fees = await api.get<any[]>('/fees');
    if (Array.isArray(fees)) {
      const mapped: FeePaymentRecord[] = fees.map((f: any) => ({
        id: f.id,
        receiptNo: f.receiptNo || f.receipt_no || `REC-2026-${String(f.id.slice(-4)).padStart(4, '0')}`,
        studentId: f.studentId || f.student_id || '',
        studentName: f.studentName || f.student_name || 'Student',
        rollNumber: f.rollNumber || f.roll_number || '',
        className: f.className || 'Class 10',
        batchId: f.batchId || f.batch_id || '',
        batchName: f.batchName || f.batch_name || 'Class 10 Batch',
        month: f.month || f.due_date || '',
        amountPaid: Number(f.amountPaid || f.amount_paid || f.amount) || 0,
        totalMonthlyFee: Number(f.totalMonthlyFee || f.amount_due) || 1500,
        paymentDate: f.paymentDate || f.payment_date || new Date().toISOString().split('T')[0],
        paymentMode: (f.paymentMode || f.payment_method || 'Cash') as PaymentMode,
        transactionRef: f.transactionRef || undefined,
        notes: f.notes || f.remarks || undefined,
        collectedBy: f.collectedBy || 'Mathematics Faculty',
        driveReceiptUrl: f.driveReceiptUrl || undefined,
        driveReceiptFileId: f.driveReceiptFileId || undefined,
        createdAt: f.createdAt || f.created_at || f.paymentDate || new Date().toISOString(),
      }));

      mapped.sort((a, b) => {
        if (a.paymentDate !== b.paymentDate) return b.paymentDate.localeCompare(a.paymentDate);
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });

      paymentsStore.set(mapped);
      return mapped;
    }
  } catch (err) {
    console.warn('Could not sync fees with backend:', err);
  }

  // Also sync custom fee overrides
  try {
    const customSettings = await api.get<Record<string, { fee: number; reason: string }>>('/settings/custom_fees');
    if (customSettings && typeof customSettings === 'object' && Object.keys(customSettings).length > 0) {
      customFeesStore.set(customSettings);
    }
  } catch {}

  return paymentsStore.get();
}

export function getAllPayments(): FeePaymentRecord[] {
  return paymentsStore.get();
}

export function getCustomFeesMap(): Record<string, { fee: number; reason: string }> {
  return customFeesStore.get();
}

export function generateReceiptNumber(): string {
  const payments = getAllPayments();
  const year = new Date().getFullYear();
  let maxSeq = 0;

  payments.forEach((p) => {
    const match = p.receiptNo?.match(/REC-\d{4}-(\d+)/i);
    if (match && match[1]) {
      const val = parseInt(match[1], 10);
      if (val > maxSeq) maxSeq = val;
    }
  });
  return `REC-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
}

export function setCustomStudentFee(studentId: string, feeAmount: number, reason: string) {
  const overrides = getCustomFeesMap();
  overrides[studentId] = { fee: feeAmount, reason: reason.trim() };
  customFeesStore.set(overrides);

  api.post('/settings/custom_fees', overrides)
    .catch((err) => console.warn('Could not save custom fee to backend API:', err));
}

export function removeCustomStudentFee(studentId: string) {
  const overrides = getCustomFeesMap();
  delete overrides[studentId];
  customFeesStore.set(overrides);

  api.post('/settings/custom_fees', overrides)
    .catch((err) => console.warn('Could not update custom fees in backend API:', err));
}

export function recordFeePayment(data: {
  studentId: string;
  month: string;
  amountPaid: number;
  paymentMode: PaymentMode;
  transactionRef?: string;
  notes?: string;
}): FeePaymentRecord | null {
  const students = getAllStudents();
  const std = students.find((s) => s.id === data.studentId);
  if (!std) return null;

  const payments = getAllPayments();
  const customOverrides = getCustomFeesMap();

  const standardFee = BATCH_DEFAULT_FEES[std.batchId] || 1500;
  const effectiveFee = customOverrides[std.id] ? customOverrides[std.id].fee : standardFee;

  const newRecord: FeePaymentRecord = {
    id: generateSafeId("pay"),
    receiptNo: generateReceiptNumber(),
    studentId: std.id,
    studentName: std.name,
    rollNumber: std.rollNumber,
    className: std.className,
    batchId: std.batchId,
    batchName: std.batchName,
    month: data.month,
    amountPaid: data.amountPaid,
    totalMonthlyFee: effectiveFee,
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMode: data.paymentMode,
    transactionRef: data.transactionRef?.trim(),
    notes: data.notes?.trim(),
    collectedBy: 'Mathematics Faculty',
    createdAt: new Date().toISOString(),
  };

  payments.unshift(newRecord);
  paymentsStore.set(payments);

  // Directly persist to Express backend
  api.post('/fees/record', {
    student_id: std.id,
    amount_paid: data.amountPaid,
    month: data.month,
    payment_date: newRecord.paymentDate,
    payment_method: data.paymentMode,
    remarks: data.notes || '',
  }).catch((err) => console.warn('Could not sync fee record to backend API:', err));

  return newRecord;
}

export function revokeFeePayment(receiptNo: string): boolean {
  const payments = getAllPayments();
  const index = payments.findIndex((p) => p.receiptNo === receiptNo);
  if (index === -1) return false;

  const paymentToRevoke = payments[index];
  payments.splice(index, 1);
  paymentsStore.set(payments);

  api.delete(`/fees/${paymentToRevoke.id}`)
    .catch((err) => console.error('Failed to revoke fee in backend API:', err));
  return true;
}

export function updateFeePaymentDriveInfo(
  receiptNo: string,
  driveReceiptUrl: string,
  driveReceiptFileId?: string
): void {
  const payments = getAllPayments();
  const payment = payments.find((p) => p.receiptNo === receiptNo);
  if (payment) {
    payment.driveReceiptUrl = driveReceiptUrl;
    payment.driveReceiptFileId = driveReceiptFileId;
    paymentsStore.set([...payments]);
  }
}

const DEFAULT_MONTH = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

export function normalizeMonthKey(value?: string): string {
  if (!value) return '';
  const trimmed = value.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}`;
  }
  const parsed = new Date(`1 ${trimmed}`);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`;
  }
  return trimmed.toLowerCase();
}

export function getStudentFeeProfiles(currentMonth = DEFAULT_MONTH): StudentFeeProfile[] {
  const students = getAllStudents().filter((s) => s.status === 'active');
  const payments = getAllPayments();
  const customOverrides = getCustomFeesMap();
  const targetMonthKey = normalizeMonthKey(currentMonth);

  return students.map((std) => {
    const standardFee = BATCH_DEFAULT_FEES[std.batchId] || 1500;
    const custom = customOverrides[std.id];
    const effectiveFee = custom ? custom.fee : standardFee;

    const monthPayments = payments.filter(
      (p) => p.studentId === std.id && normalizeMonthKey(p.month) === targetMonthKey
    );
    const paidSum = monthPayments.reduce((sum, p) => sum + p.amountPaid, 0);

    let status: FeeStatus = 'Due';
    if (paidSum >= effectiveFee) {
      status = 'Paid';
    } else if (paidSum > 0) {
      status = 'Partial';
    } else {
      status = 'Due';
    }

    const lastPayment = payments.find((p) => p.studentId === std.id);

    return {
      studentId: std.id,
      studentName: std.name,
      rollNumber: std.rollNumber,
      className: std.className,
      batchId: std.batchId,
      batchName: std.batchName,
      phone: std.phone,
      parentPhone: std.parentPhone,
      standardMonthlyFee: standardFee,
      customMonthlyFeeOverride: custom?.fee,
      discountReason: custom?.reason,
      effectiveMonthlyFee: effectiveFee,
      currentMonthStatus: status,
      paidAmountThisMonth: paidSum,
      lastPaymentDate: lastPayment?.paymentDate,
      lastReceiptNo: lastPayment?.receiptNo,
      lastDriveReceiptUrl: lastPayment?.driveReceiptUrl,
    };
  });
}

export function getFeesDashboardStats(currentMonth = DEFAULT_MONTH): FeesDashboardStats {
  const profiles = getStudentFeeProfiles(currentMonth);

  let totalCollected = 0;
  let totalPending = 0;
  let paidCount = 0;
  let pendingCount = 0;

  profiles.forEach((p) => {
    totalCollected += p.paidAmountThisMonth;
    if (p.currentMonthStatus === 'Paid') {
      paidCount++;
    } else {
      pendingCount++;
      totalPending += Math.max(0, p.effectiveMonthlyFee - p.paidAmountThisMonth);
    }
  });

  const totalPossible = totalCollected + totalPending;
  const rate = totalPossible > 0 ? Math.round((totalCollected / totalPossible) * 1000) / 10 : 0;

  return {
    totalCollectedThisMonth: totalCollected,
    totalPendingThisMonth: totalPending,
    totalOverdueStudents: pendingCount,
    paidStudentsCount: paidCount,
    pendingStudentsCount: pendingCount,
    collectionRate: rate,
  };
}
