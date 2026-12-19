import { generateSafeId } from "../../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Save,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  BookOpen,
  FolderKanban,
  Calendar,
  Clock,
  Paperclip,
  CheckCircle2,
  FileText,
  Copy,
  AlertTriangle,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import {
  Assignment,
  AssignmentQuestion,
  AssignmentAttachment,
  AssignmentType,
  AssignmentPriority,
  AssignmentStatus,
  DifficultyLevel,
  QuestionBankType,
  StudentSubmissionRecord,
} from '../../homework/types';
import { AssignmentService } from '../../homework/assignmentService';
import { getAllBatches, getAllStudents } from '../../students/service';
import { MathMarkdown } from '../common/MathView';
import { QuestionBankSelectorModal } from './QuestionBankSelectorModal';

interface AssignmentEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (assignment: Assignment) => void;
  initialAssignment?: Assignment | null;
}

const ASSIGNMENT_TYPES: AssignmentType[] = [
  'Homework',
  'Classwork',
  'Practice Set',
  'Worksheet',
  'Revision',
  'Project',
  'Take-home Test',
  'Holiday Homework',
];

const INSTRUCTION_PRESETS = [
  'Show all algebraic calculation steps clearly.',
  'Draw neat, labeled diagrams for all geometric & trigonometric problems.',
  'State relevant formulas and theorems before substituting values.',
  'Mention units in all word problems and numerical solutions.',
  'Check your roots/answers for extraneous solutions.',
];

