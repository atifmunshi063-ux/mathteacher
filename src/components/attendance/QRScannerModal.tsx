import React, { useEffect, useState, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { X, QrCode, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../common/Button';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (studentId: string) => void;
  title?: string;
  subtitle?: string;
}

export function QRScannerModal({
  isOpen,
  onClose,
  onScanSuccess,
  title = "Scan Student ID",
  subtitle = "Align the student's QR code within the frame"
}: QRScannerModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Clear previous states
      setError(null);
      setSuccessId(null);

      // Initialize scanner
      setTimeout(() => {
        try {
          const scanner = new Html5QrcodeScanner(
            "reader",
            { fps: 10, qrbox: { width: 250, height: 250 } },
            /* verbose= */ false
          );
          
          scannerRef.current = scanner;

          scanner.render(
            (decodedText) => {
              // Usually the decoded text is the student ID directly, or a JSON payload
              let studentId = decodedText;
              
              // Basic check if it's JSON
              if (decodedText.startsWith('{')) {
                try {
                  const data = JSON.parse(decodedText);
                  if (data.studentId) studentId = data.studentId;
                  if (data.id) studentId = data.id;
                } catch (e) {
                  // ignore JSON parse error, use raw text
                }
              }

              // Handle success
              setSuccessId(studentId);
              
              // Play a success sound if desired
              // new Audio('/success-beep.mp3').play().catch(() => {});
              
              // Wait briefly before closing so user sees success feedback
              setTimeout(() => {
                scanner.clear().catch(() => {});
                onScanSuccess(studentId);
              }, 600);
            },
            (errorMessage) => {
              // We ignore scan errors because it errors on every frame it doesn't see a QR
            }
          );
        } catch (err: any) {
          setError(err.message || "Failed to initialize camera");
        }
      }, 100);
    } else {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    }

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [isOpen, onScanSuccess]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={() => {
          if (scannerRef.current) scannerRef.current.clear().catch(() => {});
          onClose();
        }}
      />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={() => {
              if (scannerRef.current) scannerRef.current.clear().catch(() => {});
              onClose();
            }}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex-1 flex flex-col items-center justify-center min-h-[350px] relative">
          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute top-4 left-4 right-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-lg flex items-start gap-2 border border-red-100 dark:border-red-900/30 z-10"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>{error}</p>
              </motion.div>
            )}

            {successId && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute inset-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm z-20 flex flex-col items-center justify-center text-center p-6"
              >
                <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-500 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h4 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">Scan Successful!</h4>
                <p className="text-slate-500 dark:text-slate-400">Processing student ID: {successId}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scanner Container */}
          <div 
            id="reader" 
            className="w-full max-w-[300px] overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700" 
            style={{ display: successId ? 'none' : 'block' }}
          />

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Ensure there is enough light and the code is clearly visible.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
