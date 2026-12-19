/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { FeePaymentRecord } from '../fees/types.ts';

/**
 * Escapes characters for PDF string literals
 */
function escapePdfText(text: string | number | null | undefined, fallback: string = ''): string {
  if (text === null || text === undefined || text === '') return fallback;
  let clean = String(text)
    .replace(/₹/g, 'INR ')
    .replace(/–|—/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");

  // Decompose accented characters (e.g. é -> e)
  clean = clean.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

  // Escape PDF literal special characters
  clean = clean
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

  // Replace non-ASCII sequences with a single space and trim
  clean = clean.replace(/[^\x20-\x7E]+/g, ' ').replace(/\s+/g, ' ').trim();

  return clean || fallback;
}

/**
 * Generates a clean, valid standalone PDF-1.4 Blob for an official fee payment receipt.
 */
export function generateFeeReceiptPdf(
  receipt: Partial<FeePaymentRecord> | FeePaymentRecord,
  teacherName: string = 'Authorized Teacher'
): Blob {
  const safeReceiptNo = escapePdfText(receipt?.receiptNo, 'REC-001');
  const safeDate = escapePdfText(receipt?.paymentDate, new Date().toISOString().split('T')[0]);
  const safeStudent = escapePdfText(receipt?.studentName, receipt?.rollNumber ? `Student (${receipt.rollNumber})` : 'Student');
  const safeRoll = escapePdfText(receipt?.rollNumber || 'N/A', 'N/A');
  const safeClass = escapePdfText(receipt?.className || 'General', 'General');
  const safeBatch = escapePdfText(receipt?.batchName || 'General Batch', 'General Batch');
  const safeMonth = escapePdfText(receipt?.month, 'N/A');
  const safeAmount = escapePdfText(`INR ${Number(receipt?.amountPaid || 0).toFixed(2)}`);
  const safeTotal = escapePdfText(`INR ${Number(receipt?.totalMonthlyFee || 0).toFixed(2)}`);
  const safeMode = escapePdfText(receipt?.paymentMode, 'Cash');
  const safeRef = escapePdfText(receipt?.transactionRef || 'N/A', 'N/A');
  const safeTeacher = escapePdfText(teacherName, 'Authorized Teacher');
  const safeCollected = escapePdfText(receipt?.collectedBy || teacherName, 'Authorized Teacher');

  // PDF stream graphics and typography commands (A4: 595 x 842 points)
  const streamLines: string[] = [
    // Background card border
    '0.85 0.88 0.92 RG',
    '1.5 w',
    '30 40 535 762 re S',

    // Top Header Banner
    '0.96 0.98 1 rg',
    '32 720 531 80 re f',
    '0.1 0.2 0.45 rg',
    'BT',
    '/F2 16 Tf',
    '50 765 Td',
    '(DEPARTMENT OF PURE & APPLIED MATHEMATICS) Tj',
    'ET',
    '0.05 0.55 0.35 rg',
    'BT',
    '/F2 10 Tf',
    '50 748 Td',
    '(OFFICIAL TUITION FEE ACKNOWLEDGMENT RECEIPT) Tj',
    'ET',
    '0.4 0.45 0.5 rg',
    'BT',
    '/F1 9 Tf',
    '50 732 Td',
    `(${escapePdfText(`Faculty In-charge: ${safeTeacher}`)}) Tj`,
    'ET',

    // Separator Line
    '0.2 0.25 0.35 RG',
    '1 w',
    '30 720 m 565 720 l S',

    // Receipt Meta Bar (Receipt No & Payment Date)
    '0.97 0.97 0.98 rg',
    '50 665 495 40 re f',
    '0.85 0.88 0.9 RG',
    '50 665 495 40 re S',
    '0.3 0.3 0.3 rg',
    'BT',
    '/F1 9 Tf',
    '65 688 Td',
    '(Receipt Number:) Tj',
    'ET',
    '0.2 0.3 0.8 rg',
    'BT',
    '/F2 12 Tf',
    '65 674 Td',
    `(${safeReceiptNo}) Tj`,
    'ET',

    '0.3 0.3 0.3 rg',
    'BT',
    '/F1 9 Tf',
    '380 688 Td',
    '(Payment Date:) Tj',
    'ET',
    '0.1 0.1 0.1 rg',
    'BT',
    '/F2 11 Tf',
    '380 674 Td',
    `(${safeDate}) Tj`,
    'ET',

    // Student & Enrolled Batch Info Card
    '0.98 0.98 0.99 rg',
    '50 565 495 85 re f',
    '0.85 0.88 0.9 RG',
    '50 565 495 85 re S',

    '0.4 0.45 0.5 rg',
    'BT',
    '/F1 9 Tf',
    '65 630 Td',
    '(STUDENT DETAILS) Tj',
    'ET',
    '0.1 0.1 0.1 rg',
    'BT',
    '/F2 13 Tf',
    '65 612 Td',
    `(${safeStudent}) Tj`,
    'ET',
    '0.35 0.4 0.5 rg',
    'BT',
    '/F1 10 Tf',
    '65 595 Td',
    `(${escapePdfText(`Roll Number: #${safeRoll}`)}) Tj`,
    'ET',

    '0.4 0.45 0.5 rg',
    'BT',
    '/F1 9 Tf',
    '340 630 Td',
    '(BATCH & CLASS COHORT) Tj',
    'ET',
    '0.1 0.1 0.1 rg',
    'BT',
    '/F2 12 Tf',
    '340 612 Td',
    `(${safeClass}) Tj`,
    'ET',
    '0.35 0.4 0.5 rg',
    'BT',
    '/F1 10 Tf',
    '340 595 Td',
    `(${safeBatch}) Tj`,
    'ET',

    // Payment Item Table
    // Table Header
    '0.92 0.94 0.97 rg',
    '50 500 495 25 re f',
    '0.75 0.8 0.85 RG',
    '50 500 495 25 re S',
    '0.15 0.2 0.3 rg',
    'BT',
    '/F2 9 Tf',
    '65 509 Td',
    '(DESCRIPTION / FEE PARTICULARS) Tj',
    'ET',
    'BT',
    '/F2 9 Tf',
    '320 509 Td',
    '(BILLING PERIOD) Tj',
    'ET',
    'BT',
    '/F2 9 Tf',
    '445 509 Td',
    '(AMOUNT PAID) Tj',
    'ET',

    // Table Row
    '1 1 1 rg',
    '50 445 495 55 re f',
    '0.75 0.8 0.85 RG',
    '50 445 495 55 re S',
    '0.1 0.1 0.1 rg',
    'BT',
    '/F2 10 Tf',
    '65 480 Td',
    '(Mathematics Coaching & Problem Sets) Tj',
    'ET',
    '0.4 0.4 0.4 rg',
    'BT',
    '/F1 8.5 Tf',
    '65 465 Td',
    '(Tuition, Doubt Clearing & Study Material Access) Tj',
    'ET',

    '0.2 0.2 0.2 rg',
    'BT',
    '/F1 10 Tf',
    '320 472 Td',
    `(${safeMonth}) Tj`,
    'ET',

    '0.05 0.55 0.25 rg',
    'BT',
    '/F2 13 Tf',
    '445 472 Td',
    `(${safeAmount}) Tj`,
    'ET',

    // Payment Mode & Transaction Reference Box
    '0.96 0.97 0.98 rg',
    '50 380 495 50 re f',
    '0.85 0.88 0.9 RG',
    '50 380 495 50 re S',

    '0.3 0.3 0.3 rg',
    'BT',
    '/F1 9 Tf',
    '65 412 Td',
    `(${escapePdfText(`Payment Mode: ${safeMode}`)}) Tj`,
    'ET',
    'BT',
    '/F1 9 Tf',
    '65 395 Td',
    `(${escapePdfText(`Transaction Reference / UTR: ${safeRef}`)}) Tj`,
    'ET',

    '0.05 0.5 0.25 rg',
    'BT',
    '/F2 10 Tf',
    '380 405 Td',
    '(STATUS: VERIFIED & PAID) Tj',
    'ET',

    // Bottom Footer & Signatures
    '0.7 0.7 0.7 RG',
    '50 200 495 0.5 re S',

    '0.45 0.45 0.45 rg',
    'BT',
    '/F1 8.5 Tf',
    '50 180 Td',
    '(This is an authorized official computer-generated fee receipt.) Tj',
    'ET',
    'BT',
    '/F1 8 Tf',
    '50 168 Td',
    `(${escapePdfText(`Collected by: ${safeCollected} - MathTeacher Workspace`)}) Tj`,
    'ET',

    // Signature Area
    '0.2 0.2 0.2 RG',
    '380 150 150 1 re f',
    '0.1 0.1 0.1 rg',
    'BT',
    '/F2 10 Tf',
    '380 135 Td',
    '(Authorized Signatory) Tj',
    'ET',
    '0.4 0.4 0.4 rg',
    'BT',
    '/F1 9 Tf',
    '380 122 Td',
    `(${safeTeacher}) Tj`,
    'ET',
  ];

  const content = streamLines.join('\n') + '\n';
  const streamLen = new TextEncoder().encode(content).length;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];

  function addObj(str: string) {
    offsets.push(new TextEncoder().encode(pdf).length);
    pdf += str;
  }

  addObj('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  addObj('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  addObj(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n'
  );
  addObj('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  addObj('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');
  addObj(`6 0 obj\n<< /Length ${streamLen} >>\nstream\n${content}endstream\nendobj\n`);

  const xrefOffset = new TextEncoder().encode(pdf).length;
  pdf += 'xref\n0 7\n0000000000 65535 f \n';
  for (let i = 0; i < 6; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new Blob([pdf], { type: 'application/pdf' });
}

/**
 * Triggers a browser download of the generated PDF receipt
 */
export function downloadFeeReceiptPdf(
  receipt: Partial<FeePaymentRecord> | FeePaymentRecord,
  teacherName: string = 'Authorized Teacher'
): void {
  const blob = generateFeeReceiptPdf(receipt, teacherName);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (receipt?.studentName || 'Student').replace(/[^a-zA-Z0-9]/g, '_');
  const safeMonth = (receipt?.month || 'Month').replace(/[^a-zA-Z0-9]/g, '_');
  const safeReceiptNo = (receipt?.receiptNo || 'REC-001').replace(/[^a-zA-Z0-9]/g, '_');
  a.download = `Receipt_${safeReceiptNo}_${safeName}_${safeMonth}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
