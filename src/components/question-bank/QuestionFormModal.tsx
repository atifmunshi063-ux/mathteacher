/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Save, FileText, Image as ImageIcon } from 'lucide-react';
import { QuestionBankItem, QuestionBankType, DifficultyLevel } from '../../question-bank/types';
import { Button } from '../common/Button';

interface QuestionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<QuestionBankItem, 'id' | 'usageCount'>) => void;
  onUpdate?: (id: string, data: Partial<Omit<QuestionBankItem, 'id' | 'usageCount'>>) => void;
  editingQuestion?: QuestionBankItem | null;
}

const QUESTION_TYPES: QuestionBankType[] = ['MCQ', 'Short', 'Long', 'Numerical', 'Proof'];
const DIFFICULTY_LEVELS: DifficultyLevel[] = ['Easy', 'Medium', 'Hard'];
const CLASS_OPTIONS = ['Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];

export const QuestionFormModal: React.FC<QuestionFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onUpdate,
  editingQuestion,
}) => {
  const isEditing = !!editingQuestion;

  const [title, setTitle] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [type, setType] = useState<QuestionBankType>('MCQ');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Medium');
  const [marks, setMarks] = useState(1);
  const [classLevel, setClassLevel] = useState('Class 10');
  const [chapterName, setChapterName] = useState('');
  const [topicName, setTopicName] = useState('');
  const [solution, setSolution] = useState('');
  const [formula, setFormula] = useState('');
  
  // MCQ specific
  const [options, setOptions] = useState<string[]>(['', '', '', '']);
  const [correctOptionIndex, setCorrectOptionIndex] = useState<number>(0);

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isEditing && editingQuestion) {
      setTitle(editingQuestion.title);
      setQuestionText(editingQuestion.questionText);
      setType(editingQuestion.type);
      setDifficulty(editingQuestion.difficulty);
      setMarks(editingQuestion.marks);
      setClassLevel(editingQuestion.classLevel);
      setChapterName(editingQuestion.chapterName);
      setTopicName(editingQuestion.topicName);
      setSolution(editingQuestion.solution || '');
      setFormula(editingQuestion.formula || '');

      if (editingQuestion.type === 'MCQ' && editingQuestion.options) {
        setOptions(editingQuestion.options.length >= 4 ? editingQuestion.options : [...editingQuestion.options, '', '', '', ''].slice(0, 4));
        setCorrectOptionIndex(editingQuestion.correctOptionIndex ?? 0);
      }
    } else {
      resetForm();
    }
  }, [isEditing, editingQuestion, isOpen]);

  const resetForm = () => {
    setTitle('');
    setQuestionText('');
    setType('MCQ');
    setDifficulty('Medium');
    setMarks(1);
    setClassLevel('Class 10');
    setChapterName('');
    setTopicName('');
    setSolution('');
    setFormula('');
    setOptions(['', '', '', '']);
    setCorrectOptionIndex(0);
    setErrors({});
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'Title is required';
    if (!questionText.trim()) e.questionText = 'Question text is required';
    if (!chapterName.trim()) e.chapterName = 'Chapter name is required';
    if (!topicName.trim()) e.topicName = 'Topic name is required';
    if (marks <= 0) e.marks = 'Marks must be positive';
    
    if (type === 'MCQ') {
      if (options.some((opt) => !opt.trim())) {
        e.options = 'All 4 options must be filled for MCQ';
      }
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    const data: Omit<QuestionBankItem, 'id' | 'usageCount'> = {
      title: title.trim(),
      questionText: questionText.trim(),
      type,
      difficulty,
      marks,
      classLevel,
      chapterName: chapterName.trim(),
      topicName: topicName.trim(),
      tags: [],
      solution: solution.trim() || undefined,
      formula: formula.trim() || undefined,
    };

    if (type === 'MCQ') {
      data.options = options.map((o) => o.trim());
      data.correctOptionIndex = correctOptionIndex;
    }

    if (isEditing && editingQuestion && onUpdate) {
      onUpdate(editingQuestion.id, data);
    } else {
      onSave(data);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-8 pb-8 overflow-y-auto">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl mx-4 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center">
              <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {isEditing ? 'Edit Question' : 'Add New Question'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEditing ? 'Modify question details in the bank' : 'Add a new question to the central bank'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Title (Short Name) *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Quadratic Roots Basic"
                className={`w-full px-3 py-2 rounded-lg border text-sm bg-white dark:bg-slate-950 dark:text-slate-100 ${
                  errors.title ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'
                } focus:outline-none focus:ring-2 focus:ring-indigo-500`}
              />
              {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Class Level</label>
              <select
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Marks *</label>
              <input
                type="number"
                value={marks}
                onChange={(e) => setMarks(Number(e.target.value))}
                min={1}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Chapter *</label>
              <input
                type="text"
                value={chapterName}
                onChange={(e) => setChapterName(e.target.value)}
                placeholder="e.g. Quadratic Equations"
                className={`w-full px-3 py-2 rounded-lg border text-sm bg-white dark:bg-slate-950 dark:text-slate-100 ${
                  errors.chapterName ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'
                } focus:outline-none focus:ring-2 focus:ring-indigo-500`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Topic *</label>
              <input
                type="text"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="e.g. Discriminant"
                className={`w-full px-3 py-2 rounded-lg border text-sm bg-white dark:bg-slate-950 dark:text-slate-100 ${
                  errors.topicName ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'
                } focus:outline-none focus:ring-2 focus:ring-indigo-500`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Question Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as QuestionBankType)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {QUESTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {DIFFICULTY_LEVELS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          {/* Question Text */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">Question Text *</label>
              <button type="button" className="text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1 hover:underline">
                <ImageIcon className="w-3 h-3" /> Add Media
              </button>
            </div>
            <textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              rows={4}
              placeholder="Enter the main question body here..."
              className={`w-full px-3 py-2 rounded-lg border text-sm bg-white dark:bg-slate-950 dark:text-slate-100 ${
                errors.questionText ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'
              } focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-mono`}
            />
          </div>

          {/* MCQ Options */}
          {type === 'MCQ' && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
              <label className="block text-xs font-bold text-slate-900 dark:text-slate-100 mb-3 uppercase tracking-wider">
                MCQ Options
              </label>
              <div className="space-y-3">
                {options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={correctOptionIndex === idx}
                      onChange={() => setCorrectOptionIndex(idx)}
                      className="w-4 h-4 text-indigo-600"
                    />
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const newOpts = [...options];
                        newOpts[idx] = e.target.value;
                        setOptions(newOpts);
                      }}
                      placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                ))}
              </div>
              {errors.options && <p className="text-xs text-red-500 mt-2">{errors.options}</p>}
            </div>
          )}

          {/* Solution & Formula */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Solution (Optional)</label>
              <textarea
                value={solution}
                onChange={(e) => setSolution(e.target.value)}
                rows={3}
                placeholder="Step-by-step solution..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Key Formula (Optional)</label>
              <textarea
                value={formula}
                onChange={(e) => setFormula(e.target.value)}
                rows={3}
                placeholder="Relevant formulas..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-mono"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleSubmit}>
            <Save className="w-4 h-4 mr-1" />
            {isEditing ? 'Update Question' : 'Save Question'}
          </Button>
        </div>
      </div>
    </div>
  );
};
