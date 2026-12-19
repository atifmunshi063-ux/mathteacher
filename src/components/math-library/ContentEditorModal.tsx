/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  MathContent,
  MathClassLevel,
  MathContentType,
  MathDifficulty,
  MathChapter,
  MathTopic,
  QuestionType,
} from '../../math-library/types';
import { Button } from '../common/Button';
import { LatexInput } from './LatexInput';
import { CONTENT_TYPE_CONFIG } from './mathConfig';
import {
  X,
  Plus,
  Trash2,
  Upload,
  Sparkles,
  HelpCircle,
  FolderPlus,
  BookOpen,
} from 'lucide-react';

interface ContentEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<MathContent, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>) => void;
  initialData?: MathContent | null;
  defaultType?: MathContentType;
  chapters: MathChapter[];
  topics: MathTopic[];
  onCreateChapter?: () => void;
  onCreateTopic?: (chapterId: string) => void;
}

export const ContentEditorModal: React.FC<ContentEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  defaultType = 'concept',
  chapters,
  topics,
  onCreateChapter,
  onCreateTopic,
}) => {
  const [type, setType] = useState<MathContentType>(initialData?.type || defaultType);
  const [title, setTitle] = useState(initialData?.title || '');
  const [classLevel, setClassLevel] = useState<MathClassLevel>(initialData?.classLevel || 'Class 10');
  const [chapterId, setChapterId] = useState(initialData?.chapterId || chapters[0]?.id || '');
  const [topicId, setTopicId] = useState(initialData?.topicId || '');
  const [difficulty, setDifficulty] = useState<MathDifficulty>(initialData?.difficulty || 'Medium');
  const [description, setDescription] = useState(initialData?.description || '');
  const [body, setBody] = useState(initialData?.body || '');
  const [tagsInput, setTagsInput] = useState(initialData?.tags?.join(', ') || '');
  const [isFavorite, setIsFavorite] = useState(initialData?.isFavorite || false);
  const [isImportant, setIsImportant] = useState(initialData?.isImportant || false);

  // Type-specific states
  // 1. Formula
  const [formulaLatex, setFormulaLatex] = useState(initialData?.formulaDetails?.formula || '');
  const [formulaVars, setFormulaVars] = useState(initialData?.formulaDetails?.variables || '');
  const [formulaConds, setFormulaConds] = useState(initialData?.formulaDetails?.conditions || '');
  const [formulaEx, setFormulaEx] = useState(initialData?.formulaDetails?.example || '');

  // 2. Theorem
  const [thmStatement, setThmStatement] = useState(initialData?.theoremDetails?.statement || '');
  const [thmGiven, setThmGiven] = useState(initialData?.theoremDetails?.given || '');
  const [thmToProve, setThmToProve] = useState(initialData?.theoremDetails?.toProve || '');
  const [thmConstruction, setThmConstruction] = useState(initialData?.theoremDetails?.construction || '');
  const [thmProof, setThmProof] = useState(initialData?.theoremDetails?.proof || '');
  const [thmConclusion, setThmConclusion] = useState(initialData?.theoremDetails?.conclusion || '');

  // 3. Trick
  const [trickProblemType, setTrickProblemType] = useState(initialData?.trickDetails?.problemType || '');
  const [trickRule, setTrickRule] = useState(initialData?.trickDetails?.trickRule || '');
  const [trickExplanation, setTrickExplanation] = useState(initialData?.trickDetails?.explanation || '');
  const [trickExample, setTrickExample] = useState(initialData?.trickDetails?.example || '');
  const [trickConditions, setTrickConditions] = useState(initialData?.trickDetails?.conditions || '');

  // 4. Solved Example
  const [exQuestion, setExQuestion] = useState(initialData?.exampleDetails?.question || '');
  const [exMethod, setExMethod] = useState(initialData?.exampleDetails?.method || '');
  const [exSteps, setExSteps] = useState<string[]>(initialData?.exampleDetails?.steps || ['Step 1: ']);
  const [exAnswer, setExAnswer] = useState(initialData?.exampleDetails?.finalAnswer || '');
  const [exAltMethod, setExAltMethod] = useState(initialData?.exampleDetails?.alternativeMethod || '');

  // 5. Important Question
  const [qQuestion, setQQuestion] = useState(initialData?.questionDetails?.question || '');
  const [qType, setQType] = useState<QuestionType>(initialData?.questionDetails?.questionType || 'Short');
  const [qMarks, setQMarks] = useState<number>(initialData?.questionDetails?.marks || 4);
  const [qYear, setQYear] = useState(initialData?.questionDetails?.year || '');
  const [qSource, setQSource] = useState(initialData?.questionDetails?.source || '');
  const [qSolution, setQSolution] = useState(initialData?.questionDetails?.solutionOrAnswer || '');
  const [qNotes, setQNotes] = useState(initialData?.questionDetails?.notes || '');

  // 6. Teaching Note
  const [noteContent, setNoteContent] = useState(initialData?.teachingNoteDetails?.note || '');
  const [notePedagogy, setNotePedagogy] = useState(initialData?.teachingNoteDetails?.teachingPedagogy || '');
  const [noteMistakes, setNoteMistakes] = useState(initialData?.teachingNoteDetails?.commonMistakes || '');

  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  // Filter topics for the currently selected chapter
  const availableTopics = topics.filter((t) => t.chapterId === chapterId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please enter a clear title for this mathematics content.');
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const payload: Omit<MathContent, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'> = {
      title: title.trim(),
      type,
      classLevel,
      chapterId: chapterId || (chapters[0]?.id ?? ''),
      topicId: topicId || (availableTopics[0]?.id ?? ''),
      difficulty,
      description: description.trim(),
      body: body.trim() || description.trim() || title.trim(),
      tags,
      attachments: initialData?.attachments || [],
      isFavorite,
      isImportant,
      status: initialData?.status || 'active',
    };

    // Attach structured type payload
    if (type === 'formula') {
      payload.formulaDetails = {
        formula: formulaLatex.trim(),
        variables: formulaVars.trim(),
        conditions: formulaConds.trim(),
        example: formulaEx.trim(),
      };
      if (!payload.body) payload.body = formulaLatex;
    } else if (type === 'theorem') {
      payload.theoremDetails = {
        statement: thmStatement.trim(),
        given: thmGiven.trim(),
        toProve: thmToProve.trim(),
        construction: thmConstruction.trim(),
        proof: thmProof.trim(),
        conclusion: thmConclusion.trim(),
      };
      if (!payload.body) payload.body = `${thmStatement}\n\nProof:\n${thmProof}`;
    } else if (type === 'trick') {
      payload.trickDetails = {
        problemType: trickProblemType.trim(),
        trickRule: trickRule.trim(),
        explanation: trickExplanation.trim(),
        example: trickExample.trim(),
        conditions: trickConditions.trim(),
      };
      if (!payload.body) payload.body = `${trickRule}\n\n${trickExplanation}`;
    } else if (type === 'example') {
      payload.exampleDetails = {
        question: exQuestion.trim(),
        method: exMethod.trim(),
        steps: exSteps.filter((s) => s.trim().length > 0),
        finalAnswer: exAnswer.trim(),
        alternativeMethod: exAltMethod.trim(),
      };
      if (!payload.body) payload.body = exQuestion;
    } else if (type === 'important-question') {
      payload.questionDetails = {
        question: qQuestion.trim(),
        questionType: qType,
        marks: qMarks,
        year: qYear.trim(),
        source: qSource.trim(),
        solutionOrAnswer: qSolution.trim(),
        notes: qNotes.trim(),
      };
      if (!payload.body) payload.body = qQuestion;
    } else if (type === 'teaching-note') {
      payload.teachingNoteDetails = {
        note: noteContent.trim(),
        teachingPedagogy: notePedagogy.trim(),
        commonMistakes: noteMistakes.trim(),
      };
      if (!payload.body) payload.body = noteContent;
    }

    onSave(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl my-8 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-850/60">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span className="w-6 h-6 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-xs">
                {initialData ? '✎' : '+'}
              </span>
              {initialData ? 'Edit Math Content' : 'Add Mathematics Content'}
            </h3>
            <p className="text-xs text-slate-400">
              Save formulas, theorems, concepts, shortcuts and solved questions
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form Scroll Area */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          {errorMsg && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg">
              {errorMsg}
            </div>
          )}

          {/* Type Selector Tabs */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Select Content Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
              {(Object.keys(CONTENT_TYPE_CONFIG) as MathContentType[]).map((tKey) => {
                const config = CONTENT_TYPE_CONFIG[tKey];
                const Icon = config.icon;
                const isSelected = type === tKey;
                return (
                  <button
                    key={tKey}
                    type="button"
                    onClick={() => setType(tKey)}
                    className={`flex flex-col items-center justify-center p-2 rounded-xl text-center border transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20 shadow-2xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-1" />
                    <span className="text-[11px] font-semibold leading-tight">{config.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Meta: Title & Class Level */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Content Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Quadratic Formula (Sridharacharya Rule)"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Class / Level
              </label>
              <select
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value as MathClassLevel)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Class 8">Class 8</option>
                <option value="Class 9">Class 9</option>
                <option value="Class 10">Class 10</option>
                <option value="Class 11">Class 11</option>
                <option value="Class 12">Class 12</option>
                <option value="College">College</option>
                <option value="General">General</option>
              </select>
            </div>
          </div>

          {/* Hierarchy: Chapter & Topic */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Chapter
                </label>
                {onCreateChapter && (
                  <button
                    type="button"
                    onClick={onCreateChapter}
                    className="text-[10px] text-indigo-600 hover:underline flex items-center gap-0.5"
                  >
                    <Plus className="w-2.5 h-2.5" /> New
                  </button>
                )}
              </div>
              <select
                value={chapterId}
                onChange={(e) => {
                  setChapterId(e.target.value);
                  const firstTopic = topics.find((t) => t.chapterId === e.target.value);
                  setTopicId(firstTopic ? firstTopic.id : '');
                }}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                {chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name} ({ch.classLevel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Topic
                </label>
                {onCreateTopic && chapterId && (
                  <button
                    type="button"
                    onClick={() => onCreateTopic(chapterId)}
                    className="text-[10px] text-indigo-600 hover:underline flex items-center gap-0.5"
                  >
                    <Plus className="w-2.5 h-2.5" /> New
                  </button>
                )}
              </div>
              <select
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">-- General / Untopic-ed --</option>
                {availableTopics.map((top) => (
                  <option key={top.id} value={top.id}>
                    {top.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as MathDifficulty)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          {/* DYNAMIC FORM PER TYPE */}
          {/* 1. Formula Form */}
          {type === 'formula' && (
            <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900 space-y-3">
              <LatexInput
                label="Mathematical Formula (LaTeX) *"
                value={formulaLatex}
                onChange={setFormulaLatex}
                placeholder="x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}"
                helperText="Use LaTeX equation notation. Click Live Math Preview to confirm formatting."
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Variables Meaning
                  </label>
                  <input
                    type="text"
                    value={formulaVars}
                    onChange={(e) => setFormulaVars(e.target.value)}
                    placeholder="e.g. a, b, c = coefficients (a ≠ 0)"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Conditions / Domain
                  </label>
                  <input
                    type="text"
                    value={formulaConds}
                    onChange={(e) => setFormulaConds(e.target.value)}
                    placeholder="e.g. Real roots if b² - 4ac ≥ 0"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Quick Formula Example
                </label>
                <input
                  type="text"
                  value={formulaEx}
                  onChange={(e) => setFormulaEx(e.target.value)}
                  placeholder="e.g. For 2x² - 7x + 3 = 0, roots are 3 and 1/2"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {/* 2. Theorem Form */}
          {type === 'theorem' && (
            <div className="p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Theorem Statement *
                </label>
                <textarea
                  rows={2}
                  value={thmStatement}
                  onChange={(e) => setThmStatement(e.target.value)}
                  placeholder="e.g. In a right angled triangle, the square on the hypotenuse..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Given
                  </label>
                  <input
                    type="text"
                    value={thmGiven}
                    onChange={(e) => setThmGiven(e.target.value)}
                    placeholder="e.g. Right triangle ABC with ∠B = 90°"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    To Prove
                  </label>
                  <input
                    type="text"
                    value={thmToProve}
                    onChange={(e) => setThmToProve(e.target.value)}
                    placeholder="e.g. AC² = AB² + BC²"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Construction (Optional)
                </label>
                <input
                  type="text"
                  value={thmConstruction}
                  onChange={(e) => setThmConstruction(e.target.value)}
                  placeholder="e.g. Draw altitude BD perpendicular to AC"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Step-by-Step Proof
                </label>
                <textarea
                  rows={4}
                  value={thmProof}
                  onChange={(e) => setThmProof(e.target.value)}
                  placeholder="Step 1: Triangle ADB ~ Triangle ABC..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* 3. Trick Form */}
          {type === 'trick' && (
            <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Problem Type
                </label>
                <input
                  type="text"
                  value={trickProblemType}
                  onChange={(e) => setTrickProblemType(e.target.value)}
                  placeholder="e.g. Mental math multiplication by 11 or squaring numbers ending in 5"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Shortcut Rule / Trick Formula *
                </label>
                <input
                  type="text"
                  value={trickRule}
                  onChange={(e) => setTrickRule(e.target.value)}
                  placeholder="e.g. Separate digits, sum adjacent, insert middle"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Mathematical Explanation & Example
                </label>
                <textarea
                  rows={3}
                  value={trickExplanation}
                  onChange={(e) => setTrickExplanation(e.target.value)}
                  placeholder="Why it works algebraically and worked sample"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {/* 4. Solved Example Form */}
          {type === 'example' && (
            <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Problem Statement / Question *
                </label>
                <textarea
                  rows={2}
                  value={exQuestion}
                  onChange={(e) => setExQuestion(e.target.value)}
                  placeholder="e.g. Evaluate definite integral ∫ (sin x) / (sin x + cos x) dx from 0 to π/2"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Method / Technique Applied
                </label>
                <input
                  type="text"
                  value={exMethod}
                  onChange={(e) => setExMethod(e.target.value)}
                  placeholder="e.g. King's Property or Integration by Parts"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Solution Steps
                </label>
                {exSteps.map((step, idx) => (
                  <div key={idx} className="flex items-center gap-2 mb-2">
                    <span className="text-[11px] font-mono font-bold text-slate-400 w-6">
                      #{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={step}
                      onChange={(e) => {
                        const copy = [...exSteps];
                        copy[idx] = e.target.value;
                        setExSteps(copy);
                      }}
                      placeholder={`Step ${idx + 1}...`}
                      className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono"
                    />
                    {exSteps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setExSteps(exSteps.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setExSteps([...exSteps, ''])}
                  className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-1 mt-1"
                >
                  <Plus className="w-3 h-3" /> Add Next Step
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Final Answer
                </label>
                <input
                  type="text"
                  value={exAnswer}
                  onChange={(e) => setExAnswer(e.target.value)}
                  placeholder="e.g. π / 4"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-bold font-mono"
                />
              </div>
            </div>
          )}

          {/* 5. Important Question Form */}
          {type === 'important-question' && (
            <div className="p-4 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Exam Question *
                </label>
                <textarea
                  rows={2}
                  value={qQuestion}
                  onChange={(e) => setQQuestion(e.target.value)}
                  placeholder="Enter the question text exactly as it appears in test/board paper"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Question Type
                  </label>
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as QuestionType)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    <option value="MCQ">MCQ</option>
                    <option value="Short">Short Answer</option>
                    <option value="Long">Long Answer</option>
                    <option value="Numerical">Numerical</option>
                    <option value="Proof">Proof</option>
                    <option value="Assertion/Reason">Assertion/Reason</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Marks
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={qMarks}
                    onChange={(e) => setQMarks(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Exam / Year
                  </label>
                  <input
                    type="text"
                    value={qYear}
                    onChange={(e) => setQYear(e.target.value)}
                    placeholder="e.g. CBSE 2024"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Book / Source
                  </label>
                  <input
                    type="text"
                    value={qSource}
                    onChange={(e) => setQSource(e.target.value)}
                    placeholder="e.g. NCERT Exemplar"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Key Answer / Solution Points
                </label>
                <textarea
                  rows={2}
                  value={qSolution}
                  onChange={(e) => setQSolution(e.target.value)}
                  placeholder="Expected answer or marking scheme points"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {/* 6. Teaching Note Form */}
          {type === 'teaching-note' && (
            <div className="p-4 rounded-xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Private Teacher Note *
                </label>
                <textarea
                  rows={3}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="e.g. Remind students to always draw the coordinate axes before attempting geometry proofs"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pedagogical Approach
                  </label>
                  <input
                    type="text"
                    value={notePedagogy}
                    onChange={(e) => setNotePedagogy(e.target.value)}
                    placeholder="e.g. Visual graphical breakdown on whiteboard"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Common Student Mistake to Highlight
                  </label>
                  <input
                    type="text"
                    value={noteMistakes}
                    onChange={(e) => setNoteMistakes(e.target.value)}
                    placeholder="e.g. Forgetting ± symbol when taking square root"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Description & Full Markdown Body (For Concept / General) */}
          {type === 'concept' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Summary Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief one-line summary for library cards"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <LatexInput
                  label="Detailed Conceptual Body (Markdown + LaTeX) *"
                  value={body}
                  onChange={setBody}
                  rows={5}
                  placeholder="A continuous function f(x) satisfies $$\lim_{x \to c} f(x) = f(c)$$"
                  helperText="Supports markdown with $inline math$ and $$block math$$."
                />
              </div>
            </div>
          )}

          {/* Tags & Flags Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tags (Comma separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Board Exam, Important, Calculus, Shortcut"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center gap-6 pt-5">
              <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isFavorite}
                  onChange={(e) => setIsFavorite(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400"
                />
                ⭐ Mark as Favorite
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isImportant}
                  onChange={(e) => setIsImportant(e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500"
                />
                🔥 Mark as Important
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" className="font-semibold">
              {initialData ? 'Update Content' : 'Save to Library'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
