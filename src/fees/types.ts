/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PaymentMode = 'Cash' | 'UPI (GPay / PhonePe / Paytm)' | 'Bank Transfer' | 'Cheque';

export type FeeStatus = 'Paid' | 'Due' | 'Partial' | 'Overdue' | 'Waived';

export interface FeePaymentRecord {
  id: string;
  receiptNo: string; // e.g. "REC-2026-0001"
  studentId: string;
  studentName: string;
  rollNumber: string;
  className: string;
  batchId: string;
  batchName: string;
  month: string; // e.g. "September 2026"
  amountPaid: number; // e.g. 1500
  totalMonthlyFee: number; // e.g. 1500
  paymentDate: string; // YYYY-MM-DD
  paymentMode: PaymentMode;
  transactionRef?: string; // UPI Ref / UTR / Cheque number
  notes?: string;
  collectedBy: string; // e.g. "Prof. Alok Verma"
  createdAt: string;
  driveReceiptUrl?: string;
  driveReceiptFileId?: string;
}

export interface StudentFeeProfile {
  studentId: string;
  studentName: string;
  rollNumber: string;
  className: string;
  batchId: string;
  batchName: string;
  phone?: string;
  parentPhone?: string;
  standardMonthlyFee: number; // e.g. 1500
  customMonthlyFeeOverride?: number; // e.g. 1000 (if Sir gives concession)
  discountReason?: string; // e.g. "Merit concession" or "Sibling discount"
  effectiveMonthlyFee: number; // custom if set, else standard
  currentMonthStatus: FeeStatus;
  paidAmountThisMonth: number;
  lastPaymentDate?: string;
  lastReceiptNo?: string;
  lastDriveReceiptUrl?: string;
}

export interface FeesDashboardStats {
  totalCollectedThisMonth: number;
  totalPendingThisMonth: number;
  totalOverdueStudents: number;
  paidStudentsCount: number;
  pendingStudentsCount: number;
  collectionRate: number; // e.g. 84.5%
}

export interface FeeFilterState {
  search: string;
  batchId: string;
  status: string;
  month: string;
}
