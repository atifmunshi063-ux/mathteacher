/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, X, Download, HelpCircle } from 'lucide-react';
import { Button } from '../common/Button';
import { importStudentsFromCSV, downloadCSV } from '../../students/service';

interface ImportStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: (count: number) => void;
}

const SAMPLE_CSV = `Student Name,Student ID,Roll Number,Class,Batch,Phone,Email,Parent Name,Parent Phone
"Manish Tiwari","MT-2026-087","15","Class 10","Morning Batch (07:30 AM)","+1 (555) 420-1087","manish.t@example.com","Satish Tiwari","+1 (555) 421-2087"
"Kavita Verma","MT-2026-088","16","Class 11","Morning Batch (09:00 AM)","+1 (555) 420-1088","kavita.v@example.com","Anil Verma","+1 (555) 421-2088"
"Harish Rawal","MT-2026-089","17","Class 12","Morning Batch (10:30 AM)","+1 (555) 420-1089","harish.r@example.com","Kamlesh Rawal","+1 (555) 421-2089"`;

export const ImportStudentsModal: React.FC<ImportStudentsModalProps> = ({
  isOpen,
  onClose,
  onImportComplete,
}) => {
  const [csvContent, setCsvContent] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [previewRows, setPreviewRows] = useState<string[][]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleProcessText = (text: string, name: string) => {
    setCsvContent(text);
    setFileName(name);
    setImportErrors([]);

    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length > 0) {
      const rows = lines.slice(0, 6).map((line) => {
        // Simple token split
        return line.split(',').map((cell) => cell.replace(/^"|"$/g, '').trim());
      });
      setPreviewRows(rows);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      handleProcessText(text, file.name);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        handleProcessText(text, file.name);
      };
      reader.readAsText(file);
    }
  };

  const handleLoadSample = () => {
    handleProcessText(SAMPLE_CSV, 'sample_mathematics_students.csv');
  };

  const handleDownloadTemplate = () => {
    const template = `Student Name,Student ID,Roll Number,Class,Batch,Phone,Email,Parent Name,Parent Phone
"Example Student","MT-2026-100","01","Class 10","Morning Batch (07:30 AM)","+1 (555) 420-1100","student@example.com","Parent Name","+1 (555) 421-2100"`;
    downloadCSV('mathematics_students_template.csv', template);
  };

  const handleExecuteImport = () => {
    if (!csvContent.trim()) {
      setImportErrors(['Please select or drop a valid CSV file first.']);
      return;
    }

    const result = importStudentsFromCSV(csvContent);
    if (result.errors.length > 0 && result.importedCount === 0) {
      setImportErrors(result.errors);
      return;
    }

    onImportComplete(result.importedCount);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 id="import-dialog-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                Import Mathematics Students
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bulk upload students via CSV formatted file with auto-validation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-2 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Instructions and Download Template */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800 rounded-xl text-xs">
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
                Required CSV Column Headers
              </span>
              <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                Name, Student ID, Roll Number, Class, Batch, Phone, Email, Parent Name, Parent Phone
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <Download className="w-3 h-3" />
                Download Template
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Load Sample Data
              </button>
            </div>
          </div>

          {/* Upload Area */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40'
                : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/50 dark:bg-slate-900/50'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".csv,text/csv"
              className="hidden"
            />
            <div className="w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-3">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {fileName ? fileName : 'Click to upload or drag and drop CSV file'}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Supports CSV files with up to 500 student rows
            </p>
          </div>

          {/* Validation errors */}
          {importErrors.length > 0 && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl space-y-1">
              <div className="text-xs font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Import Validation Issues</span>
              </div>
              <ul className="text-[11px] text-rose-600 dark:text-rose-400 space-y-0.5 pl-5 list-disc">
                {importErrors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Preview Table */}
          {previewRows.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Data Preview ({previewRows.length - 1} rows parsed)
                </span>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Ready for import
                </span>
              </div>
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto text-[11px]">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      {previewRows[0]?.slice(0, 5).map((h, i) => (
                        <th key={i} className="p-2 whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {previewRows.slice(1).map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        {row.slice(0, 5).map((cell, cIdx) => (
                          <td key={cIdx} className="p-2 whitespace-nowrap text-slate-600 dark:text-slate-400">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            Records will be merged into the local mathematics student registry
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!csvContent.trim()}
              onClick={handleExecuteImport}
              icon={<Upload className="w-4 h-4" />}
            >
              Import Students
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
