/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MathContentType =
  | 'concept'
  | 'formula'
  | 'theorem'
  | 'trick'
  | 'example'
  | 'important-question'
  | 'teaching-note';

export type MathClassLevel =
  | 'Class 8'
  | 'Class 9'
  | 'Class 10'
  | 'Class 11'
  | 'Class 12'
  | 'College'
  | 'General';

export type MathDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Advanced';

export type QuestionType =
  | 'MCQ'
  | 'Short'
  | 'Long'
  | 'Numerical'
  | 'Proof'
  | 'Assertion/Reason';

export interface MathAttachment {
  id: string;
  name: string;
  type: 'image' | 'pdf' | 'diagram' | 'doc';
  url: string;
  sizeBytes?: number;
  uploadedAt: string;
}

export interface MathChapter {
  id: string;
  name: string;
  classLevel: MathClassLevel;
  description: string;
  order: number;
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface MathTopic {
  id: string;
  chapterId: string;
  name: string;
  description: string;
  order: number;
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface FormulaDetails {
  formula: string; // LaTeX or math expression
  variables?: string; // e.g. "a, b, c = coefficients"
  conditions?: string; // e.g. "b² - 4ac ≥ 0 for real roots"
  example?: string;
}

export interface TheoremDetails {
  statement: string;
  conditions?: string;
  given?: string;
  toProve?: string;
  construction?: string;
  proof: string;
  conclusion?: string;
  diagramUrl?: string;
}

export interface TrickDetails {
  problemType: string; // e.g. "Mental multiplication"
  trickRule: string;
  explanation: string;
  stepByStep?: string[];
  example: string;
  conditions?: string;
}

export interface SolvedExampleDetails {
  question: string;
  method?: string;
  steps: string[];
  finalAnswer: string;
  alternativeMethod?: string;
}

export interface ImportantQuestionDetails {
  question: string;
  questionType: QuestionType;
  marks?: number;
  year?: string; // e.g. "CBSE 2024", "JEE Main 2023"
  source?: string; // e.g. "NCERT Exemplar", "RD Sharma"
  solutionOrAnswer?: string;
  notes?: string;
}

export interface TeachingNoteDetails {
  note: string;
  teachingPedagogy?: string; // e.g. "Use graphical explanation"
  commonMistakes?: string; // e.g. "Students forget negative sign"
}

export interface MathContent {
  id: string;
  title: string;
  type: MathContentType;
  classLevel: MathClassLevel;
  chapterId: string;
  topicId: string;
  description: string;
  body: string; // Markdown + LaTeX
  difficulty: MathDifficulty;
  tags: string[];
  attachments: MathAttachment[];
  isFavorite: boolean;
  isImportant: boolean;
  usageCount: number;
  lastUsedAt?: string;
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;

  // Specific structured payload depending on type
  formulaDetails?: FormulaDetails;
  theoremDetails?: TheoremDetails;
  trickDetails?: TrickDetails;
  exampleDetails?: SolvedExampleDetails;
  questionDetails?: ImportantQuestionDetails;
  teachingNoteDetails?: TeachingNoteDetails;
}

export interface ContentFilterState {
  search: string;
  type: MathContentType | 'all';
  classLevel: MathClassLevel | 'all';
  chapterId: string | 'all';
  topicId: string | 'all';
  difficulty: MathDifficulty | 'all';
  tag: string | 'all';
  favoritesOnly: boolean;
  importantOnly: boolean;
  showArchived: boolean;
  sortBy: 'recently_added' | 'recently_updated' | 'alphabetical' | 'class' | 'difficulty' | 'usage';
}

export interface LibraryStats {
  totalContent: number;
  formulas: number;
  theorems: number;
  examples: number;
  importantQuestions: number;
  topics: number;
  concepts: number;
  tricks: number;
  teachingNotes: number;
  favorites: number;
  important: number;
}