export const AssignmentEditorModal: React.FC<AssignmentEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialAssignment,
}) => {
  const isEditing = Boolean(initialAssignment?.id);

  // Tabs for structured clean editing
  const [activeTab, setActiveTab] = useState<'basic' | 'questions' | 'solution' | 'instructions' | 'attachments'>('basic');

  // Question Bank selector modal
  const [isQBModalOpen, setIsQBModalOpen] = useState(false);

  // Draft state notice
  const [draftRestored, setDraftRestored] = useState(false);

  // Form Fields
  const [title, setTitle] = useState('');
  const [type, setType] = useState<AssignmentType>('Homework');
  const [customType, setCustomType] = useState('');
  const [description, setDescription] = useState('');
  const [classId, setClassId] = useState('class_10');
  const [className, setClassName] = useState('Class 10 Mathematics');
  const [batchId, setBatchId] = useState('');
  const [batchName, setBatchName] = useState('');
  const [targetType, setTargetType] = useState<'class' | 'batch' | 'students'>('batch');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  // Academic
  const [chapterName, setChapterName] = useState('Quadratic Equations');
  const [topicName, setTopicName] = useState('Roots & Quadratic Formula');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard' | 'Mixed'>('Medium');
  const [estimatedTime, setEstimatedTime] = useState('45 minutes');
  const [expectedMarks, setExpectedMarks] = useState<number>(10);

  // Schedule
  const [assignedDate, setAssignedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });

  // Questions
  const [questions, setQuestions] = useState<AssignmentQuestion[]>([]);

  // Attachments
  const [attachments, setAttachments] = useState<AssignmentAttachment[]>([]);
  const [newAttName, setNewAttName] = useState('');
  const [newAttType, setNewAttType] = useState<'pdf' | 'image' | 'worksheet' | 'doc'>('pdf');
  const [newAttSize, setNewAttSize] = useState('1.5 MB');

  // Instructions & Solution
  const [instructions, setInstructions] = useState('');
  const [showSolutionPreview, setShowSolutionPreview] = useState(false);
  const [finalAnswer, setFinalAnswer] = useState('');
  const [detailedSolution, setDetailedSolution] = useState('');
  const [hints, setHints] = useState('');
  const [commonMistakes, setCommonMistakes] = useState('');
  const [teacherNotes, setTeacherNotes] = useState('');

  // Priority & Status
  const [priority, setPriority] = useState<AssignmentPriority>('Normal');
  const [status, setStatus] = useState<AssignmentStatus>('Active');

  // Manual Question quick drawer
  const [showManualQForm, setShowManualQForm] = useState(false);
  const [manQText, setManQText] = useState('');
  const [manQMarks, setManQMarks] = useState(3);
  const [manQType, setManQType] = useState<QuestionBankType>('Short');
  const [manQDiff, setManQDiff] = useState<DifficultyLevel>('Medium');
  const [saveManQToBank, setSaveManQToBank] = useState(true);

  // Batches available for current class
  const availableBatches = useMemo(() => {
    const cName = className.includes('Class 10')
      ? 'Class 10'
      : className.includes('Class 11')
      ? 'Class 11'
      : className.includes('Class 12')
      ? 'Class 12'
      : 'Class 9';
    const all = getAllBatches();
    const filtered = all.filter((b) => b.className === cName);
    return filtered.length > 0 ? filtered : all;
  }, [className]);

  // Load existing assignment or check for draft on open
  useEffect(() => {
    if (!isOpen) return;

    if (initialAssignment) {
      setTitle(initialAssignment.title || '');
      setType(initialAssignment.type || 'Homework');
      setDescription(initialAssignment.description || '');
      setClassId(initialAssignment.classId || 'class_10');
      setClassName(initialAssignment.className || 'Class 10 Mathematics');
      setBatchId(initialAssignment.batchId || '');
      setBatchName(initialAssignment.batchName || '');
      setTargetType(initialAssignment.targetType || 'batch');
      setSelectedStudentIds(initialAssignment.studentIds || []);
      setChapterName(initialAssignment.chapterName || '');
      setTopicName(initialAssignment.topicName || '');
      setDifficulty(initialAssignment.difficulty || 'Medium');
      setEstimatedTime(initialAssignment.estimatedTime || '45 minutes');
      setExpectedMarks(initialAssignment.expectedMarks || 10);
      setAssignedDate(initialAssignment.assignedDate || new Date().toISOString().split('T')[0]);
      setDueDate(initialAssignment.dueDate || '');
      setQuestions(initialAssignment.questions || []);
      setAttachments(initialAssignment.attachments || []);
      setInstructions(initialAssignment.instructions || '');
      setFinalAnswer(initialAssignment.solution?.finalAnswer || '');
      setDetailedSolution(initialAssignment.solution?.detailedSolution || '');
      setHints(initialAssignment.solution?.hints?.join('\n') || '');
      setCommonMistakes(initialAssignment.solution?.commonMistakes?.join('\n') || '');
      setTeacherNotes(initialAssignment.teacherNotes || '');
      setPriority(initialAssignment.priority || 'Normal');
      setStatus(initialAssignment.status || 'Active');
    } else {
      // Check for saved draft
      const draft = AssignmentService.getDraft();
      if (draft && draft.data) {
        const d = draft.data;
        setTitle(d.title || '');
        setType(d.type || 'Homework');
        setDescription(d.description || '');
        setClassName(d.className || 'Class 10 Mathematics');
        setBatchId(d.batchId || '');
        setBatchName(d.batchName || '');
        setInstructions(d.instructions || '');
        setQuestions(d.questions || []);
        setDraftRestored(true);
      } else {
        // Defaults for new
        setTitle('');
        setType('Homework');
        setDescription('');
        setInstructions(
          '1. Attempt all questions systematically in your notebook.\n2. Show all algebraic calculation steps.\n3. Mention units in all final answers.'
        );
        setQuestions([]);
        setAttachments([]);
      }
    }
  }, [isOpen, initialAssignment]);

  // Update expected marks automatically when questions change
  useEffect(() => {
    if (questions.length > 0) {
      const sum = questions.reduce((acc, q) => acc + (q.marks || 0), 0);
      setExpectedMarks(sum);

      // Auto check difficulty
      const diffs = new Set(questions.map((q) => q.difficulty).filter(Boolean));
      if (diffs.size > 1) {
        setDifficulty('Mixed');
      } else if (diffs.size === 1) {
        setDifficulty(Array.from(diffs)[0] as any);
      }
    }
  }, [questions]);

  // Draft autosave effect
  useEffect(() => {
    if (!isOpen || isEditing) return;
    const timer = setTimeout(() => {
      if (title.trim()) {
        AssignmentService.saveDraft({
          title,
          type,
          description,
          className,
          batchId,
          batchName,
          instructions,
          questions,
        });
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [isOpen, isEditing, title, type, description, className, batchId, batchName, instructions, questions]);

  if (!isOpen) return null;

  // Validation
  const isValidDates = dueDate >= assignedDate;
  const canSubmit = title.trim().length > 0 && isValidDates;

  // Question reordering
  const moveQuestion = (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= questions.length) return;
    const updated = [...questions];
    const temp = updated[index];
    updated[index] = updated[newIdx];
    updated[newIdx] = temp;
    // Re-number
    updated.forEach((q, idx) => {
      q.questionNumber = idx + 1;
    });
    setQuestions(updated);
  };

  const removeQuestion = (index: number) => {
    const updated = questions.filter((_, idx) => idx !== index);
    updated.forEach((q, idx) => {
      q.questionNumber = idx + 1;
    });
    setQuestions(updated);
  };

  const handleAddManualQuestion = () => {
    if (!manQText.trim()) return;
    const newQ: AssignmentQuestion = {
      id: `q-man-${Date.now()}`,
      questionNumber: questions.length + 1,
      questionText: manQText,
      marks: manQMarks,
      type: manQType,
      difficulty: manQDiff,
    };
    setQuestions((prev) => [...prev, newQ]);

    if (saveManQToBank) {
      AssignmentService.addQuestionToBank({
        title: manQText.slice(0, 45) + (manQText.length > 45 ? '...' : ''),
        questionText: manQText,
        marks: manQMarks,
        type: manQType,
        difficulty: manQDiff,
        classLevel: className.split(' ')[0] + ' ' + className.split(' ')[1],
        chapterName: chapterName || 'General Mathematics',
        topicName: topicName || 'Mixed Problems',
        tags: ['Manual Entry'],
      });
    }

    setManQText('');
    setShowManualQForm(false);
  };

  const handleSelectFromQB = (qbItem: any) => {
    const newQ: AssignmentQuestion = {
      id: generateSafeId("q-qb"),
      questionNumber: questions.length + 1,
      questionId: qbItem.id,
      questionText: qbItem.questionText,
      marks: qbItem.marks,
      type: qbItem.type,
      difficulty: qbItem.difficulty,
      solution: qbItem.solution,
      formula: qbItem.formula,
      hints: qbItem.hints,
    };
    setQuestions((prev) => [...prev, newQ]);
  };

  const handleAddAttachment = () => {
    if (!newAttName.trim()) return;
    const att: AssignmentAttachment = {
      id: `att-${Date.now()}`,
      name: newAttName.trim(),
      type: newAttType,
      size: newAttSize.trim() || '1.0 MB',
      url: '#',
      uploadedAt: new Date().toISOString(),
    };
    setAttachments((prev) => [...prev, att]);
    setNewAttName('');
  };

  const handleApplyTemplate = (tmplId: string) => {
    const tmpls = AssignmentService.getTemplates();
    const found = tmpls.find((t) => t.id === tmplId);
    if (!found) return;

    if (found.instructions) setInstructions(found.instructions);
    if (found.estimatedTime) setEstimatedTime(found.estimatedTime);
    if (found.type) setType(found.type);
    if (found.difficulty) setDifficulty(found.difficulty);
    if (found.defaultMarks && questions.length === 0) {
      setExpectedMarks(found.defaultMarks);
    }
  };

  const handleSave = () => {
    if (!canSubmit) return;

    // Generate student submissions mapping
    let studentSubmissions: Record<string, StudentSubmissionRecord> = {};
    if (initialAssignment?.studentSubmissions) {
      studentSubmissions = { ...initialAssignment.studentSubmissions };
    } else {
      // Initialize roster for target from enrolled students
      const allStudents = getAllStudents();
      const enrolledStudents =
        targetType === 'students'
          ? allStudents.filter((s) => selectedStudentIds.includes(s.id))
          : batchName
          ? allStudents.filter((s) => s.batchName === batchName)
          : allStudents;

      enrolledStudents.forEach((s) => {
        studentSubmissions[s.id] = {
          studentId: s.id,
          studentName: s.name,
          rollNumber: s.rollNumber || '',
          status: 'Not Started',
        };
      });
    }

    const payload: Assignment = {
      id: initialAssignment?.id || `hw-${Date.now()}`,
      assignmentCode: initialAssignment?.assignmentCode || AssignmentService.generateAssignmentCode(),
      title: title.trim(),
      description: description.trim(),
      type: type === 'Custom' && customType.trim() ? customType.trim() : type,
      classId,
      className,
      batchId: batchId || undefined,
      batchName: batchName || undefined,
      targetType,
      studentIds: selectedStudentIds,
      chapterName,
      topicName,
      difficulty,
      questions,
      attachments,
      instructions,
      assignedDate,
      dueDate,
      expectedMarks,
      estimatedTime,
      priority,
      status,
      solution: {
        finalAnswer: finalAnswer.trim() || undefined,
        detailedSolution: detailedSolution.trim() || undefined,
        hints: hints
          .split('\n')
          .map((h) => h.trim())
          .filter(Boolean),
        commonMistakes: commonMistakes
          .split('\n')
          .map((m) => m.trim())
          .filter(Boolean),
      },
      teacherNotes: teacherNotes.trim() || undefined,
      studentSubmissions,
      createdAt: initialAssignment?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSave(payload);
    AssignmentService.clearDraft();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Top Bar */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span>{isEditing ? 'Edit Assignment' : 'Create New Assignment'}</span>
                {draftRestored && (
                  <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200 dark:border-amber-800">
                    Draft Restored
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500">
                Configure curriculum scope, questions, schedule, and answer key
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex flex-wrap gap-1">
          {[
            { id: 'basic', label: '1. Basic & Academic' },
            { id: 'questions', label: `2. Questions (${questions.length})` },
            { id: 'instructions', label: '3. Instructions & Schedule' },
            { id: 'solution', label: '4. Solution Key (Teacher)' },
            { id: 'attachments', label: `5. Attachments (${attachments.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: BASIC & ACADEMIC */}
          {activeTab === 'basic' && (
            <div className="space-y-6">
              {/* Template Quick Loader */}
              <div className="p-3.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-medium text-indigo-900 dark:text-indigo-200">
                    Apply a pre-configured homework routine template:
                  </span>
                </div>
                <select
                  onChange={(e) => handleApplyTemplate(e.target.value)}
                  defaultValue=""
                  className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs text-indigo-900 dark:text-indigo-200 font-medium"
                >
                  <option value="" disabled>
                    Choose template...
                  </option>
                  {AssignmentService.getTemplates().map((tmpl) => (
                    <option key={tmpl.id} value={tmpl.id}>
                      {tmpl.name} ({tmpl.classLevel})
                    </option>
                  ))}
                </select>
              </div>

              {/* Title & Assignment Type */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Assignment Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Quadratic Formula & Real Roots Problem Set"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Assignment Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as AssignmentType)}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {ASSIGNMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                    <option value="Custom">+ Custom Type...</option>
                  </select>
                </div>
              </div>

              {type === 'Custom' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Custom Type Label
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Olympiad Prep, Lab Assignment"
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Description / Topic Overview
                </label>
                <textarea
                  rows={2}
                  placeholder="Provide brief context for students regarding this assignment..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              {/* Class & Cohort Target */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Target Class
                  </label>
                  <select
                    value={className}
                    onChange={(e) => {
                      setClassName(e.target.value);
                      setClassId(e.target.value.toLowerCase().replace(/\s+/g, '_'));
                      setBatchId('');
                      setBatchName('');
                    }}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="Class 10 Mathematics">Class 10 Mathematics</option>
                    <option value="Class 11 Mathematics">Class 11 Mathematics</option>
                    <option value="Class 12 Mathematics">Class 12 Mathematics</option>
                    <option value="Class 9 Mathematics">Class 9 Mathematics</option>
                    <option value="Class 8 Mathematics">Class 8 Mathematics</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Target Type
                  </label>
                  <select
                    value={targetType}
                    onChange={(e) => setTargetType(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="batch">Specific Batch</option>
                    <option value="class">Entire Class</option>
                    <option value="students">Selected Individual Students</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Batch
                  </label>
                  <select
                    value={batchId}
                    onChange={(e) => {
                      setBatchId(e.target.value);
                      const b = availableBatches.find((item) => item.id === e.target.value);
                      if (b) setBatchName(b.name);
                    }}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="">All Batches / Not Specified</option>
                    {availableBatches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Chapter, Topic & Difficulty */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Chapter Name
                  </label>
                  <input
                    type="text"
                    value={chapterName}
                    onChange={(e) => setChapterName(e.target.value)}
                    placeholder="e.g. Quadratic Equations"
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Topic
                  </label>
                  <input
                    type="text"
                    value={topicName}
                    onChange={(e) => setTopicName(e.target.value)}
                    placeholder="e.g. Discriminant & Nature of Roots"
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Difficulty
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                    <option value="Mixed">Mixed</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Est. Completion Time
                  </label>
                  <input
                    type="text"
                    value={estimatedTime}
                    onChange={(e) => setEstimatedTime(e.target.value)}
                    placeholder="e.g. 45 minutes"
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Priority, Expected Marks & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as AssignmentPriority)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="Low">Low</option>
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Expected Marks (Total)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={expectedMarks}
                    onChange={(e) => setExpectedMarks(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Assignment Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AssignmentStatus)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="Active">Active</option>
                    <option value="Draft">Draft</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: QUESTIONS */}
          {activeTab === 'questions' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Question Items ({questions.length})
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Total Marks: <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{expectedMarks} pts</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsQBModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-2xs"
                  >
                    <FolderKanban className="w-3.5 h-3.5" />
                    <span>+ From Question Bank</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowManualQForm((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Manual Question</span>
                  </button>
                </div>
              </div>

              {/* Manual Question Drawer/Form */}
              {showManualQForm && (
                <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                      Add Custom Math Question
                    </h5>
                    <button
                      type="button"
                      onClick={() => setShowManualQForm(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Math Formula insertion shortcuts */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <span>Insert snippet:</span>
                    {[
                      { label: 'Quadratic Formula', snippet: '$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$' },
                      { label: 'Fraction', snippet: '$\\frac{a}{b}$' },
                      { label: 'Limit', snippet: '$\\lim_{x \\to 0}$' },
                      { label: 'Square Root', snippet: '$\\sqrt{x}$' },
                      { label: 'Trig', snippet: '$\\sin^2\\theta + \\cos^2\\theta = 1$' },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setManQText((prev) => prev + ' ' + item.snippet)}
                        className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px] hover:border-indigo-400"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={3}
                    placeholder="Enter question statement with LaTeX math (e.g. Solve $2x^2 - 5x + 3 = 0$)..."
                    value={manQText}
                    onChange={(e) => setManQText(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 font-mono"
                  />

                  {manQText && (
                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                      <span className="text-[10px] text-slate-400 block mb-1 uppercase tracking-wider font-sans">
                        Live LaTeX Preview
                      </span>
                      <MathMarkdown content={manQText} />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                        Marks
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={manQMarks}
                        onChange={(e) => setManQMarks(parseInt(e.target.value, 10) || 1)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                        Type
                      </label>
                      <select
                        value={manQType}
                        onChange={(e) => setManQType(e.target.value as any)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                      >
                        <option value="Short">Short Answer</option>
                        <option value="Long">Long Answer</option>
                        <option value="Proof">Proof</option>
                        <option value="Numerical">Numerical</option>
                        <option value="MCQ">MCQ</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                        Difficulty
                      </label>
                      <select
                        value={manQDiff}
                        onChange={(e) => setManQDiff(e.target.value as any)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                      >
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pb-2">
                        <input
                          type="checkbox"
                          checked={saveManQToBank}
                          onChange={(e) => setSaveManQToBank(e.target.checked)}
                          className="rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>Save to Question Bank</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowManualQForm(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddManualQuestion}
                      className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      Add Question
                    </button>
                  </div>
                </div>
              )}

              {/* Questions List */}
              {questions.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    No questions added yet
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Click &quot;+ From Question Bank&quot; or &quot;+ Manual Question&quot; to begin building this assignment.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5 shadow-2xs group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                            {idx + 1}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {q.type || 'Problem'}
                          </span>
                          {q.difficulty && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                              {q.difficulty}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {/* Marks Input */}
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-slate-500 font-medium">Marks:</span>
                            <input
                              type="number"
                              min={1}
                              value={q.marks}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10) || 1;
                                setQuestions((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, marks: val } : item))
                                );
                              }}
                              className="w-14 px-2 py-1 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-right"
                            />
                          </div>

                          {/* Reordering Up/Down */}
                          <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveQuestion(idx, 'up')}
                              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30"
                              title="Move Up"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === questions.length - 1}
                              onClick={() => moveQuestion(idx, 'down')}
                              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 border-l border-slate-200 dark:border-slate-700"
                              title="Move Down"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Delete Question */}
                          <button
                            type="button"
                            onClick={() => removeQuestion(idx)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            title="Remove Question"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Question Text with KaTeX formatting */}
                      <div className="text-xs text-slate-800 dark:text-slate-200 bg-slate-50/70 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                        <MathMarkdown content={q.questionText} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: INSTRUCTIONS & SCHEDULE */}
          {activeTab === 'instructions' && (
            <div className="space-y-6">
              {/* Schedule Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Assigned Date</span>
                  </label>
                  <input
                    type="date"
                    value={assignedDate}
                    onChange={(e) => setAssignedDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Due Date</span>
                    {!isValidDates && (
                      <span className="text-rose-500 text-[10px] font-normal">
                        (Must be on or after assigned date)
                      </span>
                    )}
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={`w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border rounded-lg text-slate-900 dark:text-slate-100 ${
                      !isValidDates
                        ? 'border-rose-500 focus:ring-rose-500'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                </div>
              </div>

              {/* Instructions Textarea & Presets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Student Instructions (Printed on worksheet header)
                  </label>
                  <span className="text-[11px] text-slate-400">Click preset to append</span>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-2">
                  {INSTRUCTION_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setInstructions((prev) => (prev ? `${prev}\n• ${preset}` : `• ${preset}`))
                      }
                      className="text-[10px] px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={6}
                  placeholder="Enter detailed guidelines for students regarding notebook formatting, step-by-step presentation, theorem references, etc..."
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              {/* Teacher Internal Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Teacher Private Notes (Never printed or shown to students)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Clarify discriminant check for Question 2 in next class before checking submissions..."
                  value={teacherNotes}
                  onChange={(e) => setTeacherNotes(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400"
                />
              </div>
            </div>
          )}

          {/* TAB 4: SOLUTION KEY */}
          {activeTab === 'solution' && (
            <div className="space-y-6">
              <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/40 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-medium text-amber-900 dark:text-amber-200">
                    Solution keys and hints are for teacher grading reference and can be revealed when printing teacher copies.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSolutionPreview((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline"
                >
                  {showSolutionPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showSolutionPreview ? 'Hide LaTeX Preview' : 'Show LaTeX Preview'}</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Final Answers Summary
                </label>
                <input
                  type="text"
                  placeholder="e.g. Q1: x = 3, 1/2; Q2: k = 6; Q3: 17 and 18"
                  value={finalAnswer}
                  onChange={(e) => setFinalAnswer(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Detailed Step-by-Step Solution (Supports LaTeX equations)
                </label>
                <textarea
                  rows={5}
                  placeholder="Enter full step-by-step mathematical working using $...$ or $$...$$"
                  value={detailedSolution}
                  onChange={(e) => setDetailedSolution(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>

              {showSolutionPreview && detailedSolution && (
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                  <span className="text-[10px] text-slate-400 block mb-1 uppercase tracking-wider font-sans">
                    Rendered Mathematical Solution
                  </span>
                  <MathMarkdown content={detailedSolution} />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Grading Hints / Quick Checks (One per line)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Check if student verified b^2 - 4ac >= 0..."
                    value={hints}
                    onChange={(e) => setHints(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Common Pitfalls / Frequent Errors (One per line)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Forgetting extraneous negative roots in word problems..."
                    value={commonMistakes}
                    onChange={(e) => setCommonMistakes(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ATTACHMENTS */}
          {activeTab === 'attachments' && (
            <div className="space-y-6">
              {/* Add Attachment Row */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Attach Reference Material / Worksheet File
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      placeholder="Attachment title (e.g. Quadratic_Formula_CheatSheet.pdf)"
                      value={newAttName}
                      onChange={(e) => setNewAttName(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <select
                      value={newAttType}
                      onChange={(e) => setNewAttType(e.target.value as any)}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    >
                      <option value="pdf">PDF Document</option>
                      <option value="worksheet">Worksheet</option>
                      <option value="image">Diagram / Image</option>
                      <option value="doc">Document</option>
                    </select>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={handleAddAttachment}
                      className="w-full px-3 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                    >
                      + Add File
                    </button>
                  </div>
                </div>
              </div>

              {/* Attachments List */}
              {attachments.length === 0 ? (
                <div className="text-center py-10 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  <Paperclip className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-1.5" />
                  <p className="text-xs text-slate-500">No supplementary files attached yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {attachments.map((att, idx) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <Paperclip className="w-4 h-4 text-indigo-500" />
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {att.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-500 uppercase font-mono">
                          {att.type}
                        </span>
                        <span className="text-[11px] text-slate-400">{att.size}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        title="Remove Attachment"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Bottom Actions */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Summary:</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {questions.length} questions • {expectedMarks} marks
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'Save Changes' : 'Create Assignment'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Embedded Question Bank Selector Modal */}
      <QuestionBankSelectorModal
        isOpen={isQBModalOpen}
        onClose={() => setIsQBModalOpen(false)}
        onSelectQuestion={handleSelectFromQB}
        currentClassLevel={className}
      />
    </div>
  );
};
