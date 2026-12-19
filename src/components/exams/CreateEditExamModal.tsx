import { generateSafeId } from "../../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Save,
  FileText,
  Clock,
  Calendar,
  BookOpen,
  ShieldAlert,
  CheckCircle2,
  UploadCloud,
} from 'lucide-react';
import {
  QuestionPaperItem,
  ExamType,
  ExamStatus,
  ExamSection,
  SyllabusCoverage,
} from '../../exams/types';
import { Button } from '../common/Button';
import { getBatches } from '../../teaching/teachingService';
import { BatchItem } from '../../teaching/types';

const EXAM_TYPES: ExamType[] = [
  'Unit Test',
  'Mid-Term',
  'Final',
  'Weekly Test',
  'Practice Test',
  'Board Mock',
  'Custom',
];

const CLASS_OPTIONS = ['Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];

interface CreateEditExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    data: Omit<QuestionPaperItem, 'id' | 'createdAt' | 'updatedAt'>
  ) => void;
  onUpdate?: (
    id: string,
    data: Partial<Omit<QuestionPaperItem, 'id' | 'createdAt'>>
  ) => void;
  editingExam?: QuestionPaperItem | null;
}

const generatePaperCode = (classLevel: string, examType: string): string => {
  const classNum = classLevel.replace('Class ', 'C');
  const typeCode = examType
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const rand = generateSafeId("ex").slice(-4).toUpperCase();
  return `MATH-${classNum}-${typeCode}${rand}`;
};

