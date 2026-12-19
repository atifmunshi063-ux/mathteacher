import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, MapPin, Phone, Shield } from 'lucide-react';
import { motion } from 'framer-motion';
import { Student } from '../students/types';

interface StudentIDCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student;
}

export function StudentIDCardModal({ isOpen, onClose, student }: StudentIDCardModalProps) {
  if (!isOpen) return null;

  const qrValue = JSON.stringify({
    id: student.id,
    studentId: student.studentId,
    name: student.name,
    className: student.className,
    batchId: student.batchId,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 text-white/70 hover:text-white bg-black/20 hover:bg-black/40 rounded-full transition-colors backdrop-blur-md"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Card Header */}
        <div className="pt-8 pb-12 px-6 bg-gradient-to-br from-indigo-600 via-indigo-700 to-indigo-900 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -mr-10 -mt-10" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-400/20 rounded-full blur-2xl -ml-10 -mb-10" />
          
          <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-2 mx-auto mb-4 flex items-center justify-center shadow-xl">
            <img src="/logo.png" alt="MEC Logo" className="w-full h-full object-contain drop-shadow-md" onError={(e) => (e.currentTarget.style.display = 'none')} />
            <Shield className="w-8 h-8 text-white opacity-80" />
          </div>
          
          <h2 className="text-xl font-bold text-white tracking-tight">MATHEMATICS EXCELLENCE</h2>
          <p className="text-indigo-200 text-xs font-semibold uppercase tracking-widest mt-1">Student Identity Card</p>
        </div>

        {/* Card Body */}
        <div className="px-6 pb-8 pt-0 relative bg-white dark:bg-slate-900">
          <div className="flex justify-center -mt-10 mb-4 relative z-10">
            <div className="p-2 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800">
              <div className="w-32 h-32 bg-white flex items-center justify-center rounded-xl p-2">
                <QRCodeSVG 
                  value={qrValue} 
                  size={120} 
                  bgColor="#ffffff"
                  fgColor="#0f172a"
                  level="Q"
                  includeMargin={false}
                />
              </div>
            </div>
          </div>

          <div className="text-center space-y-4">
            <div>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{student.name}</h3>
              <p className="text-slate-500 dark:text-slate-400 font-medium">{student.className}</p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 space-y-2 border border-slate-100 dark:border-slate-800">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Student ID:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{student.studentId || student.id}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Roll No:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{student.rollNumber || 'N/A'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Batch:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{student.batchName || 'N/A'}</span>
              </div>
            </div>

            <div className="pt-2 text-xs text-slate-400 dark:text-slate-500 flex flex-col gap-1 items-center">
              {student.phone && (
                <div className="flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  <span>{student.phone}</span>
                </div>
              )}
              {student.address && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  <span>{student.address}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
