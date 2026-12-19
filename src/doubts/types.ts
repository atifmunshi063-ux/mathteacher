/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface StudentDoubt {
  id: string;
  studentId: string;
  studentUserId?: string;
  studentEmail?: string;
  studentName?: string;
  rollNumber?: string;
  className?: string;
  batchName?: string;
  topic: string;
  questionText: string; // Supports LaTeX ($...$ and $$...$$)
  attachmentUrl?: string;
  status: 'pending' | 'resolved';
  sirReply?: string; // Sir's response/solution
  repliedAt?: string;
  createdAt: string;
}

export interface DoubtStats {
  total: number;
  pending: number;
  resolved: number;
}