export const CreateEditExamModal: React.FC<CreateEditExamModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onUpdate,
  editingExam,
}) => {
  const isEditing = !!editingExam;

  const [title, setTitle] = useState('');
  const [paperCode, setPaperCode] = useState('');
  const [academicClass, setAcademicClass] = useState('Class 10');
  const [examType, setExamType] = useState<ExamType>('Unit Test');
  const [status, setStatus] = useState<ExamStatus>('draft');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [maximumMarks, setMaximumMarks] = useState(100);
  const [passingMarks, setPassingMarks] = useState(33);
  const [duration, setDuration] = useState(120);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [room, setRoom] = useState('');
  const [sections, setSections] = useState<ExamSection[]>([]);
  const [syllabusCoverage, setSyllabusCoverage] = useState<SyllabusCoverage[]>([]);
  const [targetBatchId, setTargetBatchId] = useState<string>('');
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [questionFileUrl, setQuestionFileUrl] = useState('');
  const [questionFileType, setQuestionFileType] = useState<'pdf' | 'image'>('pdf');
  const [isSafeExamEnabled, setIsSafeExamEnabled] = useState(true);
  const [isUploadingFile, setIsUploadingFile] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingFile(true);
    const isImg = file.type.startsWith('image/');
    setQuestionFileType(isImg ? 'image' : 'pdf');

    try {
      const reader = new FileReader();
      const base64Data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      // Upload to backend server which syncs to Google Drive under 📝 Exam Papers & Answer Keys
      const apiBase = window.location.port === '3000' ? `http://${window.location.hostname}:3001` : '';
      const uploadToken = typeof window !== 'undefined'
        ? localStorage.getItem('mathteacher_auth_token') || localStorage.getItem('auth_token')
        : null;
      const uploadHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
      if (uploadToken) {
        uploadHeaders['Authorization'] = `Bearer ${uploadToken}`;
      }

      let uploadedUrl = '';
      try {
        const res = await fetch(`${apiBase}/api/exams/upload-paper`, {
          method: 'POST',
          headers: uploadHeaders,
          body: JSON.stringify({
            title: title.trim() || 'Exam Question Paper',
            paperCode: paperCode.trim() || 'EXAM',
            academicClass,
            fileName: file.name,
            fileData: base64Data,
            mimeType: file.type,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          uploadedUrl = data.url;
        }
      } catch (err) {
        console.warn('Backend exam upload fallback to direct data URL:', err);
      }

      setQuestionFileUrl(uploadedUrl || base64Data);
    } catch (err) {
      console.error('File read error:', err);
    } finally {
      setIsUploadingFile(false);
    }
  };

  useEffect(() => {
    const loaded = getBatches();
    setBatches(loaded);
    if (loaded.length > 0 && !targetBatchId) {
      setTargetBatchId(loaded[0].id);
    }
  }, []);

  useEffect(() => {
    if (isEditing && editingExam) {
      setTitle(editingExam.title);
      setPaperCode(editingExam.paperCode);
      setAcademicClass(editingExam.academicClass);
      setExamType(editingExam.examType);
      setStatus(editingExam.status);
      setDescription(editingExam.description || '');
      setInstructions(editingExam.instructions || '');
      setMaximumMarks(editingExam.maximumMarks);
      setPassingMarks(editingExam.passingMarks);
      setDuration(editingExam.duration);
      setScheduledDate(editingExam.scheduledDate || '');
      setScheduledTime(editingExam.scheduledTime || '');
      setRoom(editingExam.room || '');
      setTargetBatchId(editingExam.targetBatchId || (batches.length > 0 ? batches[0].id : ''));
      setSections(editingExam.sections || []);
      setSyllabusCoverage(editingExam.syllabusCoverage || []);
      setQuestionFileUrl(editingExam.questionFileUrl || '');
      setQuestionFileType(editingExam.questionFileType || 'pdf');
      setIsSafeExamEnabled(editingExam.isSafeExamEnabled ?? true);
    } else {
      resetForm();
    }
  }, [isEditing, editingExam, isOpen, batches]);

  const resetForm = () => {
    setTitle('');
    setPaperCode('');
    setAcademicClass('Class 10');
    setExamType('Unit Test');
    setStatus('draft');
    setDescription('');
    setInstructions('Answer all questions. Show all working steps.');
    setMaximumMarks(100);
    setPassingMarks(33);
    setDuration(120);
    setScheduledDate('');
    setScheduledTime('');
    setRoom('');
    setTargetBatchId(batches.length > 0 ? batches[0].id : '');
    setSections([]);
    setSyllabusCoverage([]);
    setQuestionFileUrl('');
    setQuestionFileType('pdf');
    setIsSafeExamEnabled(true);
    setErrors({});
  };

  const addSection = () => {
    setSections((prev) => [
      ...prev,
      {
        id: `sec_${Date.now()}`,
        name: `Section ${String.fromCharCode(65 + prev.length)}`,
        marks: 0,
        questionCount: 0,
      },
    ]);
  };

  const updateSection = (index: number, updates: Partial<ExamSection>) => {
    setSections((prev) =>
      prev.map((s, i) => (i === index ? { ...s, ...updates } : s))
    );
  };

  const removeSection = (index: number) => {
    setSections((prev) => prev.filter((_, i) => i !== index));
  };

  const addSyllabusCoverage = () => {
    setSyllabusCoverage((prev) => [
      ...prev,
      { chapterName: '', topicNames: [] },
    ]);
  };

  const updateSyllabusCoverage = (
    index: number,
    updates: Partial<SyllabusCoverage>
  ) => {
    setSyllabusCoverage((prev) =>
      prev.map((sc, i) => (i === index ? { ...sc, ...updates } : sc))
    );
  };

  const removeSyllabusCoverage = (index: number) => {
    setSyllabusCoverage((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'Title is required';
    if (maximumMarks <= 0) e.maximumMarks = 'Maximum marks must be positive';
    if (passingMarks < 0 || passingMarks > maximumMarks)
      e.passingMarks = 'Invalid passing marks';
    if (duration <= 0) e.duration = 'Duration must be positive';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    const code = paperCode || generatePaperCode(academicClass, examType);

    const data = {
      title: title.trim(),
      paperCode: code,
      academicClass,
      examType,
      status,
      description: description.trim(),
      instructions: instructions.trim(),
      maximumMarks,
      passingMarks,
      duration,
      scheduledDate: scheduledDate || undefined,
      scheduledTime: scheduledTime || undefined,
      targetBatchId,
      targetBatchName: batches.find((b) => b.id === targetBatchId)?.name,
      sections,
      syllabusCoverage: syllabusCoverage.filter((sc) => sc.chapterName.trim()),
      questionFileUrl: questionFileUrl || undefined,
      questionFileType,
      isSafeExamEnabled,
    };

    if (isEditing && editingExam && onUpdate) {
      onUpdate(editingExam.id, data);
    } else {
      onSave(data as Omit<QuestionPaperItem, 'id' | 'createdAt' | 'updatedAt'>);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-8 pb-8 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl mx-4 border border-slate-200 dark:border-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center">
              <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {isEditing ? 'Edit Exam Paper' : 'Create New Exam'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEditing
                  ? `Editing ${editingExam?.paperCode}`
                  : 'Define question paper structure & schedule'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Title & Paper Code */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Exam Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Class 10 Mathematics Mid-Term"
                className={`w-full px-3 py-2 rounded-lg border text-sm bg-white dark:bg-slate-950 dark:text-slate-100 ${
                  errors.title
                    ? 'border-red-400'
                    : 'border-slate-200 dark:border-slate-700'
                } focus:outline-none focus:ring-2 focus:ring-indigo-500`}
              />
              {errors.title && (
                <p className="text-xs text-red-500 mt-1">{errors.title}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Paper Code
              </label>
              <input
                type="text"
                value={paperCode}
                onChange={(e) => setPaperCode(e.target.value)}
                placeholder="Auto-generated"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Class, Type, Status */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Class
              </label>
              <select
                value={academicClass}
                onChange={(e) => setAcademicClass(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {CLASS_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Target Batch
              </label>
              <select
                value={targetBatchId}
                onChange={(e) => setTargetBatchId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Exam Type
              </label>
              <select
                value={examType}
                onChange={(e) => setExamType(e.target.value as ExamType)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {EXAM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ExamStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Marks & Duration */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Maximum Marks *
              </label>
              <input
                type="number"
                value={maximumMarks}
                onChange={(e) => setMaximumMarks(Number(e.target.value))}
                className={`w-full px-3 py-2 rounded-lg border text-sm bg-white dark:bg-slate-950 dark:text-slate-100 ${
                  errors.maximumMarks
                    ? 'border-red-400'
                    : 'border-slate-200 dark:border-slate-700'
                } focus:outline-none focus:ring-2 focus:ring-indigo-500`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Passing Marks
              </label>
              <input
                type="number"
                value={passingMarks}
                onChange={(e) => setPassingMarks(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                <Clock className="w-3 h-3 inline mr-1" />
                Duration (min)
              </label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Room
              </label>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="e.g. Room 204"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                <Calendar className="w-3 h-3 inline mr-1" />
                Scheduled Date
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Scheduled Time
              </label>
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Brief description of the exam scope..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          {/* Instructions */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Instructions for Students
            </label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={2}
              placeholder="e.g. Answer all questions. Show all working..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          {/* Sections */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Paper Sections
              </label>
              <button
                type="button"
                onClick={addSection}
                className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                <Plus className="w-3 h-3" /> Add Section
              </button>
            </div>
            {sections.length === 0 && (
              <p className="text-xs text-slate-400 italic">
                No sections added. Click "Add Section" to define paper structure.
              </p>
            )}
            <div className="space-y-2">
              {sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700"
                >
                  <input
                    type="text"
                    value={sec.name}
                    onChange={(e) =>
                      updateSection(idx, { name: e.target.value })
                    }
                    placeholder="Section name"
                    className="flex-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <input
                    type="number"
                    value={sec.marks}
                    onChange={(e) =>
                      updateSection(idx, { marks: Number(e.target.value) })
                    }
                    placeholder="Marks"
                    className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-center"
                  />
                  <input
                    type="number"
                    value={sec.questionCount}
                    onChange={(e) =>
                      updateSection(idx, {
                        questionCount: Number(e.target.value),
                      })
                    }
                    placeholder="Qs"
                    className="w-14 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-center"
                  />
                  <button
                    type="button"
                    onClick={() => removeSection(idx)}
                    className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-950 text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Syllabus Coverage */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                <BookOpen className="w-3 h-3 inline mr-1" />
                Syllabus Coverage
              </label>
              <button
                type="button"
                onClick={addSyllabusCoverage}
                className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                <Plus className="w-3 h-3" /> Add Chapter
              </button>
            </div>
            <div className="space-y-2">
              {syllabusCoverage.map((sc, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700"
                >
                  <div className="flex-1 space-y-1">
                    <input
                      type="text"
                      value={sc.chapterName}
                      onChange={(e) =>
                        updateSyllabusCoverage(idx, {
                          chapterName: e.target.value,
                        })
                      }
                      placeholder="Chapter name"
                      className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <input
                      type="text"
                      value={sc.topicNames.join(', ')}
                      onChange={(e) =>
                        updateSyllabusCoverage(idx, {
                          topicNames: e.target.value
                            .split(',')
                            .map((t) => t.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Topics (comma-separated)"
                      className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSyllabusCoverage(idx)}
                    className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-950 text-red-500 mt-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Upload Question Paper File & Safe Exam Mode */}
          <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Safe Exam Mode &amp; Question Paper Upload
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Upload the question paper (PDF or Image) for secure timed display to students.
                  </p>
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-indigo-700 dark:text-indigo-300">
                <input
                  type="checkbox"
                  checked={isSafeExamEnabled}
                  onChange={(e) => setIsSafeExamEnabled(e.target.checked)}
                  className="rounded text-indigo-600 w-4 h-4"
                />
                <span>Enable Safe Exam Lock</span>
              </label>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Upload Question Paper (PDF or Image)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  onChange={handleFileUpload}
                  className="text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer"
                />
                {isUploadingFile && <span className="text-xs text-indigo-600 font-semibold animate-pulse">Loading file...</span>}
              </div>

              {questionFileUrl && (
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Question Paper Attached ({questionFileType.toUpperCase()})</span>
                  <button
                    type="button"
                    onClick={() => setQuestionFileUrl('')}
                    className="ml-auto text-rose-500 hover:text-rose-700 text-xs font-bold cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleSubmit}>
            <Save className="w-4 h-4 mr-1" />
            {isEditing ? 'Update Exam' : 'Create Exam'}
          </Button>
        </div>
      </div>
    </div>
  );
};
