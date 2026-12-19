/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect } from 'react';
import { X, Printer, Receipt, Download, Cloud, Loader2, ExternalLink, MessageCircle } from 'lucide-react';
import { FeePaymentRecord } from '../../fees/types';
import { Button } from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import { downloadFeeReceiptPdf, generateFeeReceiptPdf } from '../../services/receiptPdfGenerator';
import {
  uploadFeeReceiptToDrive,
  isGoogleDriveConnected,
  connectGoogleDrive,
} from '../../services/googleDriveService';
import { updateFeePaymentDriveInfo } from '../../fees/feeService';
import { sendFeeReceiptWhatsApp } from '../../services/whatsappService';
import { getAllStudents } from '../../students/service';

interface PrintableFeeReceiptModalProps {
  receipt: FeePaymentRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PrintableFeeReceiptModal: React.FC<PrintableFeeReceiptModalProps> = ({
  receipt,
  isOpen,
  onClose,
}) => {
  const { user } = useAuth();
  const [isSavingToDrive, setIsSavingToDrive] = useState(false);
  const [driveFileUrl, setDriveFileUrl] = useState<string | null>(receipt?.driveReceiptUrl || null);
  const [driveError, setDriveError] = useState<string | null>(null);

  useEffect(() => {
    if (receipt?.driveReceiptUrl) {
      setDriveFileUrl(receipt.driveReceiptUrl);
    } else {
      setDriveFileUrl(null);
    }
  }, [receipt]);

  if (!isOpen || !receipt) return null;

  const handleDownload = () => {
    downloadFeeReceiptPdf(receipt, user?.name);
  };

  const handleSaveToDrive = async () => {
    setIsSavingToDrive(true);
    try {
      if (!isGoogleDriveConnected()) {
        await connectGoogleDrive();
      }
      const pdfBlob = generateFeeReceiptPdf(receipt, user?.name);
      const uploaded = await uploadFeeReceiptToDrive(receipt, pdfBlob);
      setDriveFileUrl(uploaded.webViewLink);
      updateFeePaymentDriveInfo(receipt.receiptNo, uploaded.webViewLink, uploaded.id);
    } catch (err: any) {
      console.error('Save receipt to Google Drive error:', err);
      setDriveError(err?.message || 'Failed to save receipt to Google Drive.');
    } finally {
      setIsSavingToDrive(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white text-slate-900 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden border border-slate-300 print:border-none print:shadow-none print:max-w-none print:max-h-none print:w-full">
        <div className="px-6 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-600" />
            <span className="text-xs font-bold text-slate-800">
              Payment Receipt #{receipt.receiptNo}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {driveFileUrl ? (
              <a
                href={driveFileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors shadow-2xs"
                title="View in Google Drive"
              >
                <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                <span>Drive Saved</span>
                <ExternalLink className="w-3 h-3 text-emerald-600 opacity-70" />
              </a>
            ) : (
              <Button
                size="sm"
                variant="outline"
                disabled={isSavingToDrive}
                onClick={handleSaveToDrive}
                className="text-xs font-bold text-indigo-700 border-indigo-200 hover:bg-indigo-50"
              >
                {isSavingToDrive ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin text-indigo-600" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Cloud className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                    <span>Save to Drive</span>
                  </>
                )}
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const student = getAllStudents().find((s) => s.id === receipt.studentId);
                sendFeeReceiptWhatsApp({
                  receiptNo: receipt.receiptNo,
                  studentName: receipt.studentName,
                  phone: student?.phone,
                  parentPhone: student?.parentPhone,
                  className: receipt.className,
                  batchName: receipt.batchName,
                  month: receipt.month,
                  amountPaid: receipt.amountPaid,
                  paymentDate: receipt.paymentDate,
                  paymentMode: receipt.paymentMode,
                  driveReceiptUrl: driveFileUrl || undefined,
                  teacherName: user?.name,
                });
              }}
              className="text-xs font-bold text-emerald-700 border-emerald-200 hover:bg-emerald-50"
              title="Share Receipt on WhatsApp"
            >
              <MessageCircle className="w-3.5 h-3.5 mr-1 text-emerald-600" /> WhatsApp
            </Button>

            <Button size="sm" variant="outline" onClick={handleDownload} className="text-xs font-bold text-slate-700">
              <Download className="w-3.5 h-3.5 mr-1" /> PDF
            </Button>
            <Button size="sm" variant="primary" onClick={() => window.print()} className="text-xs font-bold">
              <Printer className="w-3.5 h-3.5 mr-1" /> Print
            </Button>
            <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {driveError && (
          <div className="px-6 py-2 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs flex items-center justify-between print:hidden">
            <span>{driveError}</span>
            <button onClick={() => setDriveError(null)} className="text-rose-500 hover:text-rose-700 font-bold ml-2">×</button>
          </div>
        )}

        <div className="p-8 sm:p-10 font-sans text-slate-900 bg-white print:p-0 space-y-6">
          <div className="border-b-2 border-slate-900 pb-4 text-center space-y-1">
            <h1 className="text-xl font-extrabold uppercase text-slate-900">
              Department of Pure &amp; Applied Mathematics
            </h1>
            <p className="text-xs font-bold text-emerald-800 uppercase tracking-widest">
              Official Tuition Fee Acknowledgment Receipt
            </p>
            <p className="text-[11px] text-slate-500">Faculty In-charge: {user?.name || 'Authorized Teacher'}</p>
          </div>

          <div className="flex justify-between items-start text-xs border-b border-slate-200 pb-3">
            <div>
              <span className="text-slate-500 block">Receipt Number:</span>
              <strong className="text-sm font-mono text-indigo-700">{receipt.receiptNo}</strong>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block">Payment Date:</span>
              <strong className="font-mono text-sm">{receipt.paymentDate}</strong>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-500">Student Name:</span>
              <p className="font-bold text-sm text-slate-900">{receipt.studentName}</p>
              <p className="text-[11px] text-slate-500 font-mono">Roll #{receipt.rollNumber}</p>
            </div>
            <div className="text-right">
              <span className="text-slate-500">Enrolled Batch:</span>
              <p className="font-bold text-slate-900">{receipt.className}</p>
              <p className="text-[11px] text-slate-500">{receipt.batchName}</p>
            </div>
          </div>

          <table className="w-full text-left text-xs border-collapse border border-slate-300">
            <thead className="bg-slate-100 font-bold">
              <tr>
                <th className="p-2.5 border border-slate-300">Description / Fee Item</th>
                <th className="p-2.5 border border-slate-300">Billing Period</th>
                <th className="p-2.5 border border-slate-300 text-right">Amount (INR)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-2.5 border border-slate-300 font-semibold">
                  Mathematics Coaching &amp; Problem Sets Fee
                </td>
                <td className="p-2.5 border border-slate-300">{receipt.month}</td>
                <td className="p-2.5 border border-slate-300 text-right font-mono font-bold text-sm text-emerald-700">
                  ₹{receipt.amountPaid}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="flex justify-between items-center text-xs p-3 bg-slate-50 rounded-lg border border-slate-200">
            <span>Payment Mode: <strong>{receipt.paymentMode}</strong></span>
            {receipt.transactionRef && (
              <span className="font-mono text-slate-600">Ref: {receipt.transactionRef}</span>
            )}
          </div>

          <div className="pt-10 flex justify-between items-end text-xs text-slate-600">
            <p className="italic text-[11px]">This is a computer-generated official receipt.</p>
            <div className="text-right">
              <div className="w-40 border-b border-slate-900 mb-1" />
              <p className="font-bold text-slate-900">Authorized Signatory</p>
              <p className="text-[10px]">{user?.name || 'Authorized Teacher'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
